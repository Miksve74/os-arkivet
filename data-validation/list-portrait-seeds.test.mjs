import assert from 'node:assert/strict';
import fs from 'node:fs';
import {listPortraitSeeds as seeds} from '../public/list-portrait-seeds.mjs';
assert.equal(Object.keys(seeds).length,16);
assert.equal(new Set(Object.values(seeds).map(s=>s.qid)).size,16);
for(const [id,s] of Object.entries(seeds)){
 assert(/^\d+$/.test(id)&&/^Q\d+$/.test(s.qid));
 assert(s.sport&&s.nocs.length===1&&s.birth.precision===11);
 assert(/^https:\/\/www\.olympedia\.org\/athletes\/\d+$/.test(s.identitySource));
 assert.equal(s.photo.src,'./athlete-portraits/'+s.qid+'.webp');
 assert(s.photo.author&&s.photo.short&&s.photo.credit&&s.photo.edit);
 assert(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(s.photo.source));
 if(s.photo.short!=='Public domain')assert(s.photo.url.startsWith('https://creativecommons.org/'));
 const data=fs.readFileSync(new URL('../public/'+s.photo.src,import.meta.url));
 assert.equal(data.subarray(0,4).toString(),'RIFF');assert.equal(data.subarray(8,12).toString(),'WEBP');assert(data.length<90000);
}
assert.equal(seeds['18257'].qid,'Q555941');
assert.deepEqual(seeds['136042'].rawIds,['29305','136042']);
assert.equal(seeds['136042'].qid,'Q209193');
assert.equal(seeds['137183'].qid,'Q379517');assert.equal(seeds['137462'].qid,'Q11739253');
for(const held of ['18255','60274','54483','140450','140490','140377','140374'])assert(!seeds[held]);
console.log('Verified 16 distinct local portrait seeds, exact archive ID/NOC/sport, source/license and WebP headers PASS');
