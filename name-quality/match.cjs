'use strict';
// Reusable read-only candidate resolver for importers. No changes to raw records or athlete IDs.
function nameSearchForms(value){
 const raw=String(value??'').normalize('NFC').toLowerCase();
 const plain={æ:'a',ø:'o',ł:'l',đ:'d',ð:'d',þ:'th',ı:'i',œ:'oe',ß:'ss'};
 const expanded={...plain,æ:'ae',ø:'oe',å:'aa',ä:'ae',ö:'oe',ü:'ue'};
 const fold=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const convert=map=>fold(Array.from(raw,c=>map[c]??c).join(''));
 return [...new Set([convert(plain),convert(expanded),convert({...plain,æ:'ae'}),fold(raw)].filter(Boolean))];
}
const forms=nameSearchForms;
function orthographicMatch(a,b){
 const aa=nameSearchForms(a).map(s=>s.split(' ')),bb=nameSearchForms(b).map(s=>s.split(' '));
 if(!aa.length||!bb.length||aa[0].length!==bb[0].length)return false;
 return aa[0].every((_,i)=>aa.some(x=>bb.some(y=>x.length===aa[0].length&&y.length===bb[0].length&&x[i]===y[i])));
}
const tokens=s=>s.split(' ').filter(Boolean);
const ordered=s=>tokens(s).sort().join(' ');
const field={id:'ID',name:'Name',noc:'NOC',sport:'Sport',year:'Year',season:'Season',event:'Event'};
const get=(r,k)=>String(r[k]??r[field[k]]??'');
const scope=r=>JSON.stringify(['noc','sport','year','season'].map(k=>get(r,k)));
function createMatcher(rows,verified=[]){
 const people=new Map(), buckets=new Map(), aliases=new Map();
 for(const r of rows){
  const id=get(r,'id'),name=get(r,'name');if(!id||!name)continue;
  if(!people.has(id))people.set(id,[]);
  people.get(id).push(r);
  const k=scope(r);if(!buckets.has(k))buckets.set(k,new Map());
  const byId=buckets.get(k);if(!byId.has(id))byId.set(id,new Set());
  byId.get(id).add(name);
 }
 for(const a of verified){
  const id=get(a,'id'),rs=people.get(id)||[];
  if(!a.source||!a.original||!a.name||!rs.some(r=>scope(r)===scope(a)&&[a.original,a.name].includes(get(r,'name'))))continue;
  if(!aliases.has(id))aliases.set(id,new Set());
  aliases.get(id).add(a.name);
  for(const n of a.aliases||[])if(typeof n==='string'&&n.trim())aliases.get(id).add(n);
 }
 return function resolve(query){
  const q=forms(get(query,'name')),fields=['noc','sport','year','season'];
  if(!q.length||fields.some(k=>!get(query,k)))return {status:'insufficient_context',candidates:[]};
  const bucket=buckets.get(scope(query))||new Map(),hits=[];
  for(const [id,names] of bucket){
   const all=[...new Set([...names,...(aliases.get(id)||[])])];
   let score=0,reason='';
   if(all.some(n=>orthographicMatch(n,get(query,'name')))){score=2;reason='exact_normalized_or_documented_alias';}
   for(const n of all)for(const a of forms(n))for(const b of q){
    if(ordered(a)===ordered(b)){if(score<2){score=2;reason='exact_normalized_or_documented_alias';}}
    else{const x=tokens(a),y=tokens(b),short=x.length<=y.length?x:y,long=x.length<=y.length?y:x;
     if(short.length>=2&&new Set(short).size===short.length&&short.every(t=>long.includes(t))&&score<1){score=1;reason='short_or_full_name_candidate';}}
   }
   if(!score)continue;
   const event=get(query,'event');
   const eventMatch=!!event&&people.get(id).some(r=>scope(r)===scope(query)&&get(r,'event')===event);
   hits.push({id,names:all,score,reason,eventMatch});
  }
  hits.sort((a,b)=>b.score-a.score||Number(b.eventMatch)-Number(a.eventMatch)||a.id.localeCompare(b.id));
  if(!hits.length)return {status:'not_found',candidates:[]};
  if(hits.length!==1)return {status:'ambiguous',candidates:hits};
  const h=hits[0];
  return {status:h.score===2?'unique_exact_candidate':'review_short_name',candidateId:h.id,candidates:hits};
 };
}
function resolveVerifiedNamePatches(rows,patches){
 const byScope=new Map(),unresolved=[],resolved=[];
 const key=r=>JSON.stringify([r.name,r.noc,r.year,r.season,r.sport]);
 const pending=patches.filter(p=>!p.id),wanted=new Set(pending.flatMap(p=>[key({...p,name:p.original}),key(p)]));
 if(wanted.size)for(const r of rows){const k=key(r);if(r.id&&wanted.has(k)){if(!byScope.has(k))byScope.set(k,new Set());byScope.get(k).add(String(r.id));}}
 for(const p of patches){
  if(p.id){resolved.push(p);continue;}
  const ids=new Set([...(byScope.get(key({...p,name:p.original}))||[]),...(byScope.get(key(p))||[])]);
  if(ids.size!==1){unresolved.push(p.original);continue;}
  resolved.push({...p,id:[...ids][0]});
 }
 const counts=new Map();for(const p of resolved)counts.set(p.id,(counts.get(p.id)||0)+1);
 return {patches:resolved.filter(p=>{if(counts.get(p.id)===1)return true;unresolved.push(p.original);return false;}),unresolved};
}
function existingAliases(html){
 const match=String(html).match(/const verifiedResultNames=(\[[\s\S]*?\]);\s*function applyResultNameCorrections/);
 if(!match)throw Error('Verified name corrections not found');
 return JSON.parse(match[1]);
}
function selftest(){
 const assert=require('node:assert/strict');
 const a={id:'116858',name:'Gunde Anders Svan',noc:'SWE',sport:'Cross Country Skiing',year:'1984',season:'Winter',event:'15 km'};
 const b={id:'111582',name:'Karl Ragnar Skanker (Eriksson-)',noc:'SWE',sport:'Shooting',year:'1972',season:'Summer',event:'50 m'};
 const c={id:'136452',name:'Johannes Høsflot Klæbo',noc:'NOR',sport:'Cross Country Skiing',year:'2018',season:'Winter'};
 const patches=[{...a,original:a.name,name:'Gunde Svan',source:'SOK'},{...b,original:b.name,name:'Ragnar Skanåker',source:'SOK'}];
 let match=createMatcher([a,b,c],patches);
 assert.equal(match({...a,name:'Gunde Svan'}).candidateId,a.id);
 assert.equal(match({...b,name:'Ragnar Skanaker'}).candidateId,b.id);
 assert.equal(match({...c,name:'Johannes Hosflot Klaebo'}).candidateId,c.id);
 assert.equal(match({name:'Gunde Svan'}).status,'insufficient_context');
 assert.equal(createMatcher([a])({...a,name:'Gunde Svan'}).status,'review_short_name');
 assert.equal(createMatcher([a,{...a,id:'other',name:'Gunde Svan'}],patches)({...a,name:'Gunde Svan'}).status,'ambiguous');
 assert.equal(match({...a,name:'Gunde Svan',year:'1900'}).status,'not_found');
 console.log('Name matcher: 7 regression checks passed');
}
module.exports={forms,orthographicMatch,createMatcher,existingAliases,resolveVerifiedNamePatches};
if(require.main===module)selftest();
