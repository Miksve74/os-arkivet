import assert from 'node:assert/strict'
import fs from 'node:fs'
import {localizePresentation,replacements} from '../scripts/localize-legacy-presentation-addendum.mjs'
const source=fs.readFileSync(process.env.OS_LOCALE_INDEX||'public/index.html','utf8')
const result=localizePresentation(source)
assert.equal(result.report.edits,26)
assert.equal(result.report.applied+result.report.already,26)
assert.ok(Object.keys(result.report.protectedPayloads).length>=18)
const second=localizePresentation(result.after)
assert.equal(second.report.applied,0);assert.equal(second.report.already,26);assert.equal(second.after,result.after)
assert.throws(()=>localizePresentation(result.after.replace(replacements[0].b,replacements[0].b+'\n').replace('function resultBadgeHTML(r){','function resultBadgeHTML (r){')),/source drift/)
const prelude="const osLocaleEnglish=()=>locale==='en',osUi=(a,b)=>osLocaleEnglish()?b:a,esc=x=>String(x??''),resultPlace=r=>r.rank??'–',countryName=n=>n==='SWE'?'Sverige':n,osDisplayCountry=n=>osLocaleEnglish()&&n==='SWE'?'Sweden':countryName(n),iso={SWE:'SE'},flagHTML=()=>'',resultPerson=r=>r.name,teamSortRow=rows=>rows[0],compareTeamRows=()=>0,matchesNoc=(r,c)=>!c||(typeof r==='string'?r:r.noc)===c,resultTime=r=>r.time||'–',compareResultRows=(a,b)=>a.rank-b.rank,resolveScopedResultPerson=(r,d,e)=>r,resultSections=e=>[e],window={osLocaleUi:{eventLabel:(raw,title,sport)=>osLocaleEnglish()?raw.replace(sport+' ',''):title}};const teamEnglishNames=new Intl.DisplayNames(['en'],{type:'region'});"
const noteHelpers=source.slice(source.indexOf('function resultNoteText(value)'),source.indexOf('function osDisplayCountry(code,year)'));
const compile=which=>new Function('locale','fixture',prelude+(which==='b'?"const enResultNotes={'Original Swedish note':'Translated fixture note','Källa original text':'Original source text'};"+noteHelpers:'')+replacements.slice(0,7).map(x=>x[which]).join('\n')+"return {badge:resultBadgeHTML(fixture.events[0].rows[0]),table:fullResultsHTML(fixture)}")
const old=compile('a'),localized=compile('b')
const fixtures=[{"year":"2024","season":"Summer","sport":"Athletics","note":"Källa original text","source":"Olympedia exact","events":[{"event":"Athletics Men's 100 metres","title":"100 meter herrar","date":"2024","resultType":"rank","detailLevel":"classification","note":"Original Swedish note","rows":[{"id":"p1","name":"Axel","rank":1,"medal":"Gold","status":"OK","noc":"SWE"}]}]},{"year":"2022","season":"Winter","sport":"Cross Country Skiing","note":"Källa original text","source":"Olympedia exact","events":[{"event":"Cross Country Skiing Men's Relay","title":"Stafett herrar","date":"2022","resultProfile":"cross-country-team","note":"Original Swedish note","rows":[{"id":"p0","name":"Athlete 0","rank":1,"medal":"Gold","status":"OK","noc":"SWE","teamOrder":1,"time":"2:56.2"},{"id":"p1","name":"Athlete 1","rank":1,"medal":"Gold","status":"OK","noc":"SWE","teamOrder":2,"time":"2:56.2"},{"id":"p2","name":"Athlete 2","rank":1,"medal":"Gold","status":"OK","noc":"SWE","teamOrder":3,"time":"2:56.2"},{"id":"p3","name":"Athlete 3","rank":1,"medal":"Gold","status":"OK","noc":"SWE","teamOrder":4,"time":"2:56.2"},{"id":"p4","name":"Athlete 4","rank":1,"medal":"Gold","status":"OK","noc":"SWE","teamOrder":5,"time":"2:56.2"},{"id":"p5","name":"Athlete 5","rank":1,"medal":"Gold","status":"OK","noc":"SWE","teamOrder":6,"time":"2:56.2"},{"id":"p6","name":"Athlete 6","rank":1,"medal":"Gold","status":"OK","noc":"SWE","teamOrder":7,"time":"2:56.2"}]}]}]
for(const f of fixtures){
 const original=JSON.stringify(f)
 const sv=old('sv',f),sv2=localized('sv',f),en=localized('en',f)
 assert.deepEqual(sv2,sv);assert.equal(JSON.stringify(f),original)
 assert.match(en.badge,/Gold, place 1/);assert.match(en.table,/title="Original Swedish note">Translated fixture note/);assert.match(en.table,/title="Källa original text">Original source text/);assert.match(en.table,/Source: Olympedia exact/)
 assert.match(en.table,/<th>Place<\/th>/)
 if(f.sport==='Athletics'){assert.match(en.table,/Men's 100 metres/);assert.match(en.table,/>Axel</)}
 else{assert.match(en.table,/Men's Relay/);assert.match(en.table,/Team roster/);assert.match(en.table,/>Sweden</);assert.match(en.table,/7 participants/);assert.match(en.table,/>Athlete 6</)}
}
console.log('Legacy presentation addendum: exact immutable payloads, idempotent transform, drift guard, identical Swedish single/team output and English source-preserving results PASS')
