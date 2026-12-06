"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const {validatePhases}=require("./phase-results.cjs");
function selftest(){
 const e=JSON.parse(fs.readFileSync("results-drafts/2024-gymnastics-women-floor-fixture.json","utf8"));
 validatePhases(e);assert.equal(e.rows.length,77);assert.equal(e.rows.filter(r=>r.stage==="final").length,9);assert.equal(e.rows.filter(r=>r.status==="DNS").length,2);
 for(const mutate of [e=>delete e.phaseRules.sharedCutoff,e=>e.rows.pop(),e=>e.rows.find(r=>r.qualification.rank===8).qualification.qualified=false,e=>e.rows.find(r=>r.name==="Jordan Chiles").medal="Bronze",e=>e.phaseRules.finalists=8]){const b=JSON.parse(JSON.stringify(e));mutate(b);assert.throws(()=>validatePhases(b));}
 return 9;
}
module.exports={selftest};
