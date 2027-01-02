import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const {cases,pins,staleCases,unchangedMergeRegistrySha256}=JSON.parse(fs.readFileSync(new URL('./medalist-names-20270102-1415.json',import.meta.url),'utf8'));
const queue=JSON.parse(fs.readFileSync('name-audit/medalist-deletion-review-queue.json','utf8'));
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
for(const [path,sha] of Object.entries(pins))assert.equal(gitHash(fs.readFileSync(path)),sha,path);
const html=fs.readFileSync('public/index.html','utf8');
const start=html.indexOf('const verifiedResultNames=');
const end=html.indexOf('function buildPersonIndex(',start);
const api=new Function(html.slice(start,end)+';return {verifiedResultNames,applyResultNameCorrections};')();
let checked=0;
for(const c of cases){
 const p=topProfiles[c.id],patch=api.verifiedResultNames.filter(p=>p.id===c.id);
 assert.equal(patch.length,1,c.id);
 assert.deepEqual(patch[0].verifiedScopes,c.scopes,c.id);
 assert.deepEqual(patch[0].aliases,c.aliases,c.id);
 assert.equal(patch[0].olympediaId,c.olympediaId,c.id);
 assert.equal(p.qid,c.qid,c.id);assert.equal(p.birth.iso,c.dob,c.id);assert.equal(p.birth.precision,c.birthPrecision,c.id);
 assert.deepEqual(p.wiki,c.wiki,c.id);
 assert.deepEqual(p.curated.story.paragraphs,englishEditorialById[c.id].sv,c.id);
 assert.equal(englishEditorialById[c.id].qid,c.qid,c.id);
 assert.equal(englishEditorialById[c.id].en.length,p.curated.story.paragraphs.length,c.id);
 assert.equal(queue.candidates.find(x=>x.id===c.id).status,'verified_name_patch',c.id);
 const rows=c.rows.map(r=>({id:c.id,name:c.original,noc:r.noc,year:r.year,season:r.season,sport:r.sport,event:r.event,medal:r.medal}));
 const scope=rows.map(({name,...r})=>r);
 assert.equal(api.applyResultNameCorrections(rows,patch).corrected,1,c.id);
 assert(rows.every(r=>r.name===c.name&&r.originalName===c.original),c.id);
 assert(rows.every(r=>JSON.stringify(r.nameAliases)===JSON.stringify(c.aliases)),c.id);
 assert.deepEqual(rows.map(({name,originalName,nameAliases,...r})=>r),scope,c.id);
 assert.equal(verifiedTopProfile(rows)?.qid,c.qid,c.id);
 if(rows.length>1){const partial=rows.slice(0,1).map(r=>({...r,name:c.original}));assert.equal(api.applyResultNameCorrections(partial,patch).corrected,0,c.id);assert.equal(partial[0].name,c.original,c.id);}
 const falseRows=rows.map(r=>({...r,name:c.original}));falseRows[0].noc='NOR';
 assert.equal(api.applyResultNameCorrections(falseRows,patch).corrected,0,c.id);
 assert(falseRows.every(r=>r.name===c.original),c.id);
 for(const e of c.rows){
  const d=JSON.parse(fs.readFileSync(e.path,'utf8'));
  const r=d.events.filter(x=>x.event===e.event).flatMap(x=>x.rows).filter(x=>x.id===c.id);
  assert.equal(r.length,1,c.id+' '+e.event);
  assert.deepEqual([r[0].noc,r[0].name,r[0].rank,r[0].status,r[0].medal||''],[e.noc,e.certifiedName,e.rank,e.status,e.medal],c.id);
  assert.deepEqual(r[0],e.certifiedRecord,c.id);checked++;
 }
}
assert.equal(checked,5);assert.equal(Object.keys(pins).length,7);
assert.equal(queue.candidates.length,821);
assert.equal(queue.reviewedCount,queue.candidates.filter(x=>x.status!=='unverified_review_required').length);
assert.match(queue.candidates.find(x=>x.id==='113602').review.resultDiscrepancyHold,/rank 59.*rank 58/);
assert.equal(createHash('sha256').update(fs.readFileSync('identity-agent/verified-merges.json')).digest('hex'),unchangedMergeRegistrySha256);
const registry=JSON.parse(fs.readFileSync('identity-agent/verified-merges.json','utf8')).merges;
for(const c of staleCases){
 const entry=queue.candidates.find(x=>x.id===c.id);
 assert.equal(entry.status,c.status,c.id);
 assert.equal(entry.review.canonicalId,c.canonicalId,c.id);
 assert(c.preparedRows.every(row=>row.name===c.name&&(row.canonicalAthleteId||row.id)===c.canonicalId),c.id);
 if(c.status==='verified_existing_identity_merge'){
   for(const e of c.certifiedRows){const d=JSON.parse(fs.readFileSync(e.path,'utf8'));const r=d.events.filter(x=>x.event===e.event).flatMap(x=>x.rows).filter(x=>x.id===e.id);assert.equal(r.length,1);assert.deepEqual(r[0],e.certifiedRecord);}
   const g=registry.filter(g=>g.canonicalId===c.canonicalId);
   assert.equal(g.length,1,c.id);assert.equal(g[0].displayName,c.name,c.id);assert.equal(g[0].externalId.id,c.olympediaId,c.id);
   assert.deepEqual(new Set(g[0].members.map(m=>m.id)),new Set(c.members),c.id);
 }else{
   assert.equal(topProfiles[c.id]?.qid,c.qid,c.id);
   assert.equal(verifiedTopProfile(c.preparedRows)?.qid,c.qid,c.id);
 }
}
console.log('PASS two exact names and five certified records unchanged; one stale merge receipt; bilingual profiles and fail-closed scope checks.');
