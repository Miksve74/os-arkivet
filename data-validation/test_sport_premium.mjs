import assert from 'node:assert/strict';
import fs from 'node:fs';
import {premiumSportEnabled,scopedSportRows,orderSportMedals,rankSportPeople,canonicalSportEvent,sameSportEvent,sortSportEvents,alpineHistory,sportFilmFallback} from '../public/sport-premium.mjs';
assert(premiumSportEnabled('Alpine Skiing'));
for(const sp of ['Athletics','Cross Country Skiing','Judo','Ski Jumping','Alpinism'])assert(premiumSportEnabled(sp));
assert(!premiumSportEnabled(''));
const match=(r,n)=>r.noc===n;
const rows=[
 {id:'1',name:'A',year:'2026',season:'Winter',event:'D',noc:'SUI',medal:'Gold'},
 {id:'1',name:'A',year:'2026',season:'Winter',event:'S',noc:'SUI',medal:'Silver'},
 {id:'2',name:'B',year:'2026',season:'Winter',event:'D',noc:'ITA',medal:'Bronze'},
 {id:'3',name:'C',year:'2022',season:'Winter',event:'D',noc:'SUI',medal:'Gold'}
];
assert.deepEqual(scopedSportRows(rows,{year:'2026',season:'Winter',country:'SUI',event:'D'},match).map(r=>r.id),['1']);
assert.equal(scopedSportRows(rows,{},match).length,4);
const ranked=rankSportPeople(rows,r=>r.id,(p,rs)=>({id:p.id,name:p.name,g:rs.filter(r=>r.medal==='Gold').length,s:rs.filter(r=>r.medal==='Silver').length,b:rs.filter(r=>r.medal==='Bronze').length,total:rs.length}));
assert.equal(ranked.find(r=>r.id==='1').total,2);
assert.equal(orderSportMedals(ranked,'total')[0].name,'A');
assert.equal(orderSportMedals(ranked,'total','ascending')[0].name,'B');
const real=JSON.parse(fs.readFileSync('public/results/2026-winter-alpine-skiing-v1.json','utf8'));
assert(real.events.length>=10);assert(real.events.some(e=>e.rows.some(r=>r.noc==='SUI'&&r.medal==='Gold')));
const source=fs.readFileSync('public/index.html','utf8'),bridge=fs.readFileSync('public/premium.js','utf8');
assert(source.includes("if(!window.osSportPremiumPilot?.($('sport').value))renderSportPage()"));
assert(bridge.includes('premiumSportEnabled(sp)&&sportPilot.mount'));
console.log('Sport Premium: shared sport gate, scoped filtering, ordinal sorting, stable identity grouping and actual alpine certified results PASS');

const alpine=[];for(const f of fs.readdirSync('public/results').filter(f=>f.includes('-alpine-skiing-')&&f.endsWith('.json'))){const d=JSON.parse(fs.readFileSync('public/results/'+f,'utf8'));for(const e of d.events)for(const r of e.rows)alpine.push({...r,event:e.event,year:String(d.year),season:d.season});}
const raw=new Set(alpine.map(r=>r.event));assert.equal(raw.size,23);assert.equal(new Set([...raw].map(canonicalSportEvent)).size,13);
for(const gender of ['Men','Women']){const event='Alpine Skiing Combined, '+gender,old="Alpine Skiing "+gender+"'s Combined",team='Alpine Skiing Combined, Team, '+gender;assert(sameSportEvent(event,old));assert(!sameSportEvent(event,team));const medalRows=scopedSportRows(alpine,{event},match).filter(r=>['Gold','Silver','Bronze'].includes(r.medal));assert.equal(medalRows.length,36);assert.deepEqual([...new Set(medalRows.map(r=>r.year))].sort(),['1936','1948','1988','1992','1994','1998','2002','2006','2010','2014','2018','2022']);const teamRows=scopedSportRows(alpine,{event:team},match).filter(r=>['Gold','Silver','Bronze'].includes(r.medal));assert.equal(teamRows.length,6);assert(teamRows.every(r=>r.year==='2026'));if(gender==='Men')assert.deepEqual(['Gold','Silver','Bronze'].map(m=>teamRows.filter(r=>r.medal===m).length),[2,4,0]);}
assert.deepEqual(sortSportEvents(['b','a','b','c'],x=>({a:'Ö',b:'A',c:'Z'})[x],'sv'),['b','c','a']);
assert.equal(canonicalSportEvent("Athletics Men's 100 metres"),"Athletics 100 metres, Men");
assert(!sameSportEvent("Athletics Men's 100 metres","Athletics 200 metres, Men"));
console.log('PASS 23 original alpine names -> 13 filter identities; individual combined 12 Games/36 medals each; 2026 team tie preserved; Swedish alphabetical sorting');

assert.equal(alpineHistory.paragraphs.length,4);assert(alpineHistory.paragraphs.every(p=>p.length===2&&p.every(x=>x.length>250)));assert.equal(alpineHistory.milestones.length,14);assert.deepEqual(alpineHistory.milestones.map(m=>m[0]),[...alpineHistory.milestones.map(m=>m[0])].sort());console.log('PASS detailed bilingual history and 14 dated milestones');

// Paris 1900 amateur pelota: no match took place. Olympedia event 28505.
const {sportEditorialEn}=await import('../public/sport-history-en.mjs');
assert.deepEqual(sportEditorialEn['Basque Pelota'].slice(1),["1900|The Spanish pair took first prize in Paris after the French pair withdrew. The match was never played."]);
const editorialLine=source.split('const sportEditorial=')[1].split('\n')[0];
assert(editorialLine.includes('"Basque Pelota":['));
assert(editorialLine.includes("1900|Det spanska paret tog förstapriset i Paris sedan det franska paret dragit sig ur. Matchen spelades aldrig."));
assert(!editorialLine.includes("1900|Pelota ingick i det tidiga olympiska programmet i Paris."));
console.log('PASS exact bilingual Basque pelota historical timeline; not a played match');

// Original article linked from alpinism history alone; specific award years and
// source-reviewed milestones are independent of archive filter and medal totals.
const {alpinismHistory}=await import('../public/sport-premium.mjs');
assert.equal(alpinismHistory.reference,'https://en.wikipedia.org/wiki/Alpinism_at_the_Olympic_Games');
assert.deepEqual(alpinismHistory.milestones.map(x=>x[0]),['1924','1928','1932','1936','1946']);
assert(alpinismHistory.milestones.every(x=>x[1]&&x[2]));
assert.equal(alpinismHistory.sources.length,5);
const sportRenderer=fs.readFileSync('public/sport-premium.mjs','utf8');
assert(sportRenderer.includes("if(state.sport==='Alpinism')"));
assert(sportRenderer.includes("link.target='_blank';link.rel='noopener noreferrer'"));
console.log('PASS alpinism: exact Wikipedia article, bilingual source-reviewed history, no change to medal data');

// Expanded editorial account of the medal event and three non-medal demonstrations.
const {pelotaHistory}=await import('../public/sport-premium.mjs');
assert.equal(pelotaHistory.paragraphs.length,3);
assert.deepEqual(pelotaHistory.milestones.map(x=>x[0]),['1900','1924','1929','1968','1992']);
assert(pelotaHistory.paragraphs[1][0].includes('utan att en boll spelades')&&pelotaHistory.paragraphs[1][1].includes('without a point being played'));
assert(pelotaHistory.paragraphs[2][0].includes('inte som officiella olympiska medaljer')&&pelotaHistory.paragraphs[2][1].includes('do not count as official Olympic medals'));
assert(pelotaHistory.sources.includes('https://www.olympedia.org/results/28505'));
console.log('PASS detailed bilingual Basque pelota history and non-medal demonstration distinction');

// Future Olympic programme milestones are explicitly plans, never certified results.
const la28Editorial=JSON.parse(editorialLine.replace(/;$/,''));
for(const sport of ['Cricket','Lacrosse']){assert(la28Editorial[sport].at(-1).startsWith('2028|Planerad återkomst'));assert(sportEditorialEn[sport].at(-1).startsWith('2028|Planned return'));assert(la28Editorial[sport].at(-1).endsWith('(LA28).'));assert(sportEditorialEn[sport].at(-1).endsWith('(LA28).'));}
console.log('LA28 confirmed future programme milestones only, SV and EN PASS');

// History must count the same exact identities as the event picker, without
// changing raw names or merging historically distinct competitions.
const vm=await import('node:vm');
const historyCode=source.slice(source.indexOf('let historyCache='),source.indexOf('function historyNum('));
assert(historyCode.includes('setHistoryEventNormalizer'));
const sandbox={athleteKey:r=>r.id};vm.createContext(sandbox);
vm.runInContext(historyCode,sandbox);
const historicalBob=["Bobsleigh Men's Four/Five","Bobsleigh Men's Four","Bobsleigh Four, Men","Bobsleigh Men's Two","Bobsleigh Two, Men","Bobsleigh Women's Two","Bobsleigh Two, Women","Bobsleigh Monobob, Women"].map((event,i)=>({event,id:String(i),year:i===0?'1924':i%2?'2026':'2014',season:'Winter',noc:'USA',medal:'Gold',sex:'M'}));
const bobData={rows:historicalBob};
assert.equal(sandbox.historyStats(bobData).eventCount,8); // even an early cache is invalidated
sandbox.setHistoryEventNormalizer(canonicalSportEvent);
assert.equal(sandbox.historyStats(bobData).eventCount,5);
assert.equal(sandbox.historyStats(bobData).editions.get('2026|Winter').medalEvents.size,4);
assert.notEqual(canonicalSportEvent(historicalBob[0].event),canonicalSportEvent(historicalBob[1].event));
assert.deepEqual(historicalBob.map(r=>r.event),["Bobsleigh Men's Four/Five","Bobsleigh Men's Four","Bobsleigh Four, Men","Bobsleigh Men's Two","Bobsleigh Two, Men","Bobsleigh Women's Two","Bobsleigh Two, Women","Bobsleigh Monobob, Women"]);
assert(bridge.includes('setHistoryEventNormalizer(canonicalSportEvent)'));
assert(source.includes('historyFactsYear')&&source.includes('historyFactsSelected')&&source.includes('events across all Games'));
console.log('PASS history event canonicalization across all sports, 8 bobsleigh labels -> 5 identities, year heading and distinct historical four/five preserved');

// An image error queued while rapidly navigating Back must not read disposed state
// or request the fallback image for the newly selected sport.
let photoCalls=0,removed=0;const photo=sport=>{photoCalls++;assert.equal(sport,'Alpine Skiing');return './alpine.webp'};
const thumb={isConnected:true,dataset:{},src:'',remove(){removed++}};
sportFilmFallback(thumb,'Alpine Skiing',()=>false,photo);assert.equal(photoCalls,0);assert.equal(thumb.src,'');
thumb.isConnected=false;sportFilmFallback(thumb,'Alpine Skiing',()=>true,photo);assert.equal(photoCalls,0);
thumb.isConnected=true;sportFilmFallback(thumb,'Alpine Skiing',()=>true,photo);assert.equal(photoCalls,1);assert.equal(thumb.src,'./alpine.webp');
sportFilmFallback(thumb,'Alpine Skiing',()=>false,photo);assert.equal(removed,0);
sportFilmFallback(thumb,'Alpine Skiing',()=>true,photo);assert.equal(removed,1);assert.equal(photoCalls,1);
console.log('PASS disposed sport thumbnail cannot access stale state or load a fallback while navigating Back');
