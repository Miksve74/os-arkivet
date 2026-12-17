import assert from 'node:assert/strict'
import {sportPhoto,seasonInfo,isHistoricalSport} from '../public/sport-cards.mjs'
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

for(const sport of ["Basque Pelota","Tug-Of-War","Tug of War","Aeronautics","Roque","Croquet","Jeu De Paume","Jeu de Paume","Racquets","Military Patrol","Bobsleigh","Bobsled","Table Tennis","Breaking","Archery","Cricket","Freestyle Skiing"]){const path=sportPhoto(sport);assert.ok(path&&existsSync(new URL('../public/'+path.slice(2),import.meta.url)),sport+' art missing')}
assert.equal(isHistoricalSport('Basque Pelota'),true)
assert.equal(isHistoricalSport('Cricket'),false)
