// Presentation locale checks. No external requests or archive data edits.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setLocale} from '../public/i18n.mjs';
import {countryName,sportLabel,editionCity,eventLabel,localitySportLabel,delegationNote} from '../public/locale-labels.mjs';
import {editionLocalityDetails} from '../public/edition-locality-sports.mjs';
import {seasonInfo} from '../public/sport-cards.mjs';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const iso=JSON.parse(html.match(/const iso=(\{[^;]*\});/)[1]);
setLocale('sv',{reload:false});
for(const [code,region] of Object.entries(iso))assert.equal(countryName(code,2024,'Swedish fallback',region),'Swedish fallback');
assert.equal(sportLabel('Hockey','Landhockey'),'Landhockey');
assert.equal(editionCity('Sotji'),'Sotji');
assert.equal(seasonInfo([{season:'Winter'}]).label,'Vinter-OS');
// The exact raw dropdown values reported from the Swedish alpine pilot, all editions.
const alpineEvents=new Set();for(const f of fs.readdirSync('public/results').filter(f=>f.includes('-alpine-skiing-')&&f.endsWith('.json'))){for(const e of JSON.parse(fs.readFileSync('public/results/'+f,'utf8')).events){alpineEvents.add(e.event);const label=e.event.replace(/^Alpine Skiing /,'');const sv=eventLabel(e.event,label,'Alpine Skiing');assert(!/\b(?:Men|Women|Downhill|Giant Slalom|Combined|Team|Mixed)\b/i.test(sv),`${e.event}: ${sv}`);assert.equal(eventLabel(e.event,e.title,'Alpine Skiing'),e.title);}}
assert.equal(alpineEvents.size,23);assert.equal(eventLabel('Alpine Skiing Combined, Team, Men','Combined, Team, Men','Alpine Skiing'),'Lagtävling i alpin kombination, herrar');
assert.equal(eventLabel('Alpine Skiing Women\'s Downhill',"Women's Downhill",'Alpine Skiing'),'Störtlopp, damer');

setLocale('en',{reload:false});
const english=Object.entries(iso).map(([code,region])=>countryName(code,2024,'UNRESOLVED',region));
assert(!english.includes('UNRESOLVED'));assert.equal(new Set(english).size,english.length);
for(const code of 'AHO AIN ANZ BOH COR CRT EOR ROT EUA EUN FRG GDR IOA IOP LBN LIB MAL MIX ZZX NBO NFL OAR RHO ROC RU1 SAA SCG TCH TPE UAR UNK URS VNM WIF YAR YMD YUG'.split(' '))assert.notEqual(countryName(code,2024,'UNRESOLVED'),'UNRESOLVED',code);
assert.equal(countryName('COR',2018,'x'),'Unified Korean Team');
assert.equal(countryName('TPE',1956,'x'),'Republic of China (Taiwan)');
assert.equal(countryName('TPE',1972,'x'),'Taiwan');
assert.equal(countryName('TPE',2024,'x'),'Chinese Taipei');
assert.equal(countryName('SCG',2000,'x'),'Yugoslavia');
assert.equal(countryName('ROC',2018,'x'),'Olympic Athletes from Russia');
assert.equal(countryName('ROC',2020,'x'),'Russian Olympic Committee');
assert.notEqual(delegationNote('EOR','x'),'x');
assert.equal(sportLabel('Hockey','Landhockey'),'Field hockey');
assert.equal(sportLabel('Ski Mountaineering','Skidalpinism'),'Ski mountaineering');
assert.equal(editionCity('Sotji'),'Sochi');
assert.equal(eventLabel('Ice Hockey Ice Hockey, Women','Ishockey damer','Ice Hockey'),'Ice Hockey, Women');
assert.equal(seasonInfo([{season:'Winter'}]).label,'Winter Olympics');
for(const raw of alpineEvents)assert.equal(eventLabel(raw,'Swedish fallback','Alpine Skiing'),raw.replace(/^Alpine Skiing /,''));
const sameSports=new Set('Badminton|BMX freestyle|BMX racing|Boxing|Breaking|Cricket|Curling|Golf|Judo|Karate|Lacrosse|Polo|Racquets|Roque|Rugby|Skeleton|Surfing|Taekwondo|Tennis|Triathlon|Jeu de paume'.split('|'));
for(const edition of Object.values(editionLocalityDetails))for(const row of Object.values(edition)){
 for(const label of [...row.sports,...row.venues.flatMap(v=>v.sports)]){
  assert(localitySportLabel(label),label);
  assert(!/[åäö]/i.test(localitySportLabel(label)),label);
 }
}
setLocale('sv',{reload:false});
console.log('PASS locale labels: '+english.length+' ISO codes, historical team scopes, locality sport labels, original Swedish defaults');
