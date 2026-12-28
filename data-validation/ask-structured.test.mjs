import assert from 'node:assert/strict'
import {structuredProperty,structuredURL,parseStructuredClaim,relatedSourceLinks,safeOfficialLink} from '../public/ask-structured.mjs'
import {lookupExternal} from '../public/ask-external.mjs'
const qid='Q1234',entity={name:'Test Athlete',qid,wiki:[{lang:'sv',title:'Testidrottaren'},{lang:'en',title:'Test Athlete'}],identitySource:'https://www.olympedia.org/athletes/1234',birth:{iso:'1980-05-10',precision:11},officialSources:[{label:'FIS',url:'https://www.fis-ski.com/DB/general/athlete-biography.html?competitorid=1234&sectorcode=CC'},{label:'evil',url:'https://bad.example/test'}]}
const official='https://www.olympics.com/en/athletes/test-athlete',date=(iso,precision=11)=>({type:'time',value:{time:'+'+iso+'T00:00:00Z',precision,timezone:0,before:0,after:0,calendarmodel:'http://www.wikidata.org/entity/Q1985727'}})
const height={type:'quantity',value:{amount:'+1.78',unit:'http://www.wikidata.org/entity/Q11573'}}
const stmt=(property,value,opts={})=>({id:qid+'$12345678-1234-1234-1234-123456789abc',type:'statement',rank:'normal',mainsnak:{property,snaktype:'value',datavalue:value},references:[{snaks:{P854:[{snaktype:'value',datavalue:{type:'string',value:official}}]}}],...opts})
const body=(p,claims)=>({claims:{[p]:claims}})
assert.equal(structuredProperty({question:'När föddes Test Athlete?',entity}),'P569')
assert.equal(structuredProperty({question:'When did Test Athlete die?',entity}),'P570')
assert.equal(structuredProperty({question:'Hur lång är Test Athlete?',entity}),'P2048')
assert.equal(structuredProperty({question:'Hur många medaljer har Test Athlete?',entity}),null)
assert.equal(structuredProperty({question:'När föddes Test Athlete?',entity:{name:entity.name,qid}}),null)
assert.equal(structuredURL(qid,'P856'),null)
const u=new URL(structuredURL(qid,'P569'));assert.equal(u.origin,'https://www.wikidata.org');assert.equal(u.searchParams.get('entity'),qid);assert.equal(u.searchParams.get('property'),'P569');assert.equal(u.searchParams.get('action'),'wbgetclaims');assert.equal(u.searchParams.get('origin'),'*')
let a=parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-10'))]),entity,'P569')
assert.equal(a.status,'ok');assert.equal(a.summary,'Test Athlete: född 10 maj 1980.');assert.equal(a.kind,'structured');assert(a.verifiedAgainstArchive);assert.equal(a.sources[0].url,'https://www.wikidata.org/wiki/Q1234#P569');assert.equal(a.sources[0].license,'CC0');assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-10'))]),entity,'P569','en').summary,'Test Athlete: born 10 May 1980.')
assert(a.relatedSources.some(s=>s.url===official));assert(a.relatedSources.some(s=>s.url===entity.identitySource));assert(a.relatedSources.every(s=>s.attribution.includes('inte hämtad')))
assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-11'))]),entity,'P569').status,'conflict')
assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-10')),stmt('P569',date('1980-05-11'))]),entity,'P569').status,'conflict')
assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-11'),{rank:'deprecated'}),stmt('P569',date('1980-05-10'))]),entity,'P569').status,'ok')
assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-10'),{references:[]})]),entity,'P569').status,'ok')
assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-10'),{references:[]})]),{...entity,birth:{iso:'1980',precision:9}},'P569'),null)
assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-02-31'))]),entity,'P569'),null)
assert.equal(parseStructuredClaim(body('P569',[stmt('P569',date('1980-05-10'),{id:'Q4321$12345678-1234-1234-1234-123456789abc'})]),entity,'P569'),null)
assert.equal(parseStructuredClaim(body('P2048',[stmt('P2048',height)]),entity,'P2048').summary,'Test Athlete: registrerad längd 178 cm.')
assert.equal(parseStructuredClaim(body('P2048',[stmt('P2048',height,{qualifiers:{P585:[{}]}})]),entity,'P2048'),null)
assert.equal(parseStructuredClaim(body('P2048',[stmt('P2048',height,{references:[]})]),entity,'P2048'),null)
assert.equal(parseStructuredClaim(body('P2048',[stmt('P2048',{...height,value:{...height.value,unit:'http://www.wikidata.org/entity/Q11570'}})]),entity,'P2048'),null)
for(const bad of ['https://www.olympics.com.evil.example/en/athletes/test','http://www.olympics.com/en/athletes/test','https://user@www.olympics.com/en/athletes/test','https://www.olympics.com:8443/en/athletes/test','https://www.olympics.com/en/athletes/test?redirect=https://evil.example','https://www.olympics.com/en/athletes/test%2F..%2Fredirect','https://www.fis-ski.com/DB/general/athlete-biography.html?competitorid=1234&redirect=bad','https://www.fis-ski.com/DB/general/athlete-biography.html?competitorid=1234&competitorid=4321','https://www.olympics.com/api/internal','javascript:alert(1)','https://bit.ly/redirect'])assert.equal(safeOfficialLink(bad),null,bad)
assert.equal(safeOfficialLink(official),official);assert.equal(safeOfficialLink(entity.officialSources[0].url),entity.officialSources[0].url);assert.equal(relatedSourceLinks(entity).length,2)
let calls=[]
const request=fn=>async(url,options)=>{
 const u=new URL(url);calls.push(u);assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.referrerPolicy,'no-referrer');assert(['www.wikidata.org','sv.wikipedia.org','en.wikipedia.org'].includes(u.hostname))
 assert(!u.href.includes('Test%20Athlete%3F'));return fn(u,options)
}
const birthInput={question:'När föddes Test Athlete?',entity}
const res=await lookupExternal(birthInput,{fetchImpl:request(u=>{assert.equal(u.searchParams.get('property'),'P569');return Response.json(body('P569',[stmt('P569',date('1980-05-10'))]))})})
assert.equal(res.kind,'structured');assert.equal(res.status,'ok');assert.equal(calls.length,1)
calls=[];assert.equal((await lookupExternal(birthInput,{fetchImpl:request(()=>{throw Error('cache')})})).status,'ok');assert.equal(calls.length,0)
const conflict={...entity,birth:{iso:'1980-05-11',precision:11}}
assert.equal((await lookupExternal({...birthInput,entity:conflict},{fetchImpl:request(()=>{throw Error('cache')})})).status,'conflict');assert.equal(calls.length,0)
// Clean structured miss consumes one request, then exactly one reviewed article.
// An official reference is a link, never fetched by this module.
calls=[];const fallback=await lookupExternal({question:'Hur lång är Test Athlete?',entity},{fetchImpl:request(u=>u.hostname==='www.wikidata.org'?Response.json(body('P2048',[stmt('P2048',height,{references:[]})])):Response.json({query:{rightsinfo:{url:'https://creativecommons.org/licenses/by-sa/4.0/'},pages:[{ns:0,title:'Testidrottaren',pageprops:{wikibase_item:qid},lastrevid:432,revisions:[{revid:432}],extract:'Testidrottaren hade den uppmätta längden 178 cm.'}]}}))})
assert.equal(fallback.status,'ok');assert.equal(fallback.excerpt,true);assert.equal(calls.length,2)
const emptyModule=await import('../public/ask-external.mjs?test=structured-empty')
calls=[];const noArticle=await emptyModule.lookupExternal({question:'När dog Test Athlete?',entity},{fetchImpl:request(u=>u.hostname==='www.wikidata.org'?Response.json(body('P570',[])):Response.json({query:{rightsinfo:{url:'https://creativecommons.org/licenses/by-sa/4.0/'},pages:[]}}))})
assert.equal(noArticle.status,'not-found');assert.equal(calls.length,2);assert(noArticle.relatedSources.length===2)
// Rate limit from direct structured query must not fall through to Wikipedia.
const clean=await import('../public/ask-external.mjs?test=structured-denial')
calls=[];const limited=await clean.lookupExternal(birthInput,{fetchImpl:request(()=>new Response('',{status:429,headers:{'Retry-After':'600'}}))})
assert.equal(limited.status,'rate-limited');assert.equal(calls.length,1);assert.equal((await clean.lookupExternal({question:'Vad är elden?',topic:'olympic-flame'},{fetchImpl:request(()=>{throw Error('cooldown')})})).status,'rate-limited');assert.equal(calls.length,1)
console.log('Ask structured evidence: exact identity/property/rank/precision, conflict hold, CC0 reference, safe official links, two-request shared budget/cache and denial PASS')
