import assert from 'node:assert/strict'
import {sportPhoto,seasonInfo,isHistoricalSport} from '../public/sport-cards.mjs'
import {existsSync} from 'node:fs'
assert.equal(sportPhoto('Alpine Skiing'),'./olympic-heroes/2010-Winter.webp')
assert.equal(sportPhoto('Alpinism'),'./sport-images/alpinism-historical.webp')
assert.equal(sportPhoto('Badminton'),'./sport-images/badminton.webp')
assert.equal(sportPhoto('Art Competitions'),'./sport-images/art-competitions.webp')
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

for(const sport of ["Basque Pelota","Tug-Of-War","Tug of War","Aeronautics","Roque","Croquet","Jeu De Paume","Jeu de Paume","Racquets","Military Patrol","Motorboating","Art Competitions","Polo","Alpinism","Bobsleigh","Bobsled","Table Tennis","Boxing","Breaking","Wrestling","Archery","Cricket","Freestyle Skiing","Golf","Handball","Hockey","Field Hockey","Canoeing","Canoe","Canoe Sprint","Canoe Slalom","Lacrosse","Nordic Combined","Rowing","Rugby","Marathon Swimming","Beach Volleyball","3x3 Basketball","Basketball 3x3","Roller Hockey","Ice Stock Sport"]) {const path=sportPhoto(sport);assert.ok(path&&existsSync(new URL('../public/'+path.slice(2),import.meta.url)),sport+' art missing')}
