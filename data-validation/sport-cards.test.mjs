import assert from 'node:assert/strict'
import {sportPhoto,seasonInfo} from '../public/sport-cards.mjs'
import {existsSync} from 'node:fs'
assert.equal(sportPhoto('Alpine Skiing'),'./olympic-heroes/2010-Winter.webp')
assert.equal(sportPhoto('Alpinism'),'./sport-images/alpinism.webp')
assert.equal(sportPhoto('Badminton'),'./sport-images/badminton.webp')
assert.equal(sportPhoto('Art Competitions'),null)
assert.deepEqual(seasonInfo([{season:'Summer'},{season:'Winter'}]),{label:'Sommar & vinter',kind:'both'})
assert.deepEqual(seasonInfo([{season:'Winter'}]),{label:'Vinter-OS',kind:'winter'})
assert.deepEqual(seasonInfo([{season:'Summer'}]),{label:'Sommar-OS',kind:'summer'})
for(const sport of ['Alpine Skiing','Athletics','Biathlon','Cross Country Skiing','Cycling','Diving','Fencing','Gymnastics','Ice Hockey','Ski Jumping','Speed Skating','Swimming','Alpinism','Badminton','Baseball','Basketball','Football','Curling','Figure Skating']){
 const path=sportPhoto(sport)
 assert.ok(existsSync(new URL('../public/'+path.slice(2),import.meta.url)),sport+' art missing')
}
