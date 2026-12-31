
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {setLocale} from '../public/i18n.mjs';
import {mediaTitle} from '../public/media-editorial-i18n.mjs';
const all=mediaEntries();
assert(all.length>=1034);
const id='125355',qid='Q4816905',slug='atle-varvik-donald-drakta',embed='https://embed.acast.com/64f858b8ebd79000110bbd3f/64f861f66a8f910011ac925a',sport='Speed Skating';
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 const matches=filterMedia(all,{kind:'podcast',sport,athlete:id,query:'Atle Varvik'});
 assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);
 assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 assert.equal(filterMedia(all,{kind:'podcast',sport:'Short Track Speed Skating',athlete:id}).length,0);
 assert.equal(mediaTitle(item),lang==='sv'?'Atle Vårvik om skridskodräkten inför OS i Lillehammer 1994':'Atle Vårvik on the speed-skating suit developed for Lillehammer 1994');
}
for(const [year,name,rank,time] of [[1992,'Atle Varvik',28,'7:28.28'],[1994,'Atle Vårvik',26,'7:00.83']]){
 const d=JSON.parse(readFileSync(new URL('../public/results/'+year+'-winter-speed-skating-v1.json',import.meta.url)));
 const rr=d.events.filter(e=>e.event==="Speed Skating Men's 5,000 metres").flatMap(e=>e.rows).filter(r=>r.id===id);
 assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].time],[name,'NOR',rank,'OK','',time]);
}
console.log('PASS Vårvik media entry, exact two immutable results, Swedish/English, scope and uniqueness');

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
 setLocale(lang,{reload:false});const host=new Element('main');let opened=null;mountMedia(host,{home(){},sportLabel:v=>v,profile(v){opened=v},event(){},game(){}});
 const content=host.children[1],tabs=content.children[0].children[0],grid=content.children[3];tabs.children.find(t=>t.dataset.kind==='podcast').click();
 const search=content.children[1].children[0];search.value='Atle Varvik';search.oninput();assert.equal(grid.children.length,1);
 const dialog=host.children[2],player=dialog.children[1];assert.equal(player.children.length,0);grid.children[0].children[0].click();assert.equal(player.children[0].src,embed);assert.equal(player.children[0].className,'media-audio');assert.equal(dialog.children[3].children.length,1);dialog.close();assert.equal(player.children.length,0);
}
console.log('PASS actual Media component search, lazy exact iframe and close cleanup in both locales');
