import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {setLocale} from '../public/i18n.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
import {listProfileInterviews,validAudioEmbed,validLibsynEmbed,profileInterview,mountProfileInterview} from '../public/profile-interviews.mjs';
import {editorialBrief,loadEnglishEditorial} from '../public/profile-editorial-i18n.mjs';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {mediaTitle} from '../public/media-editorial-i18n.mjs';
const {cases,certPath,certGitSha}=JSON.parse(readFileSync(new URL('./canadian-curling-media-1430.json',import.meta.url),'utf8'));
const b=readFileSync(certPath);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),certGitSha);
const cert=JSON.parse(b),all=mediaEntries();
assert.equal(all.length,1046);assert.equal(listProfileInterviews().length,865);
const html=readFileSync('public/index.html','utf8');
const api=new Function(html.slice(html.indexOf('const verifiedResultNames='),html.indexOf('function buildPersonIndex('))+';return {verifiedResultNames,applyResultNameCorrections};')();
for(const c of cases){
 const p=topProfiles[c.id];assert.equal(p.name,c.name);assert.equal(p.qid,c.qid);assert.deepEqual(p.nocs,['CAN']);assert.equal(p.birth.iso,c.dob);
 assert.deepEqual(p.curated.story.paragraphs,[c.svbio]);assert.deepEqual(englishEditorialById[c.id].en,[c.enbio]);assert(p.curated.story.verified&&p.deferPortrait&&p.photo===null);
 const r=cert.events.filter(e=>e.event===c.event).flatMap(e=>e.rows).filter(r=>r.id===c.id);
 assert.equal(r.length,1);assert.deepEqual([r[0].name,r[0].noc,r[0].rank,r[0].status,r[0].medal],[c.name,'CAN',c.rank,'OK',c.medal]);
 const rows=[{id:c.id,name:c.original,noc:'CAN',sport:'Curling',year:'2002',season:'Winter',event:c.event,medal:c.medal}];
 const patch=api.verifiedResultNames.filter(p=>p.id===c.id);
 assert.equal(patch.length,1);assert.equal(patch[0].olympediaId,c.oid);assert.deepEqual(patch[0].verifiedScopes,[['2002','Winter','CAN','Curling',1]]);
 assert.equal(api.applyResultNameCorrections(rows,patch).corrected,1);
 assert.equal(rows[0].name,c.name);assert.equal(rows[0].originalName,c.original);assert.deepEqual(rows[0].nameAliases,c.aliases);
 assert.equal(rows[0].medal,c.medal);assert.equal(verifiedTopProfile(rows)?.qid,c.qid);
 assert.equal(verifiedTopProfile([{...rows[0],noc:'USA'}]),null);assert.equal(verifiedTopProfile([{...rows[0],sport:'Cycling'}]),null);
 const entry=profileInterview(c.qid);assert.equal(entry.id,c.slug);assert.equal(entry.embed,c.embed);assert.equal(entry.duration,c.duration);
 assert(validLibsynEmbed(c.embed));assert(validAudioEmbed(c.embed));assert(!validAudioEmbed(c.embed+'?x=1'));
 assert.equal(listProfileInterviews().filter(x=>x.qid===c.qid||x.id===c.slug||x.embed===c.embed).length,1);
 assert.equal(all.filter(x=>x.id===c.slug||x.embed===c.embed).length,1);
 for(const lang of ['sv','en']){
  setLocale(lang,{reload:false});if(lang==='en')assert.equal(await loadEnglishEditorial(),true);
  assert.deepEqual(editorialBrief(c.qid,[c.svbio],lang,c.id).paragraphs,[lang==='sv'?c.svbio:c.enbio]);
  const m=filterMedia(all,{kind:'podcast',sport:'Curling',athlete:c.id,query:c.name});
  assert.equal(m.length,1);assert.equal(m[0].id,c.slug);assert.equal(m[0].qid,c.qid);assert.equal(mediaTitle(m[0]),lang==='sv'?c.sv:c.en);
 }
}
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
  const search=content.children[1].children[0];search.value=c.name;search.oninput();assert.equal(grid.children.length,1);
  const dialog=host.children[2],player=dialog.children[1];assert.equal(player.children.length,0);await grid.children[0].children[0].click();assert.equal(player.children[0].src,c.embed);assert.equal(player.children[0].className,'media-audio media-libsyn');dialog.close();assert.equal(player.children.length,0);
  const before=new Element('details'),controller=new AbortController();before.isConnected=true;const card=mountProfileInterview(before,c.qid,controller.signal);const [button,body]=card.children;
  assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,c.embed);assert.equal(body.children[0].className,'os-interview-libsyn');await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
 }
}
console.log('PASS three original Canadian curling interviews, certified identity scope, both languages, profile and Media UI/lazy player lifecycle');
