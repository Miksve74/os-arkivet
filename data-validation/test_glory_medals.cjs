'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('public/index.html','utf8');
const css=fs.readFileSync('public/olympic.css','utf8'),shadow=fs.readFileSync('public/result-page.mjs','utf8');
let bytes=0;
for(const kind of ['gold','silver','bronze']){
 const name=`glory-${kind}.webp`,data=fs.readFileSync(`public/medals/${name}`);
 assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
 let off=12,dimensions;
 while(off+8<=data.length){const tag=data.toString('ascii',off,off+4),len=data.readUInt32LE(off+4),start=off+8;
  if(tag==='VP8L'){assert.equal(data[start],0x2f);const bits=data.readUInt32LE(start+1);dimensions=[(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1,(bits>>>28)&1];break;}
  off=start+len+(len%2);
 }
 assert.deepEqual(dimensions,[96,120,1],`${name} must be a lossless transparent high-density image`);
 assert(css.includes(name)&&shadow.includes(name),'Medals must be shared between normal and Shadow DOM results');bytes+=data.length;
}
assert(bytes<60000,'Keep the three artwork files small');
assert(css.includes('.edition-metal.m0')&&css.includes('.edition-metal.m1')&&css.includes('.edition-metal.m2'),'Game dossier rewrites medal labels into edition-metal classes; keep all three art mappings');
const start=source.indexOf('function gloryMedalHTML('),end=source.indexOf('const teamEnglishNames=',start);
assert(start>=0&&end>start);
const uiSource=source.slice(source.indexOf('function osUi(sv,en)'),source.indexOf('function osDisplayCountry('));
assert(uiSource.includes('window.osLocaleUi?.t(sv,en)'));
const renderer=locale=>new Function('esc','resultPlace','window',uiSource+';'+source.slice(start,end)+';return {resultBadgeHTML,medalOnlyBadgeHTML,gloryMedalHTML};')(String,()=>locale==='en'?'Did not start the final':'Startade inte i finalen',{osLocaleUi:{t:(sv,en)=>locale==='en'?en:sv}});
const {resultBadgeHTML,medalOnlyBadgeHTML,gloryMedalHTML}=renderer('sv');
for(const [medal,kind,label,rank] of [['Gold','gold','Guld',1],['Silver','silver','Silver',2],['Bronze','bronze','Brons',3]]){
 const normal=resultBadgeHTML({medal,rank});assert(normal.includes(`class="team-rank ${kind}" data-medal-rank="same"`));assert(normal.includes(`aria-label="${label}, plats ${rank}"`));assert(normal.endsWith(`>${rank}</span>`));
 assert(medalOnlyBadgeHTML(medal).endsWith(`>${rank}</span>`));assert(gloryMedalHTML(medal).includes(`aria-label="${label}"`));assert(gloryMedalHTML(medal,true).includes('aria-hidden="true"'));
}
const mismatch=resultBadgeHTML({medal:'Silver',rank:4});assert(mismatch.includes('data-medal-rank="different"'));assert(mismatch.includes('Silver, plats 4'));assert(mismatch.endsWith('>4</span>'));
const inferred=resultBadgeHTML({medal:'Gold',rank:1,inferredRank:true});assert(inferred.includes('data-inferred="true"'));assert(inferred.endsWith('>1*</span>'));
assert(!resultBadgeHTML({rank:4}).includes('data-medal-rank'));assert(!resultBadgeHTML({medal:'Gold',rank:1,finalDns:true}).includes('data-medal-rank'));
assert(css.includes('content:\'Plats\'')&&shadow.includes('content:\'Plats\''),'Conflicting placings must be explicit, not disguised by the number on the artwork');
assert(renderer('en').resultBadgeHTML({medal:'Bronze',rank:4}).includes('Bronze, place 4'));assert(renderer('en').medalOnlyBadgeHTML('Gold').includes('Gold'));assert(renderer('en').gloryMedalHTML('Gold').includes('aria-label="Gold"'));assert(renderer('en').gloryMedalHTML('Bronze').includes('aria-label="Bronze"'));
console.log('GLORY MEDALS PASS',bytes,'bytes, rank/award retained, alpha WebP, labels and regular/Shadow DOM styles');
