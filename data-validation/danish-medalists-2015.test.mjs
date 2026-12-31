import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const {cases,pins,hold}=JSON.parse(fs.readFileSync(new URL('./danish-medalists-2015.json',import.meta.url),'utf8'));
const queue=JSON.parse(fs.readFileSync('name-audit/medalist-deletion-review-queue.json','utf8'));
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
// The reviewed registry is append-only. Pin the exact historical 571 groups
// rather than refusing all later, independently verified identity additions.
for(const [path,sha] of Object.entries(pins)){
 const raw=fs.readFileSync(path);if(path==='identity-agent/verified-merges.json'){
  const r=JSON.parse(raw);assert(r.merges.length>=571);assert.equal(gitHash(Buffer.from(JSON.stringify({schema:r.schema,merges:r.merges.slice(0,571)},null,2)+'\n')),sha,path+' historical prefix');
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
  assert.deepEqual([r[0].noc,r[0].name,r[0].rank,r[0].status,r[0].medal||''],[c.noc,e.certifiedName,e.rank,e.status,e.medal],c.id);
  checked++;
 }
}
assert.equal(checked,6);assert.equal(Object.keys(pins).length,6);
for(const id of hold){assert.equal(topProfiles[id],undefined);assert.equal(queue.candidates.find(x=>x.id===id).review.status,'hold_source_conflict');}
console.log('PASS five exact Danish identity/display corrections, six unchanged certified rows and one held candidate.');
