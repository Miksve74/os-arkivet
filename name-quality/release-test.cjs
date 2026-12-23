'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {forms,orthographicMatch}=require('./match.cjs'),{prepare}=require('../results-pipeline/import.cjs');
const html=fs.readFileSync('public/index.html','utf8');
const code=html.slice(html.indexOf('function nameSearchForms('),html.indexOf('function buildPersonIndex('));
const suggest=html.slice(html.indexOf('function nameTokens('),html.indexOf('function closeSuggestions('));
const browser=new Function("const unique=a=>[...new Set(a)],collator=new Intl.Collator('sv'),prefixIndex=new Map();let personList=[];"+code+suggest+"return {nameSearchForms,search:(people,q)=>{personList=people;for(const p of people)p.search=personNameForms(p).join(' ');buildSuggestionIndex();return findSuggestions(q).map(p=>p.id)}}")();
const person={id:'136452',name:'Johannes Høsflot Klæbo',records:[{name:'Johannes Høsflot Klæbo'}],summary:{total:13,games:3}};
for(const q of ['klæbo','kläbo','klaebo','klabo','johann','Hösflot Klaebo','Hoesflot Kläbo','Johannes Kläbo'])assert.deepEqual(browser.search([person],q),[person.id],q);
for(const n of ['Høsflot Klæbo','Sven Våge Johansson','Müller','Brägger','Štěpán Hevák','Łukasz'])assert.deepEqual(browser.nameSearchForms(n),forms(n));
const raw={id:'1',name:person.name,noc:'NOR',sport:'Cross Country Skiing',year:'2018',season:'Winter',event:'Sprint',medal:'Gold'};
const batch={schema:1,year:raw.year,season:raw.season,sport:raw.sport,source:'Test',sourceUrl:'https://example.org',rights:'Test',sourceVerified:true,events:[{event:raw.event,title:'Sprint',sourcePage:'1',expectedRows:1,complete:true,resultType:'time',rows:[{name:'Johannes Hösflot Klaebo',noc:'NOR',rank:1,status:'OK',medal:'Gold',time:'3:01'}]}]};
assert.equal(prepare(batch,[raw],{},null).data.events[0].rows[0].id,'1');
const ambiguous=JSON.parse(JSON.stringify(batch));ambiguous.events[0].rows[0].name='Johannes Hösflot Kläbo';
assert.ok(prepare(ambiguous,[raw,{...raw,id:'2',name:'Johannes Hosflot Klabo',medal:''}],{},null).issues.some(i=>i.reason==='ambiguous ID'));
assert.ok(prepare(batch,[raw,{...raw,id:'2',name:'Johannes Hösflot Klæbo',medal:''}],{},null).issues.some(i=>i.reason==='ambiguous ID'));
assert.ok(prepare(batch,[{...raw,noc:'SWE'}],{},null).issues.length>0);
assert.ok(!orthographicMatch('Gunde Anders Svan','Gunde Svan'));
assert.ok(!orthographicMatch('Jane Doe','Doe Jane'));
console.log('Name release tests passed');


const nameCode=html.slice(html.indexOf('const verifiedResultNames='),html.indexOf('function buildPersonIndex('));
const nameApi=new Function(nameCode+'return {applyResultNameCorrections,verifiedResultNames};')();
const norSeeds=nameApi.verifiedResultNames.filter(p=>['Ole Einar Bjrndalen','Marit Bjrgen'].includes(p.original));
assert.equal(norSeeds.length,2);
const seedRows=norSeeds.map((p,i)=>({...p,name:p.original,id:String(i+1)}));
const oldRows=seedRows.map(r=>({...r,year:'2006'}));
const sampleRows=[...seedRows,...oldRows];
assert.equal(nameApi.applyResultNameCorrections(sampleRows,norSeeds).corrected,2);
for(const r of sampleRows){const p=norSeeds.find(x=>x.original===r.originalName);assert.equal(r.name,p.name);assert.equal(r.originalName,p.original);}
const collision=[{...seedRows[0],name:norSeeds[0].original},{...seedRows[0],id:'999',name:norSeeds[0].original}];
assert.equal(nameApi.applyResultNameCorrections(collision,[norSeeds[0]]).corrected,0);

 
// Rio and Tokyo supplements use different archive IDs for the same verified Hungarian swimmer.
const identityCode=html.slice(html.indexOf('const verifiedProfileIds='),html.indexOf('const archiveLoadPromise='));
const identityApi=new Function(identityCode+'return {linkKenderesiRecords,verifiedProfileIds};')();
const kenderesiRows=['2016','2020'].map(year=>{
 const data=JSON.parse(fs.readFileSync('public/results/'+year+'-summer-swimming-v1.json','utf8'));
 const row=data.events.flatMap(e=>e.rows).find(r=>r.id===(year==='2016'?'58684':'140234'));
 assert.ok(row,'Missing verified Kenderesi result');
 return {...row,year,season:'Summer',sport:'Swimming'};
});
const unrelated={...kenderesiRows[0],noc:'AUT'};
identityApi.linkKenderesiRecords([...kenderesiRows,unrelated]);
assert.deepEqual(kenderesiRows.map(r=>r.canonicalAthleteId),['140234','140234']);
assert.deepEqual(kenderesiRows.map(r=>r.name),['Tamás Kenderesi','Tamás Kenderesi']);
assert.deepEqual(kenderesiRows.map(r=>r.rank),[3,4]);
assert.equal(kenderesiRows.filter(r=>r.medal==='Bronze').length,1);
assert.equal(identityApi.verifiedProfileIds.get('58684'),'140234');
assert.equal(unrelated.canonicalAthleteId,undefined);
