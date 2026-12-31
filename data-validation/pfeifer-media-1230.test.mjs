import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {setLocale} from '../public/i18n.mjs';
import {mediaTitle,mediaLanguage} from '../public/media-editorial-i18n.mjs';

const all=mediaEntries();
assert(all.length>=1039);
const items=[
 ["149660","Q1677822","Skeleton","Jacqueline Pfeifer","jacqueline-pfeifer-spiel-satz","https://www.podbean.com/player-v2/?from=embed&i=22kb8-1a31b06-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300","Jacqueline Pfeifer om skeleton och uppladdningen inför vinter-OS 2026","Jacqueline Pfeifer on skeleton and preparing for the 2026 Winter Olympics"]
];
const certs=[
 ['2018-winter-skeleton','9fff692afb068cad01727d220ad19699ec3a75a1','136344','Jacqueline Lölling',[["Skeleton Skeleton, Women",2,'Silver','OK']]],
 ['2022-winter-skeleton','d95b2b789447411b3eb02e9075736533253e1305','136344','Jacqueline Loelling',[["Skeleton Skeleton, Women",8,'','OK']]],
 ['2026-winter-skeleton','95f550ec0c200b03aadd9a1a265556641db42d20','149660','Jacqueline Pfeifer',[["Skeleton Skeleton, Women",3,'Bronze','OK'],["Skeleton Team, Mixed",3,'Bronze','OK']]],
];
for(const [file,sha,id,name,expected] of certs){
 const b=readFileSync(new URL('../public/results/'+file+'-v1.json',import.meta.url));
 const gitHash=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(gitHash,sha,file);
 const data=JSON.parse(b);
 const rows=data.events.flatMap(e=>e.rows.filter(r=>r.id===id).map(r=>[e.event,r.rank,r.medal,r.name,r.noc,r.status]));
 assert.deepEqual(rows,expected.map(([event,rank,medal,status])=>[event,rank,medal,name,'GER',status]),file);
}
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 for(const [id,qid,sport,query,slug,embed,sv,en] of items){
  const matches=filterMedia(all,{kind:'podcast',sport,athlete:id,query});
  assert.equal(matches.length,1);const item=matches[0];
  assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);
  assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
  assert.equal(filterMedia(all,{kind:'podcast',sport:'Curling',athlete:id}).length,0);
  assert.equal(mediaTitle(item),lang==='sv'?sv:en);assert.equal(mediaLanguage(item.language),lang==='sv'?'Tyska':'German');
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
console.log('PASS Jacqueline Pfeifer publisher media, 4 exact immutable certified results, identity and actual Media mount/search/lazy iframe/close, both locales');
