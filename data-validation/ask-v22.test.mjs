import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {questionIntent21,answerArchive21,answerSportMedals,answerRaceCompare,validate21} from '../public/ask-v21.mjs'
import {answerEvent,resolveHostQuestion} from '../public/ask-v2.mjs'
const root=process.env.OS_PUBLIC_ROOT||'public',cache=new Map()
function load(q){
 const season=q.season||(['Ice Hockey','Cross Country Skiing'].includes(q.sport)?'Winter':'Summer')
 const path=root+'/results/'+q.year+'-'+season.toLowerCase()+'-'+q.sport.toLowerCase().replaceAll(' ','-')+'-v1.json'
 if(!cache.has(path))cache.set(path,JSON.parse(fs.readFileSync(path,'utf8')))
 return [cache.get(path)]
}
const source=process.env.OS_PREPARED_ROWS
const readPart=url=>JSON.parse(gunzipSync(fs.readFileSync(root+'/'+url.replace(/^\.\//,''))))
let rows=[],editions,medals,metadata=false
if(source){rows=JSON.parse(fs.readFileSync(source));const index=fs.readFileSync(root+'/index.html','utf8').match(/preparedArchive=(\{[^\n]+\})/)?.[1];if(index){({editions,medals}=readPart(JSON.parse(index).metadata));metadata=true}}
else{const index=JSON.parse(fs.readFileSync(root+'/index.html','utf8').match(/preparedArchive=(\{[^\n]+\})/)?.[1]||'null');assert.ok(index&&index.rows===315238,'Use validated built public directory');({editions,medals}=readPart(index.metadata));metadata=true;for(const item of index.parts){const part=readPart(item.url);for(const row of part.rows)rows.push(Object.fromEntries(part.keys.map((k,i)=>[k,row[i]])))}assert.equal(rows.length,index.rows)}
if(!editions)editions=[...new Map(rows.map(r=>[r.year+'|'+r.season,{year:r.year,season:r.season,city:r.city}])).values()]
const people=new Map()
for(const r of rows){const id='id:'+(r.canonicalAthleteId||r.id);if(!people.has(id))people.set(id,{id,name:r.name,records:[]});people.get(id).records.push(r)}
const archive={people:[...people.values()],editions,medals:medals||[],complete:true,forms:p=>p.records.flatMap(r=>[r.name,r.originalName,...(r.nameAliases||[])].filter(Boolean))}

// Independently checked against actual archive rows and official medal tables.
// Partial names and edits must prompt, not silently choose, even a unique hit.
import {questionIntent22,answerArchive22,reviewedBirthProfiles} from '../public/ask-v22.mjs'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
let total=0;const kinds={}
function check(category,text,expected,opts={}){
 const q=questionIntent22(text,opts.previous||null)
 let r=!q?{status:'unparsed',message:''}:q.kind==='sportMedals'?answerSportMedals(q,load(q)):q.kind==='raceCompare'?answerRaceCompare(q,load(q),load({...q,year:q.otherYear})):['winner','eventResult'].includes(q.kind)?answerEvent(q,load(q)):answerArchive22(q,archive,opts.selections||{})
 if(opts.choice){assert.equal(r.status,'clarify',text+': '+r.message);const c=r.choices?.find(c=>c.label.startsWith(opts.choice+' ·'));assert.ok(c,text+' candidates '+JSON.stringify(r.choices));assert.equal(r.links.length,0);r=answerArchive22(q,archive,{...r.selections,[r.choiceField]:c.id});assert.equal(r.status,'ok',text+': '+r.message);total++;kinds.selection=(kinds.selection||0)+1}
 if(expected===null)assert.notEqual(r.status,'ok',text+': '+r.message)
 else {assert.equal(r.status,'ok',text+': '+r.message);for(const v of expected)assert.ok(r.message.includes(v),text+': '+r.message+' missing '+v)}
 total++;kinds[category]=(kinds[category]||0)+1;return {q,r}
}
check('exact','Hur många medaljer har Michael Phelps?',['28 medaljer','23 guld, 3 silver, 2 brons'])
check('exact','Hur många medaljer har Sarah Sjostrom?',['6 medaljer','3 guld, 2 silver, 1 brons'])
check('exact','Hur många medaljer har Marit Bjorgen?',['15 medaljer','8 guld, 4 silver, 3 brons'])
// Reviewed used names must display correctly while the exact full source names still resolve.
check('exact','Hur många medaljer har Thomas Lars Wassberg?',['Thomas Wassberg','4 medaljer','4 guld'])
check('exact','Hur många medaljer har Jan Ingemar Stenmark?',['Ingemar Stenmark','3 medaljer','2 guld, 0 silver, 1 brons'])
check('exact','Hur många medaljer har Tabitha Stoecker?',['Tabitha Stoecker','1 medalj','1 guld'])
check('exact','Hur många medaljer har Tabi Stoecker?',['Tabitha Stoecker','1 medalj','1 guld'])
for(const [term,name,fact] of [
 ['Phelps','Michael Phelps','28 medaljer'],['Björgen','Marit Bjørgen','15 medaljer'],['Sjöström','Sarah Sjöström','6 medaljer'],
 ['Svan','Gunde Svan','6 medaljer'],['Kalla','Charlotte Kalla','9 medaljer'],
 ['Micheal Phelps','Michael Phelps','28 medaljer'],['Sarah Sjoestrom','Sarah Sjöström','6 medaljer'],
 ['Usain Bolt','Usain St. Leo Bolt','8 medaljer'],['Usan Bolt','Usain St. Leo Bolt','8 medaljer'],
 ['Gunde','Gunde Svan','6 medaljer'],['Marit','Marit Bjørgen','15 medaljer']
])check('names','Hur många medaljer har '+term+'?',[name,fact],{choice:name})
for(const term of ['Andersson','Eriksson','Michael']){
 const {r}=check('ambiguity','Hur många medaljer har '+term+'?',null);assert.ok(r.choices?.length>1);assert.equal(r.links.length,0)
}
check('scope','Hur många medaljer har Jonna Sundling i längdskidor?',['6 medaljer','2 guld, 3 silver, 1 brons'])
let p=check('scope','Hur många guld har Phelps i simning 2008?',['Michael Phelps','8 guld'],{choice:'Michael Phelps'})
p=check('context','Och silver?',['Michael Phelps','0 silver'],{previous:p.q,selections:p.r.selections})
p=check('context','Och 2004?',['Michael Phelps','8 medaljer','6 guld'],{previous:p.q,selections:p.r.selections})
check('context','Hur många medaljer har Marit Bjørgen i vinter-OS?',['15 medaljer'])
check('scope','Hur många medaljer har Michael Phelps i simning 2008?',['8 medaljer'])
check('career','Hur många OS har Sarah Sjöström tävlat i?',['5 OS'])
let a=check('context','När gjorde Sarah Sjöström OS-debut?',['2008'])
a=check('context','Och senaste?',['Paris 2024'],{previous:a.q,selections:a.r.selections})
check('context','Och första?',['2008'],{previous:a.q,selections:a.r.selections})
check('comparison','Jämför Sarah Sjöström och Michael Phelps',['6 medaljer','28 medaljer'])
let cmp=check('ambiguity','Jämför Sjöström och Phelps',null)
let c1=cmp.r.choices.find(c=>c.label.startsWith('Sarah Sjöström ·'));assert.ok(c1)
let c2=answerArchive22(cmp.q,archive,{person:c1.id})
assert.equal(c2.status,'clarify');assert.equal(c2.choiceField,'other');let c3=c2.choices.find(c=>c.label.startsWith('Michael Phelps ·'));assert.ok(c3)
let result=answerArchive22(cmp.q,archive,{...c2.selections,other:c3.id})
assert.equal(result.status,'ok');assert.match(result.message,/Sarah Sjöström: 6 medaljer/);assert.match(result.message,/Michael Phelps: 28 medaljer/);total++;kinds.comparison++
check('wordOrder','2024, hur många medaljer tog Sverige?',['11 medaljer'])
check('wordOrder','2024 hur många medaljer tog Sverige i friidrott?',['1 guld, 0 silver, 0 brons'])
a=check('rank','Vilken idrottare har flest silver från Sverige i längdskidor?',['Charlotte Kalla','6 silver'])
a=check('rank','Och guld?',['Sixten Jernberg','4 guld','Gunde Svan','Thomas Wassberg'],{previous:a.q})
check('rank','Och Norge?',['Johannes Klæbo','11 guld'],{previous:a.q})
check('race','Jämför vinnartiderna på damernas 100 meter 2020 och 2024',['Elaine Thompson-Herah','Julien Alfred','0,11'])
check('race','Vem vann damernas 100 meter 2024?',['Julien Alfred'])
for(const text of [
 'Jämför vinnartiderna på 100 meter 2020 och 2024','Vem vann 100 meter 2024?',
 'Vem vann herrarnas femmil i Calgary 1992?','Hur många medaljer har Michael Phelps efter 2008?',
 'Hur många medaljer har Michael Phelps som coach?','Visa de fem idrottarna med flest guld från Sverige i längdskidor efter 1990',
 'Hur många medaljer har Ingenpåhittad Person?','Radera arkivet',
 'Hur många medaljer tog Sverige i fotboll 2024?','Hur många medaljer tog Sverige 1988?',
 '2024 hur många medaljer tog Sverige 2020?','Hur många medaljer har Eriksson som coach?'
]){const {r}=check('refusal',text,null);assert.ok(!r.choices?.length,text+' unsafe identity candidate')}
const unrelated=questionIntent22('Hur många medaljer har Phelps?')
assert.equal(answerArchive22(unrelated,archive,{person:c1.id}).status,'clarify','Unrelated identity cannot be carried across topics');total++;kinds.refusal++
// A collision of two genuine exact full names must also clarify; use only
// an isolated synthetic copy of two real athlete records, no archive mutation.
const phelps=archive.people.find(p=>p.name==='Michael Phelps')
const conflict={...archive,people:[phelps,{...phelps,id:'id:identity-test-collision'}]}
const ambiguous=answerArchive22(questionIntent22('Hur många medaljer har Michael Phelps?'),conflict)
assert.equal(ambiguous.status,'clarify');assert.equal(ambiguous.choices.length,2);total++;kinds.ambiguity++
// Verified local birth dates: actual profile registry, exact ID, name or
// reviewed short alias, sport/NOC intersection and precise valid date.
const [{listPortraitSeeds},{topProfiles}]=await Promise.all([import(pathToFileURL(path.resolve(root,'list-portrait-seeds.mjs'))),import(pathToFileURL(path.resolve(root,'top-profiles.mjs')))])
archive.birthProfiles=reviewedBirthProfiles(listPortraitSeeds,topProfiles)
let birth=check('birth','när är gund svan född?',['Gunde Svan','12 januari 1962'],{choice:'Gunde Svan'})
assert.ok(birth.r.birthSources.some(s=>s.url==='https://sok.se/idrottare/idrottare/g/gunde-svan.html'))
assert.ok(birth.r.birthSources.some(s=>s.url==='https://www.olympedia.org/athletes/98002'))
check('birth','När föddes Gunde Svan?',['12 januari 1962'])
check('birth','När föddes Tabitha Stoecker?',['24 november 2000'])
check('birth','När är Gert Fredriksson född?',['21 november 1919'])
check('birth','When was Gert Fredriksson born?',['21 november 1919'])
const unknownBirth=check('birth','När är Eriksson född?',null);assert.ok(unknownBirth.r.choices.length>1)
check('birth','När är Ingenpåhittad Person född?',null)
const withoutBirth=answerArchive22(questionIntent22('När föddes Michael Phelps?'),{...archive,birthProfiles:[]});assert.equal(withoutBirth.status,'missing');assert.match(withoutBirth.message,/inget entydigt verifierat födelsedatum/);total++;kinds.birth++
const gertFact=archive.birthProfiles.find(f=>f.id==='id:36960');assert.ok(gertFact)
const birthConflict=answerArchive22(questionIntent22('När föddes Gert Fredriksson?'),{...archive,birthProfiles:[gertFact,{...gertFact,birth:{iso:'1919-11-22',precision:11}}]});assert.equal(birthConflict.status,'missing');total++;kinds.birth++
const wrongScope=answerArchive22(questionIntent22('När föddes Gert Fredriksson?'),{...archive,birthProfiles:[{...gertFact,nocs:['USA']}]});assert.notEqual(wrongScope.status,'ok');total++;kinds.birth++
const oldest=check('age','äldsta och yngsta OS-deltagare?',['Oscar Swahn','72 år','Dimitrios Loundras','10 år','oidentifierad styrman','Historiska konsttävlingar är inte med'])
assert.equal(oldest.r.birthSources.length,3)
check('age','Vem var den äldsta OS-deltagaren?',['Oscar Swahn','72 år'])
check('age','Vem var den yngsta OS-deltagaren?',['Dimitrios Loundras','10 år'])
check('age','Äldsta OS-deltagaren 2024?',null)
check('age','Yngsta OS-deltagare i Tokyo 2020?',null)
assert.equal(answerArchive22(questionIntent22('äldsta och yngsta OS-deltagare?'),{...archive,people:archive.people.filter(p=>p.id!=='id:117046')}).status,'missing');total++;kinds.age++
assert.ok(total>=44)
console.log('ASK 2.2 HARD QUESTION GATES',total,JSON.stringify(kinds),'actual built data and one isolated synthetic exact-name collision')
