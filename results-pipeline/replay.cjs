"use strict";
// Replay existing historical data in memory against the app's pinned raw identities.
// Never writes to public/, inbox, registry, or medal corrections.
const fs=require("node:fs"),assert=require("node:assert/strict");
const {prepare,parseCsv}=require("./import.cjs");
const raw=parseCsv(fs.readFileSync(process.argv[2],"utf8"));
const html=fs.readFileSync("public/index.html","utf8");
const registry=JSON.parse(html.match(/const resultFiles\s*=\s*(\{[^\n]*\})\s*;/)[1]);
let tested=0,passed=0,rowsTested=0,rowsPassed=0,duplicatesBlocked=0;
for(const [scope,file] of Object.entries(registry)){
 const original=JSON.parse(fs.readFileSync("public/"+file,"utf8"));
 if(original.year!=="1924"||original.season!=="Winter")continue;
 for(const e of original.events){
  const b={schema:1,year:original.year,season:original.season,sport:original.sport,source:original.source,sourceUrl:"https://curlit.com/PDF/OWG1924_ResultsBook.pdf",rights:"Regression only; no republication",sourceVerified:true,events:[{...e,sourcePage:e.sourcePage||"688–693",complete:true,expectedRows:e.rows.length,resultType:e.rows.some(r=>typeof r.score==="number")?"score":"time"}]};
  tested++;rowsTested+=e.rows.length;
  assert.throws(()=>prepare(b,raw,registry,original),/already registered event/);
  duplicatesBlocked++;
  try{
   const r=prepare(b,raw,{},null,[original]);
   if(r.issues.length){console.log("REPLAY REVIEW",e.event,r.issues.length,JSON.stringify(r.issues.slice(0,3)));continue}
   assert.equal(r.added,e.rows.length);
   for(let i=0;i<e.rows.length;i++)assert.equal(r.data.events[0].rows[i].id,e.rows[i].id??null);
   passed++;rowsPassed+=r.added;
   console.log("REPLAY PASS",e.event,r.added,"rows",r.matched,"IDs",r.dns,"unlinked DNS");
  }catch(err){console.log("REPLAY REVIEW",e.event,err.message)}
 }
}
assert(tested>=7&&rowsTested>=201,"expected historical fixtures missing");
assert.equal(passed,tested,"not all historical events could be replayed");
assert.equal(duplicatesBlocked,tested);
console.log("HISTORICAL REPLAY SUMMARY",JSON.stringify({tested,passed,rowsTested,rowsPassed,duplicatesBlocked,needsReview:tested-passed}));
