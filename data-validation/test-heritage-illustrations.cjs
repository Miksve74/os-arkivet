const assert=require('node:assert/strict');
const fs=require('node:fs');
class Node {
 constructor(tag, cls='', txt=''){this.tag=tag;this.className=cls;this.textContent=txt;this.children=[];this.parent=null;this.dataset={};this.events={};}
 append(...nodes){for(const node of nodes){node.remove();this.children.push(node);node.parent=this;}}
 prepend(...nodes){for(const node of [...nodes].reverse()){node.remove();this.children.unshift(node);node.parent=this;}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}
 matches(s){return s.startsWith('.')?this.className.split(' ').includes(s.slice(1)):this.tag===s}
 querySelector(s){let direct=s.startsWith(':scope > ');let v=direct?s.slice(9):s;for(const child of this.children){if(child.matches(v))return child;if(!direct){let n=child.querySelector(v);if(n)return n;}}return null;}
 get childNodes(){return this.children;}
 querySelectorAll(selectors){const out=[];for(const selector of selectors.split(',')){const s=selector.trim(),direct=s.startsWith(':scope > '),v=direct?s.slice(9):s;for(const child of this.children){if(child.matches(v)&&!out.includes(child))out.push(child);if(!direct)for(const hit of child.querySelectorAll(v))if(!out.includes(hit))out.push(hit);}}return out;}
 addEventListener(name, fn){this.events[name]=fn;}
}
const path=require('node:path');
const publicDir=path.join(__dirname,'../public');
const source=fs.readFileSync(path.join(publicDir,'heritage-layout.js'),'utf8');
const inventory=JSON.parse(source.match(/const illustrations=(\{[\s\S]*?\n\});/)[1]);
const html=fs.readFileSync(path.join(publicDir,'udda-os-grenar.html'),'utf8');
const items=[...html.matchAll(/<article\b([^>]*)>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>[\s\S]*?<\/article>/g)].map(([,attrs,title])=>[title.trim(),attrs.match(/data-photo="([^"]+)"/)?.[1]]);
assert.equal(items.length,173);
assert.equal(Object.keys(inventory).length,173);
assert.equal(new Set(items.map(([title])=>title)).size,173);
const titles=new Set(items.map(([title])=>title));
const files=new Set();
const hashes=new Set();
for(const [title,art] of Object.entries(inventory)){
 assert(titles.has(title),'Unknown title '+title);
 assert(/^[a-z0-9-]+\.webp$/.test(art.file),'Invalid file '+art.file);
 assert(!files.has(art.file),'Duplicate illustration '+art.file); files.add(art.file);
 assert(art.alt?.trim(),'Missing alt text '+title);
 if(art.width!==undefined || art.height!==undefined){ assert.equal(art.width,1200); assert.equal(art.height,800); }
 const data=fs.readFileSync(path.join(publicDir,'heritage-illustrations',art.file));
 assert(data.length>10000,'Invalid image length '+art.file);
 assert.equal(data.toString('ascii',0,4),'RIFF');
 assert.equal(data.toString('ascii',8,12),'WEBP');
 const digest=require('node:crypto').createHash('sha256').update(data).digest('hex');
 assert(!hashes.has(digest),'Duplicate image contents '+art.file); hashes.add(digest);
}
const original=new Map();
const articles=items.map(([title,photo])=>{
 const article=new Node('article'),fig=new Node('figure'),copy=new Node('div','copy');
 article.dataset.photo=photo;
 copy.append(new Node('div','meta'),new Node('p','sport-tag'),new Node('h2','',title),new Node('button','history-save'),new Node('p','years'),new Node('p','quality-mark'),new Node('p','audit-mark'));
 fig.append(new Node('figcaption','','Original source caption'));original.set(title,fig);article.append(fig,copy);return article;
});
global.document={createElement:t=>new Node(t),getElementById:()=>null,querySelectorAll:()=>articles,documentElement:{classList:{add(){}}}};
eval(source);
let added=0;
for(const [title,photo] of items){
 const article=articles.find(a=>a.querySelector('h2').textContent===title);
 const media=article.querySelector('.heritage-media');
 assert(media);
 const fig=media.querySelector('.heritage-illustration');
 if(!Object.hasOwn(inventory,title)){assert(!fig);assert.equal(media.children[0],original.get(title));continue;}
 added++;
 assert(fig);
 assert.equal(media.children[0],fig);
 assert.equal(fig.querySelector('figcaption').textContent,'AI-genererad historisk illustration · inte ett arkivfoto.');
 assert.equal(media.querySelector('.heritage-original-art'),null);
 if(photo==='pending'){
  assert.equal(media.children.length,1);
  assert.equal(original.get(title).parent,null);
  assert.equal(media.querySelector('.heritage-archive'),null);
  fig.querySelector('img').events.error();
  assert.equal(media.querySelector('figure'),null);
  assert.match(media.children[0].textContent,/Illustrationen kunde inte hämtas/);
 }else{
  const archive=media.querySelector('.heritage-archive');
  assert(archive);
  assert.equal(archive.querySelector('figure'),original.get(title));
  assert.equal(archive.querySelector('figcaption').textContent,'Original source caption');
  fig.querySelector('img').events.error();
  assert.equal(media.children[0],archive);
 }
}
assert.equal(added,Object.keys(inventory).length);
console.log('Verified '+added+' unique mapped WebP illustrations, preserved archive material, removed obsolete placeholders and safe error handling.');
