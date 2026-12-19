import assert from 'node:assert/strict'
import {editionsFor} from '../public/dossiers.mjs'
const winter={year:'1952',season:'Winter',city:'Oslo'}
const summer={year:'1952',season:'Summer',city:'Helsingfors'}
const records=[{year:'1956',season:'Summer'},summer,winter,summer]
const all=editionsFor(records,[winter,summer])
assert.equal(all.length,3)
assert.deepEqual(all.find(g=>g.game===winter).indices,[2])
assert.deepEqual(all.find(g=>g.game===summer).indices,[1,3])
assert.equal(all.at(-1).year,'1956')
assert.equal(all.at(-1).game,undefined)
assert.deepEqual(editionsFor([],[]),[])

import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
const source=html.slice(html.indexOf('function summarizePerson('),html.indexOf('const verifiedCorrections='))
const summarize=Function(source+';return summarizePerson')()
const relay={...winter,sport:'Cross Country Skiing',event:'Relay',medal:'Gold'}
const rows=[relay,{...relay},{...relay,event:'Individual',medal:'Silver'},summer]
const groups=editionsFor(rows,[winter,summer])
const totals=groups.map(group=>summarize({},group.indices.map(i=>rows[i])))
assert.equal(totals.reduce((n,r)=>n+r.total,0),summarize({},rows).total)
assert.equal(totals.find(t=>t.g===1).s,1)
assert.equal(summarize({},rows).total,2)
