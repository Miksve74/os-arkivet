import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {setLocale} from '../public/i18n.mjs'
import {questionIntent22 as ask,answerArchive22,reviewedBirthProfiles} from '../public/ask-v22.mjs'
import {reviewedWinnerName} from '../public/ask-core.mjs'
import {answerEvent} from '../public/ask-v2.mjs'
import {answerSportMedals,answerRaceCompare} from '../public/ask-v21.mjs'
const root=process.env.OS_PUBLIC_ROOT||'public'
const html=fs.readFileSync(root+'/index.html','utf8')
const manifest=JSON.parse(html.match(/preparedArchive=(\{[^\n]+\})/)?.[1]||'null')
assert.equal(manifest?.rows,315313,'Use validated built public directory; verified Homan and false ski cross duplication suppression retained')
const resultFiles=JSON.parse(html.match(/const resultFiles=(\{[^\n]+?\});/)?.[1]||'null');assert(resultFiles);assert.equal(resultFiles['2016|Summer|Handball'],'./results/2016-summer-handball-v2.json')
const readPart=url=>JSON.parse(gunzipSync(fs.readFileSync(root+'/'+url.replace(/^\.\//,''))))
const {editions,medals}=readPart(manifest.metadata),people=new Map(),cache=new Map()
let count=0
for(const item of manifest.parts){const part=readPart(item.url);for(const row of part.rows){count++;const r=Object.fromEntries(part.keys.map((k,i)=>[k,row[i]]));const id='id:'+(r.canonicalAthleteId||r.id);if(!people.has(id))people.set(id,{id,name:r.name,records:[]});people.get(id).records.push(r)}}
assert.equal(count,manifest.rows)
const [{listPortraitSeeds},{topProfiles}]=await Promise.all([import(pathToFileURL(path.resolve(root,'list-portrait-seeds.mjs'))),import(pathToFileURL(path.resolve(root,'top-profiles.mjs')))])
const archive={people:[...people.values()],editions,medals,complete:true,forms:p=>p.records.flatMap(r=>[r.name,r.originalName,...(r.nameAliases||[])].filter(Boolean)),birthProfiles:reviewedBirthProfiles(listPortraitSeeds,topProfiles)}
const winterSports=new Set(['Ice Hockey','Cross Country Skiing'])
function load(q){const season=q.season||(winterSports.has(q.sport)?'Winter':'Summer');const source=resultFiles[`${q.year}|${season}|${q.sport}`];if(!source)return [];const file=root+'/'+source.replace(/^\.\//,'')
if(!cache.has(file))cache.set(file,fs.existsSync(file)?[JSON.parse(fs.readFileSync(file,'utf8'))]:[])
return cache.get(file)}
const patches=JSON.parse(fs.readFileSync(root+'/athlete-name-patches.json','utf8'))
const verifiedResultNames=JSON.parse(html.match(/(?:const |let )?verifiedResultNames\s*=\s*(\[[^\n]*\])/)[1])
const prefer=(r,d)=>reviewedWinnerName(r,d,patches,(row,edition)=>{const hits=verifiedResultNames.filter(p=>p.id&&String(p.id)===String(row.id)&&p.noc===row.noc&&p.season===edition.season&&p.sport===edition.sport&&p.original===row.name&&!p.verifiedScopes);return hits.length===1?hits[0].name:row.name})
function answer(q,selections={}){return q.kind==='sportMedals'?answerSportMedals(q,load(q)):q.kind==='raceCompare'?answerRaceCompare(q,load(q),load({...q,year:q.otherYear}),prefer):['winner','eventResult'].includes(q.kind)?answerEvent(q,load(q),prefer):answerArchive22(q,archive,selections)}
const cases=[
  [
    "Who won the men's 100 m at the 2024 Olympics?",
    {
      "kind": "eventResult",
      "sport": "Athletics",
      "event": "100 m",
      "year": "2024",
      "sex": "M",
      "metric": "winner"
    }
  ],
  [
    "Who won the medals in the women's pole vault 2024?",
    {
      "kind": "eventResult",
      "event": "pole vault",
      "sex": "F",
      "metric": "podium"
    }
  ],
  [
    "Who won the men's marathon in Paris 2024?",
    {
      "kind": "eventResult",
      "event": "marathon",
      "sex": "M",
      "season": "Summer",
      "year": "2024"
    }
  ],
  [
    "How many medals did Sweden win at the 2024 Summer Olympics?",
    {
      "kind": "nationMedals",
      "country": "SWE",
      "year": "2024",
      "season": "Summer",
      "metric": "total"
    }
  ],
  [
    "How many gold medals has Michael Phelps won?",
    {
      "kind": "athleteInfo",
      "person": "michael phelps",
      "metric": "gold"
    }
  ],
  [
    "Who is the oldest Olympian?",
    {
      "kind": "ageRecords",
      "metric": "oldest"
    }
  ],
  [
    "Which athletes have won medals at both the Summer and Winter Olympics?",
    {
      "kind": "bothSeasons"
    }
  ],
  [
    "Who has won the most Olympic medals?",
    {
      "kind": "rank",
      "metric": "total"
    }
  ],
  [
    "How many athletes competed from Sweden at the 2024 Olympics?",
    {
      "kind": "participation",
      "country": "SWE",
      "year": "2024"
    }
  ],
  [
    "Compare Sweden and Norway at the 2022 Winter Olympics",
    {
      "kind": "countryCompare",
      "country": "SWE",
      "other": "NOR",
      "season": "Winter",
      "year": "2022"
    }
  ],
  [
    "Compare the winning times in the men's 100 m 2020 and 2024",
    {
      "kind": "raceCompare",
      "year": "2020",
      "otherYear": "2024",
      "sex": "M"
    }
  ],
  [
    "How many Olympics did Gunde Svan compete in?",
    {
      "kind": "athleteInfo",
      "person": "gunde svan",
      "metric": "games"
    }
  ],
  [
    "When did Gunde Svan make his Olympic debut?",
    {
      "kind": "athleteInfo",
      "person": "gunde svan",
      "metric": "first"
    }
  ],
  [
    "Who won the men's 50 km cross country skiing at Calgary 1988?",
    {
      "kind": "winner",
      "event": "50 km",
      "sex": "M",
      "season": "Winter",
      "year": "1988"
    }
  ],
  [
    "Who is the youngest Olympic athlete ever?",
    {
      "kind": "ageRecords",
      "metric": "youngest"
    }
  ],
  [
    "Who were the oldest and youngest Olympians?",
    {
      "kind": "ageRecords",
      "metric": "both"
    }
  ],
  [
    "Which Swedish athletes have won medals in both summer and winter Olympics?",
    {
      "kind": "bothSeasons",
      "country": "SWE"
    }
  ],
  [
    "Which countries have never won Olympic gold?",
    {
      "kind": "noGold"
    }
  ],
  [
    "When was Gunde Svan born?",
    {
      "kind": "birth",
      "person": "gunde svan"
    }
  ],
  [
    "How many medals did Norway win in cross country skiing at the 2022 Winter Olympics?",
    {
      "kind": "sportMedals",
      "sport": "Cross Country Skiing",
      "country": "NOR",
      "year": "2022",
      "season": "Winter"
    }
  ],
  [
    "How many medals has Marit Bjørgen won in cross country skiing?",
    {
      "kind": "athleteScope",
      "sport": "Cross Country Skiing",
      "person": "marit bjorgen"
    }
  ],
  [
    "Compare Gunde Svan and Sixten Jernberg",
    {
      "kind": "compare",
      "person": "gunde svan",
      "other": "sixten jernberg"
    }
  ],
  [
    "Which country won most medals in the 2024 Olympics?",
    {
      "kind": "nationRank",
      "year": "2024"
    }
  ],
  [
    "Top 5 athletes with most medals in swimming",
    {
      "kind": "rankList",
      "sport": "Swimming",
      "limit": "5"
    }
  ],
  [
    "Top 3 Olympians most gold in Norway",
    {
      "kind": "rankList",
      "country": "NOR",
      "limit": "3",
      "metric": "gold"
    }
  ],
  [
    "Who won the women's high jump in 2024?",
    {
      "kind": "eventResult",
      "event": "high jump",
      "sex": "F",
      "year": "2024"
    }
  ],
  [
    "Who won the men's 200 metres in 2024?",
    {
      "kind": "eventResult",
      "event": "200 m",
      "sex": "M"
    }
  ],
  [
    "Who won the women's 100 m butterfly in 2024?",
    {
      "kind": "eventResult",
      "event": "100 butterfly",
      "sex": "F"
    }
  ],
  [
    "Who medalled in the men's golf in 2024?",
    {
      "kind": "eventResult",
      "sport": "Golf",
      "metric": "podium",
      "sex": "M"
    }
  ],
  [
    "Who won the women's ice hockey at the 2022 Winter Olympics?",
    {
      "kind": "eventResult",
      "sport": "Ice Hockey",
      "sex": "F",
      "year": "2022",
      "season": "Winter"
    }
  ],
  [
    "How many silver medals did Sweden win at the 2018 Winter Olympics?",
    {
      "kind": "nationMedals",
      "metric": "silver",
      "country": "SWE",
      "year": "2018"
    }
  ],
  [
    "How many bronze medals did Canada win at the 2020 Summer Olympics?",
    {
      "kind": "nationMedals",
      "metric": "bronze",
      "country": "CAN",
      "year": "2020"
    }
  ],
  [
    "How many athletes competed at the 2024 Olympics?",
    {
      "kind": "edition",
      "metric": "participants",
      "year": "2024"
    }
  ],
  [
    "How many countries were there at the 2016 Olympics?",
    {
      "kind": "edition",
      "metric": "nocs",
      "year": "2016"
    }
  ],
  [
    "How many medal events were there at the 2024 Olympics?",
    {
      "kind": "edition",
      "metric": "medal_events",
      "year": "2024"
    }
  ],
  [
    "How many Swedish athletes competed at the 2024 Summer Olympics?",
    {
      "kind": "participation",
      "country": "SWE",
      "year": "2024"
    }
  ],
  [
    "How many athletes competed in swimming in 2024?",
    {
      "kind": "participation",
      "sport": "Swimming",
      "year": "2024"
    }
  ],
  [
    "Compare the number of athletes from Sweden 2020 and 2024",
    {
      "kind": "participationCompare",
      "country": "SWE",
      "year": "2020",
      "otherYear": "2024"
    }
  ],
  [
    "How many Olympics has Sarah Sjöström competed in?",
    {
      "kind": "athleteInfo",
      "person": "sarah sjostrom",
      "metric": "games"
    }
  ],
  [
    "Which Olympics has Sarah Sjöström competed in?",
    {
      "kind": "athleteInfo",
      "person": "sarah sjostrom",
      "metric": "games"
    }
  ],
  [
    "Who won the men's long jump in 2016?",
    {
      "kind": "eventResult",
      "event": "long jump",
      "sex": "M",
      "year": "2016"
    }
  ],
  [
    "Who won the women's discus throw in 2016?",
    {
      "kind": "eventResult",
      "event": "discus",
      "sex": "F"
    }
  ],
  [
    "Who won the women's 400 m freestyle at the 2024 Olympics?",
    {
      "kind": "eventResult",
      "event": "400 freestyle",
      "sex": "F"
    }
  ],
  [
    "Who won the men's javelin throw in 2024?",
    {
      "kind": "eventResult",
      "event": "javelin",
      "sex": "M"
    }
  ],
  [
    "Which country has won most gold medals at the Winter Olympics?",
    {
      "kind": "nationRank",
      "season": "Winter",
      "metric": "gold"
    }
  ],["Who is Norway's most decorated female Olympian?",{"kind":"rank","country":"NOR","sex":"F","metric":"total"}],["Which woman has won the most Olympic medals from Sweden?",{"kind":"rank","country":"SWE","sex":"F","metric":"total"}]
]
let ok=0,nonOk=[]
for(const [question,expected] of cases){
 setLocale('en',{reload:false});const q=ask(question);assert.ok(q,question)
 for(const [k,v] of Object.entries(expected))assert.equal(q[k],v,question+' '+k)
 const en=answer(q);setLocale('sv',{reload:false});const sv=answer(q)
 assert.equal(en.status,sv.status,question+' status')
 assert.deepEqual(en.links.map(l=>l.href),sv.links.map(l=>l.href),question+' result links')
 assert.deepEqual(en.choices?.map(c=>c.id),sv.choices?.map(c=>c.id),question+' choice IDs')
 if(en.status==='ok')ok++;else nonOk.push([question,en.status,en.message])
}
assert.equal(ok,cases.length,JSON.stringify(nonOk))
console.log('English case count',cases.length,'verified answers',ok,'safe holds',nonOk)
setLocale('en',{reload:false})
function check(question,parts,previous,selections){const q=ask(question,previous);assert.ok(q,question);const r=answer(q,selections);assert.equal(r.status,'ok',question+' '+r.message);for(const p of parts)assert.ok(r.message.includes(p),question+' '+r.message+' missing '+p);return {q,r}}
let result=check("Who won the men's 100 m at the 2024 Olympics?",['Noah Lyles'])
check('And the women?',['Julien Alfred'],result.q)
check("Who won the men's 50 km cross country skiing at Calgary 1988?",['Gunde Svan','2:04:30.9'])
check('How many medals has Michael Phelps won?',['28 medals','23 gold, 3 silver, 2 bronze'])
check('How many medals has Marit Bjørgen won?',['15 medals','8 gold, 4 silver, 3 bronze'])
check('How many medals did Sweden win at the 2024 Summer Olympics?',['11 medals'])
check('How many medals did Norway win in cross country skiing at the 2022 Winter Olympics?',['5 gold, 1 silver, 2 bronze'])
check('When was Gunde Svan born?',['12 January 1962'])
check('Who were the oldest and youngest Olympians?',['Oscar Swahn','age 72','Dimitrios Loundras','age 10','Historical art competitions are excluded'])
check("Compare the winning times in the women's 100 m 2020 and 2024",['Elaine Thompson-Herah','Julien Alfred','seconds faster'])
const partial=ask('How many medals does Svan have?'),ambig=answer(partial)
assert.equal(ambig.status,'clarify');assert.equal(ambig.links.length,0)
const choice=ambig.choices.find(c=>c.label.startsWith('Gunde Svan ·'));assert.ok(choice)
assert.equal(answer(partial,{person:choice.id}).status,'ok')
assert.equal(answer(ask('Compare Michael Phelps and Michael Phelps')).status,'clarify')
const same=archive.people.find(p=>p.name==='Michael Phelps')
assert.equal(answerArchive22(ask('How many medals has Michael Phelps won?'),{...archive,people:[same,{...same,id:'id:test-collision'}]}).status,'clarify')
for(const x of ["Who won the men's 100m in Paris 2020?","Who won the men's 50 km cross country skiing at Calgary 1992?","How many medals did Sweden win after 2020?","Who won 100m in 2024 excluding dopers?","And the women?","Who won 100m in 2024 and 2020?"]){assert.equal(ask(x),null,x)}
assert.equal(answer(ask('How many medals has Uninvented Person won?')).status,'clarify')
assert.equal(answerArchive22(ask('When was Michael Phelps born?'),{...archive,birthProfiles:[]}).status,'missing')
console.log('English real-data facts, gender follow-up, exact-link equivalence, ambiguous identity selection, host/refusal and source holds: PASS')
setLocale('sv',{reload:false})
