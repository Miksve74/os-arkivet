import {searchIndex} from '../public/discover.mjs'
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
