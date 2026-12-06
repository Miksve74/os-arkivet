"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const {validatePhases}=require("./phase-results.cjs");
const fixture=JSON.parse(fs.readFileSync("results-drafts/2024-gymnastics-all-around-fixtures.json","utf8"));
function selftest(){
 const [w,m]=fixture;validatePhases(w);validatePhases(m);assert.equal(w.rows.length,60);assert.equal(m.rows.length,44);assert.equal(w.rows.filter(r=>r.status==="DNF").length,2);assert.equal(w.rows.filter(r=>r.stage==="final").length,24);assert.equal(m.rows.filter(r=>r.stage==="final").length,24);
 for(const mutate of [e=>e.rows.pop(),e=>e.rows[0].qualification.apparatusScores[0]=99,e=>e.rows[0].qualificationRank=2,e=>e.rows[0].medal="",e=>e.rows[59].score=1,e=>e.rows[1].qualification.rank=1,e=>e.rows[0].apparatusScores[0]=99,e=>e.phaseRules.apparatus.reverse()]){const e=JSON.parse(JSON.stringify(w));mutate(e);assert.throws(()=>validatePhases(e));}
 return 10;
}
if(require.main===module)console.log("ALL-AROUND TESTS",selftest());
module.exports={selftest};
