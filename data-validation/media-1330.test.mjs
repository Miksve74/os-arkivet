import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {setLocale} from '../public/i18n.mjs';
import {listProfileInterviews,validAudioEmbed,validAppleEmbed,validLibsynEmbed,validModernLibsynEmbed,validAcastEmbed,validRssEmbed,profileInterview,mountProfileInterview} from '../public/profile-interviews.mjs';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {mediaTitle,mediaLanguage} from '../public/media-editorial-i18n.mjs';
const {cases,pins}=JSON.parse(readFileSync(new URL('./media-1330.json',import.meta.url),'utf8'));
const certs=new Map();
for(const [file,sha] of Object.entries(pins)){const b=readFileSync('public/results/'+file+'-v1.json');assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);certs.set(file,JSON.parse(b))}
const all=mediaEntries();assert(all.length>=1134);assert(listProfileInterviews().length>=953);
const html=readFileSync('public/index.html','utf8'),from=html.indexOf('function resolveScopedResultPerson('),to=html.indexOf('function fullResultsHTML(',from);
const resolve=new Function(html.slice(from,to)+'return resolveScopedResultPerson')();
let total=0;
for(const c of cases){
 const p=topProfiles[c.id];assert.equal(p.name,c.name);assert.equal(p.qid,c.qid);assert.deepEqual(p.nocs,c.nocs);assert.equal(p.birth.iso,c.dob);
 for(const id of c.members)for(const noc of c.nocs){const r={id,canonicalAthleteId:c.id,sport:c.sport,noc};assert.equal(verifiedTopProfile([r])?.qid,c.qid);assert.equal(verifiedTopProfile([{...r,noc:c.nocs.includes('SWE')?'USA':'SWE'}]),null);assert.equal(verifiedTopProfile([{...r,sport:'Wrong sport'}]),null)}
 for(const [file,id,event,name,noc,rank,status,medal] of c.rows){const d=certs.get(file);const eventObj=d.events.find(x=>x.event===event); const r=eventObj.rows.filter(x=>x.id===id&&(id!==null||x.name===name));assert.equal(r.length,1);if(id===null){const mapped=resolve(r[0],d,eventObj);assert.equal(mapped.id,c.id);assert.equal(mapped.sourceAthleteId,null);assert.equal(r[0].id,null);}assert.deepEqual([r[0].name,r[0].noc,r[0].rank,r[0].status,r[0].medal],[name,noc,rank,status,medal]);total++}
 const entry=profileInterview(c.qid);assert.equal(entry.id,c.slug);assert.equal(entry.embed,c.embed);assert.equal(entry.duration,c.duration);
 assert(validAudioEmbed(c.embed));assert.equal(validAppleEmbed(c.embed),c.provider==='apple');assert.equal(validAcastEmbed(c.embed),c.provider==='acast');assert.equal(validRssEmbed(c.embed),c.provider==='rss');assert(!validLibsynEmbed(c.embed));assert(!validModernLibsynEmbed(c.embed));for(const bad of [c.embed+'#x',c.embed.replace('https:','http:'),c.embed.replace(/https:\/\/[^/]+/,'https://other.example'),c.embed+'&x=1',c.embed.replace(c.episode,'1234')])assert(!validAudioEmbed(bad));
 assert.equal(listProfileInterviews().filter(x=>x.qid===c.qid||x.id===c.slug||x.embed===c.embed).length,1);assert.equal(all.filter(x=>x.id===c.slug||x.embed===c.embed).length,1);
 for(const lang of ['sv','en']){
  setLocale(lang,{reload:false});const query=c.name;
  const m=filterMedia(all,{kind:'podcast',sport:c.sport,athlete:c.id,query});assert.equal(m.length,1);assert.equal(m[0].id,c.slug);assert.equal(m[0].qid,c.qid);assert.equal(mediaTitle(m[0]),lang==='sv'?c.titleSV:c.titleEN);assert.equal(mediaLanguage(m[0].language),lang==='sv'?c.language:c.languageEN);
 }
}
assert.equal(total,10);assert.equal(Object.keys(pins).length,7);
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.isConnected=false;this.dataset={};this.value='';this.listeners={}}
 append(...nodes){for(const node of nodes){if(node.tagName==='#fragment')this.append(...node.children);else{node.isConnected=true;this.children.push(node)}}}
 before(node){this.inserted=node}
 setAttribute(k,v){this.attributes[k]=v}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 querySelector(){return null}
 focus(){}
 scrollIntoView(){}
 addEventListener(name,fn){this.listeners[name]=fn}
 get firstElementChild(){return this.children[0]}
 async click(){if(this.onclick)await this.onclick();else await this.listeners.click?.()}
 hasAttribute(k){return this[k]!==undefined||this.attributes[k]!==undefined}
 showModal(){this.open=true}
 close(){this.open=false;this.listeners.close?.()}
}
const head=new Element('head');globalThis.document={head,createElement:t=>new Element(t),createDocumentFragment:()=>new Element('#fragment'),getElementById:id=>head.children.find(n=>n.id===id)};
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 for(const c of cases){
  const host=new Element('main');mountMedia(host,{home(){},sportLabel:v=>v,profile(){},event(){},game(){}});
  const content=host.children[1],tabs=content.children[0].children[0],grid=content.children[3];await tabs.children.find(t=>t.dataset.kind==='podcast').click();
  const search=content.children[1].children[0];search.value=c.name;search.oninput();assert.equal(grid.children.length,1);const exact=grid.children.filter(x=>x.children[0].attributes['aria-label']===(lang==='sv'?'Öppna: '+c.titleSV:'Open: '+c.titleEN));assert.equal(exact.length,1);
  const dialog=host.children[2],player=dialog.children[1];assert.equal(player.children.length,0);await exact[0].children[0].click();assert.equal(player.children[0].src,c.embed);assert.equal(player.children[0].className,c.provider==='acast'?'media-audio':'media-audio media-'+c.provider);dialog.close();assert.equal(player.children.length,0);
  const before=new Element('details'),controller=new AbortController();before.isConnected=true;const card=mountProfileInterview(before,c.qid,controller.signal);const [button,body]=card.children;
  assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,c.embed);assert.equal(body.children[0].className||'',c.provider==='acast'?'':'os-interview-'+c.provider);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
 }
}
console.log('PASS Three original Olympic interviews, 10 exact immutable certified rows, existing canonical identities, native Apple and Acast publisher embeds and bilingual Media/profile lazy players');
