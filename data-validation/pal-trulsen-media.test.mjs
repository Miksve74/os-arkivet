
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {setLocale} from '../public/i18n.mjs';
import {mediaTitle} from '../public/media-editorial-i18n.mjs';
const all=mediaEntries();
assert(all.length>=1035);
const id='122115',qid='Q1367063',slug='pal-trulsen-curling-legends',embed='https://html5-player.libsyn.com/embed/episode/id/6271233/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/557847/render-playlist/no/custom-color/555555/',sport='Curling';
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 const matches=filterMedia(all,{kind:'podcast',sport,athlete:id,query:'Pal Trulsen'});
 assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);
 assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 assert.equal(filterMedia(all,{kind:'podcast',sport:'Short Track Speed Skating',athlete:id}).length,0);
 assert.equal(mediaTitle(item),lang==='sv'?'Pål Trulsen om curlingkarriären och OS-guldet 2002':'Pål Trulsen on his curling career and Olympic gold in 2002');
}
for(const [year,rank,medal] of [[2002,1,'Gold'],[2006,5,'']]){
 const d=JSON.parse(readFileSync(new URL('../public/results/'+year+'-winter-curling-v1.json',import.meta.url)));
 const rr=d.events.filter(e=>e.event==="Curling Men's Curling").flatMap(e=>e.rows).filter(r=>r.id===id);
 assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal],['Pål Trulsen','NOR',rank,'OK',medal]);
}
console.log('PASS Trulsen media entry, exact two immutable results, Swedish/English, scope and uniqueness');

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
 const search=content.children[1].children[0];search.value='Pal Trulsen';search.oninput();assert.equal(grid.children.length,1);
 const dialog=host.children[2],player=dialog.children[1];assert.equal(player.children.length,0);grid.children[0].children[0].click();assert.equal(player.children[0].src,embed);assert.equal(player.children[0].className,'media-audio media-libsyn');assert.equal(dialog.children[3].children.length,1);dialog.close();assert.equal(player.children.length,0);
}
console.log('PASS actual Media component search, lazy exact iframe and close cleanup in both locales');
