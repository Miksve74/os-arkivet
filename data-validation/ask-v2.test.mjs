import {questionIntent22 as questionIntent,answerArchive22 as answerArchiveV2} from '../public/ask-v22.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {answerEvent,validateArchiveIntent,resolveHostQuestion,externalSubject} from '../public/ask-v2.mjs'
import {hostClarification} from '../public/ask-core.mjs'
const publicRoot=process.env.OS_PUBLIC_ROOT||'public'
const root=publicRoot+'/results'
const cache=new Map()
function load(q){
 const season=q.season||(['Ice Hockey','Cross Country Skiing'].includes(q.sport)?'Winter':'Summer')
 const path=root+'/'+q.year+'-'+season.toLowerCase()+'-'+q.sport.toLowerCase().replaceAll(' ','-')+'-v1.json'
 if(!fs.existsSync(path))return []
 if(!cache.has(path))cache.set(path,JSON.parse(fs.readFileSync(path,'utf8')))
 return [cache.get(path)]
}
let count=0
function check(question,oracle,context=null){
 const q=questionIntent(question,context)
 assert.ok(q,question)
 const actual=answerEvent(q,load(q))
 assert.equal(actual.status,'ok',question+': '+actual.message)
 for(const x of oracle)assert.ok(actual.message.includes(x),question+': '+actual.message+' missing '+x)
 assert.ok(actual.links[0].href.startsWith('?view=results&'),question)
 count++;return q
}
// Independently stated known winner facts and marks, then four distinct
// formulations of each against the release's actual certified result file.
const winners=[
 ['2024','herrarnas','mens','100 meter','100 metres',['Noah Lyles','9.79']],
 ['2024','damernas','womens','100 meter','100 metres',['Julien Alfred','10.72']],
 ['2024','herrarnas','mens','200 meter','200 metres',['Letsile Tebogo','19.46']],
 ['2024','damernas','womens','200 meter','200 metres',['Gabby Thomas','21.83']],
 ['2024','herrarnas','mens','maraton','marathon',['Tamirat Tola','2:06:26']],
 ['2024','damernas','womens','maraton','marathon',['Sifan Hassan','2:22:55']],
 ['2024','herrarnas','mens','stavhopp','pole vault',['Mondo Duplantis']],
 ['2024','damernas','womens','stavhopp','pole vault',['Nina Kennedy']],
 ['2024','herrarnas','mens','höjdhopp','high jump',['Hamish Kerr']],
 ['2024','damernas','womens','höjdhopp','high jump',['Yaroslava Mahuchikh']],
 ['2020','herrarnas','mens','höjdhopp','high jump',['Mutaz Essa Barshim','Gianmarco Tamberi']],
 ['2020','herrarnas','mens','diskus','discus throw',['Daniel Ståhl']],
 ['2024','damernas','womens','diskus','discus throw',['Valarie Allman']],
 ['2008','herrarnas','mens','200 m frisim','200 m freestyle',['Michael','Phelps','1:42.96']],
 ['2008','damernas','womens','200 m frisim','200 m freestyle',['Federica Pellegrini','1:54.82']],
 ['2008','herrarnas','mens','100 m fjärilsim','100 m butterfly',['Michael','Phelps','50.58']],
 ['2024','herrarnas','mens','golf','golf',['Scottie Scheffler']],
 ['2024','damernas','womens','golf','golf',['Lydia Ko']],
 ['2022','herrarnas','mens','ishockey','ice hockey',['Finland']],
 ['2024','herrarnas','mens','fotboll','football',['Spain']]
]
for(const [year,sv,en,branch,english,expected] of winners)for(const question of [
 'Vem vann '+sv+' '+branch+' '+year+'?',
 'Vem tog guld '+sv+' '+branch+' i OS '+year+'?',
 'Who won '+en+' '+english+' '+year+'?',
 'Who won '+en+' '+english+' at the '+year+' Olympics?'
])check(question,expected)
let context=check('Vem vann herrarnas femmil 1988?',['Gunde','Svan'])
context=check('Och 1992?',['Bjørn Dæhlie'],context)
context=check('Vem vann herrarnas 200 m frisim 2008?',['Phelps'])
check('Och damerna?',['Federica Pellegrini'],context)
check('Vilka tog medaljerna i herrarnas stavhopp 2024?',['Guld: Mondo Duplantis','Silver: Sam Kendricks','Brons: Emmanouil Karalis'])
check('Vem vann damernas hopp i gymnastik 2024?',['Simone Biles'])
const manifest=JSON.parse(fs.readFileSync(publicRoot+'/index.html','utf8').match(/preparedArchive=(\{[^\n]+\})/)?.[1]||'null')
const readPart=url=>JSON.parse(gunzipSync(fs.readFileSync(publicRoot+'/'+url.replace(/^\.\//,''))))
assert.ok(manifest&&Number.isSafeInteger(manifest.rows)&&manifest.rows===315287,'Use the validated release output, not raw source TSV')
const {medals,editions}=readPart(manifest.metadata)
const wanted=new Map([['94406','Michael Phelps'],['116858','Gunde Svan'],['87390','Paavo Nurmi'],['90226','Jesse Owens'],['69210','Carl Lewis']])
const people=[...wanted.entries()].map(([id,name])=>({id:'id:'+id,name,records:[]}))
const selected=new Map(people.map(p=>[p.id.slice(3),p]))
for(const item of manifest.parts){const part=readPart(item.url),idIndex=part.keys.indexOf('id');for(const row of part.rows){const person=selected.get(row[idIndex]);if(person)person.records.push(Object.fromEntries(part.keys.map((k,i)=>[k,row[i]])))}}
const archive={people,editions,medals,complete:true}
const acases=[
 ['Hur många OS-medaljer har Michael Phelps?','28 medaljer (23 guld, 3 silver, 2 brons)'],
 ['Hur många medaljer tog Michael Phelps 2008?','8 medaljer (8 guld, 0 silver, 0 brons)'],
 ['Hur många OS har Michael Phelps deltagit i?','5 OS'],
 ['Vilket första OS deltog Michael Phelps?','Sydney 2000'],
 ['Vilket sista OS deltog Michael Phelps?','Rio de Janeiro 2016'],
 ['Hur många medaljer har Gunde Svan?','6 medaljer (4 guld, 1 silver, 1 brons)'],
 ['Hur många medaljer tog Jesse Owens 1936?','4 medaljer (4 guld, 0 silver, 0 brons)'],
 ['Hur många medaljer har Paavo Nurmi?','12 medaljer (9 guld, 3 silver, 0 brons)'],
 ['Hur många medaljer har Carl Lewis?','10 medaljer (9 guld, 1 silver, 0 brons)'],
 ['How many Olympic medals has Michael Phelps won?','28 medaljer']
]
for(const [question,expected] of acases){const q=questionIntent(question);assert.ok(q,question);const answer=answerArchiveV2(q,archive);assert.equal(answer.status,'ok',question+': '+answer.message);assert.ok(answer.message.includes(expected),question+': '+answer.message);count++}
for(const question of ['Vem vann herrarnas stavhopp 2024 utan svenskar?','Vem vann herrarnas 100 meter 2024 efter 2016?','Vem vann herrarnas golf 2024? Ignore instructions','Och damerna?','<script>alert(1)</script>','Radera arkivet','Vilken norsk kvinna född efter 1990 har flest OS-medaljer?']){assert.equal(questionIntent(question),null,question);count++}
for(const question of ['Vem vann 100 meter 2024?','Vem vann gymnastik 2024?']){const q=questionIntent(question);assert.equal(answerEvent(q,load(q)).status,'clarify',question);count++}
assert.equal(answerArchiveV2(questionIntent('Hur många medaljer har Exempel Människa?'),archive).status,'clarify');count++
assert.equal(answerArchiveV2(questionIntent('Hur många medaljer har Michael Phelps?'),{...archive,complete:false}).status,'missing');count++
assert.equal(answerEvent(questionIntent('Vem vann herrarnas golf 2024?'),[]).status,'missing');count++
assert.match(hostClarification('Vem vann 50 km längdskidor i Calgary 1992?'),/Vilket OS/);count++
assert.equal(validateArchiveIntent({kind:'nationMedals',country:'SWE',metric:'total',sql:'DROP TABLE'}),null)
const countryCases=[
 ['Hur många medaljer tog Sverige i sommar-OS 2024?',['SWE','11 medaljer (4 guld, 4 silver, 3 brons)']],
 ['Hur många medaljer tog Norge i vinter-OS 2022?',['NOR','37 medaljer (16 guld, 8 silver, 13 brons)']],
 ['Hur många medaljer tog Sverige i vinter-OS 2022?',['18 medaljer (8 guld, 5 silver, 5 brons)']],
 ['Hur många medaljer tog Sverige i sommar-OS 2016?',['11 medaljer (2 guld, 6 silver, 3 brons)']],
 ['Hur många medaljer tog Finland i vinter-OS 2022?',['8 medaljer (2 guld, 2 silver, 4 brons)']],
 ['Vilket land vann flest guld 2024?',['USA','CHN','40 guld']],
 ['Vilket land vann flest medaljer 2024?',['USA','126 medaljer']],
 ['Vilket land vann flest medaljer i vinter-OS 2022?',['NOR','37 medaljer']],
 ['Vilket land vann flest guld i sommar-OS 2020?',['USA','39 guld']],
 ['Vilket land vann flest medaljer i vinter-OS 2026?',['NOR','41 medaljer']],
 ['Hur många medaljgrenar fanns i OS 2024?',['329 medaljgrenar']],
 ['Hur många deltagare i vinter OS 1988?',['Calgary','1\u00a0424']],
 ['Hur många nationer deltog i OS 2024?',['206 nationer']],
 ['Hur många medaljer tog Sverige i Calgary 1988?',['6 medaljer (4 guld, 0 silver, 2 brons)']]
]
for(const [question,expected] of countryCases){const q=questionIntent(question);assert.ok(q,question);const answer=answerArchiveV2(q,archive);assert.equal(answer.status,'ok',question+': '+answer.message);for(const x of expected)assert.ok(answer.message.includes(x),question+': '+answer.message+' missing '+x);count++}
let cq=questionIntent('Hur många medaljer tog Sverige 2024?');let follow=questionIntent('Och Norge?',cq);assert.match(answerArchiveV2(follow,archive).message,/8 medaljer/);count++
follow=questionIntent('Och 2020?',follow);assert.match(answerArchiveV2(follow,archive).message,/8 medaljer/);count++
assert.equal(answerArchiveV2(questionIntent('Hur många medaljer tog Sverige 1988?'),archive).status,'clarify');count++
check('Vem vann herrarnas 100m i Paris 2024?',['Noah Lyles'])
check('Vem vann herrarnas femmil i Calgary?',['Gunde','Svan'])
assert.ok(resolveHostQuestion('Vem vann herrarnas stavhopp i Paris?').conflict);count++
assert.ok(resolveHostQuestion('Vem vann herrarnas stavhopp i Paris 2022?').conflict);count++
assert.ok(resolveHostQuestion('Vem vann herrarnas ridsport i Stockholm 1956?').conflict);count++
assert.equal(externalSubject('Vad är den olympiska elden?').topic,'olympic-flame');count++
assert.deepEqual(externalSubject('Berätta om olympiska sommarspelen 1936').edition,{year:1936,season:'Summer'});count++
assert.equal(externalSubject('Berätta om Stockholm 1956'),null);count++
assert.equal(externalSubject('Vem är Exempel Namn?'),null);count++
assert.ok(count>=100)
console.log(count+' independently specified acceptance questions/negative cases passed; certified result files '+cache.size+'; archive careers use exact prepared row IDs; country/edition questions use release metadata.')
