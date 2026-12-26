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
// Reviewed alternate transliterations: Olympedia 105236 + London 2012 ICF result book;
// Olympedia 35779 + Athens 2004 official rowing result book + World Rowing athlete 5540.
const reviewedBelarus=[{id:'94189',sport:'Canoeing',nocs:['BLR'],qid:'Q2453463',dob:'1980-12-25',name:'Raman Piatrushenka',alias:'Roman Ivanovich Petrushenko'},{id:'59342',sport:'Rowing',nocs:['EUN','BLR'],qid:'Q58494',dob:'1972-06-02',name:'Ekaterina Karsten',alias:'Yekaterina Anatolyevna Khodotovich-Karsten'}];
for(const c of reviewedBelarus){for(const noc of c.nocs){const info=verifiedTopProfile([{id:c.id,noc,sport:c.sport}]);assert.equal(info.qid,c.qid);assert.equal(info.name,c.name);assert.equal(info.birth.iso,c.dob);assert(info.aliases.includes(c.alias));assert(info.wiki.some(w=>w.lang==='sv')&&info.wiki.some(w=>w.lang==='en'));assert(info.photo.short.startsWith('CC BY-SA'));}assert.equal(verifiedTopProfile([{id:c.id,noc:'USA',sport:c.sport}]),null);assert.equal(verifiedTopProfile([{id:c.id,noc:c.nocs[0],sport:'Boxing'}]),null);}


const batch63=[['26469','BEL','Fencing','Q2602555','1885-01-05'],['17335','YUG','Football','Q207180','1923-11-24'],['50079','HUN','Canoeing','Q250348','1971-04-07'],['50103','HUN','Fencing','Q717916','1937-03-12'],['56884','SVK','Canoeing','Q83856','1972-01-19'],['63601','HUN','Wrestling','Q897374','1939-11-27'],['59551','YUG','Basketball','Q928526','1953-08-17'],['74156','SWE','Swimming','Q1440099','1900-11-29']];
for(const [id,noc,sport,qid,dob] of batch63){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:'XXX',sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:'Boxing'}]),null);}
const montigny=verifiedTopProfile([{id:'26469',noc:'BEL',sport:'Hockey'}]);assert.equal(montigny.qid,'Q2602555');assert.equal(montigny.photo.short,'Public domain');assert(montigny.curated.story.paragraphs[0].includes('arkitekt'));
assert.equal(verifiedTopProfile([{id:'26469',noc:'BEL',sport:'Skating'}]),null);
const batch65=[["63389","HUN","Boxing","Q225271","1970-08-17"],["79082","HUN","Canoeing","Q720463","1966-06-24"],["79086","HUN","Canoeing","Q5625669","1933-04-30"],["53738","TCH","Rowing","Q4938233","1937-09-07"],["72922","TCH","Wrestling","Q724449","1948-04-06"],["68275","FRA","Canoeing","Q956505","1982-06-18"],["41092","NOR","Handball","Q2153171","1970-07-07"],["149903","FIN","Ice Hockey","Q944069","1984-10-17"],["140959","USA","Volleyball","Q714700","1980-01-26"]];
for(const [id,noc,sport,qid,dob] of batch65){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:"XXX",sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:"Archery"}]),null);}
const batch66=[["72268","TCH","Rowing","Q6203749","1939-08-31"],["64524","TCH","Gymnastics","Q6319680","1945-01-09"],["76449","BEL","Equestrianism","Q1451120","1944-12-31"],["34022","FRG","Rowing","Q822490","1947-04-20"],["29115","GDR","Rowing","Q829372","1951-06-10"],["85255","HUN","Modern Pentathlon","Q1050463","1936-04-04"],["136860","GBR","Snowboarding","Q15711664","1991-07-21"],["141934","BER","Triathlon","Q5460287","1987-09-30"]];
for(const [id,noc,sport,qid,dob] of batch66){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:"XXX",sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:"Archery"}]),null);}
const batch67=[["98481","HUN","Canoeing","Q2855305","1953-11-21"],["98532","HUN","Canoeing","Q3558873","1961-05-13"],["125981","HUN","Canoeing","Q541551","1977-08-26"],["126832","HUN","Canoeing","Q384113","1980-02-22"],["114946","CZE","Canoeing","Q24621","1979-11-28"],["103141","NOR","Wrestling","Q1369478","1962-11-28"]];
for(const [id,noc,sport,qid,dob] of batch67){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:"XXX",sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:"Archery"}]),null);}
const batch68=[["117535","HUN","Wrestling","Q900460","1925-12-05"],["117627","HUN","Football","Q937696","1943-12-10"],["117327","HUN","Canoeing","Q3803926","1950-06-15"],["117486","HUN","Canoeing","Q516129","1939-12-10"],["139293","GBR","Athletics","Q28872872","1996-03-13"]];
for(const [id,noc,sport,qid,dob] of batch68){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:"XXX",sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:"Archery"}]),null);}
const batch69=[["133986","POL","Shooting","Q1715128","1929-03-11"],["117599","POL","Cycling","Q974870","1950-09-25"],["112830","POL","Canoeing","Q1094023","1974-01-10"],["96956","ROU","Canoeing","Q2262735","1977-10-25"],["97612","ROU","Wrestling","Q2000268","1956-05-02"],["122683","ROU","Canoeing","Q13580425","1942-11-18"],["122981","NOR","Athletics","Q243009","1972-01-18"]];
for(const [id,noc,sport,qid,dob] of batch69){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:"XXX",sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:"Archery"}]),null);}
const batch70=[["95173","ROU","Wrestling","Q587315","1933-06-14"],["115250","ROU","Handball","Q927093","1957-01-21"],["117771","ROU","Rowing","Q5240000","1967-04-12"],["113612","NOR","Handball","Q436083","1978-09-11"],["93640","SWE","Equestrianism","Q3366133","1910-08-21"],["139051","RSA","Athletics","Q21622773","1992-06-24"],["149728","GBR","Bobsleigh","Q16231547","1986-11-13"]];
for(const [id,noc,sport,qid,dob] of batch70){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:"XXX",sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:"Archery"}]),null);}
const batch71=[["95748","TCH","Rowing","Q6699555","1937-03-07"],["127006","TCH","Rowing","Q1650265","1955-07-26"],["102009","TCH","Canoeing","Q3510052","1964-12-13"],["110651","TCH","Canoeing","Q3510016","1959-01-27"],["37","NOR","Football","Q270197","1973-01-19"],["144950","GBR","Gymnastics","Q439139","1992-01-24"]];
for(const [id,noc,sport,qid,dob] of batch71){const info=verifiedTopProfile([{id,noc,sport}]);assert.equal(info.qid,qid);assert.equal(info.birth.iso,dob);assert(info.wiki.length);assert.equal(verifiedTopProfile([{id,noc:"XXX",sport}]),null);assert.equal(verifiedTopProfile([{id,noc,sport:"Archery"}]),null);}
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
 for(const c of [{id:'138724',noc:'SWE',sport:'Athletics',name:'Simon Pettersson',qid:'Q34998110'},{id:'135270',noc:'CHN',sport:'Boxing',name:'Zou Shiming',qid:'Q198011'},...reviewedBelarus.map(({nocs,...c})=>({...c,noc:nocs[0]}))]){
  const {root,nodes}=makeRoot();currentQid=c.qid;mount(root,{name:c.name,records:[c]});
  for(let turn=0;turn<20&&!nodes.body.textContent.includes(example.sv);turn++)await new Promise(r=>setTimeout(r,5));
  assert.ok(requests.some(x=>x.endsWith('/api/biographies/'+c.qid)),`No shared request for ${c.qid}`);
  assert.match(nodes.body.textContent,/Den här påhittade testidrottaren/);assert.match(nodes.body.textContent,/Svenska/);assert.match(nodes.body.textContent,/English/);
 }
 console.log('Verified boxing and Belarus ID scopes and profile mounts: missing curated story does not block bilingual biography fetch');
} finally {globalThis.document=oldDocument;globalThis.fetch=oldFetch;}
