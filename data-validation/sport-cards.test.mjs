import assert from 'node:assert/strict'
import {sportPhoto,seasonInfo,isHistoricalSport} from '../public/sport-cards.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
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
assert.equal(isHistoricalSport('Cricket'),true)
assert.equal(isHistoricalSport('Lacrosse'),true)
assert.equal(isHistoricalSport('Fencing'),false)
for(const [sport,asset] of Object.entries({'Cricket':'cricket-history-1900','Lacrosse':'lacrosse-history-1904','Fencing':'fencing-modern','Cross Country Skiing':'cross-country-skiing-wide','Cross-Country Skiing':'cross-country-skiing-wide','Nordic Combined':'nordic-combined-skate','Biathlon':'biathlon-stadium','Canoeing':'canoeing-kayak','Canoe':'canoeing-kayak','Canoe Sprint':'canoeing-kayak'})){assert.equal(sportPhoto(sport),'./sport-images/'+asset+'.webp');assert.ok(existsSync(new URL('../public/'+sportPhoto(sport).slice(2),import.meta.url)));}

for(const sport of ["Basque Pelota","Tug-Of-War","Tug of War","Aeronautics","Roque","Croquet","Jeu De Paume","Jeu de Paume","Racquets","Military Patrol","Motorboating","Art Competitions","Polo","Alpinism","Bobsleigh","Bobsled","Table Tennis","Boxing","Breaking","Wrestling","Archery","Cricket","Freestyle Skiing","Golf","Handball","Hockey","Field Hockey","Canoeing","Canoe","Canoe Sprint","Canoe Slalom","Lacrosse","Nordic Combined","Rowing","Rugby","Marathon Swimming","Beach Volleyball","3x3 Basketball","Basketball 3x3","Roller Hockey","Ice Stock Sport"]) {const path=sportPhoto(sport);assert.ok(path&&existsSync(new URL('../public/'+path.slice(2),import.meta.url)),sport+' art missing')}

for(const sport of ["Basque Pelota","Tug-Of-War","Tug of War","Aeronautics","Roque","Croquet","Jeu De Paume","Jeu de Paume","Racquets","Military Patrol","Motorboating","Art Competitions","Polo","Alpinism","Bobsleigh","Bobsled","Table Tennis","Boxing","Breaking","Wrestling","Archery","Cricket","Freestyle Skiing","Golf","Handball","Hockey","Field Hockey","Judo","Canoeing","Canoe","Canoe Sprint","Canoe Slalom","Karate","Karate Kata","Karate Kumite","Lacrosse","Luge","Modern Pentathlon","Nordic Combined","Rhythmic Gymnastics","Rowing","Rugby","Rugby Sevens","Sailing","Shooting","Short Track Speed Skating","Skeleton","Ski Mountaineering","Snowboarding","Softball","Sport Climbing","Surfing","Synchronized Swimming","Synchronised Swimming","Artistic Swimming","Taekwondo","Tennis","Trampoline Gymnastics","Trampolining","Trampoline","Triathlon","Volleyball","Water Polo","Weightlifting","Skateboarding","Equestrianism","Equestrian","Equestrian Jumping","Equestrian Eventing","Equestrian Dressage","Marathon Swimming","Beach Volleyball","3x3 Basketball","Basketball 3x3","Roller Hockey","Ice Stock Sport"]) {const path=sportPhoto(sport);assert.ok(path&&existsSync(new URL('../public/'+path.slice(2),import.meta.url)),sport+' art missing')}

assert.equal(sportPhoto('Military Ski Patrol'),'./sport-images/military-patrol.webp')
assert.equal(isHistoricalSport('Military Ski Patrol'),true)

// Owner-approved December 31 historical roque reference, same existing route and AI label.
assert.equal(sportPhoto('Roque'),'./sport-images/roque.webp');
assert.equal(isHistoricalSport('Roque'),true);
assert.equal(createHash('sha256').update(readFileSync(new URL('../public/sport-images/roque.webp',import.meta.url))).digest('hex'),'88edf2118b12f1fb50a5a3688116dc881c7433e1dedd97f5392ac81f8e54356e');

// Owner-approved female long-track skating hero, not the unrelated Calgary edition or short-track asset.
assert.equal(sportPhoto('Speed Skating'),'./sport-images/speed-skating.webp');
assert.equal(isHistoricalSport('Speed Skating'),false);
assert.equal(sportPhoto('Short Track Speed Skating'),'./sport-images/short-track.webp');
assert.equal(createHash('sha256').update(readFileSync(new URL('../public/sport-images/speed-skating.webp',import.meta.url))).digest('hex'),'e5e92b5f2ceb15a9d38d9f6e51622a5a059172a8842308f5e7d0b454dd3e8c11');

// Owner-approved skating-technique Nordic Combined hero, scoped to Nordic Combined only.
assert.equal(sportPhoto('Nordic Combined'),'./sport-images/nordic-combined-skate.webp');
assert.equal(isHistoricalSport('Nordic Combined'),false);
assert.equal(sportPhoto('Cross Country Skiing'),'./sport-images/cross-country-skiing-wide.webp');
assert.equal(sportPhoto('Ski Jumping'),'./olympic-heroes/1972-Winter.webp');
assert.equal(createHash('sha256').update(readFileSync(new URL('../public/sport-images/nordic-combined-skate.webp',import.meta.url))).digest('hex'),'75740fdbb4328fbc40320db618491d02f4969a267c9493f09719fb00239d0111');

// Owner-approved authentic competition bobsleigh image; unrelated sliding sports untouched.
assert.equal(sportPhoto('Bobsleigh'),'./sport-images/bobsleigh-competition.webp');
assert.equal(sportPhoto('Bobsled'),'./sport-images/bobsleigh-competition.webp');
assert.equal(sportPhoto('Luge'),'./sport-images/luge.webp');
assert.equal(sportPhoto('Skeleton'),'./sport-images/skeleton.webp');
assert.equal(isHistoricalSport('Bobsleigh'),false);
assert.equal(createHash('sha256').update(readFileSync(new URL('../public/sport-images/bobsleigh-competition.webp',import.meta.url))).digest('hex'),'7b5d2c408f2cbe088061f0b64766c005c2bf817908ecee6fed6c497d7bedafe1');

// Owner-approved authentic snowboard halfpipe approach, all rings removed.
assert.equal(sportPhoto('Snowboarding'),'./sport-images/snowboard-halfpipe.webp');
assert.equal(isHistoricalSport('Snowboarding'),false);
assert.equal(sportPhoto('Freestyle Skiing'),'./sport-images/freestyle-skiing-film-poster.webp');
assert.equal(createHash('sha256').update(readFileSync(new URL('../public/sport-images/snowboard-halfpipe.webp',import.meta.url))).digest('hex'),'a3fe4c9eb73dfac622c50cc32a7872dce7a1527ea9e78c9a1996f98c73e94e9c');

// Owner-approved Basque Pelota pre-serve illustration, preserving historical AI label.
assert.equal(sportPhoto('Basque Pelota'),'./sport-images/basque-pelota-pre-serve.webp');
assert.equal(isHistoricalSport('Basque Pelota'),true);
assert.equal(createHash('sha256').update(readFileSync(new URL('../public/sport-images/basque-pelota-pre-serve.webp',import.meta.url))).digest('hex'),'af96cc7697b302c1580482a05e44eebc326d47bf3727bdb9e71c087dfeac6cc4');

// Poster and directory thumbnail must both use the same opening still from the approved sport film.
// This also applies to the split Artistic Gymnastics archive label; rhythmic/trampoline remain independent.
for (const [sport,asset,digest] of [
 ['Freestyle Skiing','freestyle-skiing-film-poster','01302a8aa0656ff8616ec34626dda1875941dd8c4ae20a01debf35003b4fce70'],
 ['Gymnastics','gymnastics-film-poster','ece9253f7cfafba4f5c055ac0b5a48c13b22d8a3e19262a51118142953d13252'],
 ['Artistic Gymnastics','gymnastics-film-poster','ece9253f7cfafba4f5c055ac0b5a48c13b22d8a3e19262a51118142953d13252']
]) {
 assert.equal(sportPhoto(sport),'./sport-images/'+asset+'.webp');
 assert.equal(createHash('sha256').update(readFileSync(new URL('../public/'+sportPhoto(sport).slice(2),import.meta.url))).digest('hex'),digest);
}
assert.equal(sportPhoto('Rhythmic Gymnastics'),'./sport-images/rhythmic-gymnastics.webp');
assert.equal(sportPhoto('Trampoline Gymnastics'),'./sport-images/trampoline.webp');
console.log('PASS matching opening frames for freestyle and artistic gymnastics and unaffected separate gymnastics disciplines');

// User-approved dedicated swimming race artwork: keep shared Paris 2024 edition artwork unchanged.
assert.equal(sportPhoto('Swimming'),'./sport-images/swimming-race.webp');
assert.equal(createHash('sha256').update(readFileSync(new URL('../public/sport-images/swimming-race.webp',import.meta.url))).digest('hex'),'d4b92e85ac1a99e79e35327437878df9b7ad75bca4839ad97c7fca3fefc105c7');
assert.equal(isHistoricalSport('Swimming'),false);
console.log('Verified exact dedicated Swimming card, no historical treatment or shared edition replacement');
