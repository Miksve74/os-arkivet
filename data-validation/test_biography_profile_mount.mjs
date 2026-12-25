// Actual profile mount regression with a minimal DOM and identity-safe mocked
// shared response. Details used to throw before fetch on a curated profile
// without a story. Nothing is copied from a real Wikipedia article in this test.
import assert from 'node:assert/strict';
import { mount } from '../public/athlete-profile.js';
import { verifiedTopProfile } from '../public/top-profiles.mjs';
const expected=[['135270','CHN','Q198011','1981-05-18'],['106302','CUB','Q314170','1967-09-22'],['91282','HUN','Q296473','1926-03-25'],['115114','CUB','Q508514','1952-03-29']];
for(const [id,noc,qid,dob] of expected){
 const info=verifiedTopProfile([{id,noc,sport:'Boxing'}]);
 assert.equal(info?.qid,qid); assert.equal(info.birth.iso,dob); assert.ok(info.wiki.some(x=>x.lang==='sv'));assert.ok(info.wiki.some(x=>x.lang==='en'));
 assert.equal(verifiedTopProfile([{id,noc,sport:'Wrestling'}]),null);
 assert.equal(verifiedTopProfile([{id,noc:'USA',sport:'Boxing'}]),null);
}
assert.equal(verifiedTopProfile([{id:'91283',noc:'HUN',sport:'Wrestling'}]),null);
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.isConnected=true;this.classList={contains:()=>false,add(){},remove(){}};this.attrs=new Map();this.dataset={};this.ownText='';this.listeners={};}
 set textContent(v){this.ownText=String(v);this.children=[];}get textContent(){return this.ownText+this.children.map(n=>n.textContent).join('');}
 append(...n){this.children.push(...n);}prepend(...n){this.children.unshift(...n);}replaceChildren(...n){this.children=n;this.ownText='';}before(){} querySelector(){return null;}closest(){return null;}
 addEventListener(type,fn){this.listeners[type]=fn;}setAttribute(k,v){this.attrs.set(k,v);}getAttribute(k){return this.attrs.get(k);}removeAttribute(k){this.attrs.delete(k);}
}
const oldDocument=globalThis.document,oldFetch=globalThis.fetch; const requests=[];let currentQid;
const head=new El();globalThis.document={createElement:tag=>new El(tag),createTextNode:text=>({textContent:text}),getElementById:()=>null,head};
const example={sv:'Den här påhittade testidrottaren tävlade på internationell nivå under många år. Testtexten verifierar att fakta visas i rätt språk även när den kurerade berättelsen saknas.',en:'This fictional test athlete competed internationally for many years. This synthetic article confirms that the biography loads after opening the profile details without displaying an unrelated athlete.'};
const payload=qid=>({qid,complete:true,candidates:['sv','en'].map((lang,i)=>({lang,title:'Testidrottare',text:example[lang],revision:i+100,url:`https://${lang}.wikipedia.org/wiki/Testidrottare`,license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'}))});
globalThis.fetch=async input=>{const url=String(input); requests.push(url); if(url.includes('/api/biographies/'))return new Response(JSON.stringify(payload(currentQid)));return new Response(JSON.stringify({ids:[],search:[]}));};
function makeRoot(){const root=new El();root.classList.contains=n=>n==='os-athlete-intro';const nodes={};for(const key of ['dates','image','placeholder','body','details','credits'])nodes[key]=new El(key);nodes.details.open=true;root.querySelector=selector=>nodes[selector.slice(10,-1)];return {root,nodes};}
try{
 for(const c of [{id:'138724',noc:'SWE',sport:'Athletics',name:'Simon Pettersson',qid:'Q34998110'},{id:'135270',noc:'CHN',sport:'Boxing',name:'Zou Shiming',qid:'Q198011'}]){
  const {root,nodes}=makeRoot();currentQid=c.qid;mount(root,{name:c.name,records:[c]});
  for(let turn=0;turn<20&&!nodes.body.textContent.includes(example.sv);turn++)await new Promise(r=>setTimeout(r,5));
  assert.ok(requests.some(x=>x.endsWith('/api/biographies/'+c.qid)),`No shared request for ${c.qid}`);
  assert.match(nodes.body.textContent,/Den här påhittade testidrottaren/);assert.match(nodes.body.textContent,/Svenska/);assert.match(nodes.body.textContent,/English/);
 }
 console.log('Verified boxing ID scope and profile mounts: missing curated story does not block bilingual biography fetch');
} finally {globalThis.document=oldDocument;globalThis.fetch=oldFetch;}
