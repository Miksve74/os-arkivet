import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const require=createRequire(import.meta.url);
const {api}=require('../identity-agent/prepare.cjs');
const {frontProfilePatches}=require('./front_profile_patches.cjs');
const fixture=JSON.parse(fs.readFileSync('data-validation/identity-kim-split.json'));
const clone=structuredClone;
let raw=clone(fixture.rawRows);assert.deepEqual(api.splitKimHyunSoo(raw),{updated:4,already:0,unresolved:[]});
assert.deepEqual(raw,fixture.correctedRows);
assert.deepEqual(api.splitKimHyunSoo(raw),{updated:0,already:4,unresolved:[]});
const patches=frontProfilePatches(raw,[],Object.fromEntries(fixture.people.map(p=>[p.id,topProfiles[p.id]])),api.resolveVerifiedNamePatches);
assert.deepEqual(api.applyResultNameCorrections(raw,patches).unresolved,[]);
assert.deepEqual(raw,fixture.correctedRows,'ordinary name stage cannot change split scopes');
assert.deepEqual(raw.map(x=>x.sourceAthleteId||''),['','','59982','59982']);
for(const p of fixture.people){
 const rows=raw.filter(r=>r.id===p.id);assert.equal(rows.length,p.sport==='Baseball'?2:1);
 assert(rows.every(r=>r.sport===p.sport&&r.name===p.name&&r.noc==='KOR'&&r.nameAliases.includes('Kim Hyeon-Su')));
 assert.equal(verifiedTopProfile(rows).qid,p.qid);assert.equal(verifiedTopProfile(rows).birth.iso,p.dob);
 assert.deepEqual(topProfiles[p.id].wiki,p.wiki);assert.deepEqual(englishEditorialById[p.id].sv,topProfiles[p.id].curated.story.paragraphs);
 assert(!api.verifiedProfileIds.has(p.id),'same names never become global ID merge');
}
for(const alter of [
 x=>x.pop(), x=>x.push(clone(x[0])), x=>x[3].noc='PRK', x=>x[3].medal='Gold',
 x=>x[3].height='189.0', x=>x[1].name='Kim Hyun-su', x=>x[2].id='59983',
 x=>x.push({...x[3],id:'local-rugby-144932'}), x=>x[3].age='32.0'
]){
 const a=clone(fixture.rawRows);alter(a);const before=clone(a);
 assert(api.splitKimHyunSoo(a).unresolved.length===1);assert.deepEqual(a,before,'atomic refusal');
}
const html=fs.readFileSync('public/index.html','utf8');
const from=html.indexOf('function resolveScopedResultPerson('),to=html.indexOf('function fullResultsHTML(',from);
const resolve=new Function(html.slice(from,to)+';return resolveScopedResultPerson')();
for(let i=0;i<fixture.certs.length;i++){
 const c=fixture.certs[i],bytes=fs.readFileSync(c.file);assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
 const d=JSON.parse(bytes),ev=d.events.find(e=>e.event===c.event),r=ev.rows.find(r=>JSON.stringify(r)===JSON.stringify(c.row));
 assert(r);const p=fixture.people.find(p=>p.sport===d.sport);const before=clone(r),got=resolve(r,d,ev);
 assert.equal(got.id,p.id);assert.equal(got.name,p.name);assert.equal(got.sourceAthleteId||'',p.id!==r.id?r.id:'');
 for(const k of Object.keys(r))if(k!=='name'&&k!=='id')assert.deepEqual(got[k],r[k]);
 assert.deepEqual(r,before,'certificate is immutable');
 for(const other of [{...r,noc:'CHN'},{...r,rank:99},{...r,status:'DNS'},{...r,medal:'Silver'},{...r,extra:1}]){
  assert.strictEqual(resolve(other,d,ev),other);
 }
 assert.strictEqual(resolve(r,{...d,year:'2018'},ev),r);assert.strictEqual(resolve(r,{...d,sport:'Athletics'},ev),r);assert.strictEqual(resolve(r,d,{...ev,event:'Unknown'}),r);
}
console.log('PASS Kim exact three identities, four immutable source rows, two scoped moved IDs, four certified displays, nine atomic refusals, name patch idempotence and bilingual independent profiles');
