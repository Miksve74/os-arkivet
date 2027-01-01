import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const require=createRequire(import.meta.url),f=require('./identity-douglas-anger-1415.json'),{loadVerifiedRepairs,applyVerifiedIdentityRepairs}=require('../identity-agent/repairs.cjs'),{applyVerifiedIdentityMerges}=require('../identity-agent/merge-core.cjs'),{moduleSource}=require('../identity-agent/runtime.cjs');
const patches=loadVerifiedRepairs().filter(x=>x.verified_douglas_anger_country);assert.deepEqual(patches,f.patches);assert.equal(patches.length,3);assert.equal(f.records.length,8);
const certs=new Map();for(const [file,pin] of Object.entries(f.pins)){const b=readFileSync('public/results/'+file);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin.blob);assert.equal(createHash('sha256').update(b).digest('hex'),pin.sha256);certs.set(file,JSON.parse(b))}
for(const row of f.records){const d=certs.get(row.certFile),a=d.events.filter(e=>e.event===row.before.event).flatMap(e=>e.rows).filter(x=>x.id===row.before.id);assert.equal(a.length,1);assert.deepEqual(a[0],row.cert);assert.equal(a[0].noc,row.after.noc);assert.equal(a[0].medal,row.after.medal);assert.deepEqual(Object.keys(row.before).filter(k=>row.before[k]!==row.after[k]),row.patch?['noc']:[])}
const guard=(rows,p)=>{assert.deepEqual(p,[]);return {updated:0,added:0,already:0,unresolved:[]}};
const old=f.records.map(x=>x.before),expected=f.records.map(x=>x.after),unrelated={...old[0],id:'999999'};
const base=[...old,unrelated],target=[...expected,unrelated],module=await import('data:text/javascript;base64,'+Buffer.from(moduleSource()).toString('base64'));
for(const [repair,merge] of [[applyVerifiedIdentityRepairs,applyVerifiedIdentityMerges],[module.applyVerifiedIdentityRepairs,module.applyVerifiedIdentityMerges]]){
 const rows=structuredClone(base);let a=repair(rows,patches,guard);assert.deepEqual(a,{updated:3,added:0,already:0,unresolved:[]});assert.deepEqual(rows,target);
 a=repair(rows,patches,guard);assert.deepEqual(a,{updated:0,added:0,already:3,unresolved:[]});assert.deepEqual(rows,target);
 for(const edit of [r=>r.splice(0,1),r=>r.push({...r[0]}),r=>r[0].noc='USA',r=>r[2].name='Another athlete',r=>r[2].noc='GBR',r=>r[2].weight='999.0',r=>r[4].medal='Gold',r=>r[4].event='Other event']){const bad=structuredClone(base);edit(bad);const snapshot=structuredClone(bad);a=repair(bad,patches,guard);assert(a.unresolved.length,'expected fail closed');assert.equal(a.updated,0);assert.deepEqual(bad,snapshot)}
 for(const p of [patches.slice(1),[...patches,patches[0]],patches.map((x,i)=>i===0?{...x,noc:'USA'}:x)]){const bad=structuredClone(base);a=repair(bad,p,guard);assert(a.unresolved.length);assert.equal(a.updated,0);assert.deepEqual(bad,base)}
 const registry={schema:1,merges:[f.merge]},map=new Map();const m=merge(rows,registry,map);assert.deepEqual(m.held,[]);assert.equal(m.applied.length,1);assert.equal(m.applied[0].rows,3);assert.equal(map.get('29704'),'153124');assert.equal(map.get('153124'),'153124');
 const combined=rows.filter(r=>r.canonicalAthleteId==='153124');assert.equal(combined.length,3);assert(combined.every(r=>r.noc==='GBR'&&r.name==='Montell Douglas'&&r.medal===''));assert.deepEqual([...new Set(combined.map(r=>r.sport))],['Athletics','Bobsleigh']);for(let i=0;i<3;i++){for(const k of f.fields.filter(k=>k!=='name'))assert.equal(combined[i][k],target[i][k]);assert.equal(combined[i].originalName,base[i].name)}
 const wrong=structuredClone(base);const hold=merge(wrong,registry);assert.equal(hold.held.length,1);assert.deepEqual(wrong,base);
}
for(const c of f.people){const p=topProfiles[c.id];assert.equal(p.qid,c.qid);assert.equal(p.birth.iso,c.dob);assert.deepEqual(p.sports||[p.sport],c.sports);assert.deepEqual(p.nocs,c.nocs);assert.deepEqual(p.curated.story.paragraphs,c.sv);assert.equal(englishEditorialById[c.id].qid,c.qid);assert.deepEqual(englishEditorialById[c.id].sv,c.sv);assert.deepEqual(englishEditorialById[c.id].en,c.en);
 for(const sport of c.sports){const r={id:c.id,canonicalAthleteId:c.id,sport,noc:c.nocs[0]};assert.equal(verifiedTopProfile([r]).qid,c.qid);assert.equal(verifiedTopProfile([{...r,sport:'Wrong sport'}]),null);assert.equal(verifiedTopProfile([{...r,noc:'USA'}]),null)}}
assert.equal(verifiedTopProfile([{id:'29704',canonicalAthleteId:'153124',sport:'Athletics',noc:'GBR'}]).qid,'Q6905107');
assert.equal(verifiedTopProfile([{id:'29704',sport:'Athletics',noc:'GBR'}]),null);
console.log('PASS exact Douglas/Anger source locked NOC repair, all eight immutable rows, idempotent and partial/drift fail closed; cross-sport canonical merge, preserved old raw scope and bilingual source profiles');
