import assert from 'node:assert/strict';
import {getLocale,setLocale} from '../public/i18n.mjs';
import {editorialBrief,loadEnglishEditorial} from '../public/profile-editorial-i18n.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
import {englishEditorialLeadById} from '../public/profile-editorial-en-leads.mjs';
import {englishEditorialReviewedStoriesById} from '../public/profile-editorial-en-stories.mjs';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {mount} from '../public/athlete-profile.js';
setLocale('sv',{reload:false});
assert.equal(await loadEnglishEditorial(),false,'Swedish must never load English sidecar');
for(const [id,p] of Object.entries(englishEditorialById)) assert.deepEqual(editorialBrief(p.qid,p.sv,'sv',id),{language:'sv',paragraphs:p.sv});
setLocale('en',{reload:false});
assert.equal(await loadEnglishEditorial(),true);
assert.equal(Object.keys(englishEditorialById).length,1168);
for(const [id,p] of Object.entries(englishEditorialById)){
 const source=topProfiles[id];assert(source,id);assert.deepEqual(source.curated.story.paragraphs,p.sv,id);assert.equal(source.qid||null,p.qid,id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'en',id),{language:'en',paragraphs:p.en},id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'en','not-the-same-id'),{language:'sv',paragraphs:p.sv},id);
 assert.equal(editorialBrief('Q0000000',p.sv,'en',id).language,'sv');
 assert.equal(editorialBrief(p.qid,[...p.sv,'edited'],'en',id).language,'sv');
 assert.equal(p.sv.length,p.en.length);
}
// Every authored profile introduction must resolve to reviewed English after loading.
const withLeads=Object.entries(topProfiles).filter(([,p])=>p.curated?.text);
assert.equal(withLeads.length,Object.keys(englishEditorialLeadById).length);
for(const [id,p] of withLeads){
 const entry=englishEditorialLeadById[id];
 assert(entry,id);assert.deepEqual(entry.sv,[p.curated.text],id);assert.equal(entry.qid,p.qid||null,id);
 assert.deepEqual(editorialBrief(p.qid,entry.sv,'en',id),{language:'en',paragraphs:entry.en},id);
 assert.deepEqual(editorialBrief(p.qid,entry.sv,'sv',id),{language:'sv',paragraphs:entry.sv},id);
 assert.equal(editorialBrief(p.qid,entry.sv,'en','not-the-same-id').language,'sv',id);
 assert.equal(editorialBrief('Q0000000',entry.sv,'en',id).language,'sv',id);
 assert.equal(editorialBrief(p.qid,[entry.sv[0]+'!'],'en',id).language,'sv',id);
}
assert(englishEditorialLeadById['94406'].en[0].includes('eight gold medals'));
// Coverage is complete for EVERY source-authored story, without changing its Swedish paragraph.
assert.equal(Object.keys(englishEditorialReviewedStoriesById).length,756);
for(const [id,p] of Object.entries(englishEditorialReviewedStoriesById)){
 const source=topProfiles[id];assert(source,id);assert.deepEqual(source.curated.story.paragraphs,p.sv,id);assert.equal(source.qid||null,p.qid,id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'en',id),{language:'en',paragraphs:p.en},id);
 assert.deepEqual(editorialBrief(p.qid,p.sv,'sv',id),{language:'sv',paragraphs:p.sv},id);
 assert.equal(editorialBrief(p.qid,[...p.sv,'edited'],'en',id).language,'sv',id);
 assert.equal(editorialBrief('Q0000000',p.sv,'en',id).language,'sv',id);
 assert.equal(p.sv.length,p.en.length,id);
}
let completeStories=0;
for(const [id,p] of Object.entries(topProfiles)){
 const story=p.curated?.story?.paragraphs;
 if(!story?.length)continue;
 assert.equal(editorialBrief(p.qid,story,'en',id).language,'en',id+' missing English biography');
 assert.deepEqual(editorialBrief(p.qid,story,'sv',id),{language:'sv',paragraphs:story},id);
 completeStories++;
}
assert(completeStories>=1441);
console.log('PASS all authored profile introductions and all '+completeStories+' existing editorial stories are translated, exact source and locale guards intact');
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.isConnected=true;this.classList={contains:()=>false,add(){},remove(){}};this.attrs=new Map();this.dataset={};this.ownText='';this.listeners={};}
 set textContent(v){this.ownText=String(v);this.children=[];}get textContent(){return this.ownText+this.children.map(n=>n.textContent).join('');}
 append(...n){this.children.push(...n);}prepend(...n){this.children.unshift(...n);}replaceChildren(...n){this.children=n;this.ownText='';}before(){} querySelector(){return null;}closest(){return null;}focus(){}
 addEventListener(type,fn){this.listeners[type]=fn;}setAttribute(k,v){this.attrs.set(k,v);}getAttribute(k){return this.attrs.get(k);}removeAttribute(k){this.attrs.delete(k);}
}
function root(){const r=new El(),nodes={};for(const k of ['dates','image','placeholder','body','details','credits'])nodes[k]=new El(k);nodes.details.open=true;r.querySelector=s=>nodes[s.slice(10,-1)];return{r,nodes};}
globalThis.document={createElement:tag=>new El(tag),createTextNode:text=>({textContent:text}),getElementById:()=>null,head:new El()};
const requests=[];globalThis.fetch=async input=>{requests.push(String(input));return new Response('',{status:404});};
for(const id of ['150','136632','137790','149103','1017','136452','86841','155908']){
 const p=topProfiles[id],r=root(),record={id,canonicalAthleteId:id,sport:p.sport,noc:p.nocs[0]};
 // Offline fixture mount uses real verified seed but denies all upstream access.
 // Suppress optional portrait fetch; existing source is not modified on disk.
 const saved=sourcePhoto(p);function sourcePhoto(p){return p.deferPortrait;}
 p.deferPortrait=true;try{mount(r.r,{name:p.name,records:[record]});await new Promise(r=>setTimeout(r,20));assert(r.nodes.body.textContent.includes(englishEditorialById[id].en[0]),id);assert(!r.nodes.body.textContent.includes('Swedish editorial text'),id);}finally{p.deferPortrait=saved;}
}
assert(!requests.some(x=>x.includes('Qnull')));
setLocale('sv',{reload:false});const p=topProfiles['150'],r=root();mount(r.r,{name:p.name,records:[{id:'150',sport:p.sport,noc:p.nocs[0]}]});assert(r.nodes.body.textContent.includes(englishEditorialById['150'].sv[0]));
console.log('PASS exact source-locked profile translations, null QID and wrong ID rejection, English-only lazy loading, real verified/legacy profile mounts, Swedish unchanged');

// Exact Nordic short-used names; multi-discipline Haug is one identity.
for(const [id,name,qid,dob,sports] of [["46625","Thorleif Haug","Q358213","1894-09-29",["Cross Country Skiing","Nordic Combined","Ski Jumping"]],["88902","Oskar Olsen","Q2889724","1897-10-17",["Speed Skating"]],["90003","Lasse Ottesen","Q669603","1974-04-08",["Ski Jumping"]],["52119","Tommy Ingebrigtsen","Q540119","1977-08-08",["Ski Jumping"]],["48528","Tom Hilde","Q381457","1987-09-22",["Ski Jumping"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS five Nordic identities including three sports for Thorleif Haug');

// Eight exact NOR profiles; Hedda Berntsen is one athlete in two disciplines.
for(const [id,name,qid,dob,sports] of [["16458","Hans-Petter Buraas","Q924531","1975-03-20",["Alpine Skiing"]],["10766","Hedda Berntsen","Q262950","1976-04-24",["Alpine Skiing","Freestyle Skiing"]],["43000","Kjersti Grini","Q443791","1971-09-07",["Handball"]],["51016","Mia Hundvin","Q453307","1977-03-07",["Handball"]],["78024","Linda Medalen","Q289097","1965-06-17",["Football"]],["87485","Katja Nyberg","Q237295","1979-08-24",["Handball"]],["9502","Fredrik Bekken","Q3438224","1975-03-11",["Rowing"]],["98931","Anita Rapp","Q1803747","1977-07-24",["Football"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS eight Norwegian identities including both Hedda Berntsen disciplines');

// Eight exact NOR female profiles; preserve used names and full aliases.
for(const [id,name,qid,dob,sports] of [["47701","Henriette Henriksen","Q2679722","1970-06-12",["Handball"]],["46636","Margunn Haugenes","Q1813382","1970-01-25",["Football"]],["43796","Ragnhild Gulbrandsen","Q461481","1977-02-22",["Football"]],["31533","Siri Eftedal","Q2679742","1966-05-22",["Handball"]],["24862","Mona Dahle","Q2679724","1970-08-24",["Handball"]],["104294","Tonje Sagstuen","Q1797872","1971-11-17",["Handball"]],["105417","Monica Sandve","Q2152522","1973-12-03",["Handball"]],["3760","Linda Andersen","Q6514942","1969-06-15",["Sailing"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS eight Norwegian female identities and exact used names');

// Nine exact NOR profiles; preserve used names and full aliases.
for(const [id,name,qid,dob,sports] of [["3692","Anne Nymark Andersen","Q1813814","1972-09-28",["Football"]],["3767","Nina Nymark Andersen","Q1813367","1972-09-28",["Football"]],["18295","Agnete Carlsen","Q1814110","1971-01-15",["Football"]],["116979","Tina Svensson","Q3291314","1966-11-16",["Football"]],["28509","Berit Digre","Q2854541","1967-04-03",["Handball"]],["79493","Kristin Midthun","Q2854895","1961-02-04",["Handball"]],["111282","Karin Singstad","Q2854786","1958-12-29",["Handball"]],["25718","Paul Davis","Q7150166","1958-02-10",["Sailing"]],["81426","Sigurd Monssen","Q3441117","1902-10-10",["Rowing"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS nine Norwegian identities and exact used names, distinct twin siblings');

// Six exact NOR profiles; preserve used names and full aliases.
for(const [id,name,qid,dob,sports] of [["21","Ragnhild Aamodt","Q270489","1980-09-09",["Handball"]],["106414","Johan Sætre","Q947876","1952-01-05",["Ski Jumping"]],["31570","Knut Torbjørn Eggen","Q2465104","1960-11-01",["Football"]],["35685","Svein Fjælberg","Q1786263","1959-01-12",["Football"]],["65436","Atle Kvålsvoll","Q733022","1962-04-10",["Cycling"]],["64221","André Krogsæter","Q3616471","1961-05-12",["Football"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS six Norwegian identities and exact used names, exact locale coverage');

for(const id of ['21','106414'])assert.deepEqual(topProfiles[id].wiki.map(w=>w.lang),['sv','en','no'],id);
for(const id of ['31570','35685','65436','64221'])assert.deepEqual(topProfiles[id].wiki.map(w=>w.lang),['en','no'],id);

// Five further exact NOR profiles; preserve multi-sport identity and used names.
for(const [id,name,qid,dob,sports] of [["11949","Inger Bjørnbakken","Q445950","1933-12-28",["Alpine Skiing"]],["44895","Erik Håker","Q1353980","1952-03-04",["Alpine Skiing"]],["131086","Bjørn Wirkola","Q540073","1943-08-04",["Ski Jumping","Nordic Combined"]],["115502","Åge Storhaug","Q8077122","1938-04-05",["Gymnastics"]],["56120","Inger Jørgensen","Q6032320","1930-10-30",["Alpine Skiing"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS five Norwegian identities and exact used names, multi-sport scope');

// User reports: exact bilingual article titles, and no twin conflation.
const userAlpine=[["73609","Phil Mahre","Q41601","1957-05-10","USA",["Phillip Ferdinand \"Phil\" Mahre","Phillip Ferdinand Mahre","Phillip Mahre"]],["73610","Steve Mahre","Q41616","1957-05-10","USA",["Steven Irving \"Steve\" Mahre","Steven Irving Mahre","Steven Mahre"]],["48722","Ernst Hinterseer","Q694596","1932-02-28","AUT",[]],["107286","Othmar Schneider","Q695766","1928-08-27","AUT",["Otmar Schneider"]],["131603","Frank Wörndl","Q68296","1959-06-28","FRG",["Frank-Christian Wrndl","Frank-Christian Wörndl","Frank Worndl","Frank Woerndl","Frank Wrndl"]]];

for(const [id,name,qid,dob,noc,aliases] of userAlpine){
 const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);assert.equal(p.sport,'Alpine Skiing',id);assert.deepEqual(p.nocs,[noc],id);assert.deepEqual(p.wiki,[{lang:'sv',title:name},{lang:'en',title:name}],id);assert.equal(verifiedTopProfile([{id,sport:'Alpine Skiing',noc}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:'Alpine Skiing',noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Tennis',noc}]),null,id);for(const alias of aliases)assert(p.aliases.includes(alias),id);
}
assert.notEqual(topProfiles['73609'].qid,topProfiles['73610'].qid);assert(!topProfiles['73610'].aliases.some(n=>/phil/i.test(n)));assert(!topProfiles['73609'].aliases.some(n=>/steve/i.test(n)));
console.log('PASS five user-reported alpine biographies and exact article identities, distinct Mahre twins');

// Nine further exact NOR profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["45152","Asbjørn Halvorsen","Q536531","1898-12-03",["Football"]],["113595","Odd Wang Sørensen","Q3880812","1922-12-22",["Football"]],["114013","Bjørn Spydevold","Q3640642","1918-09-08",["Football"]],["116932","Thorbjørn Svenssen","Q675361","1924-04-22",["Football"]],["74894","Kjetil Mårdalen","Q3103969","1925-01-12",["Nordic Combined"]],["10258","Pål Benum","Q7264627","1935-08-03",["Athletics"]],["11941","Per Bjørang","Q1772981","1948-01-31",["Speed Skating"]],["14728","Steinar Bråten","Q1149755","1962-09-17",["Ski Jumping"]],["8259","Jørgen Barth-Jørgensen","Q21713305","1932-02-15",["Weightlifting"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS nine Norwegian identities and exact used names');

// Ten further exact NOR football profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["36587","Gunhild Følstad","Q4578182","1981-11-03",["Football"]],["130331","Melissa Wiik","Q455949","1985-02-07",["Football"]],["115510","Lene Storløkken","Q455100","1981-06-20",["Football"]],["120098","Elise Thorsnes","Q433772","1988-08-14",["Football"]],["86868","Siri Nordby","Q4969951","1978-08-04",["Football"]],["47917","Isabell Herlovsen","Q26054","1988-06-23",["Football"]],["103140","Trine Rønning","Q20054654","1982-06-14",["Football"]],["21253","Marit Fiane Christensen","Q6514893","1980-12-11",["Football"]],["61617","Guro Knutsen","Q438100","1985-01-10",["Football"]],["83887","Lene Mykjåland","Q459053","1987-02-20",["Football"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS ten Norwegian football identities and exact used names');

// Ten further exact NOR Athens and Beijing profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["40658","Andreas Gjersøe","Q4755432","1976-08-06",["Canoeing"]],["86925","Jacob Norenberg","Q6119050","1979-06-08",["Canoeing"]],["847","Morten Adamsen","Q15621036","1981-09-10",["Rowing"]],["123233","Hans Olav Uldal","Q13635642","1982-12-16",["Athletics"]],["56639","Mads Kaggestad","Q938893","1977-02-22",["Cycling"]],["40656","Cathrine Gjerpen","Q11963293","1987-09-18",["Sailing"]],["43877","Christopher Gundersen","Q5112450","1983-10-16",["Sailing"]],["57869","Ruth Kasirye","Q455113","1982-06-10",["Weightlifting"]],["61885","Alexandra Koefoed","Q11957320","1978-03-25",["Sailing"]],["121167","Sturla Torkildsen","Q7629073","1981-07-18",["Fencing"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS ten Norwegian Athens and Beijing identities and exact used names');

// Ten further exact NOR Nagano/Turin/Sochi/Rio profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["1145","Maia Agerup","Q25434624","1995-06-22",["Sailing"]],["16172","Tiril Bue","Q25435135","1993-04-26",["Sailing"]],["81206","Maria Mollestad","Q26209319","1992-07-23",["Sailing"]],["92640","Isabelle Pedersen","Q1026444","1992-01-27",["Athletics"]],["115492","Signe Marie Store","Q24034664","1995-08-23",["Wrestling"]],["47886","Remi Hereide","Q7311770","1973-03-25",["Speed Skating"]],["103870","Brigt Rykkje","Q330750","1975-06-16",["Speed Skating"]],["31341","Stian Eckhoff","Q1349730","1979-09-03",["Biathlon"]],["32640","Hilde-Katrine Engeli","Q1966942","1988-08-04",["Snowboarding"]],["56203","Didrik Bastian Juell","Q1210647","1990-02-22",["Freestyle Skiing"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS ten Norwegian Nagano/Turin/Sochi/Rio identities and exact used names');

// Ten further exact NOR historical/cycling/athletics/hockey profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["88549","Harald Økern","Q1783076","1898-01-19",["Nordic Combined"]],["89908","Bernt Østerkløft","Q4894614","1906-04-06",["Nordic Combined"]],["89266","Kåre Opdal","Q6453618","1931-09-05",["Alpine Skiing"]],["36111","Oscar Fonbæk","Q7105979","1887-07-06",["Athletics"]],["126225","Bjørnar Vestøl","Q2181201","1974-05-28",["Cycling"]],["98948","Gabriel Rasch","Q266963","1976-04-08",["Cycling"]],["45860","Ketill Hanstveit","Q4584365","1973-11-02",["Athletics"]],["66842","Stine Larsen","Q435784","1975-11-05",["Athletics"]],["43220","Pål Grotnes","Q629198","1977-03-07",["Ice Hockey"]],["58084","Juha Kaunismäki","Q431597","1979-05-06",["Ice Hockey"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS ten Norwegian historical/cycling/athletics/hockey identities and exact used names');

// Ten further exact NOR Atlanta/Sydney profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["89900","Hilde Østbø","Q5761557","1974-09-01",["Handball"]],["46687","Sahra Hausmann","Q7399727","1973-02-06",["Handball"]],["65462","Hege Kvitsand","Q5698329","1973-06-14",["Handball"]],["81088","Kristine Moldestad","Q6438318","1969-04-10",["Handball"]],["112890","Kari Solem","Q6370415","1974-12-01",["Handball"]],["55402","Jørn Johnson","Q21716080","1971-11-26",["Boxing"]],["10479","Morten Bergesen","Q47492185","1974-06-09",["Rowing"]],["112945","Lena Solli-Reimann","Q21584726","1969-09-21",["Athletics"]],["50427","Rune Høydahl","Q2625324","1969-12-10",["Cycling"]],["63155","Ragnhild Kostøl","Q11996964","1969-05-25",["Cycling"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS ten Norwegian Atlanta/Sydney identities and exact used names');

// Ten further exact NOR athletics/sailing/canoeing profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["46641","Hanne Haugland","Q262927","1967-12-14",["Athletics"]],["33729","Pål Arne Fagernes","Q3493449","1974-06-08",["Athletics"]],["80823","Geir Moen","Q794380","1969-06-26",["Athletics"]],["49081","Steinar Hoen","Q947814","1971-02-08",["Athletics"]],["29675","Atle Douglas","Q4568336","1968-06-09",["Athletics"]],["86613","Sigurd Njerve","Q281173","1971-09-12",["Athletics"]],["99038","Tone Rasmussen","Q7820850","1968-04-01",["Canoeing"]],["44441","Thom Haaland","Q21730533","1967-02-25",["Sailing"]],["64107","Tonje Kristiansen","Q16197055","1967-09-29",["Sailing"]],["3723","Georg Andersen","Q1503554","1963-01-07",["Athletics"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS ten Norwegian athletics/sailing/canoeing identities and exact used names');

// Ten further exact NOR Los Angeles/Seoul/Barcelona profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["64100","Ingrid Kristiansen","Q256770","1956-03-21",["Athletics"]],["66848","Unni Larsen","Q2496632","1959-03-23",["Cycling"]],["106674","Lisa Scheibert","Q21590810","1963-09-22",["Rowing"]],["45796","Rolf Morgan Hansen","Q11998272","1961-06-21",["Cycling"]],["5614","Javid Aslam","Q10706370","1963-01-26",["Boxing"]],["6009","Simen Auseth","Q9337023","1963-04-08",["Boxing"]],["111855","Jan Skyttesæter","Q16187313","1956-04-08",["Archery"]],["67458","Wenche Lægraid","Q16196120","1965-03-04",["Canoeing"]],["103142","Lars Rønningen","Q455026","1965-11-24",["Wrestling"]],["88047","Hans Petter Ødegård","Q15222592","1959-06-16",["Cycling"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS ten Norwegian Los Angeles/Seoul/Barcelona identities and exact used names');

// Seven further exact NOR canoeing, luge, alpine, Nordic combined and speed skating profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["55070","Frank Johannesen","Q5487549","1959-07-08",["Canoeing"]],["65459","Geir Kvillum","Q5530181","1959-05-06",["Canoeing"]],["26","Agnes Aanonsen","Q3431840","1966-11-19",["Luge"]],["113610","Odd Sørli","Q7077442","1954-11-29",["Alpine Skiing"]],["14438","Hallstein Bøgseth","Q1571940","1954-07-08",["Nordic Combined"]],["87531","Bjørn Nyland","Q4919906","1962-10-08",["Speed Skating"]],["50421","Edel Therese Høiseth","Q1027645","1966-01-27",["Speed Skating"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS seven Norwegian canoeing, luge, alpine, Nordic combined and speed skating identities');

// Eight exact NOR ice hockey profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["71873","Øivind Løsåmoen","Q8079200","1957-10-13",["Ice Hockey"]],["41153","Jørn Goldstein","Q6321619","1953-03-27",["Ice Hockey"]],["523","Trond Abrahamsen","Q3429646","1960-07-16",["Ice Hockey"]],["36586","Stephen Foyn","Q8837457","1959-06-23",["Ice Hockey"]],["83870","Geir Myhre","Q5530190","1954-04-07",["Ice Hockey"]],["55128","Roy Johansen","Q3430142","1960-04-27",["Ice Hockey"]],["69754","Sven Lien","Q7652028","1958-08-04",["Ice Hockey"]],["126218","Frank Vestreng","Q5490104","1961-08-19",["Ice Hockey"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS eight Norwegian ice hockey identities');

// Nine exact NOR 1988–1998 profiles; preserve exact identity and used names.
for(const [id,name,qid,dob,sports] of [["71865","Frode Løberg","Q977847","1963-01-23",["Biathlon"]],["86542","Håkon Nissen-Lie","Q21771463","1964-03-26",["Sailing"]],["106404","Erik Johan Sæbø","Q19372746","1964-12-14",["Cycling"]],["111597","Atle Skårdal","Q757346","1966-02-17",["Alpine Skiing"]],["10403","Øyvind Berg","Q329882","1971-03-10",["Ski Jumping"]],["114910","Bjørn Stenersen","Q2905225","1970-02-09",["Cycling"]],["121587","Anette Tønsberg","Q4761754","1970-04-02",["Speed Skating"]],["125355","Atle Vårvik","Q4816905","1965-12-12",["Speed Skating"]],["18307","Øystein Carlsen","Q8079316","1973-04-30",["Short Track Speed Skating"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}
console.log('PASS nine Norwegian 1988–1998 identities');

// Additional identity-locked NOR profiles.
for(const [id,name,qid,dob,sports] of [["522","Knut Leo Abrahamsen","Q2758873","1962-09-02",["Nordic Combined"]],["14853","Trond Arne Bredesen","Q117209","1967-02-04",["Nordic Combined"]],["34631","Gisle Fenne","Q739965","1963-06-09",["Biathlon"]],["52644","Sverre Istad","Q978468","1965-01-03",["Biathlon"]],["117299","Frode Syvertsen","Q5505138","1963-01-14",["Speed Skating"]],["36408","Hildegunn Mikkelsplass","Q293351","1969-04-16",["Biathlon"]],["55133","Steinar Johansen","Q936736","1972-02-27",["Speed Skating"]],["64093","Elin Kristiansen","Q456300","1968-07-09",["Biathlon"]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);for(const sport of sports)assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport:sports[0],noc:'SWE'}]),null,id);assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);}

// Additional eight identity-locked NOR medalists; exact country, sport, aliases and article routes.
for(const [id,name,qid,dob,sport,aliases,wiki] of [["72272","Fred Børre Lundberg","Q542683","1969-12-25","Nordic Combined",["Fred Brre Lundberg","Fred Lundberg","Fred Boerre Lundberg","Fred Borre Lundberg"],[{"lang":"sv","title":"Fred Børre Lundberg"},{"lang":"en","title":"Fred Børre Lundberg"},{"lang":"no","title":"Fred Børre Lundberg"}]],["30943","Kristine Duvholt Havnås","Q2152538","1974-01-31","Handball",["Kristine Duvholt (-Havns)","Kristine Duvholt Havnas","Kristine Duvholt","Kristine Duvholt (-Havnås)"],[{"lang":"sv","title":"Kristine Duvholt"},{"lang":"en","title":"Kristine Duvholt Havnås"},{"lang":"no","title":"Kristine Duvholt Havnås"}]],["46592","Stine Lise Hattestad","Q1783611","1966-04-30","Freestyle Skiing",["Stine Lise Hattestad (-Bratsberg)","Stine Hattestad","Stine Lise Hattestad Bratsberg"],[{"lang":"sv","title":"Stine Lise Hattestad"},{"lang":"en","title":"Stine Lise Hattestad"},{"lang":"no","title":"Stine Lise Hattestad"}]],["11946","Erik Bjørkum","Q5388495","1965-02-26","Sailing",["Erik Bjrkum","Erik Bjorkum","Erik Bjoerkum"],[{"lang":"sv","title":"Erik Bjørkum"},{"lang":"en","title":"Erik Bjørkum"},{"lang":"no","title":"Erik Bjørkum"}]],["61012","Jon Inge Kjørum","Q936185","1965-05-23","Ski Jumping",["Jon Inge Kjrum","Jon Kjorum","Jon Inge Kjorum","Jon Inge Kjoerum"],[{"lang":"sv","title":"Jon Inge Kjørum"},{"lang":"en","title":"Jon Inge Kjørum"},{"lang":"no","title":"Jon Inge Kjørum"}]],["37710","Ole Kristian Furuseth","Q50673","1967-01-07","Alpine Skiing",["Ole Christian Furuseth"],[{"lang":"sv","title":"Ole Kristian Furuseth"},{"lang":"en","title":"Ole Kristian Furuseth"},{"lang":"no","title":"Ole Kristian Furuseth"}]],["69694","Hilde Synnøve Lid","Q933859","1971-03-18","Freestyle Skiing",["Hilde Synnve Lid","Hilde Synnoeve Lid","Hilde Synnove Lid"],[{"lang":"sv","title":"Hilde Synnøve Lid"},{"lang":"en","title":"Hilde Synnøve Lid"},{"lang":"no","title":"Hilde Synnøve Lid"}]],["86344","Harald Christian Strand Nilsen","Q1573940","1971-05-07","Alpine Skiing",["Chr. Strand Nilsen H.","Harald Chr. Strand Nilsen","Harald Strand Nilsen"],[{"lang":"sv","title":"Harald Christian Strand Nilsen"},{"lang":"en","title":"Harald Strand Nilsen"},{"lang":"no","title":"Harald Christian Strand Nilsen"}]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);assert.deepEqual(p.nocs,["NOR"],id);assert.deepEqual(p.wiki,wiki,id);assert.deepEqual(p.aliases,aliases,id);assert.equal(verifiedTopProfile([{id,sport,noc:"NOR"}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport,noc:"SWE"}]),null,id);assert.equal(verifiedTopProfile([{id,sport:"Wrong sport",noc:"NOR"}]),null,id);assert(p.curated.story.verified&&p.deferPortrait&&p.photo===null,id);setLocale("en",{reload:false});const v=root();mount(v.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:"NOR"}]});await new Promise(r=>setTimeout(r,20));assert(v.nodes.body.textContent.includes(englishEditorialById[id].en[0]),id);setLocale("sv",{reload:false});const w=root();mount(w.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:"NOR"}]});assert(w.nodes.body.textContent.includes(englishEditorialById[id].sv[0]),id);}
console.log("PASS eight Norwegian medalists, exact identity and real Swedish/English profile mounts");

// Four further Norway identities: exact verified article routes and real locale mounts.
for(const [id,name,qid,dob,sport,aliases,wiki] of [["112552","John Snersrud","Q2709704","1902-10-07","Nordic Combined",["John Andersen Snersrud","Jon Snersrud","Jon Andersen Snersud","John Snertsrud"],[{"lang":"sv","title":"Jon Snersrud"},{"lang":"en","title":"Jon Snersrud"},{"lang":"no","title":"Jon Snersrud"}]],["11940","Lars Bjønness","Q4576905","1963-07-27","Rowing",["Lars Bjnnes","Lars Bjønnes","Lars Bjoenness","Lars Bjonness"],[{"lang":"sv","title":"Lars Bjønness"},{"lang":"en","title":"Lars Bjønness"},{"lang":"no","title":"Lars Bjønness"}]],["112873","Trine Hattestad","Q234488","1966-04-18","Athletics",["Elsa Katrine \"Trine\" Solberg-Hattestad","Trine Solberg","Trine Solberg-Hattestad","Elsa Katrine Solberg"],[{"lang":"sv","title":"Trine Hattestad"},{"lang":"en","title":"Trine Hattestad"},{"lang":"no","title":"Trine Hattestad"}]],["24864","Gunn-Rita Dahle Flesjå","Q256830","1973-02-10","Cycling",["Gunn Rita Dahle-Flesj","Gunn Rita Dahle","Gunn Rita Dahle-Flesjå","Gunn-Rita Dahle Flesjaa","Gunn-Rita Dahle","Gunn Rita Dahle Flesjå"],[{"lang":"sv","title":"Gunn-Rita Dahle"},{"lang":"en","title":"Gunn-Rita Dahle Flesjå"},{"lang":"no","title":"Gunn-Rita Dahle Flesjå"}]]]){const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);assert.deepEqual(p.nocs,["NOR"],id);assert.deepEqual(p.wiki,wiki,id);assert.deepEqual(p.aliases,aliases,id);assert.equal(verifiedTopProfile([{id,sport,noc:"NOR"}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id,sport,noc:"SWE"}]),null,id);assert.equal(verifiedTopProfile([{id,sport:"Wrong sport",noc:"NOR"}]),null,id);assert(p.curated.story.verified&&p.deferPortrait&&p.photo===null,id);setLocale("en",{reload:false});const v=root();mount(v.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:"NOR"}]});await new Promise(r=>setTimeout(r,20));assert(v.nodes.body.textContent.includes(englishEditorialById[id].en[0]),id);setLocale("sv",{reload:false});const w=root();mount(w.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:"NOR"}]});assert(w.nodes.body.textContent.includes(englishEditorialById[id].sv[0]),id);}
console.log("PASS four further Norwegian medalists, exact identity and real Swedish/English profile mounts");

// Six exact NOR medalists. Test actual bilingual profile mounts, aliases and country/sport guard.
for(const [id,name,qid,dob,sport,rawAlias,certAlias,wikiTitle,langs] of [
 ['28395','Jørn Didriksen','Q1562514','1953-08-27','Speed Skating','Jrn Didriksen','Jørn Didriksen','Jørn Didriksen',['sv','en','no']],
 ['35169','Ole Gunnar Fidjestøl','Q740508','1960-03-21','Ski Jumping','Ole Gunnar Fidjestl','Ole Fidjestol','Ole Gunnar Fidjestøl',['sv','en','no']],
 ['11950','Dag Bjørndalen','Q1157160','1970-04-02','Biathlon','Dag Bjrndalen','Dag Bjoerndalen','Dag Bjørndalen',['en','no']],
 ['111596','Halldor Skard, Jr.','Q2701519','1973-04-11','Nordic Combined','Halldor Skard, Jr.','Halldor Jr Skard','Halldor Skard',['en','no']],
 ['121340','Tore Torvbråten','Q1996154','1968-01-28','Curling','Tore Torvbrten','Tore Torvbraaten','Tore Torvbråten',['sv','en','no']],
 ['43397','Audun Grønvold','Q759064','1976-02-28','Freestyle Skiing','Audun Grnvold','Audun Grønvold','Audun Grønvold',['sv','en','no']]
]){
  const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);
  assert.deepEqual(p.nocs,['NOR']);assert.deepEqual(p.wiki,langs.map(lang=>({lang,title:wikiTitle})),id);
  for(const a of [rawAlias,certAlias])assert(a===p.name||p.aliases.includes(a),id);
  assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}])?.qid,qid,id);
  assert.equal(verifiedTopProfile([{id,sport,noc:'SWE'}]),null,id);
  assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'NOR'}]),null,id);
  assert(p.curated.story.verified&&p.deferPortrait&&p.photo===null,id);
  setLocale('en',{reload:false});const v=root();mount(v.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:'NOR'}]});await new Promise(r=>setTimeout(r,20));assert(v.nodes.body.textContent.includes(englishEditorialById[id].en[0]),id);
  setLocale('sv',{reload:false});const w=root();mount(w.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:'NOR'}]});assert(w.nodes.body.textContent.includes(englishEditorialById[id].sv[0]),id);
}
console.log('PASS six further Norwegian medalists, exact identity and real Swedish/English profile mounts');

// Danish identities: exact existing canonical merge, historical aliases and actual bilingual profile mounts.
for(const [id,name,qid,dob,sport,memberIds,aliases,wiki] of [["148529","Michael Mørkøv","Q447816","1985-04-30","Cycling",["148529","82764"],["Michael Mrkv (-Christiansen)","Michael Mørkøv Christensen","Michael Morkov","Michael Moerkoev"],[{"lang":"sv","title":"Michael Mørkøv"},{"lang":"en","title":"Michael Mørkøv"},{"lang":"no","title":"Michael Mørkøv"}]],["154422","Hans Lindberg","Q707444","1981-08-01","Handball",["70066","154422"],["Hans Ottar Lindberg","Hans Óttar Lindberg Tómasson"],[{"lang":"sv","title":"Hans Lindberg (handbollsspelare)"},{"lang":"en","title":"Hans Lindberg"},{"lang":"no","title":"Hans Lindberg"}]],["142898","Jakob Fuglsang","Q507962","1985-03-22","Cycling",["37463","142898"],["Jakob Diemer Fuglsang"],[{"lang":"sv","title":"Jakob Fuglsang"},{"lang":"en","title":"Jakob Fuglsang"},{"lang":"no","title":"Jakob Fuglsang"}]],["147907","René Holten Poulsen","Q2718117","1988-11-28","Canoeing",["96559","147907"],["Ren Holten Poulsen","René Poulsen","Rene Holten Poulsen","Rene Poulsen"],[{"lang":"sv","title":"René Holten Poulsen"},{"lang":"en","title":"René Holten Poulsen"},{"lang":"no","title":"René Holten Poulsen"}]],["111995","Sara Slott Petersen","Q7421741","1987-04-09","Athletics",["111995","139205"],["Sara Slott-Bruun Petersen","Sara Petersen","Sara Slott Bruun Petersen"],[{"lang":"sv","title":"Sara Petersen"},{"lang":"en","title":"Sara Petersen (hurdler)"},{"lang":"no","title":"Sara Petersen"}]],["156837","Frederik Madsen","Q23008098","1998-01-22","Cycling",["73250","156837"],["Frederik Rodenberg Madsen","Frederik Rodenberg"],[{"lang":"sv","title":"Frederik Rodenberg"},{"lang":"en","title":"Frederik Rodenberg"},{"lang":"no","title":"Frederik Rodenberg"}]]]){
 const p=topProfiles[id];assert.equal(p.name,name,id);assert.equal(p.qid,qid,id);assert.equal(p.birth.iso,dob,id);
 assert.deepEqual(p.nocs,['DEN']);assert.deepEqual(p.aliases,aliases,id);assert.deepEqual(p.wiki,wiki,id);
 for(const member of memberIds){assert.equal(verifiedTopProfile([{id:member,canonicalAthleteId:id,sport,noc:'DEN'}])?.qid,qid,id);assert.equal(verifiedTopProfile([{id:member,canonicalAthleteId:id,sport,noc:'NOR'}]),null,id);}
 assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc:'DEN'}]),null,id);
 assert(p.curated.story.verified&&p.deferPortrait&&p.photo===null,id);
 setLocale('en',{reload:false});const v=root();mount(v.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:'DEN'}]});await new Promise(r=>setTimeout(r,20));assert(v.nodes.body.textContent.includes(englishEditorialById[id].en[0]),id);
 setLocale('sv',{reload:false});const w=root();mount(w.r,{name,records:[{id,canonicalAthleteId:id,sport,noc:'DEN'}]});assert(w.nodes.body.textContent.includes(englishEditorialById[id].sv[0]),id);
}
console.log('PASS six Danish medalist canonical profiles, aliases and actual Swedish/English mounts');

const newMedalists=JSON.parse((await import('node:fs')).readFileSync(new URL('./medalist-names-1415.json',import.meta.url),'utf8')).cases;
for(const c of newMedalists){
 const p=topProfiles[c.id];assert.equal(p.name,c.name,c.id);assert.equal(p.qid,c.qid,c.id);assert.equal(p.birth.iso,c.dob,c.id);
 assert.deepEqual(p.nocs,[c.noc]);assert.deepEqual(p.aliases,c.aliases,c.id);assert.deepEqual(p.wiki,c.wiki,c.id);
 const records=[{id:c.id,sport:c.sport,noc:c.noc}];
 assert.equal(verifiedTopProfile(records)?.qid,c.qid,c.id);
 assert.equal(verifiedTopProfile([{...records[0],noc:'NOR'}]),null,c.id);
 assert.equal(verifiedTopProfile([{...records[0],sport:'Wrong sport'}]),null,c.id);
 assert(p.curated.story.verified&&p.deferPortrait&&p.photo===null,c.id);
 setLocale('en',{reload:false});const v=root();mount(v.r,{name:c.name,records});await new Promise(r=>setTimeout(r,20));assert(v.nodes.body.textContent.includes(englishEditorialById[c.id].en[0]),c.id);
 setLocale('sv',{reload:false});const w=root();mount(w.r,{name:c.name,records});assert(w.nodes.body.textContent.includes(englishEditorialById[c.id].sv[0]),c.id);
}
console.log('PASS nine new exact medalist profiles, aliases and Swedish/English mounts');

// A verified editorial introduction requested for Finch remains before the
// exact Wikipedia article after the article loads, without duplicates.
const finch=topProfiles['35388'];assert.equal(finch.qid,'Q900745');assert.equal(finch.birth.iso,'1888-08-04');
assert.deepEqual(finch.wiki,[{lang:'en',title:'George Finch (chemist)'}]);
assert.equal(verifiedTopProfile([{id:'35388',noc:'GBR',sport:'Alpinism'}]),null);
assert.equal(verifiedTopProfile([{id:'35388',noc:'AUS',sport:'Alpine Skiing'}]),null);
const synthetic='An identity-verified Wikipedia biography contains further information about this Australian chemist and mountaineer, including his long academic career. This additional article must remain visible after the local introduction.';
for(const locale of ['sv','en']){
 setLocale(locale,{reload:false});
 const {mount:mountFinch}=await import('../public/athlete-profile.js?finch-'+locale);
 const r=root();const requested=[];
 globalThis.fetch=async input=>{
  const u=String(input);requested.push(u);
  if(u.includes('en.wikipedia.org/w/api.php')&&new URL(u).searchParams.get('titles')==='George Finch (chemist)'){
   return new Response(JSON.stringify({query:{pages:[{title:'George Finch (chemist)',pageprops:{wikibase_item:'Q900745'},lastrevid:1381928157,fullurl:'https://en.wikipedia.org/wiki/George_Finch_(chemist)',extract:synthetic}],rightsinfo:{url:'https://creativecommons.org/licenses/by-sa/4.0/deed.en',text:'CC BY-SA 4.0'}}}));
  }
  return new Response('',{status:404});
 };
 finch.deferPortrait=true;
 try{
  mountFinch(r.r,{name:finch.name,records:[{id:'35388',sport:'Alpinism',noc:'AUS',year:'1924',season:'Winter',event:'Alpinism Mixed Alpinism',medal:'Gold'}]});
  const lead=englishEditorialById['35388'][locale][0];
  for(let i=0;i<80&&!r.nodes.body.textContent.includes(synthetic);i++)await new Promise(r=>setTimeout(r,5));
  const body=r.nodes.body.textContent;
  assert(body.includes(lead),locale+' lead');assert(body.includes(synthetic),locale+' article');
  assert(body.indexOf(lead)<body.indexOf(synthetic),locale+' introduction before Wikipedia');assert.equal(body.split(lead).length,2,locale+' no duplicate introduction');
  assert(requested.some(u=>u.includes('en.wikipedia.org/w/api.php')));
  assert(!requested.some(u=>u.includes('sv.wikipedia.org/w/api.php')));
 }finally{delete finch.deferPortrait;}
}
console.log('PASS Finch: exact QID and scope, source-verified gold explanation retained before Wikipedia in both languages');
