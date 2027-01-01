import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const f=JSON.parse(readFileSync(new URL('./identity-curling-mixed-2018-2022.json',import.meta.url),'utf8'));
const html=readFileSync('public/index.html','utf8');
const range=html.slice(html.indexOf('const verifiedMixedCurling2026='),html.indexOf('function removeVerifiedNonAthleteRows('));
const {removeVerifiedHistoricalMixedCurling:remove}=new Function(range+'return {removeVerifiedHistoricalMixedCurling}')();
const clone=v=>JSON.parse(JSON.stringify(v));
let total=0,medals=0;
for(const c of f.cases){
 const b=readFileSync(c.certificatePath);
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),c.certificateBlobSha);
 const cert=JSON.parse(b).events.find(e=>e.event===f.event).rows;
 assert.deepEqual(cert.map(r=>Object.fromEntries(['id','name','noc','rank','status','medal'].map(k=>[k,r[k]]))),c.certificateRows);
 assert.equal(c.rawRows.length,c.rawCount);
 const prior=c.rawRows.filter(x=>!c.existingEarlyExclusions.includes(x.id));
 const ids=new Set([...c.newCoachExclusions,...c.newSurnameFragmentExclusions]);
 const keep=prior.filter(x=>!ids.has(x.id));
 const actual=keep.filter(x=>!c.existingLateExclusions.includes(x.id)).map(x=>[x.id,x.name,c.year==='2018'&&x.noc==='ROC'?'OAR':x.noc,x.medal]).sort();
 assert.deepEqual(actual,cert.map(x=>[x.id,x.name,x.noc,x.medal]).sort());
 if(c.year==='2018')assert.deepEqual(cert.filter(r=>r.status==='DSQ').map(r=>[r.id,r.noc,r.medal]).sort(),[['150325','OAR',''],['150326','OAR','']]);
 const otherEvent=prior.filter(x=>ids.has(x.id)).map(x=>({...x,event:'Curling Team, Men'}));
 const otherYear=prior.filter(x=>ids.has(x.id)).map(x=>({...x,year:'2014',games:'2014 Winter'}));
 let full=clone([...prior,...otherEvent,...otherYear]),r=remove(full);
 assert.deepEqual(r.unresolved,[]);
 assert.deepEqual(r.removed.map(x=>x.id).sort(),[...ids].sort());
 assert.deepEqual(r.removed.filter(x=>x.medal).map(x=>[x.id,x.noc,x.medal]).sort(),c.newExcludedMedals.slice().sort());
 assert.deepEqual(full,[...keep,...otherEvent,...otherYear]);
 assert.deepEqual(remove(full),{removed:[],unresolved:[]});
 for(const k of Object.keys(prior[0])){
  const drift=clone(prior);drift.find(x=>ids.has(x.id))[k]='DRIFT';const before=clone(drift);r=remove(drift);
  assert.equal(r.removed.length,0,k);assert.equal(r.unresolved.length,1,k);assert.deepEqual(drift,before,k);
 }
 for(const drift of [prior.slice(1),[...prior,prior[0]],prior.map((x,i)=>i===0?{...x,age:undefined}:x),prior.filter(x=>x.id!==keep[0].id),[...keep,prior.find(x=>ids.has(x.id))], ...(c.existingEarlyExclusions.length?[c.rawRows]:[])]){
   const safe=clone(drift),before=clone(safe);r=remove(safe);assert.equal(r.removed.length,0);assert.equal(r.unresolved.length,1);assert.deepEqual(safe,before);
 }
 total+=ids.size;medals+=c.newExcludedMedals.length;
}
assert.equal(total,49);assert.equal(medals,4);
const full=f.cases.flatMap(c=>c.rawRows.filter(x=>!c.existingEarlyExclusions.includes(x.id)));
const both=clone(full);assert.equal(remove(both).removed.length,49);assert.deepEqual(remove(both),{removed:[],unresolved:[]});
console.log('PASS 49 precise mixed curling 2018/2022 omissions (15 coaches, 34 fragments, 4 false coach medal rows), all 36 certified competitors and results intact, all 15 raw-field guards, idempotence; other careers preserved');
