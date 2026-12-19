import {searchIndex,rankPeople,shareUrl,readShareTarget} from '../public/discover.mjs'
import assert from 'node:assert/strict'
const find=searchIndex({
 games:[{label:'Oslo 1952 · Vinter'},{label:'Helsingfors 1952 · Sommar'}],
 sports:[{label:'Längdskidor',alias:'Cross Country Skiing'}],
 countries:[{label:'Sverige',alias:'SWE Sweden'}]})
assert.equal(find('1952').length,2)
assert.equal(find('som 1952')[0].label,'Helsingfors 1952 · Sommar')
assert.equal(find('langd')[0].label,'Längdskidor')
assert.equal(find('SWE')[0].label,'Sverige')
assert.equal(find('Sjöst',[{label:'Sarah Sjöström'}])[0].label,'Sarah Sjöström')
assert.deepEqual(find('   '),[])
assert.deepEqual(find('xyz'),[])

const prominent={name:'Anna Andersson',tokens:['anna','andersson']}
const exact={name:'Ann Anders',tokens:['ann','anders']}
const forms=p=>[p.name.toLowerCase()]
assert.deepEqual(rankPeople([prominent,exact],['ann','anders'],forms),[exact,prominent])
assert.deepEqual(rankPeople([prominent,exact],['a'],forms),[])
assert.deepEqual(rankPeople([prominent,exact],['ann','anders'],forms,1),[exact])
assert.equal(find('Sverige',[{label:'Sverige Test',kind:'Idrottare'}])[0].label,'Sverige')
assert.equal(find('Anna',[{label:'Anna',exact:true},{label:'Annabel'}])[0].label,'Anna')
const base='https://os-arkivet--preview.web.app/?world=1#test'
const link=shareUrl(base,{person:'id:136632'})
assert.equal(new URL(link).origin,new URL(base).origin)
assert.deepEqual(readShareTarget(link),{person:'id:136632'})
assert.deepEqual(readShareTarget(shareUrl(base,{edition:'1952-Winter'})),{edition:'1952-Winter'})
assert.deepEqual(readShareTarget(shareUrl(base,{person:'name:Åke Öberg|M|SWE'})),{person:'name:Åke Öberg|M|SWE'})
assert.equal(readShareTarget(base),null)
assert.equal(readShareTarget('https://example.com/?person=invalid'),null)
assert.equal(readShareTarget('https://example.com/?edition=1952-Spring'),null)

const mixed=searchIndex({games:Array.from({length:15},(_,i)=>({label:'Paris '+i,kind:'Spel'})),sports:[{label:'Paris sport',kind:'Sport'}],countries:[{label:'Parisland',kind:'Land'}]})
const hits=mixed('Paris',[{kind:'Idrottare',label:'Paris Example'}])
assert.equal(hits.length,12)
assert.equal(new Set(hits.map(x=>x.kind)).size,4)
assert.equal(find('Längdskidor')[0].exact,true)
assert.equal(find('Cross Country Skiing')[0].label,'Längdskidor')

assert.equal(find('東京',[{label:'東京',kind:'Idrottare',exact:true}])[0].label,'東京')
