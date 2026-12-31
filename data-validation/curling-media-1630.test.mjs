import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
import {setLocale} from '../public/i18n.mjs';
import {profileInterview,validLibsynEmbed,validAudioEmbed,listProfileInterviews} from '../public/profile-interviews.mjs';
import {mediaEntries,filterMedia} from '../public/media-page.mjs';
import {mediaTitle} from '../public/media-editorial-i18n.mjs';
const {cases,pins}=JSON.parse(readFileSync(new URL('./curling-media-1630.json',import.meta.url),'utf8'));
const certs=new Map();
for(const [file,sha] of Object.entries(pins)){const b=readFileSync('public/results/'+file+'-v1.json');assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);certs.set(file,JSON.parse(b))}
const all=mediaEntries();assert(all.length>=1062);assert(listProfileInterviews().length>=881);
for(const c of cases){const p=topProfiles[c.id];assert.equal(p.name,c.name);assert.equal(p.qid,c.qid);assert.equal(p.birth.iso,c.dob);assert.deepEqual(p.nocs,[c.noc]);assert(c.aliases.every(a=>p.aliases.includes(a)));assert.equal(verifiedTopProfile([{id:c.id,sport:'Curling',noc:c.noc}]).qid,c.qid);assert.equal(verifiedTopProfile([{id:c.id,sport:'Curling',noc:'CHN'}]),null);assert.deepEqual(englishEditorialById[c.id].sv,p.curated.story.paragraphs);
for(const [file,id,event,name,rank,medal] of c.cert){const hit=certs.get(file).events.filter(x=>x.event===event).flatMap(x=>x.rows).filter(x=>x.id===id);assert.deepEqual(hit.map(r=>[r.name,r.rank,r.status,r.noc,r.medal]),[[name,rank,'OK',c.noc,medal]]);}
const m=c.media;assert.equal(profileInterview(c.qid).embed,m.embed);assert(validLibsynEmbed(m.embed));assert(validAudioEmbed(m.embed));assert(!validAudioEmbed(m.embed+'?x=1'));
assert.equal(all.filter(x=>x.id===m.id||x.embed===m.embed).length,1);assert.equal(listProfileInterviews().filter(x=>x.id===m.id||x.qid===c.qid).length,1);
for(const lang of ['sv','en']){setLocale(lang,{reload:false});const hit=filterMedia(all,{kind:'podcast',sport:'Curling',athlete:c.id,query:c.name});assert.equal(hit.length,1);assert.equal(mediaTitle(hit[0]),lang==='en'?m.en:m.title)}
}
assert.equal(cases.flatMap(c=>c.cert).length,6);
assert.equal(cases.filter(c=>c.rows.some(r=>r.medal==='Gold')).length,1);
console.log('PASS four curling identities / immutable six competitive certificates / four original podcasts and both locales');
