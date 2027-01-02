import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {historicalIdentityPrefix} from './identity-prefix.mjs';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const {cases,pins,hold}=JSON.parse(fs.readFileSync(new URL('./danish-medalists-1915.json',import.meta.url),'utf8'));
const queue=JSON.parse(fs.readFileSync('name-audit/medalist-deletion-review-queue.json','utf8'));
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
// Pin the original 571-group ledger including the single exact verified extension.
for(const [path,sha] of Object.entries(pins)){
 const raw=fs.readFileSync(path);if(path==='identity-agent/verified-merges.json'){
  const r=JSON.parse(raw);assert(r.merges.length>=571);assert.equal(gitHash(historicalIdentityPrefix(r)),sha,path+' historical prefix');
 }else assert.equal(gitHash(raw),sha,path);
}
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
 assert.equal(p.qid,c.qid,c.id);assert.equal(p.birth.iso,c.dob,c.id);
 assert.deepEqual(p.wiki,c.wiki,c.id);
 assert.deepEqual(p.curated.story.paragraphs,englishEditorialById[c.id].sv,c.id);
 assert.equal(queue.candidates.find(x=>x.id===c.id).status,'verified_name_patch',c.id);
 const rows=c.rows.map(r=>({id:c.id,name:c.original,noc:c.noc,year:r.year,season:r.season,sport:r.sport,event:r.event,medal:r.medal}));
 const scope=rows.map(({name,...r})=>r);
 assert.equal(api.applyResultNameCorrections(rows,patch).corrected,1,c.id);
 assert(rows.every(r=>r.name===c.name&&r.originalName===c.original),c.id);
 assert.deepEqual(rows.map(({name,originalName,nameAliases,...r})=>r),scope,c.id);
 assert.equal(verifiedTopProfile(rows)?.qid,c.qid,c.id);
 const falseRows=rows.map(r=>({...r,name:c.original}));falseRows[0].noc='NOR';
 assert.equal(api.applyResultNameCorrections(falseRows,patch).corrected,0,c.id);
 assert(falseRows.every(r=>r.name===c.original),c.id);
 for(const e of c.rows){
  const d=JSON.parse(fs.readFileSync(e.path,'utf8'));
  const r=d.events.filter(x=>x.event===e.event).flatMap(x=>x.rows).filter(x=>x.id===c.id);
  assert.equal(r.length,1,c.id+' '+e.event);
  assert.deepEqual([r[0].noc,r[0].name,r[0].rank,r[0].status,r[0].medal||''],[c.noc,e.certifiedName,e.rank,'OK',e.medal],c.id);
  checked++;
 }
}
assert.equal(checked,5);assert.equal(Object.keys(pins).length,6);
for(const id of hold){
 if(id==='113602'){
  // Identity and result classification are separate: newly verified identity
  // has exact DOB, Olympic road race and time in two official sources.
  assert.equal(topProfiles[id].qid,'Q529118');
  assert.equal(topProfiles[id].birth.iso,'1965-04-20');
  const review=queue.candidates.find(x=>x.id===id);
  assert.equal(review.status,'verified_name_patch');
  assert.match(review.review.resultDiscrepancyHold,/rank 59.*rank 58/);
  const event=JSON.parse(fs.readFileSync('public/results/2000-summer-cycling-v1.json','utf8')).events.find(e=>e.event==="Cycling Men's Road Race, Individual");
  const row=event.rows.find(r=>r.id===id);
  assert.deepEqual([row.rank,row.status,row.medal,row.time],[58,'OK','','5:30:46']);
 }else{assert.equal(topProfiles[id],undefined);assert.equal(queue.candidates.find(x=>x.id===id).review.status,'hold_source_conflict');}
}
console.log('PASS four exact Danish identity/display corrections, five unchanged certified rows and two conflicts retained; Sørensen identity independently resolved, Sydney classification still held.');
