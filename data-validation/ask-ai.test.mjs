import assert from 'node:assert/strict'
import {onRequest} from '../cloudflare/ask-intent-function.mjs'
let calls=0,quota=0
const env={OS_ASK_FREE_ONLY:'confirmed-workers-free',AI:{run:async(model,options)=>{calls++;assert.equal(model,'@cf/zai-org/glm-4.7-flash');assert.equal(options.max_completion_tokens,160);assert.equal(options.tool_choice,'none');return {choices:[{message:{content:'{"kind":"rank","metric":"total","country":"NOR"}'}}]}}},OS_ASK_QUOTA:{prepare:()=>({bind:()=>({first:async()=>{quota++;return {n:1}}})})}}
const request=(question,origin='https://os-kollen.pages.dev')=>new Request('https://os-kollen.pages.dev/api/ask',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({question})})
const invoke=async(question,e=env,origin)=>onRequest({request:request(question,origin),env:e})
assert.equal((await invoke('Vem vann herrarnas femmil 1988?')).status,200)
assert.equal(calls,0)
assert.equal((await invoke('En fråga om medaljrekord',{})).status,503)
assert.equal((await invoke('En fråga om medaljrekord',env,'https://different.example')).status,403)
assert.equal((await invoke('<script>window.alert(1)</script>')).status,400)
assert.equal((await invoke('x'.repeat(250))).status,400)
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
