import assert from 'node:assert/strict';
import {biographyPages,biographyScore,verifiedBiography,selectBiography,extractBiography,omitDuplicateBirth} from '../public/biography-sources.mjs';
const wiki=(...languages)=>Object.fromEntries(languages.map(lang=>[lang+'wiki',{title:'Athlete '+lang}]));
assert.deepEqual(biographyPages(wiki('sv','en','no','nn','commons','fr'),[{noc:'NOR'}]).map(x=>x.lang),['sv','en','no','nn']);
assert.deepEqual(biographyPages(wiki('sv','en','ja','fr'),[{noc:'JPN'}]).map(x=>x.lang),['sv','en','ja']);
assert.deepEqual(biographyPages(wiki('ja','commons'),[{noc:'JPN'}]).map(x=>x.lang),['ja']);
assert.deepEqual(biographyPages({},[],[{lang:'en',title:'Fallback'}]),[{lang:'en',title:'Fallback'}]);
const short='The athlete competed in Nordic combined, winning a team medal at the world championships.';
const long=Array.from({length:6},(_,i)=>'During season '+i+' the athlete achieved several international podiums and advanced to the senior world championships.').join('\n');
const table=short+'\n== Results ==\n'+long.repeat(100);
assert.equal(biographyScore(table),biographyScore(short));
const rights={url:'https://creativecommons.org/licenses/by-sa/4.0/',text:'CC BY-SA 4.0'};
const page=(extract,id='Q123')=>({extract,title:'Athlete',pageprops:{wikibase_item:id},lastrevid:99});
assert.equal(verifiedBiography(page(long,'Q999'),rights,'en','Q123'),null);
assert.equal(verifiedBiography(page(long),{url:'https://example.com'},'en','Q123'),null);
assert.equal(verifiedBiography({...page(long),pageprops:{wikibase_item:'Q123',disambiguation:''}},rights,'en','Q123'),null);
const sw=verifiedBiography(page(short+' '+short),rights,'sv','Q123'),en=verifiedBiography(page(long),rights,'en','Q123');
assert.equal(selectBiography([sw,en]).lang,'en');
assert.equal(selectBiography([en,{...en,lang:'sv',score:en.score*.9}]).lang,'sv');
assert.equal(en.revision,99);
assert.equal(selectBiography([null]),null);
console.log('Biography source selection tests passed');

const sample=['Jens Christian Lurås Oftebro (born 21 July 2000) represents his local skiing club. He won international races.',
'== Career ==','His first international season was followed by several years of training and competition.',
'=== Olympic Games ===','He made his Olympic debut after several successful World Cup seasons.',
'== Nordic combined results ==','All results are sourced from FIS.',
'=== Olympic Games ===','This long sentence would otherwise be included in the biography despite being in the results section.',
'== After retirement ==','After retiring, he returned to the local club to coach young athletes.',
'After retiring, he returned to the local club to coach young athletes.',
'== References ==','This reference sentence must never be shown in the athlete biography.'].join('\n');
const parsed=extractBiography(sample);
assert.deepEqual(parsed.sections.map(s=>s.path.map(h=>h.title)),[[],['Career'],['Career','Olympic Games'],['After retirement']]);
assert.equal(parsed.sections.at(-1).paragraphs.length,1);
assert.ok(!JSON.stringify(parsed).includes('FIS'));
assert.ok(!JSON.stringify(parsed).includes('reference sentence'));
assert.equal(omitDuplicateBirth(parsed.sections[0].paragraphs[0],{iso:'2000-07-21',precision:11},'en'),'Jens Christian Lurås Oftebro represents his local skiing club. He won international races.');
assert.equal(omitDuplicateBirth('Athlete (born 21 July 2001) competes internationally.',{iso:'2000-07-21',precision:11},'en'),'Athlete (born 21 July 2001) competes internationally.');
assert.equal(omitDuplicateBirth('Jens, född 21 juli 2000, är norsk idrottare.',{iso:'2000-07-21',precision:11},'sv'),'Jens är norsk idrottare.');
const lengthy=['== Early life ==',...Array.from({length:50},(_,i)=>'During season '+i+' he travelled to international events and improved his competitive results.'),
'== Final years ==','He eventually retired and began training the next generation of athletes.'].join('\n');
const bounded=extractBiography(lengthy,{maxChars:650});
assert.ok(bounded.truncated);
assert.ok(bounded.characterCount<=650);
assert.equal(bounded.sections.at(-1).path[0].title,'Final years');
assert.ok(bounded.sections.flatMap(s=>s.paragraphs).every(p=>p.endsWith('.')));
console.log('Biography structure, filtering, truncation and birth deduplication tests passed');

await import("./test_biography_profile_mount.mjs");
