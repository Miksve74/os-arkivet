"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const {validatePhases}=require("./phase-results.cjs");
function selftest(){const [u,b]=JSON.parse(fs.readFileSync("results-drafts/2024-gymnastics-apparatus-fixtures.json","utf8"));validatePhases(u);validatePhases(b);assert.equal(u.rows.length,80);assert.equal(b.rows.length,79);assert.equal(b.rows.filter(r=>r.status==="DNS").length,1);assert.equal(u.rows[13].qualification.rank,13);assert.equal(u.rows[20].qualification.rank,20);assert.equal(b.rows[14].qualification.rank,14);for(const mutate of [e=>e.rows.pop(),e=>e.rows[0].qualification.scoreParts.difficulty=99,e=>e.rows[13].qualification.rank=14,e=>e.rows[0].medal="",e=>e.rows[0].qualificationRank=2,e=>e.rows[9].rank=7,e=>e.rows[14].qualification.score=99]){const e=JSON.parse(JSON.stringify(u));mutate(e);assert.throws(()=>validatePhases(e));}return 15;}
if(require.main===module)console.log("APPARATUS TESTS",selftest());
module.exports={selftest};
