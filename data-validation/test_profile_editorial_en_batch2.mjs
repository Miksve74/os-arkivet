import assert from 'node:assert/strict';
import {getLocale,setLocale} from '../public/i18n.mjs';
import {editorialBrief,loadEnglishEditorial} from '../public/profile-editorial-i18n.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
import {englishEditorialLeadById} from '../public/profile-editorial-en-leads.mjs';
import {englishEditorialReviewedStoriesById} from '../public/profile-editorial-en-stories.mjs';
import {topProfiles} from '../public/top-profiles.mjs';
import {mount} from '../public/athlete-profile.js';
setLocale('sv',{reload:false});
assert.equal(await loadEnglishEditorial(),false,'Swedish must never load English sidecar');
for(const [id,p] of Object.entries(englishEditorialById)) assert.deepEqual(editorialBrief(p.qid,p.sv,'sv',id),{language:'sv',paragraphs:p.sv});
setLocale('en',{reload:false});
assert.equal(await loadEnglishEditorial(),true);
assert.equal(Object.keys(englishEditorialById).length,708);
for(const [id,p] of Object.entries(englishEditorialById)){
 const source=topProfiles[id];assert(source,id);assert.deepEqual(source.curated.story.paragraphs,p.sv,id);assert.equal(source.qid||null,p.qid,id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'en',id),{language:'en',paragraphs:p.en},id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'en','not-the-same-id'),{language:'sv',paragraphs:p.sv},id);
 assert.equal(editorialBrief('Q0000000',p.sv,'en',id).language,'sv');
 assert.equal(editorialBrief(p.qid,[...p.sv,'edited'],'en',id).language,'sv');
 assert.equal(p.sv.length,p.en.length);
}
// Every authored profile introduction must resolve to reviewed English after loading.
const withLeads=Object.entries(topProfiles).filter(([,p])=>p.curated?.text);
assert.equal(withLeads.length,Object.keys(englishEditorialLeadById).length);
for(const [id,p] of withLeads){
 const entry=englishEditorialLeadById[id];
 assert(entry,id);assert.deepEqual(entry.sv,[p.curated.text],id);assert.equal(entry.qid,p.qid||null,id);
 assert.deepEqual(editorialBrief(p.qid,entry.sv,'en',id),{language:'en',paragraphs:entry.en},id);
 assert.deepEqual(editorialBrief(p.qid,entry.sv,'sv',id),{language:'sv',paragraphs:entry.sv},id);
 assert.equal(editorialBrief(p.qid,entry.sv,'en','not-the-same-id').language,'sv',id);
 assert.equal(editorialBrief('Q0000000',entry.sv,'en',id).language,'sv',id);
 assert.equal(editorialBrief(p.qid,[entry.sv[0]+'!'],'en',id).language,'sv',id);
}
assert(englishEditorialLeadById['94406'].en[0].includes('eight gold medals'));
// Coverage is complete for EVERY source-authored story, without changing its Swedish paragraph.
assert.equal(Object.keys(englishEditorialReviewedStoriesById).length,756);
for(const [id,p] of Object.entries(englishEditorialReviewedStoriesById)){
 const source=topProfiles[id];assert(source,id);assert.deepEqual(source.curated.story.paragraphs,p.sv,id);assert.equal(source.qid||null,p.qid,id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'en',id),{language:'en',paragraphs:p.en},id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'sv',id),{language:'sv',paragraphs:p.sv},id);
 assert.equal(editorialBrief(p.qid,[...p.sv,'edited'],'en',id).language,'sv',id);
 assert.equal(editorialBrief('Q0000000',p.sv,'en',id).language,'sv',id);
 assert.equal(p.sv.length,p.en.length,id);
}
let completeStories=0;
for(const [id,p] of Object.entries(topProfiles)){
 const story=p.curated?.story?.paragraphs;
 if(!story?.length)continue;
 assert.equal(editorialBrief(p.qid,story,'en',id).language,'en',id+' missing English biography');
 assert.deepEqual(editorialBrief(p.qid,story,'sv',id),{language:'sv',paragraphs:story},id);
 completeStories++;
}
assert(completeStories>=1441);
console.log('PASS all authored profile introductions and all '+completeStories+' existing editorial stories are translated, exact source and locale guards intact');
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.isConnected=true;this.classList={contains:()=>false,add(){},remove(){}};this.attrs=new Map();this.dataset={};this.ownText='';this.listeners={};}
 set textContent(v){this.ownText=String(v);this.children=[];}get textContent(){return this.ownText+this.children.map(n=>n.textContent).join('');}
 append(...n){this.children.push(...n);}prepend(...n){this.children.unshift(...n);}replaceChildren(...n){this.children=n;this.ownText='';}before(){} querySelector(){return null;}closest(){return null;}focus(){}
 addEventListener(type,fn){this.listeners[type]=fn;}setAttribute(k,v){this.attrs.set(k,v);}getAttribute(k){return this.attrs.get(k);}removeAttribute(k){this.attrs.delete(k);}
}
function root(){const r=new El(),nodes={};for(const k of ['dates','image','placeholder','body','details','credits'])nodes[k]=new El(k);nodes.details.open=true;r.querySelector=s=>nodes[s.slice(10,-1)];return{r,nodes};}
globalThis.document={createElement:tag=>new El(tag),createTextNode:text=>({textContent:text}),getElementById:()=>null,head:new El()};
const requests=[];globalThis.fetch=async input=>{requests.push(String(input));return new Response('',{status:404});};
for(const id of ['150','136632','137790','149103','1017','136452','86841','155908']){
 const p=topProfiles[id],r=root(),record={id,canonicalAthleteId:id,sport:p.sport,noc:p.nocs[0]};
 // Offline fixture mount uses real verified seed but denies all upstream access.
 // Suppress optional portrait fetch; existing source is not modified on disk.
 const saved=sourcePhoto(p);function sourcePhoto(p){return p.deferPortrait;}
 p.deferPortrait=true;try{mount(r.r,{name:p.name,records:[record]});await new Promise(r=>setTimeout(r,20));assert(r.nodes.body.textContent.includes(englishEditorialById[id].en[0]),id);assert(!r.nodes.body.textContent.includes('Swedish editorial text'),id);}finally{p.deferPortrait=saved;}
}
assert(!requests.some(x=>x.includes('Qnull')));
setLocale('sv',{reload:false});const p=topProfiles['150'],r=root();mount(r.r,{name:p.name,records:[{id:'150',sport:p.sport,noc:p.nocs[0]}]});assert(r.nodes.body.textContent.includes(englishEditorialById['150'].sv[0]));
console.log('PASS 708 exact source-locked profile translations, null QID and wrong ID rejection, English-only lazy loading, real verified/legacy profile mounts, Swedish unchanged');
