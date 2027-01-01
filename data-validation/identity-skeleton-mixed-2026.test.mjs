import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const require=createRequire(import.meta.url),f=require('./identity-skeleton-mixed-2026.json'),{loadVerifiedRepairs,applyVerifiedIdentityRepairs}=require('../identity-agent/repairs.cjs'),{moduleSource}=require('../identity-agent/runtime.cjs');
const bytes=readFileSync(f.certFile);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.certSha256);assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),f.certBlob);
const d=JSON.parse(bytes),event=d.events.find(e=>e.event==='Skeleton Team, Mixed');assert.equal(event.rows.length,30);assert.equal(f.roster.length,30);assert.equal(f.patches.length,25);assert.equal(f.roster.filter(x=>x.repair).length,25);
const p=loadVerifiedRepairs().filter(x=>x.verified_skeleton_2026_country);assert.deepEqual(p,f.patches);
const obj=t=>Object.fromEntries(f.fields.map((k,i)=>[k,t[i]]));const base=f.roster.flatMap(x=>[obj(x.before),obj(x.anchor)]);const unrelated={...base[0],id:'999999',year:'2022',games:'2022 Winter'};base.push(unrelated);
const guard=(rows,patches)=>{assert.deepEqual(patches,[]);return {updated:0,added:0,already:0,unresolved:[]}};
const expected=f.roster.flatMap(x=>[{...obj(x.before),...x.target},obj(x.anchor)]);expected.push(unrelated);
for(const fn of [applyVerifiedIdentityRepairs,(await import('data:text/javascript;base64,'+Buffer.from(moduleSource()).toString('base64'))).applyVerifiedIdentityRepairs]){
 const raw=structuredClone(base);let a=fn(raw,p,guard);assert.deepEqual(a,{updated:25,added:0,already:0,unresolved:[]});assert.deepEqual(raw,expected);
 a=fn(raw,p,guard);assert.deepEqual(a,{updated:0,added:0,already:25,unresolved:[]});assert.deepEqual(raw,expected);
 for(const edit of [r=>r.pop()&&r.splice(0,1),r=>r.push({...r[0]}),r=>r[1].noc='USA',r=>r[0].name='Another athlete',r=>r[0].medal='Silver',r=>Object.assign(r[0],f.roster[0].target),r=>r[2].medal='',r=>r[15].weight='999.0',r=>r.push({...r[7],id:'999999'})]){const bad=structuredClone(base);edit(bad);const snapshot=structuredClone(bad);a=fn(bad,p,guard);assert(a.unresolved.length,'expected fail closed');assert.equal(a.updated,0);assert.deepEqual(bad,snapshot)}
 for(const wrong of [p.slice(1),[...p,p[0]],p.map((x,i)=>i===0?{...x,noc:'USA'}:x),p.map((x,i)=>i===0?{...x,time:'1:59.37'}:x)]){const bad=structuredClone(base);a=fn(bad,wrong,guard);assert(a.unresolved.length);assert.equal(a.updated,0);assert.deepEqual(bad,base)}
}
const html=readFileSync('public/index.html','utf8'),from=html.indexOf('function resolveScopedResultPerson('),to=html.indexOf('function fullResultsHTML(',from);assert(from>=0&&to>from);const resolve=new Function(html.slice(from,to)+'return resolveScopedResultPerson')();const target=f.roster[0].cert;assert.equal(target.id,null);const mapped=resolve(target,d,event);assert.equal(mapped.id,'149661');assert.equal(mapped.sourceAthleteId,null);assert.equal(target.id,null);assert.equal(mapped.medal,'Gold');assert.equal(mapped.noc,'GBR');
for(const invalid of [{...target,rank:2},{...target,name:'Tabby Stoecker'},{...target,historicalTeam:{...target.historicalTeam,key:'wrong'}},{...target,time:'1:59.37'},{...target,medal:'Silver'},{...target,other:true}])assert.strictEqual(resolve(invalid,d,event),invalid);
assert.strictEqual(resolve(target,{...d,year:'2022'},event),target);assert.strictEqual(resolve(target,d,{...event,event:'Skeleton Skeleton, Women'}),target);
const profile=topProfiles['149661'];assert.equal(profile.qid,'Q113732608');assert.equal(profile.birth.iso,'2000-11-24');assert.equal(profile.name,'Tabitha Stoecker');assert(profile.aliases.includes('Tabi Stoecker')&&profile.aliases.includes('Tabby Stoecker'));assert.deepEqual(profile.wiki,[{lang:'en',title:'Tabby Stoecker'}]);assert.equal(verifiedTopProfile([{id:'149661',sport:'Skeleton',noc:'GBR'}]).qid,profile.qid);assert.equal(verifiedTopProfile([{id:'149661',sport:'Skeleton',noc:'GER'}]),null);assert.equal(englishEditorialById['149661'].qid,profile.qid);assert.deepEqual(englishEditorialById['149661'].sv,profile.curated.story.paragraphs);
console.log('PASS 25 exact skeleton updates, 30 mixed and 30 singles scopes, idempotent and all drift fail closed; immutable results, precise null-ID gold route, bilingual Tabitha profile; source and generated runtime parity');
