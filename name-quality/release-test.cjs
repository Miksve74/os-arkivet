'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {forms,orthographicMatch}=require('./match.cjs'),{prepare}=require('../results-pipeline/import.cjs');
const html=fs.readFileSync('public/index.html','utf8');
const code=html.slice(html.indexOf('function nameSearchForms('),html.indexOf('function buildPersonIndex('));
const suggest=html.slice(html.indexOf('function nameTokens('),html.indexOf('function closeSuggestions('));
const browser=new Function("const unique=a=>[...new Set(a)],collator=new Intl.Collator('sv'),prefixIndex=new Map();let personList=[],suggestionsReady=false;"+code+suggest+"return {nameSearchForms,search:(people,q)=>{personList=people;suggestionsReady=false;for(const p of people){p.search='';delete p.forms;}return findSuggestions(q).map(p=>p.id)}}")();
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
const identityApi=new Function(identityCode+'return {linkKenderesiRecords,applyVerifiedIdentitySplits,verifiedProfileIds};')();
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

// Regression: exact manually reviewed Olympic boxing identities retain original
// and full names as lookup aliases without touching a same-named wrestler.
for(const [id,noc,name,raw,years,queries] of [
 ['106302','CUB','Félix Savón','Flix Savn Fabr',['1992','1996','2000'],['Félix Savón','Felix Savon','Félix Savón Fabre','Félix Savón Fabré','Flix Savn Fabr']],
 ['91282','HUN','László Papp','Lszl Papp',['1948','1952','1956'],['László Papp','Laszlo Papp','Papp László','Lszl Papp']],
 ['115114','CUB','Teófilo Stevenson','Tefilo Stevenson Laurence',['1972','1976','1980'],['Teófilo Stevenson','Teofilo Stevenson','Teófilo Stevenson Lawrence','Teófilo Stevenson Laurence','Tefilo Stevenson Laurence']]
]){
 const patches=nameApi.verifiedResultNames.filter(p=>p.id===id);assert.equal(patches.length,1);assert.equal(patches[0].name,name);
 const rows=years.map(year=>({id,name:raw,noc,year,season:'Summer',sport:'Boxing',medal:'Gold',event:'fixture'}));
 const wrestler={id:'91283',name:'Lszl Papp',noc:'HUN',year:'1928',season:'Summer',sport:'Wrestling',medal:'Silver'};
 const originalWrestler={...wrestler};const wrongScope=rows.map(r=>({...r,sport:'Wrestling'}));
 assert.equal(nameApi.applyResultNameCorrections([...rows,wrestler],patches).corrected,1);
 assert.deepEqual(wrestler,originalWrestler);
 assert(rows.every(r=>r.name===name&&r.medal==='Gold'&&r.originalName===raw&&r.id===id));
 assert.equal(nameApi.applyResultNameCorrections(wrongScope,patches).corrected,0);
 const person={id,name,records:rows,summary:{total:3,games:3}};
 for(const q of queries)assert.deepEqual(browser.search([person],q),[id],q);
 for(const year of years){const supplement=JSON.parse(fs.readFileSync('public/results/'+year+'-summer-boxing-v1.json','utf8'));const rr=supplement.events.flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].medal,rr[0].rank],[name,noc,'Gold',1]);}
}
console.log('Verified Savón/Papp/Stevenson boxing display, aliases, results and separate identity regression passed');

// Reviewed top-ten deletion-signature candidate queue. No name-only identity merge.
const mq=JSON.parse(fs.readFileSync('name-audit/medalist-deletion-review-queue.json','utf8'));
assert.equal(mq.candidates.length,821);
for(const id of ['63400','130999','47479','61650','114177','115988','44346','73260','75508']){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Gold',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Gold');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}
assert.equal(mq.candidates.find(x=>x.id==='63543').status,'verified_existing_identity_merge');
assert.equal(nameApi.verifiedResultNames.filter(p=>p.id==='63543').length,0);
console.log('Verified nine top medalist names; one already verified by existing identity merge');
for(const id of ['89902','115947','121804','9276','12636','28308','54447','55799']){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases]){if(q==='S. M. Jensen'){assert(browser.nameSearchForms(q).includes('s m jensen'));continue;}assert.deepEqual(browser.search([person],q),[id],q);}
}
console.log('Verified eight next-priority medalist names');
for(const id of ['57096','62269','64842','66784','89913','95945','107343','126993','507','5129']){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}
console.log('Verified ten next-priority medalist names');

for(const id of ["15406", "15935", "23251", "24983", "29298", "50084", "63378", "72293"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}
console.log('Verified eight name restores and existing Cassarà merge');

assert.equal(mq.candidates.find(x=>x.id==='18840').status,'verified_existing_identity_merge');assert.equal(nameApi.verifiedResultNames.filter(p=>p.id==='18840').length,0);

for(const id of ["45336", "79714", "87100", "91828", "103665", "117353", "117577", "121615", "130139", "130285"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}
console.log('Verified ten next-priority medalist names');


for(const id of ["6972", "7292", "7684", "8801", "8936", "16133", "24007", "22103", "24079"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}
console.log('Verified nine next-priority medalist names and existing Tarjei Bø merge');


assert.equal(mq.candidates.find(x=>x.id==='14435').status,'verified_existing_identity_merge');assert.equal(nameApi.verifiedResultNames.filter(p=>p.id==='14435').length,0);

for(const id of ["24086", "25025", "29438", "37126", "13079", "27310", "32559", "36060", "10085"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}
console.log('Verified batch62 nine name patches');

for(const id of ["17335", "50079", "50103", "56884", "63601", "59551", "74156"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

// Exact two-sport user case. Any missing, duplicate, foreign-country, or wrong-sport row holds entire ID.
{
 const p=nameApi.verifiedResultNames.find(x=>x.id==='26469');assert.equal(p.name,'Fernand de Montigny');assert(p.aliases.includes('Fernand Alphonse Marie Frédéric de Montigny'));
 const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id:p.id,name:p.original,year,season,noc,sport,event:String(i),medal:'Bronze'})));
 const clone=()=>structuredClone(rows);const rr=clone();assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert.equal(rr.length,13);assert(rr.every(r=>r.name===p.name&&r.medal==='Bronze'));assert.equal(nameApi.applyResultNameCorrections(rr,[p]).unresolved.length,0);
 for(const bad of [clone().slice(1),[...clone(),clone()[0]],clone().map((r,i)=>i===0?{...r,noc:'FRA'}:r),clone().map((r,i)=>i===0?{...r,sport:'Boxing'}:r),clone().map((r,i)=>i===0?{...r,name:'Other'}:r)]){const before=structuredClone(bad);assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.deepEqual(bad,before);}
 const person={id:p.id,name:p.name,records:rr,summary:{total:5,games:5}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[p.id]);
}
console.log('Batch63 eight independently verified name/profile seed cases');

for(const id of ["64831", "62447", "63607", "58896", "67468", "70398", "61042"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

console.log('Batch64 seven independently verified names');

for(const id of ["63389", "79082", "79086", "53738", "72922", "68275", "41092"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

assert.equal(mq.candidates.find(x=>x.id==='68857').status,'verified_existing_identity_merge');assert.equal(nameApi.verifiedResultNames.filter(p=>p.id==='68857').length,0);
console.log('Batch65 seven independently verified names and existing Lepistö identity');

for(const id of ["72268", "64524", "76449", "34022", "29115", "85255"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

console.log('Batch66 six independently verified names');

for(const id of ["98481", "98532", "125981", "126832", "114946", "103141"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

console.log('Batch67 six independently verified names');

for(const id of ["117535","117627","117327","117486","133818"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

console.log('Batch68 five independently verified names');

for(const id of ["133986","117599","112830","96956","97612","122683","122981"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

console.log('Batch69 seven independently verified names');

for(const id of ["95173","115250","117771","113612","93640"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

console.log('Batch70 five independently verified names');

for(const id of ["95748","127006","37"]){
 const c=mq.candidates.find(x=>x.id===id);assert.equal(c.status,'verified_name_patch');
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.name,c.review.preferredName);
 const raw={id,name:p.original,noc:p.noc,year:p.year,season:p.season,sport:p.sport,medal:'Silver',event:'fixture'};
 const collision={...raw,id:'99999'},badScope={...raw,sport:'Archery'};
 assert.equal(nameApi.applyResultNameCorrections([raw,collision],[p]).corrected,1);
 assert.equal(raw.name,p.name);assert.equal(raw.medal,'Silver');assert.equal(collision.name,p.original);
 assert.equal(nameApi.applyResultNameCorrections([badScope],[p]).corrected,0);
 const person={id,name:p.name,records:[raw],summary:{total:1,games:1}};
 for(const q of [p.name,...p.aliases])assert.deepEqual(browser.search([person],q),[id],q);
}

console.log('Batch71 verified names');

for(const id of ['102009','110651']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);const raw=p.verifiedScopes.map(([year,season,noc,sport])=>({id,name:p.original,year,season,noc,sport,medal:'Silver',event:'fixture'}));
 assert.equal(nameApi.applyResultNameCorrections(raw,[p]).corrected,1);assert(raw.every(r=>r.name===p.name&&r.medal==='Silver'));
 for(const field of ['noc','sport','year']){const bad=p.verifiedScopes.map(([year,season,noc,sport])=>({id,name:p.original,year,season,noc,sport,medal:'Silver',event:'fixture'}));bad[1][field]='wrong';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);}
}

for(const id of ["79875", "41081", "60562", "87525", "77162", "98990", "26870", "10272", "75616", "87661", "97149", "116872", "70047", "153545", "36226", "83054", "43026", "25444", "107410", "86067", "31659", "106724", "6095", "26200", "94193", "124607", "107063", "108422", "65665", "57817", "73818", "114413", "125446", "2486"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));
 const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);
 const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch73 independently verified winter name restorations');

for(const id of ["95546", "42258", "15776", "130032", "25713", "96037", "106347", "134141", "106550", "9778", "121669", "16301", "11015", "10361", "124102", "41785", "127236", "43004", "125444", "80341", "110404", "43025", "61264"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch76 exact figure names');

{
 const base={id:'3717',name:'Espen Andersen',sport:'Nordic Combined',noc:'NOR',season:'Winter',sex:'M',medal:''};
 const old={...base,year:'1984',age:'22.0',event:"Nordic Combined Men's Individual"};
 const original=[old,...['2018','2022'].flatMap(year=>['Nordic Combined Individual (Normal Hill / 10 km), Men','Nordic Combined Sprint (Large Hill / 10 km), Men','Nordic Combined Team, Men'].map((event,i)=>({...base,year,event,age:year==='2018'?'24.0':'28.0',medal:i===2?(year==='2018'?'Silver':'Gold'):''})))];
 const rs=structuredClone(original);assert.deepEqual(identityApi.applyVerifiedIdentitySplits(rs),{updated:1,already:0,unresolved:[]});assert.equal(rs[0].id,'local-nordic-83595');assert.equal(rs[0].sourceAthleteId,'3717');assert.deepEqual(rs.slice(1),original.slice(1));assert.equal(identityApi.applyVerifiedIdentitySplits(rs).already,1);
 for(const wrong of [original.slice(1),original.map((r,i)=>i===0?{...r,age:'23.0'}:r),[...original,{...old,id:'local-nordic-83595'}]]){const copy=structuredClone(wrong);assert(identityApi.applyVerifiedIdentitySplits(copy).unresolved.length);assert.deepEqual(copy,wrong);}
 const link=new Function(html.slice(html.indexOf('function resolveScopedResultPerson('),html.indexOf('function fullResultsHTML('))+'return resolveScopedResultPerson;')();
 const d=JSON.parse(require('fs').readFileSync('public/results/1984-winter-nordic-combined-v1.json','utf8')),e=d.events[0],r=e.rows.find(r=>r.id==='3717');assert.equal(link(r,d,e).id,'local-nordic-83595');assert.equal(r.id,'3717');assert.equal(link(r,{...d,year:'2018'},e).id,'3717');assert.equal(link({...r,rank:18},d,e).id,'3717');
 console.log('SCOPED ESPEN ANDERSEN SPLIT PASS');
}

{
 const base={id:'50717',name:'Norbert Huber',sport:'Luge',noc:'ITA',season:'Winter',sex:'M',medal:''};
 const old=[['1984','19.0',"Luge Men's Singles",''],['1984','19.0',"Luge Mixed (Men)'s Doubles",''],['1992','27.0',"Luge Men's Singles",''],['1992','27.0',"Luge Mixed (Men)'s Doubles",'Bronze'],['1994','29.0',"Luge Men's Singles",''],['1994','29.0',"Luge Mixed (Men)'s Doubles",'Silver'],['1998','33.0',"Luge Men's Singles",'']].map(([year,age,event,medal])=>({...base,year,age,event,medal}));
 const modern={...base,year:'2024',age:'25.0',event:'Volleyball Volleyball, Men',sport:'Volleyball',season:'Summer',noc:'POL',medal:'Silver'};
 const original=[...old,modern],rs=structuredClone(original);assert.deepEqual(identityApi.applyVerifiedIdentitySplits(rs),{updated:1,already:0,unresolved:[]});assert.equal(rs[7].id,'local-volleyball-155332');assert.equal(rs[7].sourceAthleteId,'50717');assert.deepEqual(rs.slice(0,7),old);assert.equal(identityApi.applyVerifiedIdentitySplits(rs).already,1);
 for(const wrong of [original.slice(1),original.map((r,i)=>i===7?{...r,age:'26.0'}:r),[...original,{...modern,id:'local-volleyball-155332'}]]){const copy=structuredClone(wrong);assert(identityApi.applyVerifiedIdentitySplits(copy).unresolved.length);assert.deepEqual(copy,wrong);}
 const link=new Function(html.slice(html.indexOf('function resolveScopedResultPerson('),html.indexOf('function fullResultsHTML('))+'return resolveScopedResultPerson;')();
 const d=JSON.parse(require('fs').readFileSync('public/results/2024-summer-volleyball-v1.json','utf8')),e=d.events.find(e=>e.event==='Volleyball Volleyball, Men'),r=e.rows.find(r=>r.id==='50717');assert.equal(link(r,d,e).id,'local-volleyball-155332');assert.equal(r.id,'50717');assert.equal(link(r,{...d,year:'2020'},e).id,'50717');
 const ds=JSON.parse(require('fs').readFileSync('public/results/2026-winter-short-track-speed-skating-v1.json','utf8')),es=ds.events.find(e=>e.event==='Short Track Speed Skating Relay (3,000 metres), Women'),rr=es.rows.find(r=>r.id===null&&r.name==='Sim Seok-Hui');assert.equal(link(rr,ds,es).id,'135938');assert.equal(rr.id,null);assert.equal(link({...rr,medal:'Silver'},ds,es).id,null);
 console.log('SCOPED NORBERT HUBER SPLIT AND SHIM RESULT LINK PASS');
}

{
 const b={id:'151384',name:'Yuta Watanabe',sex:'M',noc:'JPN',season:'Summer'};
 const original=[{...b,year:'2020',sport:'Badminton',age:'23.0',event:'Badminton Doubles, Men',medal:''},{...b,year:'2020',sport:'Badminton',age:'23.0',event:'Badminton Doubles, Mixed',medal:'Bronze'},{...b,year:'2024',sport:'Badminton',age:'27.0',event:'Badminton Doubles, Mixed',medal:'Bronze'},{...b,year:'2020',sport:'Basketball',age:'25.0',event:'Basketball Basketball, Men',medal:''},{...b,year:'2024',sport:'Basketball',age:'29.0',event:'Basketball Basketball, Men',medal:''}];
 const rs=structuredClone(original);assert.deepEqual(identityApi.applyVerifiedIdentitySplits(rs),{updated:2,already:0,unresolved:[]});assert.deepEqual(rs.slice(0,3),original.slice(0,3));assert(rs.slice(3).every(r=>r.id==='local-basketball-144554'&&r.sourceAthleteId==='151384'));assert(rs.slice(3).every(r=>JSON.stringify(r.nameAliases)===JSON.stringify(['渡邊雄太'])));assert.equal(identityApi.applyVerifiedIdentitySplits(rs).already,2);
 for(const wrong of [original.slice(1),original.map((r,i)=>i===4?{...r,age:'28.0'}:r),original.map((r,i)=>i===4?{...r,nameAliases:['Wrong person']}:r),[...original,{...original[3],id:'local-basketball-144554'}]]){const copy=structuredClone(wrong);assert(identityApi.applyVerifiedIdentitySplits(copy).unresolved.length);assert.deepEqual(copy,wrong);}
 const link=new Function(html.slice(html.indexOf('function resolveScopedResultPerson('),html.indexOf('function fullResultsHTML('))+'return resolveScopedResultPerson;')();
 for(const [year,id] of [['2020','151384'],['2024','paris24-bkb-m-jpn-yuta-watanabe']]){const d=JSON.parse(require('fs').readFileSync('public/results/'+year+'-summer-basketball-v1.json','utf8')),e=d.events.find(e=>e.event==='Basketball Basketball, Men'),r=e.rows.find(r=>r.id===id);assert.equal(link(r,d,e).id,'local-basketball-144554');assert.equal(r.id,id);assert.equal(link({...r,rank:10},d,e).id,id);}
 const d=JSON.parse(require('fs').readFileSync('public/results/2020-summer-badminton-v1.json','utf8')),e=d.events.find(e=>e.event==='Badminton Doubles, Men'),r=e.rows.find(r=>r.id==='151384');assert.equal(link(r,d,e).id,'151384');
 console.log('SCOPED YUTA WATANABE SPLIT AND BOTH OLYMPIC BASKETBALL LINKS PASS');
}
{
 const b={id:'69465',name:'Li Qian',sex:'F',noc:'CHN',season:'Summer'};
 const original=[{...b,year:'2004',sport:'Rowing',age:'18.0',event:"Rowing Women's Lightweight Double Sculls",medal:''},{...b,year:'2020',sport:'Boxing',age:'30.0',event:'Boxing Middleweight (69-75 kilograms), Women',medal:'Silver'},{...b,year:'2024',sport:'Boxing',age:'34.0',event:'Boxing Middleweight (66-75 kilograms), Women',medal:'Gold'},{...b,id:'69466',year:'2016',sport:'Boxing',age:'26.0',event:"Boxing Women's Middleweight",medal:'Bronze'}];
 const rs=structuredClone(original);assert.deepEqual(identityApi.applyVerifiedIdentitySplits(rs),{updated:1,already:0,unresolved:[]});assert.equal(rs[0].id,'local-rowing-104204');assert.equal(rs[0].sourceAthleteId,'69465');assert.deepEqual(rs.slice(1),original.slice(1));assert.equal(identityApi.applyVerifiedIdentitySplits(rs).already,1);
 for(const wrong of [original.slice(1),original.slice(0,3),original.map((r,i)=>i===0?{...r,age:'19.0'}:r),[...original,{...original[0],id:'local-rowing-104204'}]]){let copy=structuredClone(wrong);assert(identityApi.applyVerifiedIdentitySplits(copy).unresolved.length);assert.deepEqual(copy,wrong);}
 const link=new Function(html.slice(html.indexOf('function resolveScopedResultPerson('),html.indexOf('function fullResultsHTML('))+'return resolveScopedResultPerson;')();
 const d=JSON.parse(require('fs').readFileSync('public/results/2004-summer-rowing-v1.json','utf8')),e=d.events.find(e=>e.event==="Rowing Women's Lightweight Double Sculls"),r=e.rows.find(r=>r.id==='69465');assert.equal(link(r,d,e).id,'local-rowing-104204');assert.equal(r.id,'69465');assert.equal(link({...r,rank:4},d,e).id,'69465');
 const db=JSON.parse(require('fs').readFileSync('public/results/2024-summer-boxing-v1.json','utf8')),eb=db.events.find(e=>e.event==='Boxing Middleweight (66-75 kilograms), Women'),rb=eb.rows.find(r=>r.id==='69465');assert.equal(link(rb,db,eb).id,'69465');
 const {applyVerifiedIdentityMerges,injectIdentityRegistry}=require('../identity-agent/merge-core.cjs');const registry=JSON.parse(require('fs').readFileSync('identity-agent/verified-merges.json','utf8'));const one={schema:1,merges:registry.merges.filter(g=>g.canonicalId==='69465')};assert.equal(applyVerifiedIdentityMerges(rs,one).mappedIds,1);assert.equal(rs.filter(r=>r.canonicalAthleteId==='69465').length,3);assert(!rs[0].canonicalAthleteId);
 const built=injectIdentityRegistry(html,one);assert(built.indexOf('const splitAudit=applyVerifiedIdentitySplits(athletes)')<built.indexOf('const identityAudit=applyVerifiedIdentityMerges(athletes'));
 console.log('SCOPED LI QIAN ROWING SPLIT AND BOXING MERGE PASS');
}
{
 const b={id:'91596',name:'Park Seong-Hyeon',sex:'F',noc:'KOR',season:'Summer',sport:'Archery'};
 const original=[...['2004','2008'].flatMap(year=>["Archery Women's Individual","Archery Women's Team"].map((event,i)=>({...b,year,age:year==='2004'?'21.0':'25.0',event,medal:year==='2008'&&i===0?'Silver':'Gold'}))),{...b,sex:'M',year:'2022',season:'Winter',sport:'Speed Skating',age:'22.0',event:'Speed Skating 1,500 metres, Men',medal:''}];
 const rs=structuredClone(original);assert.deepEqual(identityApi.applyVerifiedIdentitySplits(rs),{updated:2,already:0,unresolved:[]});assert.deepEqual(rs.slice(0,4),original.slice(0,4));assert.equal(rs[4].id,'local-speedskating-148599');assert.equal(rs[4].sourceAthleteId,'91596');assert.equal(rs[5].rank,6);assert.equal(rs[5].event,'Speed Skating Team Pursuit (8 laps), Men');assert(rs.slice(4).every(r=>!r.medal&&r.sex==='M'&&r.sport==='Speed Skating'));assert.equal(identityApi.applyVerifiedIdentitySplits(rs).already,2);
 for(const wrong of [original.slice(1),original.slice(0,4),original.map((r,i)=>i===4?{...r,age:'23.0'}:r),[...original,{...original[4],id:'local-speedskating-148599'}]]){let copy=structuredClone(wrong);assert(identityApi.applyVerifiedIdentitySplits(copy).unresolved.length);assert.deepEqual(copy,wrong);}
 const link=new Function(html.slice(html.indexOf('function resolveScopedResultPerson('),html.indexOf('function fullResultsHTML('))+'return resolveScopedResultPerson;')();const d=JSON.parse(require('fs').readFileSync('public/results/2022-winter-speed-skating-v2.json','utf8'));
 for(const [event,rank] of [['Speed Skating 1,500 metres, Men',21],['Speed Skating Team Pursuit (8 laps), Men',6]]){const e=d.events.find(e=>e.event===event),r=e.rows.find(r=>r.id==='91596');assert.equal(r.rank,rank);assert.equal(link(r,d,e).id,'local-speedskating-148599');assert.equal(r.id,'91596');assert.equal(link({...r,rank:99},d,e).id,'91596');if(rank===6){assert.equal(r.historicalDetail,'Deltog i final');assert.equal(link({...r,historicalDetail:'Reserv'},d,e).id,'91596');}}
 console.log('SCOPED PARK ARCHERY/SPEED SKATING SPLIT AND MISSING CERTIFIED NONMEDAL TEAM START PASS');
}
for(const id of ['12307','26437','42720','1595','2367','4042','6244','6505']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch87 eight independently verified strict name-queue cases');
for(const id of ['12301','14874','24819','39849','41231','43357','43903','44668','48250']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch88 nine independently verified strict name-queue cases');

for(const id of ["5935", "47176", "56560", "63361", "63415", "65495", "80453", "80470", "83136"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch95 nine independently verified strict name-queue cases');

for(const id of ["84179", "84399", "85500", "86537", "88131", "90986", "90996", "91930", "93483", "97270"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch96 ten independently verified strict name-queue cases');

for(const id of ["11451", "16299", "55565", "7627", "87812", "124428", "66607", "93365", "53420", "65461"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch104 ten independently verified strict name-queue cases');

for(const id of ["11123", "101618", "102806", "131345", "56", "100", "1538", "1546"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch104 seven strict snapshot names and one verified standard Latin name alias');

for(const id of ["2322", "14425", "24561", "48438", "61832", "61307", "46461", "31001"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch105 eight fixed strict snapshot identities and full article mappings');

for(const id of ["33537", "1634", "29098", "24313", "62724", "25265", "106240", "61334"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch106 eight fixed strict snapshot names, two existing merges preserved');

for(const id of ["85264", "60835", "71565", "12791", "58260", "105686", "13076", "77005"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch109 seven strict snapshot names, one verified native display alias held literal gate');

for(const id of ["1601","5834","6284","6494","6876","7087","7257","7695"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch110 eight strict snapshot names, independent evidence and exact wrong-scope rejection');

for(const id of ["48951", "85747", "51340", "85743", "85746", "121653", "85748", "94385", "85720", "121654", "67471", "85742", "94388", "51343", "85754", "121652", "121645", "85703", "85680"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch111 nineteen independently sourced VNM names, aliases and exact scope rejection PASS');

for(const id of ['98479','99321','99340','101925','105562','108411','110655','111608']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
for(const id of ['98203','98231'])assert.equal(mq.candidates.find(x=>x.id===id).status,'unverified_review_required');console.log('Batch153 eight strict YUG names, 14 reviewed rows, aliases and wrong-scope rejection PASS');

for(const id of ['111807','112039','113314','113639','115392','117880','120890','126185']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
for(const id of ['113325','119324'])assert.equal(mq.candidates.find(x=>x.id===id).status,'unverified_review_required');console.log('Batch154 eight strict YUG names, ten reviewed rows, aliases and wrong-scope rejection PASS');

for(const id of ['126401','127718','11710','13640','16325','33091','39264']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
for(const id of ['10241','39467'])assert.equal(mq.candidates.find(x=>x.id===id).status,'unverified_review_required');const armReceipt=mq.candidates.find(x=>x.id==='5128');assert.equal(armReceipt.status,'already_corrected_this_batch');assert.equal(armReceipt.review.canonicalId,'5128');assert.equal(armReceipt.review.preferredName,'Dumitru Armășel');const armFixture=JSON.parse(fs.readFileSync('data-validation/medalist-names-0915.json','utf8')).staleCases[0];assert.equal(armFixture.id,'5128');assert.equal(armFixture.preparedRows.length,1);assert.deepEqual([armFixture.preparedRows[0].name,armFixture.preparedRows[0].originalName,armFixture.preparedRows[0].noc,armFixture.preparedRows[0].medal],['Dumitru Armășel','Dumitru Armel','ROU','Bronze']);console.log('Batch155 seven strict YUG/ROU names, eleven reviewed rows, aliases and wrong-scope rejection PASS');

for(const id of ['40438','40727','42906','69936','74059','88594','94037']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
for(const id of ['68834','40560','79558'])assert.equal(mq.candidates.find(x=>x.id===id).status,'unverified_review_required');console.log('Batch157 seven strict ROU names, twelve reviewed rows, aliases and wrong-scope rejection PASS');

for(const id of ['102537','110788','111370','118582','118631','122536']){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
for(const id of ['118373','125213','126408'])assert.equal(mq.candidates.find(x=>x.id===id).status,'unverified_review_required');console.log('Batch158 six strict ROU names, twenty-three reviewed rows, aliases and wrong-scope rejection PASS');

for(const id of ["5286", "17778", "19002", "84814", "126368", "5795", "12227", "15738"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
assert.equal(mq.candidates.find(x=>x.id==='34852').status,'unverified_review_required');
// Borjas subsequently passed the independent AUF/Olympedia/Wikidata exact-scope review (0215 fixture).
{const q=mq.candidates.find(x=>x.id==='13527');assert.equal(q.status,'verified_name_patch');assert.equal(q.review.preferredName,'René Borjas');const p=nameApi.verifiedResultNames.find(x=>x.id==='13527');assert.equal(p.olympediaId,'27652');assert.deepEqual(p.verifiedScopes,[['1928','Summer','URU','Football',1]]);}
console.log('Batch160 eight strict URU/TCH names, eight reviewed rows, aliases and wrong-scope rejection PASS; later independently verified Borjas scope');

for(const id of ["130370", "107406", "116871", "123641", "50969", "103872", "70152", "70068", "55812", "32994", "112718", "94230", "111505", "5488", "37366", "54354", "56144", "56462", "64054", "88048", "89899", "121584"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}

for(const id of ['37366','54354','56144','56462','64054','88048','89899','121584'])assert.equal(mq.candidates.find(x=>x.id===id).status,'verified_name_patch');console.log('Batch161 preferred Nordic names exact scopes, old-name aliases and wrong-scope rejection PASS');

for(const id of ["47468", "102584", "416", "2998", "11915", "65868", "90745", "20", "3749", "103133", "14678", "113545", "6039", "11960", "56143", "111685"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,id==='111685'?'manual_independently_verified_used_name_birth_hold':'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
assert.equal(mq.candidates.find(x=>x.id==='111685').status,'unverified_review_required');console.log('Batch162 scoped Nordic names and unresolved Skjaerpe DOB strict hold PASS');

for(const id of ["113240", "62455", "17070", "121103", "18327", "111536", "55851", "1618", "115906", "14439", "34369", "103856", "121588", "71878", "49523"]){
 const p=nameApi.verifiedResultNames.find(x=>x.id===id);assert.equal(p.validation,'manual_independently_verified_used_name');const rows=p.verifiedScopes.flatMap(([year,season,noc,sport,n])=>Array.from({length:n},(_,i)=>({id,name:p.original,year,season,noc,sport,event:String(i),medal:'Silver'})));const rr=structuredClone(rows);assert.equal(nameApi.applyResultNameCorrections(rr,[p]).corrected,1);assert(rr.every(r=>r.name===p.name&&r.medal==='Silver'));const bad=structuredClone(rows);bad[0].noc='XXX';assert.equal(nameApi.applyResultNameCorrections(bad,[p]).corrected,0);assert.equal(nameApi.applyResultNameCorrections(rows.slice(1),[p]).corrected,0);const person={id,name:p.name,records:rr,summary:{total:1,games:1}};for(const form of [p.name,...p.aliases])assert.deepEqual(browser.search([person],form),[id]);
}
console.log('Batch163 exact 15 Nordic preferred names, article IDs and scopes, original aliases PASS');
