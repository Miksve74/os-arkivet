import assert from 'node:assert/strict'
import {lookupExternal,externalLimits} from '../public/ask-external.mjs'
let calls=[]
const entity={name:'Test Athlete',qid:'Q1234',wiki:[{lang:'sv',title:'Testidrottaren'},{lang:'en',title:'Test Athlete'}]}
const input={question:'När föddes testidrottaren?',entity}
const response=(pages=[],rights='https://creativecommons.org/licenses/by-sa/4.0/deed.sv')=>Response.json({query:{pages,rightsinfo:{url:rights}}})
const page=(title='Testidrottaren',qid='Q1234',extract='Testidrottaren föddes den 10 maj 1980. Idrottaren tävlade i tre olika mästerskap.')=>({ns:0,title,lastrevid:432,revisions:[{revid:432}],pageprops:{wikibase_item:qid},extract})
const fetcher=fn=>async(url,options)=>{
 calls.push([new URL(url),options]);assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.referrerPolicy,'no-referrer')
 assert.equal(options.headers['Api-User-Agent'],'OS-kollen/2.0 (https://os-kollen.pages.dev/)')
 assert(['sv.wikipedia.org','en.wikipedia.org'].includes(new URL(url).hostname))
 assert.equal(new URL(url).searchParams.get('origin'),'*')
 assert(!new URL(url).href.includes(encodeURIComponent(input.question)))
 return fn(new URL(url),options)
}
const reset=()=>{calls=[]}
assert.equal((await lookupExternal({question:'Test',entity:{name:'https://example.com',qid:'Q123'}},{fetchImpl:fetcher(()=>{throw Error('not called')})})).status,'unsupported')
assert.equal((await lookupExternal({question:'Test',edition:{year:1956,season:'Summer',special:true}},{fetchImpl:fetcher(()=>{throw Error('not called')})})).status,'unsupported')
assert.equal((await lookupExternal({question:'Test',topic:'__proto__'},{fetchImpl:fetcher(()=>{throw Error('not called')})})).status,'unsupported')
assert.equal(calls.length,0)
// Valid Swedish article, exact identity and revision, genuine revision link and licensed attribution.
const r=await lookupExternal(input,{fetchImpl:fetcher(()=>response([page()]))})
assert.equal(r.status,'ok');assert.equal(r.language,'sv');assert.equal(r.sources.length,1);assert.equal(r.sources[0].revision,432);assert.equal(r.summary,'Testidrottaren föddes den 10 maj 1980.')
assert.equal(r.sources[0].url,'https://sv.wikipedia.org/w/index.php?oldid=432');assert(r.sources[0].historyUrl.includes('action=history'));assert.equal(r.sources[0].license,'CC BY-SA 4.0');assert.equal(r.provenance,'external');assert.equal(calls.length,1)
// Same validated subject cache, question only processed locally.
reset();assert.equal((await lookupExternal({...input,question:'Vem är testidrottaren?'},{fetchImpl:fetcher(()=>{throw Error('cached')})})).status,'ok');assert.equal(calls.length,0)
// Wrong QID in Swedish, exact English fallback.
reset();const other={name:'Another Athlete',qid:'Q1235',wiki:[{lang:'sv',title:'Andra Idrottaren'},{lang:'en',title:'Another Athlete'}]}
const en=await lookupExternal({question:'Vem är idrottaren?',entity:other},{fetchImpl:fetcher(u=>u.hostname.startsWith('sv')?response([page('Andra Idrottaren','Q333')]):response([page('Another Athlete','Q1235','Another Athlete is an international competitor and coach.')]))})
assert.equal(en.status,'ok');assert.equal(en.language,'en');assert.equal(calls.length,2)
// Search generator for known QID without reviewed title; never uses question.
reset();const e3={name:'Search Athlete',qid:'Q5555'}
const searched=await lookupExternal({question:'Vem är Search Athlete?',entity:e3},{fetchImpl:fetcher(u=>{assert.equal(u.searchParams.get('generator'),'search');assert.equal(u.searchParams.get('gsrsearch'),'Search Athlete');assert.equal(u.searchParams.get('gsrlimit'),'3');return response([page('Different Search Athlete','Q5556'),page('Search Athlete','Q5555','Search Athlete competed in a fictional international championship.')])})})
assert.equal(searched.status,'ok');assert.equal(searched.sources[0].title,'Search Athlete');assert.equal(calls.length,1)
// Disambiguation, wrong titles, duplicate candidates, unlicensed payload, bad revision, HTML injection, oversized responses.
for(const [i,make] of [
 [1,()=>response([{...page('Malformed1','Q9001'),pageprops:{wikibase_item:'Q9001',disambiguation:''}}])],
 [2,()=>response([page('Wrong2','Q9002')])],
 [3,()=>response([page('Malformed3','Q9003'),page('Malformed3','Q9003')])],
 [4,()=>response([page('Malformed4','Q9004')],'https://example.com/license')],
 [5,()=>response([{...page('Malformed5','Q9005'),lastrevid:0}])],
 [6,()=>response([page('Malformed6','Q9006','<script>fake source text</script>')])],
 [7,()=>new Response('x'.repeat(externalLimits.bytes+1),{headers:{'Content-Type':'application/json'}})]
]){
 reset();const out=await lookupExternal({question:'Vem är idrottaren?',entity:{name:'Malformed'+i,qid:'Q900'+i,wiki:[{lang:'sv',title:'Malformed'+i},{lang:'en',title:'Malformed'+i}]}},{fetchImpl:fetcher(make)})
 assert(['not-found','unavailable'].includes(out.status),JSON.stringify(out));assert.equal(out.sources.length,0);assert(calls.length<=2)
}
reset();const history=await lookupExternal({question:'Varför kallades spelen solskensolympiaden?',edition:{year:1912,season:'Summer'}},{fetchImpl:fetcher(u=>{assert.equal(u.searchParams.get('titles'),'Olympiska sommarspelen 1912');return response([page('Olympiska sommarspelen 1912','Q8118','Detta är en syntetisk testkälla. Spelen kallades solskensolympiaden på grund av det varma vädret.')])})})
assert.equal(history.status,'ok');assert(history.summary.includes('på grund'));assert.equal(calls.length,1)
reset();const related=await lookupExternal({question:'Vilken biljettprisnivå valde de för invigningen?',topic:'olympic-games'},{fetchImpl:fetcher(u=>response([page(u.searchParams.get('titles'),'Q5389','This is a fictional sample about unrelated sporting events. It provides no ticket pricing information.')]))})
assert.equal(related.status,'related');assert(related.sources.length===1);assert(calls.length===2)
// Abort before starting and during on-demand requests. No startup call or paid endpoint.
reset();const aborted=new AbortController();aborted.abort()
assert.equal((await lookupExternal({question:'Test',topic:'ioc'},{signal:aborted.signal,fetchImpl:fetcher(()=>{throw Error('not called')})})).status,'cancelled');assert.equal(calls.length,0)
const middle=new AbortController()
const abortPromise=lookupExternal({question:'Vem är ordförande?',topic:'ioc'},{signal:middle.signal,fetchImpl:fetcher((u,o)=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true})))})
setTimeout(()=>middle.abort(),20)
assert.equal((await abortPromise).status,'cancelled')
assert.equal(calls.length,1)
// Denial halts immediately, no other language or provider, shared cooldown.
reset();assert.equal((await lookupExternal({question:'Vad är elden?',topic:'olympic-flame'},{fetchImpl:fetcher(()=>new Response('',{status:429,headers:{'Retry-After':'600'}}))})).status,'rate-limited')
assert.equal(calls.length,1)
assert.equal((await lookupExternal({question:'Vad är flaggan?',topic:'olympic-flag'},{fetchImpl:fetcher(()=>{throw Error('not called')})})).status,'rate-limited');assert.equal(calls.length,1)
// Separate fresh module instance: 403 never attempts alternate language.
const deniedModule=await import('../public/ask-external.mjs?test=403')
reset();assert.equal((await deniedModule.lookupExternal({question:'Vad är elden?',topic:'olympic-flame'},{fetchImpl:fetcher(()=>new Response('',{status:403}))})).status,'rate-limited');assert.equal(calls.length,1)
// Total timeout covers all source I/O; no fallback or retry after expiration.
const timedModule=await import('../public/ask-external.mjs?test=timeout')
reset();const started=Date.now();assert.equal((await timedModule.lookupExternal({question:'Vad är elden?',topic:'olympic-flame'},{fetchImpl:fetcher((u,o)=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Error('timed out')),{once:true})))})).status,'unavailable')
assert.equal(calls.length,1);assert(Date.now()-started>=externalLimits.timeout-100);assert(Date.now()-started<externalLimits.timeout+2000)
console.log('Ask external evidence: exact QID and revision, verified titles/licence, SV/EN fallback, bounded search/cache/body, safe provenance, relevance, cancellation and denial cooldown PASS')
