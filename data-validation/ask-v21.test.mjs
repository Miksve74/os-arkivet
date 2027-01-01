import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {answerSportMedals,answerRaceCompare,validate21} from '../public/ask-v21.mjs'
import {questionIntent22 as questionIntent21,answerArchive22 as answerArchive21} from '../public/ask-v22.mjs'
import {answerEvent,resolveHostQuestion} from '../public/ask-v2.mjs'
const root=process.env.OS_PUBLIC_ROOT||'public',cache=new Map()
function load(q){
 const season=q.season||(['Ice Hockey','Cross Country Skiing'].includes(q.sport)?'Winter':'Summer')
 const path=root+'/results/'+q.year+'-'+season.toLowerCase()+'-'+q.sport.toLowerCase().replaceAll(' ','-')+'-v1.json'
 if(!cache.has(path))cache.set(path,JSON.parse(fs.readFileSync(path,'utf8')))
 return [cache.get(path)]
}
const counters={sport:0,race:0,rank:0,career:0,participation:0,comparison:0,typo:0,context:0,refusal:0}
function test(group,question,expected,previous=null,archive=null){
 const q=questionIntent21(question,previous);assert.ok(q,question)
 const actual=q.kind==='sportMedals'?answerSportMedals(q,load(q)):q.kind==='raceCompare'?answerRaceCompare(q,load(q),load({...q,year:q.otherYear})):['winner','eventResult'].includes(q.kind)?answerEvent(q,load(q)):answerArchive21(q,archive)
 assert.equal(actual.status,'ok',question+': '+actual.message)
 for(const x of expected)assert.ok(actual.message.includes(x),question+': '+actual.message+' missing '+x)
 counters[group]++;return q
}
// Independently enumerated known medal-table facts from certified files.
const sports=[
 ['Sverige','friidrott','2024','1 guld, 0 silver, 0 brons'],['Norge','friidrott','2024','2 guld, 1 silver, 0 brons'],
 ['USA','friidrott','2024','14 guld, 11 silver, 9 brons'],['Kina','friidrott','2024','1 guld, 1 silver, 2 brons'],
 ['Storbritannien','friidrott','2024','1 guld, 4 silver, 5 brons'],['Kanada','friidrott','2024','3 guld, 1 silver, 1 brons'],
 ['Sverige','friidrott','2020','2 guld, 1 silver, 0 brons'],['Norge','friidrott','2020','2 guld, 1 silver, 0 brons'],
 ['USA','simning','2008','12 guld, 9 silver, 10 brons'],['Australien','simning','2008','6 guld, 6 silver, 8 brons'],
 ['Norge','simning','2008','0 guld, 1 silver, 1 brons'],['Sverige','simning','2024','2 guld, 0 silver, 0 brons'],
 ['Australien','simning','2024','7 guld, 9 silver, 3 brons'],['Kanada','simning','2024','3 guld, 2 silver, 3 brons'],
 ['Norge','längdskidor','2022','5 guld, 1 silver, 2 brons'],['Sverige','längdskidor','2022','1 guld, 2 silver, 1 brons'],
 ['Finland','längdskidor','2022','1 guld, 2 silver, 3 brons'],['Norge','längdskidor','2018','7 guld, 4 silver, 3 brons'],
 ['Sverige','längdskidor','2018','2 guld, 3 silver, 1 brons'],['Sverige','längdskidor','1988','2 guld, 0 silver, 0 brons'],
 ['Spanien','fotboll','2024','1 guld, 0 silver, 0 brons'],['Brasilien','fotboll','2024','0 guld, 1 silver, 0 brons'],
 ['Finland','ishockey','2022','1 guld, 0 silver, 1 brons'],['Kanada','ishockey','2022','1 guld, 0 silver, 0 brons'],
 ['Storbritannien','golf','2024','0 guld, 1 silver, 0 brons'],['Sverige','golf','2016','0 guld, 1 silver, 0 brons']
]
for(const [country,sport,year,tally] of sports)test('sport','Hur många medaljer tog '+country+' i '+sport+' '+year+'?',[tally])
const raceCases=[
 ['herrarnas 100 meter','2020','2024',['Jacobs','Noah Lyles','0,01']],
 ['damernas 100 meter','2020','2024',['Thompson-Herah','Julien Alfred','0,11']],
 ['herrarnas 200 meter','2020','2024',['De Grasse','Letsile Tebogo','0,16']],
 ['damernas 200 meter','2020','2024',['Thompson-Herah','Gabby Thomas','0,30']],
 ['herrarnas 400 meter','2020','2024',['Gardiner','Quincy Hall','0,45']],
 ['damernas 400 meter','2020','2024',['Miller-Uibo','Marileidy Paulino','0,19']],
 ['herrarnas 100 m frisim','2008','2024',['Bernard','Pan Zhanle','0,81']],
 ['damernas 100 m frisim','2008','2024',['Britta Steffen','Sarah Sjöström','0,96']],
 ['herrarnas 200 m frisim','2008','2024',['Phelps','David Popovici','1,76']],
 ['damernas 100 m fjärilsim','2008','2024',['Lenton-Trickett','Torri Huske','1,14']]
]
for(const [event,y1,y2,expected] of raceCases)test('race','Jämför vinnartiderna på '+event+' '+y1+' och '+y2,expected)
let context=test('typo','Vem vna herrarnas femmil 1988?',['Gunde','Svan'])
test('typo','Vem vann herrarnas 100m i Paris 2024?',['Noah Lyles'])
context=test('context','Hur många medaljer tog Sverige i längdskidor 2022?',['1 guld, 2 silver, 1 brons'])
context=test('context','Och Norge?',['5 guld, 1 silver, 2 brons'],context)
context=test('context','Och 2018?',['7 guld, 4 silver, 3 brons'],context)
test('context','Och Sverige?',['2 guld, 3 silver, 1 brons'],context)
test('typo','Hur monga medlajer tog Svergie i friidrot 2024?',['1 guld, 0 silver, 0 brons'])
test('typo','Hur många medaljer tog Nroge i langdskiddor 2022?',['5 guld, 1 silver, 2 brons'])
// Use the actual build's decoded rows and metadata. Development-only alternate
// source is the exact prepared baseline row JSON, not fabricated athletes.
const source=process.env.OS_PREPARED_ROWS
const readPart=url=>JSON.parse(gunzipSync(fs.readFileSync(root+'/'+url.replace(/^\.\//,''))))
let rows=[],editions,medals,metadata=false
if(source){rows=JSON.parse(fs.readFileSync(source));const index=fs.readFileSync(root+'/index.html','utf8').match(/preparedArchive=(\{[^\n]+\})/)?.[1];if(index){({editions,medals}=readPart(JSON.parse(index).metadata));metadata=true}}
else{const index=JSON.parse(fs.readFileSync(root+'/index.html','utf8').match(/preparedArchive=(\{[^\n]+\})/)?.[1]||'null');assert.ok(index&&index.rows===315287,'Use validated built public directory');({editions,medals}=readPart(index.metadata));metadata=true;for(const item of index.parts){const part=readPart(item.url);for(const row of part.rows)rows.push(Object.fromEntries(part.keys.map((k,i)=>[k,row[i]])))}assert.equal(rows.length,index.rows)}
if(!editions)editions=[...new Map(rows.map(r=>[r.year+'|'+r.season,{year:r.year,season:r.season,city:r.city}])).values()]
const people=new Map()
for(const r of rows){const id='id:'+(r.canonicalAthleteId||r.id);if(!people.has(id))people.set(id,{id,name:r.name,records:[]});people.get(id).records.push(r)}
const archive={people:[...people.values()],editions,medals:medals||[],complete:true,forms:p=>p.records.flatMap(r=>[r.name,r.originalName,...(r.nameAliases||[])].filter(Boolean))}
const rankCases=[
 ['Visa de fem idrottarna med flest OS-medaljer från Sverige i längdskidor',['Charlotte Kalla','Sixten Jernberg','Gunde Svan','Johan Olsson','Ebba Andersson','Jonna Sundling']],
 ['Vilken kvinna har flest OS-medaljer från Norge i längdskidor?',['Marit Bjørgen','15 medaljer']],
 ['Vilken idrottare har flest silver från Sverige i längdskidor?',['Charlotte Kalla','6 silver']],
 ['Vilken idrottare har flest OS-medaljer från USA i simning?',['Michael Phelps','28 medaljer']],
 ['Visa de två idrottarna med flest OS-medaljer från USA i simning?',['Michael Phelps','Katie Ledecky']], // replaced by numeric supported form below
 ['Vilken kvinna har flest OS-medaljer från USA i friidrott?',['Allyson Felix','11 medaljer']],
 ['Vilken idrottare har flest OS-medaljer från Finland i friidrott?',['Paavo Nurmi','12 medaljer']],
 ['Vilken idrottare har flest OS-medaljer från Sverige i simning?',['Sarah Sjöström','6 medaljer']]
]
rankCases[4][0]='Visa de två idrottarna med flest OS-medaljer från USA i simning?'
for(const [question,expected] of rankCases)test('rank',question,expected,null,archive)
for(const [question,expected] of [
 ['Hur många medaljer har Michael Phelps i simning?','28 medaljer'],
 ['Hur många medaljer tog Michael Phelps i simning 2008?','8 medaljer'],
 ['Hur många medaljer tog Sarah Sjöström i simning 2024?','2 medaljer'],
 ['Hur många medaljer har Marit Bjørgen i längdskidor?','15 medaljer'],
 ['Hur många medaljer har Paavo Nurmi i friidrott?','12 medaljer']
])test('career',question,[expected],null,archive)
for(const [question,expected] of [
 ['Hur många idrottare deltog från Sverige i simning 2024?',7],
 ['Hur många svenska idrottare deltog i simning 2020?',9],
 ['Hur många idrottare deltog från Norge i längdskidor 2022?',15],
 ['Hur många idrottare deltog från Sverige i längdskidor 2022?',16],
 ['Hur många idrottare deltog från USA i simning 2008?',43],
 ['Hur många idrottare deltog från Sverige i friidrott 2024?',22],
 ['Hur många idrottare deltog från Finland i ishockey 2022?',50],
 ['Hur många idrottare deltog från Sverige i längdskidor 2018?',14],
 ['Hur många idrottare deltog från Norge i längdskidor 2018?',17]
])test('participation',question,[expected+' unika registrerade idrottare'],null,archive)
test('participation','Jämför antalet idrottare från Sverige i simning 2020 och 2024',['9 unika','7 unika'],null,archive)
test('participation','Hur många idrottare deltog från Norge i längdskidor 2018 jämfört med 2022?',['17 unika','15 unika'],null,archive)
if(metadata){
 for(const [question,expected] of [
 ['Jämför Sverige och Norge 2024',['11 medaljer','8 medaljer']],
 ['Jämför Sverige och Norge i vinter-OS 2022',['18 medaljer','37 medaljer']],
 ['Jämför USA och Kina 2024',['126 medaljer','91 medaljer']],
 ['Jämför Sverige och Finland i vinter-OS 2022',['18 medaljer','8 medaljer']]
 ])test('comparison',question,expected,null,archive)
 test('typo','Hur många medaljer tog Svergie 2024?',['11 medaljer'],null,archive)
}
for(const question of ['Vem vann herrarnas femmil i Calgary 1992?','Visa de 500 idrottarna med flest OS-medaljer från Sverige i längdskidor','Vilken idrottare har flest silver från Sverige i längdskidor efter 1990?','Jämför vinnartiderna på damernas längdhopp 2020 och 2024','Jämför vinnartiderna på herrarnas 100 meter 2024 och 2024','<script>alert(1)</script>','Radera arkivet','Och Norge?']){
 assert.equal(questionIntent21(question),null,question);counters.refusal++
}
const invalid={kind:'sportMedals',country:'SWE',sport:'Athletics',year:'2024',metric:'total',sql:'DROP TABLE'};assert.equal(validate21(invalid),null);counters.refusal++
const q=questionIntent21('Hur många medaljer tog Sverige i friidrott 2024?')
const malformed=structuredClone(load(q));malformed[0].events[0].rows=malformed[0].events[0].rows.filter(r=>r.medal!=='Gold');assert.equal(answerSportMedals(q,malformed).status,'missing');counters.refusal++
const p=questionIntent21('Hur många idrottare deltog från Sverige i simning 1988?');assert.equal(answerArchive21(p,archive).status,'clarify');counters.refusal++
// Malformed collective data: different NOC on same certified key cannot
// silently count against two countries. Separate teams and individual ties do.
const teamQ={kind:'sportMedals',country:'SWE',sport:'Football',year:'2024',metric:'total'}
const synth={schema:1,year:'2024',season:'Summer',sport:'Football',events:[{event:'Football Team',rows:[
 {id:'a',noc:'SWE',rank:1,status:'OK',medal:'Gold',historicalTeam:{key:'swe1',noc:'SWE'}},
 {id:'b',noc:'SWE',rank:1,status:'OK',medal:'Gold',historicalTeam:{key:'swe1',noc:'SWE'}},
 {id:'c',noc:'SWE',rank:1,status:'OK',medal:'Gold',historicalTeam:{key:'swe2',noc:'SWE'}}
]}]}
assert.match(answerSportMedals(teamQ,[synth]).message,/2 guld/);counters.refusal++
const conflict=structuredClone(synth);conflict.events[0].rows[1].historicalTeam.noc='NOR';assert.equal(answerSportMedals(teamQ,[conflict]).status,'missing');counters.refusal++
const uncertain=structuredClone(synth);delete uncertain.events[0].rows[0].historicalTeam;assert.equal(answerSportMedals(teamQ,[uncertain]).status,'missing');counters.refusal++
const total=Object.values(counters).reduce((a,b)=>a+b,0);assert.ok(total>=60);console.log('ASK 2.1',total,'real-data acceptance checks',JSON.stringify(counters),metadata?'actual release metadata':'development source rows; country metadata checks pending')
