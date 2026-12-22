const fs=require('node:fs'),A=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const code=html.slice(html.indexOf('const verifiedVancouverBiathlonReallocations='),html.indexOf('const verifiedBeijingTeamRows='));
const api=new Function(code+'return {verifiedVancouverBiathlonReallocations,applyVerifiedVancouverBiathlonMedals};')();
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),orig=structuredClone(d);
const a=api.applyVerifiedVancouverBiathlonMedals(d);A.equal(a.updated,12);A.deepEqual(a.unresolved,[]);
for(const r of d){
 let prior=orig.find(x=>x.id===r.id&&x.event===r.event);
 const c=api.verifiedVancouverBiathlonReallocations.find(x=>x.id===r.id&&x.event===r.event);
 if(!c) A.deepEqual(r,prior);else {A.equal(r.medal,c.medal);A.equal(prior.medal,c.previousMedal)}
}
const second=api.applyVerifiedVancouverBiathlonMedals(d);A.equal(second.updated,0);A.equal(second.already,12);
const broken=structuredClone(orig);const c=api.verifiedVancouverBiathlonReallocations[0];
broken.find(x=>x.id===c.id&&x.event===c.event).medal='Other';
const saved=structuredClone(broken);const atomic=api.applyVerifiedVancouverBiathlonMedals(broken);A.equal(atomic.updated,0);A.equal(atomic.unresolved.length,1);A.deepEqual(broken,saved);
const swedish=d.filter(r=>r.noc==='SWE'&&r.event==="Biathlon Men's 4 x 7.5 kilometres Relay");
A.deepEqual(swedish.map(x=>x.medal),['Bronze','Bronze','Bronze','Bronze']);
console.log('Vancouver medal reallocations: exact 12 changes, idempotent and all-or-nothing. Swedish relay: four bronze profile rows.');
