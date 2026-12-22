const assert=require('node:assert/strict');
const fs=require('node:fs');
class Node {
 constructor(tag, cls='', txt=''){this.tag=tag;this.className=cls;this.textContent=txt;this.children=[];this.parent=null;this.dataset={};this.events={};}
 append(...nodes){for(const node of nodes){node.remove();this.children.push(node);node.parent=this;}}
 prepend(...nodes){for(const node of [...nodes].reverse()){node.remove();this.children.unshift(node);node.parent=this;}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}
 matches(s){return s.startsWith('.')?this.className.split(' ').includes(s.slice(1)):this.tag===s}
 querySelector(s){let direct=s.startsWith(':scope > ');let v=direct?s.slice(9):s;for(const child of this.children){if(child.matches(v))return child;if(!direct){let n=child.querySelector(v);if(n)return n;}}return null;}
 addEventListener(name, fn){this.events[name]=fn;}
}
const items=[['Amerikansk fotboll – Los Angeles 1932','pending'],['Roque','checked'],['Repklättring','checked'],['Militärpatrull','checked'],['Skidbalett','pending'],["Dragkamp",'checked'],["Krocket",'checked'],["Längddykning",'checked'],["Polo",'checked'],["Hindersimning",'checked'],['Racquets (rackets)','checked']];
const original=new Map();
const articles=items.map(([title,photo])=>{
 const article=new Node('article'),fig=new Node('figure'),copy=new Node('div','copy');
 article.dataset.photo=photo;
 copy.append(new Node('div','meta'),new Node('p','sport-tag'),new Node('h2','',title),new Node('button','history-save'),new Node('p','years'),new Node('p','quality-mark'),new Node('p','audit-mark'));
 fig.append(new Node('figcaption','','Original source caption'));original.set(title,fig);article.append(fig,copy);return article;
});
global.document={createElement:t=>new Node(t),getElementById:()=>null,querySelectorAll:()=>articles,documentElement:{classList:{add(){}}}};
eval(fs.readFileSync(require('node:path').join(__dirname,'../public/heritage-layout.js'),'utf8'));
let added=0;
for(const [title,photo] of items){
 const article=articles.find(a=>a.querySelector('h2').textContent===title);
 const media=article.querySelector('.heritage-media');
 assert(media);
 const fig=media.querySelector('.heritage-illustration');
 if(title==='Racquets (rackets)'){assert(!fig);assert.equal(media.children[0],original.get(title));continue;}
 added++;
 assert(fig);
 assert.equal(media.children[0],fig);
 assert.equal(fig.querySelector('figcaption').textContent,'AI-genererad historisk illustration · inte ett arkivfoto.');
 const archive=media.querySelector(photo==='pending'?'.heritage-original-art':'.heritage-archive');
 assert(archive);
 assert.equal(archive.querySelector('figure'),original.get(title));
 assert.equal(archive.querySelector('figcaption').textContent,'Original source caption');
 if(photo==='pending'){
  fig.querySelector('img').events.error();
  assert.equal(media.children[0],original.get(title));
 }
}
assert.equal(added,10);
console.log('Verified ten illustrated articles, separate source material and missing-image fallback; unaffected control article.');
