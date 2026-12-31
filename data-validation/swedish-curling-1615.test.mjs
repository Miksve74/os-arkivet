import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
import {setLocale} from '../public/i18n.mjs';
import {profileInterview,validLibsynEmbed,validAudioEmbed,listProfileInterviews} from '../public/profile-interviews.mjs';
import {mediaEntries,filterMedia} from '../public/media-page.mjs';
import {mediaTitle} from '../public/media-editorial-i18n.mjs';
const {cases,pins,coaches,media}=JSON.parse(readFileSync(new URL('./swedish-curling-1615.json',import.meta.url),'utf8'));
const certs=new Map();
for(const [file,sha] of Object.entries(pins)){const b=readFileSync('public/results/'+file+'-v1.json');assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);certs.set(file,JSON.parse(b))}
for(const c of cases){const p=topProfiles[c.id];assert.equal(p.name,c.name);assert.equal(p.qid,c.qid);assert.equal(p.birth.iso,c.dob);assert.deepEqual(p.nocs,['SWE']);assert(c.aliases.every(a=>p.aliases.includes(a)));assert.equal(verifiedTopProfile([{id:c.id,sport:'Curling',noc:'SWE'}]).qid,c.qid);assert.equal(verifiedTopProfile([{id:c.id,sport:'Curling',noc:'CHN'}]),null);assert.deepEqual(englishEditorialById[c.id].sv,p.curated.story.paragraphs);
for(const [file,id,event,name,rank,medal] of c.cert){const hit=certs.get(file).events.filter(x=>x.event===event).flatMap(x=>x.rows).filter(x=>x.id===id);assert.deepEqual(hit.map(r=>[r.name,r.rank,r.status,r.noc,r.medal]),[[name,rank,'OK','SWE',medal]]);}}
assert.equal(cases.flatMap(c=>c.cert).length,14);
assert(!certs.get('2022-winter-curling').events.some(e=>e.rows.some(r=>coaches.some(c=>c.id===r.id))));
const mix=certs.get('2022-winter-curling').events.find(e=>e.event==='Curling Doubles, Mixed');assert.equal(mix.rows.filter(r=>r.noc==='SWE'&&r.medal==='Bronze').length,2);
assert.equal(profileInterview(media.qid).embed,media.embed);assert(validLibsynEmbed(media.embed));assert(validAudioEmbed(media.embed));assert(!validAudioEmbed(media.embed+'?x=1'));
const all=mediaEntries();assert.equal(all.filter(x=>x.id===media.id||x.embed===media.embed).length,1);assert.equal(listProfileInterviews().filter(x=>x.id===media.id||x.qid===media.qid).length,1);
for(const lang of ['sv','en']){setLocale(lang,{reload:false});const m=filterMedia(all,{kind:'podcast',sport:'Curling',athlete:'70185',query:'Peja Lindholm'});assert.equal(m.length,1);assert.equal(mediaTitle(m[0]),lang==='en'?media.en:media.title)}
console.log('PASS five Swedish curling profiles / exact certificates / two coach-only records / one original podcast and English/Swedish locale');
