'use strict';
// Release-only optimization. Every field and row is carried through, including
// original IDs, historical ranks, aliases and canonical identity links.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{gzipSync,gunzipSync}=require('node:zlib');
const hash=b=>createHash('sha256').update(b).digest('hex');
function encodeRows(rows){
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
 const values=rows.map(r=>keys.map(k=>Object.hasOwn(r,k)?r[k]:null));
 // Null represents only absent fields; fail the release if the source changes.
 for(const row of rows)assert(Object.values(row).every(v=>v!==null&&v!==undefined));
 return {schema:1,keys,rows:values};
}
function decodeRows(d){return d.rows.map(v=>Object.fromEntries(d.keys.flatMap((k,i)=>v[i]===null?[]:[[k,v[i]]])));}
function prepareArchive({records,medals,editions,registry,repairs,reallocations,delegations,corrections,names,curlingRoles,identityMap,people,nameForms,nameTerms,summarize,directory='public/archive-data'}){
 assert(records.length>300000&&medals.length>1000&&editions.length>=55);
 // The browser reconstructs precisely the same ID map from the verified rows.
 const rebuilt=new Map(records.filter(r=>r.canonicalAthleteId).map(r=>[String(r.id),r.canonicalAthleteId]));
 assert.deepEqual(rebuilt,identityMap);
 fs.mkdirSync(directory,{recursive:true});
 let compressed=0,decoded=0;
 function put(value,gzip=true){
  const raw=Buffer.from(JSON.stringify(value));const payload=gzip?gzipSync(raw,{level:9}):raw;
  const file=hash(payload)+'.json'+(gzip?'.gz':'');fs.writeFileSync(path.join(directory,file),payload);
  assert(payload.length<=25*1024*1024);if(gzip){compressed+=payload.length;decoded+=raw.length;}
  // Verify exact representation from the file actually written, not source objects.
  const stored=fs.readFileSync(path.join(directory,file));assert.equal(hash(stored),hash(payload));
  return {url:'./archive-data/'+file,value:JSON.parse(gzip?gunzipSync(stored):stored)};
 }
 const parts=[];
 for(let i=0;i<records.length;i+=50000){
  const rows=records.slice(i,i+50000),part=put(encodeRows(rows));
  assert.deepEqual(decodeRows(part.value),rows,'prepared archive lossless chunk '+i);
  parts.push({url:part.url,rows:rows.length});
 }
 const meta=put({schema:1,medals,editions});assert.deepEqual(meta.value,{schema:1,medals,editions});
 const fallback=put({schema:1,registry,repairs,reallocations,delegations,corrections,names,curlingRoles},false);
 assert.deepEqual(fallback.value,{schema:1,registry,repairs,reallocations,delegations,corrections,names,curlingRoles});
 assert.equal(parts.reduce((n,p)=>n+p.rows,0),records.length);
 console.log('PREPARED_ARCHIVE',JSON.stringify({rows:records.length,parts:parts.length,medals:medals.length,editions:editions.length,compressed,decoded}));
 const archiveBytes=compressed;
 // Reviewed transliteration fixes may change the display name but never IDs,
 // competing NOCs or medal scope: Olympedia 105236/35779, ICF London 2012
 // results book (canoeicf.com), Athens 2004 official rowing book (LA84),
 // and World Rowing's seven-Games Karsten career article (2017).
 for(const c of [{id:'94189',name:'Raman Piatrushenka',sport:'Canoeing',years:['2004','2004','2008','2008','2012'],nocs:['BLR'],medals:[3,5,1,1,2,4]},{id:'59342',name:'Ekaterina Karsten',sport:'Rowing',years:['1992','1996','2000','2004','2008','2012','2016'],nocs:['EUN','BLR'],medals:[7,7,2,1,2,5]}]){
  const p=people.find(p=>p.id==='id:'+c.id);assert(p,c.name+' missing');assert.equal(p.name,c.name);
  assert.deepEqual(p.records.map(r=>r.year),c.years);assert(p.records.every(r=>r.id===c.id&&r.sport===c.sport));
  const a=summarize(p,p.records);assert.deepEqual(a.nocs,c.nocs);assert.deepEqual([a.games,a.events,a.g,a.s,a.b,a.total],c.medals);
 }

 // A user only needs the shard for the first two normalized letters of their query.
 // This is the existing full ranked prefix index, generated at release time.
 const unique=xs=>[...new Set(xs)],collator=new Intl.Collator('sv',{sensitivity:'base',numeric:true});
 const ranked=people.map(p=>{
  const forms=nameForms(p),tokens=unique(forms.join(' ').split(/\s+/).filter(Boolean)),{nocs,total,games}=summarize(p,p.records);
  const evidence=[...new Map(p.records.map(r=>[JSON.stringify([r.id,r.canonicalAthleteId,r.noc,r.sport]),{id:r.id,...(r.canonicalAthleteId?{canonicalAthleteId:r.canonicalAthleteId}:{}),sport:r.sport,noc:r.noc}])).values()];
  return {id:p.id,name:p.name,forms,tokens,summary:{nocs,total,games},sports:unique(p.records.map(r=>r.sport)),records:evidence};
 }).sort((a,b)=>b.summary.total-a.summary.total||b.summary.games-a.summary.games||collator.compare(a.name,b.name));
 const buckets=new Map(),indexed=new Set();
 for(const p of ranked){for(const prefix of unique(p.tokens.filter(x=>x.length>=2).map(x=>x.slice(0,2)))){if(!buckets.has(prefix))buckets.set(prefix,[]);buckets.get(prefix).push(p);indexed.add(p.id)}}
 assert.equal(indexed.size,ranked.filter(p=>p.tokens.some(t=>t.length>=2)).length);
 const prefixes=Object.create(null);
 for(const [prefix,list] of buckets){
  assert.equal(new Set(list.map(p=>p.id)).size,list.length);
  const shard=put({schema:1,prefix,people:list});assert.deepEqual(shard.value,{schema:1,prefix,people:list});
  prefixes[prefix]={url:shard.url,count:list.length};
 }
 const nationNames=new Map();for(const r of medals)if(r.noc&&r.country)nationNames.set(r.noc,r.country);for(const r of records)if(r.noc&&!nationNames.has(r.noc))nationNames.set(r.noc,r.team||r.noc);
 const countries=unique([...records,...medals].map(r=>r.noc)).filter(Boolean).map(noc=>[noc,nationNames.get(noc)||noc]);
 const sports=unique(records.map(r=>r.sport)).filter(Boolean);
 const searchMeta=put({schema:1,prefixes,countries,sports,editions:editions,persons:indexed.size});
 assert.equal(Object.keys(searchMeta.value.prefixes).length,buckets.size);
 const rankPeople=new Function(fs.readFileSync('public/discover.mjs','utf8').replaceAll('export function','function')+';return rankPeople;')();
 for(const [query,id] of [['Homan','id:150281'],['Zou Shiming','id:135270'],['Klaebo','id:136452'],['Charlotte Kalla','id:136632'],['Felix Savon','id:106302'],['Laszlo Papp','id:91282'],['Sven Johansson',null],['Zhang Wei',null],['Raman Piatrushenka','id:94189'],['Roman Petrushenko','id:94189'],['Roman Ivanovich Petrushenko','id:94189'],['Raman Petrusjenka','id:94189'],['Ekaterina Karsten','id:59342'],['Yekaterina Anatolyevna Khodotovich-Karsten','id:59342'],['Katsiaryna Khadatovich-Karsten','id:59342'],['Katya Karsten','id:59342']]){
  const terms=nameTerms(query.replace(/kläbo/gi,'klaebo')),prefix=terms[0].slice(0,2);
  const exact=rankPeople(ranked.filter(p=>p.tokens.some(t=>t.startsWith(prefix))),terms,p=>p.forms),fromShard=rankPeople(buckets.get(prefix)||[],terms,p=>p.forms);
  assert.deepEqual(fromShard.map(p=>p.id),exact.map(p=>p.id));if(id)assert(fromShard.some(p=>p.id===id),query+' missing from exact prefix index');
  console.log('PREPARED_SEARCH',query,fromShard.map(p=>p.id).join(','));
 }
 console.log('PREPARED_SEARCH_INDEX',JSON.stringify({allPersons:ranked.length,searchablePeople:indexed.size,prefixShards:buckets.size,compressed:compressed-archiveBytes}));
 return {rows:records.length,medals:medals.length,editions:editions.length,parts,metadata:meta.url,fallback:fallback.url,search:searchMeta.url};
}
if(require.main===module){const sample=[{id:'one',name:'Å',rank:4,nameAliases:['A','Å']},{id:'two',name:'B',medal:'',canonicalAthleteId:'one'}];assert.deepEqual(decodeRows(JSON.parse(JSON.stringify(encodeRows(sample)))),sample);assert.throws(()=>encodeRows([{id:'one',rank:null}]));console.log('PREPARED ARCHIVE CODEC PASS');}
module.exports={prepareArchive,encodeRows,decodeRows};
