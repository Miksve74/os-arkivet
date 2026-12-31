import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resultNotesEnglish as notes} from '../public/result-notes-en.mjs';
let rowCount=0,sourceCount=0;
const seen=new Set();
function check(s,kind){
 if(typeof s!=='string'||!s)return;
 seen.add(s);
 assert(Object.hasOwn(notes,s),'Missing '+kind+' '+s.slice(0,120));
 assert.equal(typeof notes[s],'string');
 assert(notes[s].length>0);
 const urls=x=>[...x.matchAll(/https?:\/\/[^\s;]+/g)].map(m=>m[0]);
 assert.deepEqual(urls(notes[s]),urls(s),'Source URL altered: '+s.slice(0,120));
 if(kind==='row')rowCount++;else sourceCount++;
}
for(const f of fs.readdirSync('public/results').filter(f=>f.endsWith('.json'))){
 const d=JSON.parse(fs.readFileSync('public/results/'+f));
 check(d.note,'source');
 for(const e of d.events||[]){
  check(e.note,'source');
  for(const r of e.rows||[])check(r.historicalDetail,'row');
 }
}
assert.equal(seen.size,Object.keys(notes).length);
assert.equal(notes.Bronsmatch,'Bronze medal match');
assert.equal(notes.Kvartsfinal,'Quarterfinal');
assert.equal(notes.Åttondelsfinal,'Round of 16');
assert.equal(notes.Varvad,'Lapped');
const html=fs.readFileSync('public/index.html','utf8');
assert(html.includes("if(!osLocaleEnglish()||enResultNotes)return Promise.resolve()"));
assert(html.includes("if(!osLocaleEnglish()||!source)return source"));
assert(html.includes("import('./result-notes-en.mjs')"));
assert(html.includes("resultSourceNoteMarkup(d.note)"));
assert(html.includes("resultSourceNoteMarkup(e.note)"));
const resultPage=fs.readFileSync('public/result-page.mjs','utf8');
assert(resultPage.includes('await Promise.all([loadResults(row.year,row.season,row.sport),prepareResultNoteLocale()])'),'Standalone Results must load English notes before rendering');
assert(resultPage.includes('localizedSport=raw=>sportLabel(raw,t(raw))'),'Standalone Results uses locale-aware sport labels');
console.log('PASS exact note coverage and unchanged source URLs:',seen.size,rowCount,sourceCount);

// Rankings generate dynamic labels directly in the active app language;
// test both orders, all three season choices, optional year/sport and counts.
const rankStart=html.indexOf('function rankingPresentation('),rankEnd=html.indexOf('function renderRankings()',rankStart);
assert(rankStart>=0&&rankEnd>rankStart);
const labels=(locale,args)=>new Function('osUi','osDisplaySport','osLocaleEnglish',html.slice(rankStart,rankEnd)+';return rankingPresentation;')((sv,en)=>locale==='en'?en:sv,raw=>locale==='en'?raw:'Längdskidor',()=>locale==='en')(args);
const filters={season:'',year:'',sport:'',order:'gold',total:32597,limit:60};
assert.deepEqual(labels('en',filters),{note:'Summer and Winter Olympics · Gold, then silver and bronze. Tied results share a rank. Medal data continues to be verified.',count:'32,597 medallists · showing 60'});
assert.deepEqual(labels('sv',filters),{note:'Sommar- och vinter-OS · Guld, därefter silver och brons. Lika resultat delar placering. Medaljdata kvalitetssäkras fortfarande.',count:'32\u00a0597 medaljörer · visar 60'});
assert.deepEqual(labels('en',{...filters,season:'Winter',year:2026,sport:'Cross-country skiing',order:'total',total:1}),{note:'Winter Olympics · 2026 · Cross-country skiing · Total medals, then gold, silver and bronze. Tied results share a rank. Medal data continues to be verified.',count:'1 medallist · showing 1'});
assert.deepEqual(labels('sv',{...filters,season:'Summer',year:2024,order:'total',total:0}),{note:'Sommar-OS · 2024 · Totalt antal medaljer, därefter guld, silver och brons. Lika resultat delar placering. Medaljdata kvalitetssäkras fortfarande.',count:'0 medaljörer · visar 0'});
assert(labels('en',{...filters,season:'Summer'}).note.startsWith('Summer Olympics ·'));
assert(labels('sv',{...filters,season:'Winter'}).note.startsWith('Vinter-OS ·'));
assert(html.includes("$('rankNote').textContent=labels.note")&&html.includes("$('count').textContent=labels.count"));
console.log('PASS ranking explanatory note and counts in Swedish and English across filters.');
