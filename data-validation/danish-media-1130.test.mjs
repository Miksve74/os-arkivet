import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mediaEntries,filterMedia,mountMedia} from '../public/media-page.mjs';
import {setLocale} from '../public/i18n.mjs';
import {mediaTitle,mediaLanguage} from '../public/media-editorial-i18n.mjs';

const all=mediaEntries();
assert(all.length>=1037);
const items=[
 ['143083','Q922529','Cycling','Lasse Norman Leth','lasse-norman-leth-forhjulslir','https://html5-player.libsyn.com/embed/episode/id/12226235/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/','Lasse Norman Leth om bancyklingen och satsningen mot Tokyo 2020','Lasse Norman Leth on track cycling and his preparations for Tokyo 2020'],
 ['151558','Q1565607','Handball','Henrik Mollgaard','henrik-mollgaard-duften-af-harpiks','https://html5-player.libsyn.com/embed/episode/id/35834430/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1587887/render-playlist/no/custom-color/000000/','Henrik Møllgaard om karriären och två decennier i danska landslaget','Henrik Møllgaard on his career and two decades with the Danish national team']
];
const certs=[
 ['2012-summer-cycling','5a5b4bbffca0cc8298633fcb8d5bf4ea72dc688e','45769','Lasse Norman Hansen',[["Cycling Men's Omnium",1,'Gold'],["Cycling Men's Team Pursuit, 4,000 metres",5,'']]],
 ['2016-summer-cycling','3956e07e25643730e09c8ed40d74477d3b42f4aa','45769','Lasse Norman Hansen',[["Cycling Men's Omnium",3,'Bronze'],["Cycling Men's Team Pursuit, 4,000 metres",3,'Bronze']]],
 ['2020-summer-cycling','8eeec793cbf7ee267fae133a71af12c56b349174','143083','Lasse Hansen',[["Cycling Track Madison, Men",1,'Gold'],["Cycling Track Team Pursuit (4,000 metres), Men",2,'Silver']]],
 ['2016-summer-handball','fe942eea52459843d2f88f7f632f02650beef2f4','54379','Henrik Mllgaard Jensen',[["Handball Men's Handball",1,'Gold']]],
 ['2020-summer-handball','0686550ddad98cb817f8b595dd51092281316cfa','151558','Henrik Møllgaard Jensen',[["Handball Handball, Men",2,'Silver']]],
 ['2024-summer-handball','96c96820eb9cd307021fb622dd8d59c3b9b21334','151558','Henrik Møllgaard Jensen',[["Handball Handball, Men",1,'Gold']]],
];
for(const [file,sha,id,name,expected] of certs){
 const b=readFileSync(new URL('../public/results/'+file+'-v1.json',import.meta.url));
 const gitHash=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(gitHash,sha,file);
 const data=JSON.parse(b);
 const rows=data.events.flatMap(e=>e.rows.filter(r=>r.id===id).map(r=>[e.event,r.rank,r.medal,r.name,r.noc,r.status]));
 assert.deepEqual(rows,expected.map(r=>[...r,name,'DEN','OK']),file);
}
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
console.log('PASS Danish publisher media, 9 exact immutable certified results, identity and actual Media mount/search/lazy iframe/close, both locales');
