import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sportEditorialEn,sportHistoryEn,sportArchivePhotosEn} from '../public/sport-history-en.mjs';
import {worldHistoryEn,worldArchivePhotosEn} from '../public/world-map-history-en.mjs';
import {venueNoteEn,venueNameEn,venueNotePairs} from '../public/edition-venue-en.mjs';
import {editionLocalityDetails} from '../public/edition-locality-sports.mjs';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const read=name=>JSON.parse(html.match(new RegExp('^const '+name+'=(.*);$','m'))[1]);
const keys=(a,b)=>assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort());
const origSport=read('sportEditorial'),origDetail=read('sportHistory'),origSportPhoto=read('sportArchivePhotos'),origGame=read('gameHistory'),origGamePhoto=read('gameArchivePhotos');
keys(sportEditorialEn,origSport);assert.equal(Object.keys(sportEditorialEn).length,88);
for(const [sport,rows] of Object.entries(sportEditorialEn)){
 assert.equal(rows.length,origSport[sport].length,sport);
 assert(rows[0].length>origSport[sport][0].length*.60,sport);
 for(let i=1;i<rows.length;i++){assert.equal(rows[i].split('|')[0],origSport[sport][i].split('|')[0],sport);assert(rows[i].split('|')[1],sport);}
}
keys(sportHistoryEn,origDetail);
for(const [sport,r] of Object.entries(sportHistoryEn)){
 const old=origDetail[sport];assert.equal(r.source,old.source,sport);
 assert.equal(r.milestones.length,old.milestones.length,sport);
 r.milestones.forEach((v,i)=>{assert.equal(v[0],old.milestones[i][0]);assert.equal(v[2],old.milestones[i][2]);assert(v[1]);});
 keys(r.editions,old.editions);for(const [id,v] of Object.entries(r.editions)){assert.equal(v[2],old.editions[id][2]);assert(v[0]&&v[1]);}
}
for(const [src,tr] of [[origSportPhoto,sportArchivePhotosEn],[origGamePhoto,worldArchivePhotosEn]]){
 keys(src,tr);for(const [k,v] of Object.entries(tr)){assert.equal(v.length,src[k].length);v.forEach((row,i)=>{assert.equal(row[0],src[k][i][0]);assert.equal(row[2],src[k][i][2]);assert(row[1]);});}
}
keys(worldHistoryEn,origGame);assert.equal(Object.keys(worldHistoryEn).length,65);
for(const [k,v] of Object.entries(worldHistoryEn)){assert.equal(v.length,3,k);assert(v[0]&&v[1],k);assert.equal(!!v[2],!!origGame[k][2],k);}
let notes=0,venues=0,seen=new Set();for(const [id,locs] of Object.entries(editionLocalityDetails))for(const [loc,row] of Object.entries(locs)){
 if(row.note){const en=venueNoteEn(id,loc,row.note);assert(en,id+' '+loc);assert.notEqual(en,row.note);assert.equal(venueNoteEn(id,loc,'stale source note'),null);seen.add(row.note);notes++;}
 for(const v of row.venues){const en=venueNameEn(id,loc,v.name);assert(en);if(en!==v.name)venues++;}
}
assert.equal(notes,284);assert.equal(seen.size,66);assert.equal(venueNotePairs.length,66);assert.equal(venues,34);
console.log('PASS 88 sport editorials, 3 detailed histories, 65 legacy Games, exact source and photo keys, 284 locality notes/66 unique, 34 descriptive venue names.');
