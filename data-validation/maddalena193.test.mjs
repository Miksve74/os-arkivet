import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
import {setLocale} from '../public/i18n.mjs';
import {profileInterview,validLibsynEmbed,validAudioEmbed,listProfileInterviews} from '../public/profile-interviews.mjs';
import {mediaEntries,filterMedia} from '../public/media-page.mjs';
import {mediaTitle} from '../public/media-editorial-i18n.mjs';
const {cases,pins}=JSON.parse(readFileSync(new URL('./maddalena193.json',import.meta.url),'utf8'));
const certs=new Map();
for(const [file,sha] of Object.entries(pins)){const b=readFileSync('public/results/'+file+'-v1.json');assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);certs.set(file,JSON.parse(b))}
const all=mediaEntries();assert(all.length>=1065);assert(listProfileInterviews().length>=884);
for(const c of cases){const p=topProfiles[c.id];assert.equal(p.name,c.name);assert.equal(p.qid,c.qid);assert.equal(p.birth.iso,c.dob);assert.deepEqual(p.nocs,c.nocs);assert(c.aliases.every(a=>p.aliases.includes(a)));for(const noc of c.nocs)assert.equal(verifiedTopProfile([{id:c.id,sport:c.sport,noc}]).qid,c.qid);assert.equal(verifiedTopProfile([{id:c.id,sport:c.sport,noc:'CHN'}]),null);assert.deepEqual(englishEditorialById[c.id].sv,p.curated.story.paragraphs);
for(const [file,id,event,name,rank,medal,noc] of c.cert){const hit=certs.get(file).events.filter(x=>x.event===event).flatMap(x=>x.rows).filter(x=>x.id===id);assert.deepEqual(hit.map(r=>[r.name,r.rank,r.status,r.noc,r.medal]),[[name,rank,'OK',noc,medal]]);}
const m=c.media;assert.equal(profileInterview(c.qid).embed,m.embed);assert(validLibsynEmbed(m.embed));assert(validAudioEmbed(m.embed));assert(!validAudioEmbed(m.embed+'?x=1'));
assert.equal(all.filter(x=>x.id===m.id||x.embed===m.embed).length,1);assert.equal(listProfileInterviews().filter(x=>x.id===m.id||x.qid===c.qid).length,1);
for(const lang of ['sv','en']){setLocale(lang,{reload:false});const hit=filterMedia(all,{kind:'podcast',sport:c.sport,athlete:c.id,query:c.name});assert.equal(hit.length,1);assert.equal(mediaTitle(hit[0]),lang==='en'?m.en:m.title)}
}

assert.equal(cases.flatMap(c=>c.cert).length,4);
const {applyVerifiedIdentityRepairs,loadVerifiedRepairs}=await import('../identity-agent/repairs.cjs');
const patch=loadVerifiedRepairs().filter(x=>x.verified_193_maddalena_country);assert.equal(patch.length,1);
const raw=cases[0].rows,apply=(r,p)=>applyVerifiedIdentityRepairs(r,p,(_r,ordinary)=>{assert.deepEqual(ordinary,[]);return {updated:0,added:0,already:0,unresolved:[]}});
const a=structuredClone(raw);assert.deepEqual(apply(a,patch),{updated:1,added:0,already:0,unresolved:[]});
assert.deepEqual(a,raw.map(r=>({...r,noc:'USA'})));assert.equal(apply(a,patch).already,1);
for(const field of Object.keys(raw[2])){const bad=structuredClone(raw);bad[2][field]='wrong';const before=structuredClone(bad);assert(apply(bad,patch).unresolved.length);assert.deepEqual(bad,before);}
for(const bad of [raw.slice(1),[...raw,raw[2]]]){const before=structuredClone(bad);assert(apply(bad,patch).unresolved.length);assert.deepEqual(bad,before);}
const wrong=structuredClone(patch);wrong[0].rank=99;const x=structuredClone(raw);assert(apply(x,wrong).unresolved.length);assert.deepEqual(x,raw);
console.log('PASS Sagen Maddalena exact 4-row scope, one country link, unchanged medals/physical certificates, original interview and bilingual presentation');
