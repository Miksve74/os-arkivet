"use strict";
const fs=require('fs'),assert=require('node:assert/strict');
function loadVerifiedRepairs(){
 const patches=JSON.parse(fs.readFileSync('identity-agent/verified-result-repairs.json','utf8')),keys=new Set();
 for(const p of patches){
  assert(['update','add'].includes(p.action)&&['Gold','Silver','Bronze'].includes(p.medal)&&/^\d{4}-(?:winter|summer)-[a-z-]+-v[1-9]\d*\.json$/.test(p.resultFile)&&/^https:\/\//.test(p.source));
  const d=JSON.parse(fs.readFileSync('public/results/'+p.resultFile,'utf8'));
  assert.deepEqual([p.year,p.season,p.sport],[d.year,d.season,d.sport]);
  const rows=d.events.filter(e=>e.event===p.event).flatMap(e=>e.rows).filter(r=>r.id===p.id&&r.noc===p.noc&&r.medal===p.medal&&r.name===p.name);
  assert.equal(rows.length,1,'Repair must match a previously verified supplement exactly');
  const k=[p.id,p.year,p.season,p.sport,p.event].join('|');assert(!keys.has(k));keys.add(k);
 }
 return patches;
}
module.exports={loadVerifiedRepairs};
