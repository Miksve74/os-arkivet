import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heritageArchiveEventLabel as label} from '../public/heritage-event-labels.mjs';
import {sportEventSwedish} from '../public/sport-event-labels-sv.mjs';
const cases=JSON.parse(readFileSync(new URL('./heritage-archive-labels.json',import.meta.url),'utf8'));
const html=readFileSync('public/udda-os-grenar.html','utf8');
assert.equal((html.match(/<article\b/g)||[]).length,173);
assert.equal((html.match(/<h3>(?:Sverige och medaljörer|Svensk och nordisk koppling)<\/h3>/g)||[]).length,173);
assert.equal(new Set(cases.map(c=>c.article)).size,127);
assert.equal(cases.length,156);
let count=0;
for(const c of cases){
 const p=c.sport+' ',eng=c.event.toLowerCase().startsWith(p.toLowerCase())?c.event.slice(p.length):c.event;
 const expected=eng.replace(/\bTug-Of-War\b/gi,'tug of war').replace(/\bepee\b/gi,'épée').replace(/^tug of war$/i,'Tug of war');
 for(const [year,title] of Object.entries(c.cert)){
  for(const season of ['Summer','Winter']){
   assert.equal(label(c.sport,c.event,title,year,season,'en'),expected,c.article+' '+year);
   assert.equal(label(c.sport,c.event,title,year,season,'sv'),title,c.article+' '+year);
  }
  count++;
 }
 for(const year of c.years){
  const value=sportEventSwedish[c.sport]?.[c.event];assert(value,c.event);
  for(const season of ['Summer','Winter']){
   const sv=Array.isArray(value)?value[1]?.[year+'|'+season]||value[0]:value;
   assert.equal(label(c.sport,c.event,'',year,season,'sv'),sv,c.event);
   assert.equal(label(c.sport,c.event,'',year,season,'en'),expected,c.event);
  }
 }
}
assert.equal(label('Fencing',"Fencing Men's Foil, Masters, Individual",'Florett för fäktmästare, herrar',1896,'Summer','en'),"Men's Foil, Masters, Individual");
assert.equal(label('Fencing',"Fencing Men's Foil, Masters, Individual",'',1896,'Summer','sv'),'Florett för fäktmästare, herrar');
assert.equal(label('Fencing',"Fencing Men's Foil, Masters, Individual",'',1900,'Summer','sv'),'Florett individuellt, fäktmästare');
assert.equal(label('Fencing',"Fencing Men's Foil, Masters, Individual",'Florett – Final',1900,'Summer','en'),"Men's Foil, Masters, Individual – Final");
assert.equal(label('Fencing',"Fencing Men's Foil, Masters, Individual",'Florett – Kval',1900,'Summer','en'),"Men's Foil, Masters, Individual – Qualification");
console.log('PASS every historical result-list and participant event label: '+cases.length+' exact event keys / '+count+' verified year/event combinations / 173 retained article sections.');
