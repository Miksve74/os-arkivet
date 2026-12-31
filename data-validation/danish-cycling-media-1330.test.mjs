import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {setLocale} from '../public/i18n.mjs';
import {mediaTitle,mediaLanguage} from '../public/media-editorial-i18n.mjs';

import './danish-medalists-1315.test.mjs';
const all=mediaEntries();assert(all.length>=1043);
const items=[["148529","Q447816","Cycling","Michael Mørkøv","michael-moerkoev-bak-lane","https://html5-player.libsyn.com/embed/episode/id/39843345/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/","Michael Mørkøv om cykelkarriären och livet efter tävlandet","Michael Mørkøv on his cycling career and life after racing"],["142898","Q507962","Cycling","Jakob Fuglsang","jakob-fuglsang-bak-lane","https://html5-player.libsyn.com/embed/episode/id/35152530/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/","Jakob Fuglsang om cykelkarriären och cykelsportens utveckling","Jakob Fuglsang on his cycling career and the evolution of cycling"],["156837","Q23008098","Cycling","Frederik Madsen","frederik-madsen-forhjulslir-tokyo","https://html5-player.libsyn.com/embed/episode/id/13187663/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/","Frederik Madsen och danska banlandslaget inför Tokyo 2020","Frederik Madsen and the Danish track team preparing for Tokyo 2020"]];
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 for(const [id,qid,sport,query,slug,embed,sv,en] of items){
  const matches=filterMedia(all,{kind:'podcast',sport,athlete:id,query});
  assert.equal(matches.length,1);const item=matches[0];
  assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);
  assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
  assert.equal(filterMedia(all,{kind:'podcast',sport:'Curling',athlete:id}).length,0);
  assert.equal(mediaTitle(item),lang==='sv'?sv:en);assert.equal(mediaLanguage(item.language),lang==='sv'?'Danska':'Danish');
 }
}
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.isConnected=false;this.dataset={};this.value='';this.listeners={}}
 append(...nodes){for(const node of nodes){if(node.tagName==='#fragment')this.append(...node.children);else{node.isConnected=true;this.children.push(node)}}}
 setAttribute(k,v){this.attributes[k]=v}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 querySelector(){return null}
 focus(){}
 scrollIntoView(){}
 addEventListener(name,fn){this.listeners[name]=fn}
 get firstElementChild(){return this.children[0]}
 click(){this.onclick?.()}
 hasAttribute(k){return this[k]!==undefined||this.attributes[k]!==undefined}
 showModal(){this.open=true}
 close(){this.open=false;this.listeners.close?.()}
}
const head=new Element('head');globalThis.document={head,createElement:t=>new Element(t),createDocumentFragment:()=>new Element('#fragment'),getElementById:id=>head.children.find(n=>n.id===id)};
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 for(const [id,qid,sport,query,slug,embed] of items){
  const host=new Element('main');mountMedia(host,{home(){},sportLabel:v=>v,profile(){},event(){},game(){}});
  const content=host.children[1],tabs=content.children[0].children[0],grid=content.children[3];tabs.children.find(t=>t.dataset.kind==='podcast').click();
  const search=content.children[1].children[0];search.value=query;search.oninput();assert.equal(grid.children.length,1);
  const dialog=host.children[2],player=dialog.children[1];assert.equal(player.children.length,0);grid.children[0].children[0].click();assert.equal(player.children[0].src,embed);assert.equal(player.children[0].className,'media-audio media-libsyn');dialog.close();assert.equal(player.children.length,0);
 }
}
console.log('PASS Danish cycling publisher media, independent 13 exact cycling certificate rows, identity and actual Media mount/search/lazy iframe/close, both locales');
