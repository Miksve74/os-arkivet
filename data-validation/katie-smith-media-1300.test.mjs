import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {setLocale} from '../public/i18n.mjs';
import {mediaTitle,mediaLanguage} from '../public/media-editorial-i18n.mjs';

const all=mediaEntries();assert(all.length>=1040);
const items=[["112322","Q435141","Basketball","Katie Smith","katie-smith-her-business-playbook","https://www.podbean.com/player-v2/?from=embed&i=4qftk-1a72e9c-pb&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=150","Katie Smith om basketkarriären och övergången till tränaryrket","Katie Smith on her basketball career and transition to coaching"]];
const certs=[
 ['2000-summer-basketball','9ee8be0f6c8ae3849dc7e1cef8bc656918b76776','112322','Katie Smith',[["Basketball Women's Basketball",1,'Gold','OK']]],
 ['2004-summer-basketball','d53de5d3ef236a07fc713d41b0dbcc8196e41489','112322','Katie Smith',[["Basketball Women's Basketball",1,'Gold','OK']]],
 ['2008-summer-basketball','bc2c0a0857320688cb038932e8922ebed4b59f05','112322','Katie Smith',[["Basketball Women's Basketball",1,'Gold','OK']]],
];
for(const [file,sha,id,name,expected] of certs){
 const b=readFileSync(new URL('../public/results/'+file+'-v1.json',import.meta.url));
 const gitHash=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(gitHash,sha,file);
 const data=JSON.parse(b);
 const rows=data.events.flatMap(e=>e.rows.filter(r=>r.id===id).map(r=>[e.event,r.rank,r.medal,r.name,r.noc,r.status]));
 assert.deepEqual(rows,expected.map(([event,rank,medal,status])=>[event,rank,medal,name,'USA',status]),file);
}
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 for(const [id,qid,sport,query,slug,embed,sv,en] of items){
  const matches=filterMedia(all,{kind:'podcast',sport,athlete:id,query});
  assert.equal(matches.length,1);const item=matches[0];
  assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);
  assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
  assert.equal(filterMedia(all,{kind:'podcast',sport:'Curling',athlete:id}).length,0);
  assert.equal(mediaTitle(item),lang==='sv'?sv:en);assert.equal(mediaLanguage(item.language),lang==='sv'?'Engelska':'English');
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
  const dialog=host.children[2],player=dialog.children[1];assert.equal(player.children.length,0);grid.children[0].children[0].click();assert.equal(player.children[0].src,embed);assert.equal(player.children[0].className,'media-audio media-podbean');dialog.close();assert.equal(player.children.length,0);
 }
}
console.log('PASS Katie Smith publisher media, 3 exact immutable certified results, identity and actual Media mount/search/lazy iframe/close, both locales');
