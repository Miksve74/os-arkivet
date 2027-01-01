import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const {cases,pins,distinctWaterPoloCase}=JSON.parse(fs.readFileSync(new URL('./medalist-names-2014.json',import.meta.url),'utf8'));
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
 if(rows.length>1){const partial=rows.slice(0,1).map(r=>({...r,name:c.original}));assert.equal(api.applyResultNameCorrections(partial,patch).corrected,0,c.id);assert.equal(partial[0].name,c.original,c.id);}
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
assert.equal(checked,3);assert.equal(Object.keys(pins).length,3);
const wp=distinctWaterPoloCase;
const polo={id:wp.ID,name:wp.Name,noc:wp.NOC,year:wp.Year,season:wp.Season,sport:wp.Sport,event:wp.Event,medal:wp.Medal};
const hockeyPatch=api.verifiedResultNames.filter(p=>p.id==='19403');
assert.equal(api.applyResultNameCorrections([polo],hockeyPatch).corrected,0);
assert.equal(polo.name,wp.Name);
assert.notEqual(verifiedTopProfile([polo])?.qid,'Q382838');
const wrongSport={...polo,id:'19403'};
assert.equal(api.applyResultNameCorrections([wrongSport],hockeyPatch).corrected,0);
assert.equal(verifiedTopProfile([wrongSport]),null);
console.log('PASS three reviewed medalist names, exact bilingual profile and alias scope, three unchanged certified result rows in three pinned supplements; distinct water-polo ID preserved.');
