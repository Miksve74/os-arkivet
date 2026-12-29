// Source-only locale regression: no live network or model calls.
import assert from 'node:assert/strict';
import {getLocale,setLocale} from '../public/i18n.mjs';
import {mount} from '../public/athlete-profile.js';
import {topProfiles} from '../public/top-profiles.mjs';
import {editorialBrief,englishEditorialBriefs,sourceLabel,birthSourceText} from '../public/profile-editorial-i18n.mjs';
import {mediaTitle,mediaDescription,mediaLanguage,mediaDuration,englishDocumentaries} from '../public/media-editorial-i18n.mjs';
import {listEditionFilms} from '../public/edition-films.mjs';
import {languageLabel} from '../public/biography-languages.mjs';
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.isConnected=true;this.classList={contains:()=>false,add(){},remove(){}};this.attrs=new Map();this.dataset={};this.ownText='';this.listeners={};}
 set textContent(v){this.ownText=String(v);this.children=[];}get textContent(){return this.ownText+this.children.map(n=>n.textContent).join('');}
 append(...n){this.children.push(...n);}prepend(...n){this.children.unshift(...n);}replaceChildren(...n){this.children=n;this.ownText='';}before(){} querySelector(){return null;}closest(){return null;}focus(){}
 addEventListener(type,fn){this.listeners[type]=fn;}setAttribute(k,v){this.attrs.set(k,v);}getAttribute(k){return this.attrs.get(k);}removeAttribute(k){this.attrs.delete(k);}
}
function root(){const r=new El(),nodes={};for(const k of ['dates','image','placeholder','body','details','credits'])nodes[k]=new El(k);nodes.details.open=true;r.querySelector=s=>nodes[s.slice(10,-1)];return{r,nodes};}
globalThis.document={createElement:tag=>new El(tag),createTextNode:text=>({textContent:text}),getElementById:()=>null,head:new El()};
const brief=['Testpersonen deltog i en internationell tävling under flera år.'];
const fixture=(id,qid,wiki)=>{topProfiles[id]={name:'Synthetic Test Athlete',sport:'Boxing',nocs:['USA'],birth:{iso:'1900-02-01',precision:11},qid,verifiedName:true,deferPortrait:true,photo:null,wiki,curated:{title:'Synthetic Test Athlete',story:{verified:true,heading:'Källgranskad kortbiografi',paragraphs:brief,sources:[{label:'Oberoende idrottskälla',url:'https://example.org/source'}]}}};return{id,noc:'USA',sport:'Boxing',name:'Synthetic Test Athlete'};};
const paragraphs={sv:'Den här påhittade testidrottaren tävlade på internationell nivå under många år. Testtexten verifierar att fakta visas i rätt språk även när den kurerade berättelsen saknas.',en:'This fictional test athlete competed internationally for many years. This synthetic article confirms that the biography loads after opening the profile details without displaying an unrelated athlete.'};
let qid,mode='both',requests=[];
globalThis.fetch=async input=>{
 const url=String(input);requests.push(url);
 if(url.includes('biographies/index.json'))return new Response(JSON.stringify({ids:[]}));
 if(url.includes('.wikipedia.org/w/api.php')){
  const lang=new URL(url).hostname.split('.')[0];
  if(mode==='blocked')return new Response('',{status:429});
  if(mode==='sv'&&lang==='en')return new Response(JSON.stringify({query:{pages:[{missing:true}]}}));
  return new Response(JSON.stringify({query:{pages:[{title:'Synthetic Test Athlete',pageprops:{wikibase_item:mode==='wrong'?'Q123':qid},extract:paragraphs[lang],lastrevid:lang==='en'?222:111,fullurl:'https://'+lang+'.wikipedia.org/wiki/Synthetic_Test_Athlete'}],rightsinfo:{text:'Creative Commons Attribution-ShareAlike 4.0',url:'https://creativecommons.org/licenses/by-sa/4.0/'}}}));
 }
 return new Response('',{status:404});
};
globalThis.Translator={availability(){if(getLocale()==='en')throw Error('English UI must not trigger Swedish translation');return Promise.resolve('unavailable');}};
const settle=async()=>{for(let i=0;i<30;i++)await new Promise(r=>setTimeout(r,5));};
const titles=[{lang:'sv',title:'Synthetic Test Athlete'},{lang:'en',title:'Synthetic Test Athlete'}];
for(const [locale,expected,q] of [['sv','Den här påhittade','Q9900001'],['en','This fictional','Q9900002']]){
 setLocale(locale,{reload:false});qid=q;requests=[];const record=fixture('synthetic-'+locale,q,titles),{r,nodes}=root();mount(r,{name:record.name,records:[record]});await settle();
 assert(nodes.body.textContent.includes(expected));assert(nodes.body.textContent.includes(locale==='en'?'Source and text licence':'Källa och textlicens'));assert(nodes.body.textContent.includes(locale==='en'?'222':'111'));assert(nodes.dates.textContent.startsWith(locale==='en'?'Born':'Född'));assert.equal(requests.filter(x=>x.includes('.wikipedia.org/w/api.php')).length,2);assert(requests.filter(x=>x.includes('.wikipedia.org/w/api.php'))[0].includes('https://'+locale+'.wikipedia.org'));
}
setLocale('en',{reload:false});mode='sv';qid='Q9900003';requests=[];let record=fixture('synthetic-sv-only',qid,titles),mounted=root();mount(mounted.r,{name:record.name,records:[record]});await settle();assert(mounted.nodes.body.textContent.includes('English article not available'));assert(mounted.nodes.body.textContent.includes(paragraphs.sv));assert(mounted.nodes.body.textContent.includes('111'));
mode='wrong';qid='Q9900004';record=fixture('synthetic-wrong',qid,titles);mounted=root();mount(mounted.r,{name:record.name,records:[record]});await settle();assert(mounted.nodes.body.textContent.includes('Source-verified short biography'));assert(mounted.nodes.body.textContent.includes('Swedish editorial text'));assert(!mounted.nodes.body.textContent.includes(paragraphs.en));
mode='blocked';qid='Q9900005';requests=[];record=fixture('synthetic-blocked',qid,titles);mounted=root();mount(mounted.r,{name:record.name,records:[record]});await settle();assert(mounted.nodes.body.textContent.includes('Swedish editorial text'));assert.equal(requests.filter(x=>x.includes('.wikipedia.org/w/api.php')).length,1);assert(!requests.some(x=>x.includes('/api/biographies/')));qid='Q9900006';requests=[];record=fixture('synthetic-after-block',qid,titles);mounted=root();mount(mounted.r,{name:record.name,records:[record]});await settle();assert.equal(requests.filter(x=>x.includes('.wikipedia.org/w/api.php')).length,0);
for(const [qid,e] of Object.entries(englishEditorialBriefs)){assert.deepEqual(editorialBrief(qid,e.sv,'sv').paragraphs,e.sv);assert.deepEqual(editorialBrief(qid,e.sv,'en').paragraphs,e.en);assert.equal(editorialBrief(qid,[...e.sv,'edited'],'en').language,'sv');}
for(const film of listEditionFilms()){assert(englishDocumentaries[film.id]);assert.equal(mediaTitle(film),englishDocumentaries[film.id].en[0]);assert.equal(mediaDescription(film),englishDocumentaries[film.id].en[1]);assert.equal(mediaTitle({...film,title:'changed'}),'changed');}
assert.equal(listEditionFilms().length,Object.keys(englishDocumentaries).length);assert.equal(mediaLanguage('Svenska'),'Swedish');assert.equal(mediaDuration('1 tim 12 min'),'1 hr 12 min');assert.equal(sourceLabel('Oberoende idrottskälla'),'Independent sporting source');assert.equal(birthSourceText('Tillförlitligt födelsedatum saknas.'),'No reliable date of birth is available.');assert.equal(languageLabel('no','en'),'Norwegian');
setLocale('sv',{reload:false});for(const film of listEditionFilms()){assert.equal(mediaTitle(film),film.title);assert.equal(mediaDescription(film),film.description);}assert.equal(mediaDuration('1 tim 12 min'),'1 tim 12 min');assert.equal(languageLabel('no'),'norska');
console.log('Profile localisation PASS: exact SV and EN article selection, identity and revision, missing EN, invalid source, 429 backoff, editorial source scripts, all documentaries and unchanged SV content');
