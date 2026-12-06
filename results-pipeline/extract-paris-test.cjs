"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const {validatePhases}=require("./phase-results.cjs"),{parse}=require("./extract-paris-apparatus.cjs");
function selftest(){
 const [p,h]=JSON.parse(fs.readFileSync("results-drafts/2024-gymnastics-parallel-horizontal-fixtures.json","utf8"));
 validatePhases(p);validatePhases(h);
 assert.equal(p.rows.length,66);assert.equal(h.rows.length,68);
 assert.equal(h.rows.filter(r=>r.medal==="Bronze").length,2);
 for(const change of [e=>delete e.phaseRules.sharedBronze,e=>e.rows.find(r=>r.noc==="TPE"&&r.medal==="Bronze").medal="",e=>e.rows.find(r=>r.noc==="TPE"&&r.medal==="Bronze").rank=4,e=>e.event="Other"]){const e=JSON.parse(JSON.stringify(h));change(e);assert.throws(()=>validatePhases(e));}
 const r=parse("1 119 ZOU Jingyuan CHN 6.900 9.300 16.200 Q\n115 LIU Yang CHN DNS","qualification");
 assert.equal(r.length,2);assert.equal(r[0].qualified,true);assert.equal(r[1].rank,null);
 assert.throws(()=>parse("1 119 ZOU Jingyuan CHN 6.900 9.300 16.201 Q","qualification"));
 assert.throws(()=>parse("1 119 ZOU Jingyuan CHN 6.900 9.300 16.200 QQ","qualification"));
 return 14;
}
if(require.main===module)console.log("PDF PARSER / SHARED BRONZE TESTS",selftest());
module.exports={selftest};
