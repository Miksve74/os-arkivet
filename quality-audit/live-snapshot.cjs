'use strict';
// Reconstruct the released app's rows in the same order as the browser.
const fs=require('node:fs'),assert=require('node:assert/strict');
const [htmlPath,rawPath,patchPath,outPath]=process.argv.slice(2);
const html=fs.readFileSync(htmlPath,'utf8');
const slice=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,'Missing live code '+a);return html.slice(i,j)};
const parser=slice('function csv(','async function load(');
const correction=slice('const verifiedCorrections=','function buildPersonIndex(');
const paris=slice('function correctParisGymnastNames(','function layoutContext(');
const api=new Function(parser+correction+paris+'return {csv,applyVerifiedMedals,removeVerifiedNonAthleteRows,correctParisGymnastNames,applyResultNameCorrections,missing:typeof applyVerifiedMissingAthletes==="function"?applyVerifiedMissingAthletes:null,kimSplit:typeof splitKimHyunSoo==="function"?splitKimHyunSoo:null};')();
const rows=api.csv(fs.readFileSync(rawPath,'utf8'));
const patches=JSON.parse(fs.readFileSync(patchPath,'utf8'));
assert.ok(rows.length>250000&&patches.length>=1063,'Unexpected data size');
const rawNames=new Map();
for(const r of rows){if(!rawNames.has(r.id))rawNames.set(r.id,new Set());rawNames.get(r.id).add(r.name)}
const a=api.applyVerifiedMedals(rows),b=api.applyVerifiedMedals(rows,patches);
assert.equal(a.unresolved.length+b.unresolved.length,0,'Live medal patches unresolved');
const role=api.removeVerifiedNonAthleteRows(rows),p=api.correctParisGymnastNames(rows);
const missing=api.missing?api.missing(rows):{added:0,unresolved:[]};
assert.equal(missing.unresolved.length,0,'Live missing-athlete patches unresolved');
const kimSplit=api.kimSplit?api.kimSplit(rows):{unresolved:[]};assert.equal(kimSplit.unresolved.length,0,'Live Kim identity split unresolved');
const names=api.applyResultNameCorrections(rows);
const meta={version:html.match(/Version \d+\.\d+\.\d+/)?.[0]||'unknown',rows:rows.length,medalPatches:patches.length,restoredRows:missing.added,nameCorrections:names.corrected,unresolvedNameCorrections:names.unresolved.length,roleUnresolved:role.unresolved.length,parisUnresolved:p.unresolved.length};
const output=rows.map(r=>({id:r.id,name:r.name,aliases:[...new Set([...(r.nameAliases||[]),r.originalName,...(rawNames.get(r.id)||[])].filter(Boolean))],year:r.year,season:r.season,noc:r.noc,sport:r.sport,event:r.event,medal:r.medal}));
fs.writeFileSync(outPath,JSON.stringify({meta,rows:output}));
console.log('LIVE_SNAPSHOT',JSON.stringify(meta));
