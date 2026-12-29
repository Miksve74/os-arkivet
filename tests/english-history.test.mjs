import assert from 'node:assert/strict';
import fs from 'node:fs';
import {editionReviewedHistory as sv} from '../public/edition-reviewed-history.mjs';
import {editionHistoryEn as en} from '../public/edition-history-en.mjs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../public/'+name,import.meta.url),'utf8'));
const c=read('country-history.json'),e=read('country-history-en.json');
assert.deepEqual(Object.keys(en).sort(),Object.keys(sv).sort());
assert.equal(Object.keys(en).length,56);
for(const [id,r] of Object.entries(en)){
 assert.deepEqual(Object.keys(r).sort(),['credit','pointNote','text']);
 for(const k of Object.keys(r)){assert.equal(typeof r[k],'string');assert(r[k].length>15,id+' '+k);assert.notEqual(r[k],sv[id][k],id+' '+k);}
 assert(r.text.length/sv[id].text.length>.75,id+' translation is truncated');
 assert(r.credit.startsWith('Sources:'),id);
 assert(sv[id].sources.length,id+' original citations');
}
assert.deepEqual(Object.keys(c.countries).sort(),Object.keys(e.countries).sort());
assert.equal(Object.keys(e.countries).length,37);
for(const [id,r] of Object.entries(e.countries)){assert.deepEqual(Object.keys(r),['text']);assert(r.text.length/c.countries[id].text.length>.75,id);assert.notEqual(r.text,c.countries[id].text);assert(c.countries[id].sources.length);}
console.log('PASS 56 exact edition translations (text, credit and point note); 37 exact country translations; source-only presentation data');
