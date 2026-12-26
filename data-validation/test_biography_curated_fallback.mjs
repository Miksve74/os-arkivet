// Actual profile mount with mocked upstream; never a public API call.
import assert from 'node:assert/strict';
import {mount,verifiedBrief,homePortrait} from '../public/athlete-profile.js';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.isConnected=true;this.classList={contains:()=>false,add(){},remove(){}};this.attrs=new Map();this.dataset={};this.ownText='';this.listeners={};}
 set textContent(v){this.ownText=String(v);this.children=[];}get textContent(){return this.ownText+this.children.map(n=>n.textContent).join('');}
 append(...n){this.children.push(...n);}prepend(...n){this.children.unshift(...n);}replaceChildren(...n){this.children=n;this.ownText='';}before(){} querySelector(){return null;}closest(){return null;}
 addEventListener(type,fn){this.listeners[type]=fn;}setAttribute(k,v){this.attrs.set(k,v);}getAttribute(k){return this.attrs.get(k);}removeAttribute(k){this.attrs.delete(k);}
}
function makeRoot(){const root=new El();root.classList.contains=n=>n==='os-athlete-intro';const nodes={};for(const key of ['dates','image','placeholder','body','details','credits'])nodes[key]=new El(key);nodes.details.open=true;root.querySelector=selector=>nodes[selector.slice(10,-1)];return {root,nodes};}
const oldDocument=globalThis.document,oldFetch=globalThis.fetch; const requests=[];let mode='unavailable',currentQid='';
globalThis.document={createElement:tag=>new El(tag),createTextNode:text=>({textContent:text}),getElementById:()=>null,head:new El()};
const example={sv:'Den här påhittade testidrottaren tävlade på internationell nivå under många år. Testtexten verifierar att fakta visas i rätt språk även när den kurerade berättelsen saknas.',en:'This fictional test athlete competed internationally for many years. This synthetic article confirms that the biography loads after opening the profile details without displaying an unrelated athlete.'};
const payload=qid=>({qid,complete:true,candidates:['sv','en'].map((lang,i)=>({lang,title:'Testidrottare',text:example[lang],revision:i+100,url:`https://${lang}.wikipedia.org/wiki/Testidrottare`,license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'}))});
globalThis.fetch=async input=>{
 const url=String(input);requests.push(url);
 if(url.includes('/api/biographies/')){
  if(mode==='error')throw new Error('test network outage');
  return new Response(JSON.stringify(mode==='full'?payload(currentQid):{qid:currentQid,complete:false,candidates:[]}));
 }
 return new Response(JSON.stringify({ids:[],search:[]}));
};
const settle=async()=>{for(let turn=0;turn<40;turn++)await new Promise(r=>setTimeout(r,5));};
const profile=(id,noc,name)=>({id,noc,sport:'Baseball',name});
const localId='local-test-12345';
try{
 const cases=[profile('108056','CUB','Antonio Scull'),profile('133203','USA','Ernie Young'),profile('45427','KOR','Han Ki-joo')];
 for(const c of cases){const p=verifiedTopProfile([c]);assert(p);assert(verifiedBrief(p));assert.equal(verifiedTopProfile([{...c,noc:'XXX'}]),null);assert.equal(verifiedTopProfile([{...c,sport:'Hockey'}]),null);}
 const cycling89=[["134980", "NED", "Leontien van Moorsel", "Van Moorsel tillhörde världsel"], ["143083", "DEN", "Lasse Norman Leth", "Leth, tidigare Norman Hansen, "], ["70806", "ESP", "Joan Llaneras", "Llaneras blev specialist på po"], ["8729", "FRA", "Grégory Baugé", "Baugé utvecklades i US Créteil"], ["7303", "FRA", "Félicia Ballanger", "Ballanger dominerade damernas "], ["55619", "GBR", "Ben Jones", "Jones började sin cykelkarriär"], ["127534", "NED", "Marianne Vos", "Vos vann senior-VM på både lan"], ["66603", "FRA", "Guy Lapébie", "Lapébie blev efter Berlinspele"], ["74142", "SWE", "Ragnar Malm", "Malm blev känd som Cykelprofes"], ["35708", "FRA", "Léon Flameng", "Flameng studerade vid en frans"]];
 for(const [id,noc,name,excerpt] of cycling89){const rec={id,noc,sport:'Cycling',name};const p=verifiedTopProfile([rec]);assert(p,id);assert(verifiedBrief(p),id);assert.equal(verifiedTopProfile([{...rec,noc:'XXX'}]),null);assert.equal(verifiedTopProfile([{...rec,sport:'Hockey'}]),null);currentQid=p.qid;let mounted=makeRoot();mount(mounted.root,{name,records:[rec]});assert(mounted.nodes.body.textContent.includes(excerpt),id);await settle();assert(mounted.nodes.body.textContent.includes(excerpt),id);assert(mounted.nodes.body.textContent.includes('Källor till kortbiografin'),id);assert.equal(await homePortrait({name,records:[rec]}),null);}
 requests.length=0;
 const first=cases[0];currentQid=verifiedTopProfile([first]).qid;
 let root=makeRoot();const nodes=root.nodes;
 mount(root.root,{name:first.name,records:[first]});
 assert.match(nodes.body.textContent,/Källgranskad kortbiografi/);assert.match(nodes.body.textContent,/Industriales/);assert.match(nodes.body.textContent,/Källor till kortbiografin/);
 await settle();
 assert.match(nodes.body.textContent,/Industriales/);assert(!nodes.body.textContent.includes('Ingen ytterligare verifierad biografi tillgänglig'));
 assert.equal(requests.filter(u=>u.includes('/api/biographies/'+currentQid)).length,1);assert(!requests.some(u=>u.includes('wikidata.org/w/api.php')||u.includes('wikipedia.org/w/api.php')||u.includes('commons.wikimedia.org')));
 const before=requests.length;nodes.details.listeners.toggle();await settle();assert.equal(requests.length,before,'reopening must not reissue failed remote request');
 mode='full';const second=cases[1];currentQid=verifiedTopProfile([second]).qid;root=makeRoot();mount(root.root,{name:second.name,records:[second]});assert.match(root.nodes.body.textContent,/Oakland Athletics/);await settle();assert.match(root.nodes.body.textContent,/Den här påhittade testidrottaren/);assert(!root.nodes.body.textContent.includes('Oakland Athletics'),'avoid repeat brief when full verified article available');
 mode='error';const third=cases[2];currentQid=verifiedTopProfile([third]).qid;root=makeRoot();mount(root.root,{name:third.name,records:[third]});await settle();assert.match(root.nodes.body.textContent,/KIA Tigers/);assert.match(root.nodes.body.textContent,/Källgranskad kortbiografi/);assert.equal(requests.filter(u=>u.includes('/api/biographies/'+currentQid)).length,1);
 topProfiles[localId]={name:'Lokal testidrottare',sport:'Baseball',nocs:['USA'],qid:null,birth:null,photo:null,deferPortrait:true,curated:{title:'Lokal testidrottare',source:'https://example.org/verified',story:{verified:true,paragraphs:['Testpersonen spelade för ett påhittat lag i en internationell tävling.'],sources:[{label:'Testkälla',url:'https://example.org/verified'}]}}};
 const local=profile(localId,'USA','Lokal testidrottare'),count=requests.length;root=makeRoot();mount(root.root,{name:local.name,records:[local]});await settle();assert.match(root.nodes.body.textContent,/påhittat lag/);assert.equal(await homePortrait({name:local.name,records:[local]}),null);assert.equal(requests.length,count);
 assert.equal(verifiedTopProfile([{...local,sport:'Basketball'}]),null);
 assert(!verifiedBrief({curated:{story:{verified:true,paragraphs:['Detta är en testberättelse av tillräcklig längd.'],sources:[{label:'X',url:'javascript:bad'}]}}}));
 console.log('ORIGINAL VERIFIED BIOGRAPHY FALLBACK PASS: immediate sourced brief, outage/incomplete, full article replaces brief, no direct retries, no remote for local-only identity');
} finally {delete topProfiles[localId];globalThis.document=oldDocument;globalThis.fetch=oldFetch;}
