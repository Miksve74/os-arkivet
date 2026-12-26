import '../public/delegations.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ranked,historyRows} from '../public/countries.mjs'
const source=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
const {sportMedalAwards,aggregateSportAwards}=Function(source.slice(source.indexOf('function sportAwardKind('),source.indexOf('let sportIndex='))+';return {sportMedalAwards,aggregateSportAwards}')()
const relay={year:'2022',season:'Winter',sport:'Biathlon',event:'Relay',medal:'Gold',noc:'SWE'}
const individual={...relay,event:'Individual',medal:'Silver'}
const awards=sportMedalAwards([{...relay,id:1},{...relay,id:2},{...individual,id:1},{...individual,id:2},{...individual,id:1},{...relay,id:3,noc:'NOR'}])
const [sweden]=aggregateSportAwards(awards,{country:'SWE',year:'2022',season:'Winter'})
assert.deepEqual([sweden.g,sweden.s,sweden.b,sweden.total],[1,2,0,3])
assert.deepEqual(ranked([['A',2,1,1,4],['B',2,1,1,4],['C',2,1,0,3],['D',1,3,2,6]]).map(r=>r.rank),[1,1,3,4])
const row={noc:'SWE',year:'1952',season:'Winter',gold:'2',silver:'1',bronze:'1',total:'4'}
const records=[row,{...row,season:'Summer'},{...row,noc:'NOR'},{...row,year:'1956'}]
assert.equal(historyRows(records,'SWE','','1952').length,2)
assert.equal(historyRows(records,'SWE','Winter','1952')[0].total,4)
assert.equal(historyRows(records,'SWE','Summer','1956').length,0)

import {countryStars} from '../public/countries.mjs'
const stars=countryStars([{...relay,id:1},{...relay,id:2},{...individual,id:1},{...relay,id:3,noc:'NOR'},{...relay,id:1,year:'2018'},{...relay,id:2,season:'Summer'},{...relay,id:2,sport:'Curling'}],{country:'SWE',year:'2022',season:'Winter',sport:'Biathlon'},r=>r.id,id=>({id}), (p,rows)=>({...p,total:rows.length}))
assert.deepEqual(stars.map(x=>[x.id,x.total]),[[1,2],[2,1]])
