import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const f=JSON.parse(readFileSync(new URL('./identity-curling-mixed-2026.json',import.meta.url),'utf8'));
const b=readFileSync(f.certificatePath);
assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.certificateBlobSha);
const cert=JSON.parse(b).events.find(e=>e.event===f.event).rows;
assert.deepEqual(cert.map(c=>Object.fromEntries(['id','name','noc','rank','status','medal'].map(k=>[k,c[k]]))),f.certificateRows);
assert.equal(cert.length,20);
assert.equal(f.rawRows.length,49);
const prior=f.rawRows.filter(x=>!f.existingCoachExclusions.includes(x.id));
const ids=new Set([...f.newCoachExclusions,...f.newSurnameFragmentExclusions]);
assert.equal(ids.size,26);
const keep=prior.filter(x=>!ids.has(x.id));
assert.deepEqual(keep.map(x=>[x.id,x.name,x.noc,x.medal]).sort(),cert.map(x=>[x.id,x.name,x.noc,x.medal]).sort());
const html=readFileSync('public/index.html','utf8');
const range=html.slice(html.indexOf('const verifiedMixedCurling2026='),html.indexOf('function removeVerifiedNonAthleteRows('));
const api=new Function(range+'return {verifiedMixedCurling2026,removeVerifiedMixedCurling2026}')();
const clone=v=>JSON.parse(JSON.stringify(v));
const unrelated=prior.filter(x=>ids.has(x.id)).map(x=>({...x,year:'2022',games:'2022 Winter'}));
const otherEvent=prior.filter(x=>ids.has(x.id)).map(x=>({...x,event:'Curling Team, Men'}));
let full=clone([...prior,...unrelated,...otherEvent]),r=api.removeVerifiedMixedCurling2026(full);
assert.deepEqual(r.unresolved,[]);
assert.deepEqual(r.removed.map(x=>x.id).sort(),[...ids].sort());
assert(r.removed.every(x=>x.medal===''));
assert.deepEqual(full,[...keep,...unrelated,...otherEvent]);
const idempotent=api.removeVerifiedMixedCurling2026(full);
assert.deepEqual(idempotent,{removed:[],unresolved:[]});
for(const k of Object.keys(prior[0])){
 const drift=clone(prior);drift.find(x=>ids.has(x.id))[k]='DRIFT';
 const before=clone(drift);r=api.removeVerifiedMixedCurling2026(drift);
 assert.equal(r.removed.length,0,k);assert.equal(r.unresolved.length,1,k);assert.deepEqual(drift,before,k);
}
for(const drift of [prior.slice(1),[...prior,prior[0]],f.rawRows,prior.filter(x=>x.id!==keep[0].id),[...keep,prior.find(x=>ids.has(x.id))]]){
 const safe=clone(drift),before=clone(safe);r=api.removeVerifiedMixedCurling2026(safe);assert.equal(r.removed.length,0);assert.equal(r.unresolved.length,1);assert.deepEqual(safe,before);
}
console.log('PASS 26 exact coach/fragment omissions; 20 certificate athletes; 15 raw-field drift guards, duplicate/missing/partial refusal, idempotence; other careers preserved');
