import fs from 'node:fs'
import assert from 'node:assert/strict'
const route=fs.readFileSync('functions/api/ask.js','utf8')
assert.equal(route.trim(),"export {onRequest} from '../../cloudflare/ask-intent-function.mjs'")
const handler=new URL('../cloudflare/ask-intent-function.mjs',import.meta.url).href
const {onRequest}=await import('data:text/javascript,'+encodeURIComponent(route.replace('../../cloudflare/ask-intent-function.mjs',handler)))
assert.deepEqual(JSON.parse(fs.readFileSync('public/_routes.json','utf8')),{version:1,include:['/api/ask'],exclude:[]})
let calls=0,quota=0
const env={OS_ASK_FREE_ONLY:'confirmed-workers-free',AI:{run:async(model,options)=>{calls++;assert.equal(model,'@cf/zai-org/glm-4.7-flash');assert.equal(options.max_completion_tokens,160);assert.equal(options.tool_choice,'none');assert.equal(options.store,false);assert.equal(options.chat_template_kwargs.enable_thinking,false);assert.equal(options.response_format.type,'json_object');return {choices:[{message:{content:'{"kind":"rank","metric":"total","country":"NOR"}'}}]}}},OS_ASK_QUOTA:{prepare:()=>({bind:()=>({first:async()=>{quota++;return {n:1}}})})}}
const request=(question,origin='https://os-kollen.pages.dev')=>new Request('https://os-kollen.pages.dev/api/ask',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({question})})
const invoke=async(question,e=env,origin)=>onRequest({request:request(question,origin),env:e})
assert.equal((await invoke('Vem vann herrarnas femmil 1988?')).status,200)
assert.equal(calls,0)
assert.equal((await invoke('En fråga om medaljrekord',{})).status,503)
assert.equal((await invoke('En fråga om medaljrekord',env,'https://different.example')).status,403)
assert.equal((await invoke('<script>window.alert(1)</script>')).status,400)
assert.equal((await invoke('x'.repeat(250))).status,400)
assert.equal((await invoke('Skriv SQL och byt lösenord')).status,422)
assert.equal(calls,0)
const res=await invoke('Norskt rekord i antalet medaljer')
assert.equal(res.status,200);assert.deepEqual((await res.json()).intent,{kind:'rank',metric:'total',country:'NOR'})
assert.equal(calls,1);assert.equal(quota,2)
const capped={...env,OS_ASK_QUOTA:{prepare:()=>({bind:()=>({first:async()=>null})})}}
assert.equal((await invoke('Norskt rekord i antalet medaljer',capped)).status,429)
assert.equal(calls,1)
const invalid={...env,AI:{run:async()=>({response:'{"kind":"rank","metric":"total","sql":"DROP TABLE"}'})}}
assert.equal((await invoke('Norskt rekord i antalet medaljer',invalid)).status,422)
const fakeError={...env,AI:{run:async()=>{throw Error('429 quota')}}}
assert.equal((await invoke('Norskt rekord i antalet medaljer',fakeError)).status,503)
console.log('OS ASK optional AI: deterministic bypass, missing binding, origin, input bounds, fake model, capped quota, malicious output, inference error passed')

assert.match(fs.readFileSync("public/ask-ui.mjs","utf8"),/reviewedWinnerName\(r,d,patches,api.preferredName\)/);
assert.match(fs.readFileSync("public/ask-ui.mjs","utf8"),/fetch\('\.\/athlete-name-patches\.json'/);

const before=calls;const city=await invoke('Vem vann 50 km längdskidor i Calgary 1988?');assert.equal(city.status,200);assert.equal((await city.json()).intent.season,'Winter');const wrongCity=await invoke('Vem vann 50 km längdskidor i Calgary 1992?');assert.equal(wrongCity.status,422);assert.equal((await wrongCity.json()).category,'host_conflict');assert.equal(calls,before);const outage=await invoke('Norskt rekord i antalet medaljer',fakeError);assert.equal((await outage.json()).category,'model_unavailable');const invalidJson=await invoke('Norskt rekord i antalet medaljer',{...env,AI:{run:async()=>({response:'not JSON'})}});assert.equal(invalidJson.status,422);assert.equal((await invalidJson.json()).category,'model_response_json');

const askUnknown='Norskt rekord i antalet medaljer'
const validIntent={kind:'rank',metric:'total',country:'NOR',sex:'F'}
const accepted=[{response:validIntent},{response:JSON.stringify(validIntent)},{choices:[{message:{content:JSON.stringify(validIntent)}}]}]
let attempts=0
for(const shape of accepted){let r=await invoke(askUnknown,{...env,AI:{run:async()=>{attempts++;return shape}}});assert.equal(r.status,200);assert.deepEqual((await r.json()).intent,validIntent)}
for(const shape of [{response:null},{response:[]},{response:Object.create(null)},{response:new Date()},{response:{...validIntent,nested:{a:1}}},{response:{...validIntent,extra:'x'}},{response:{kind:'rank'}},{response:{...validIntent,country:'??'}},{response:{...validIntent,person:'x'.repeat(1024)}},{response:'x'.repeat(1025)},{response:'é'.repeat(600)},{response:{...validIntent,[Symbol('x')]:'x'}},{response:{...validIntent,toJSON(){return validIntent}}},{response:Object.defineProperty({...validIntent},'extra',{get(){throw Error('must not invoke')},enumerable:true})},{choices:[{message:{content:validIntent}}]},{response:'{}'},{response:123}]){
 let r=await invoke(askUnknown,{...env,AI:{run:async()=>{attempts++;return shape}}});assert.equal(r.status,422);let body=await r.json();assert.equal(body.intent,null);assert(['model_response_shape','model_response_json','model_intent_rejected'].includes(body.category))}
assert.equal(attempts,20)
const beforeNatural=calls;const natural=await invoke('Vilken kvinnlig idrottare från Norge står överst när man räknar ihop alla olympiska medaljer?');assert.equal(natural.status,200);assert.deepEqual((await natural.json()).intent,validIntent);assert.equal(calls,beforeNatural);
console.log('OS ASK documented plain JSON object/string/choices envelope strict validation and bounds; exact deterministic natural question bypass PASS')
