import assert from 'node:assert/strict'
import {editionsFor,matchProfileResults} from '../public/dossiers.mjs'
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

const start={year:'2024',season:'Summer',sport:'Swimming',event:'Final',id:'17',medal:'Gold'}
const missing={...start,event:'Other'}
const source={year:2024,season:'Summer',sport:'Swimming',events:[{event:'Final',title:'Final, herrar',rows:[{id:'17',rank:1,time:'42.10'},{id:'99',rank:2}]}]}
const matched=matchProfileResults([start,missing,{...start,id:'99'},{...start,year:'2020'}],[source])
assert.equal(matched[0].row.rank,1)
assert.equal(matched[0].title,'Final, herrar')
assert.equal(matched[1],null)
assert.equal(matched[2].row.rank,2)
assert.equal(matched[3],null)
assert.equal(matchProfileResults([start],[source,source])[0],null)
assert.deepEqual(matchProfileResults([start,missing],[]),[null,null])
console.log('PROFILE RESULT JOIN PASS')
