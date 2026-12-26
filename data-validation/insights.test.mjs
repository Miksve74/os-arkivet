import '../public/delegations.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {highlights,delta} from '../public/insights.mjs'
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
const source=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const rank=Function(source('function summarizePerson(','const verifiedCorrections=')+source('function rankOlympians(','function bindCountryPicker(')+';return rankOlympians')()
const medal=(event,medal,noc='SWE',season='Winter')=>({sport:'Ski',year:'1952',season,noc,event,medal})
const people=[['A',[medal('Relay','Gold'),medal('Relay','Gold')]],['B',[medal('1','Silver'),medal('2','Silver')]],['C',[medal('Relay','Gold')]],['D',[medal('1','Gold','NOR')]],['E',[medal('3','Gold','SWE','Summer')]]].map(([name,records])=>({name,id:name,records}))
const filters={country:'SWE',season:'Winter',sport:'Ski'}
assert.deepEqual(rank(people,filters,'gold').map(r=>[r.name,r.rank]),[['A',1],['C',1],['B',3]])
assert.deepEqual(rank(people,filters,'total').map(r=>[r.name,r.rank]),[['B',1],['A',2],['C',2]])
assert.equal(rank(people,{...filters,year:'1956'}).length,0)
const a=['1952 Sommar',2,1,1,4],b=['1952 Vinter',1,3,0,4]
assert.deepEqual(highlights([a,b]),{totals:[3,4,1,8],best:[a[0],b[0]],max:4})
assert.deepEqual(delta(a,b),[-1,2,-1,0])
assert.deepEqual(highlights([]).best,[])

import {countryRanking} from '../public/insights.mjs'
const teams=[{noc:'A',g:2,s:0,b:0,total:2},{noc:'B',g:1,s:2,b:0,total:3},{noc:'C',g:2,s:0,b:0,total:2}]
assert.deepEqual(countryRanking(teams,'total').map(x=>[x.noc,x.rank]),[['B',1],['A',2],['C',2]])
assert.deepEqual(countryRanking(teams,'gold').map(x=>x.rank),[1,1,3])
