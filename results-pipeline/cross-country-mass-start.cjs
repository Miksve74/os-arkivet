"use strict";
const assert=require("node:assert/strict");
// Ranked lapped skiers are explicitly classified by FIS, but do not finish.
function validateMassStart(scope,e){
 const profile=e.resultProfile==="cross-country-ranked-lap";
 const hasLap=e.rows.some(r=>r.status==="LAP");
 if(!profile){assert(!hasLap||e.resultProfile==="cross-country-team","LAP requires a supported result profile");return;}
 assert(scope.season==="Winter"&&scope.sport==="Cross Country Skiing"&&e.resultType==="time"&&!e.phaseFormat&&!e.detailLevel,"unsupported LAP scope");
 assert(/Skiathlon|50 kilometres|Mass Start/i.test(e.event)||(String(scope.year)==="2022"&&e.event==="Cross Country Skiing 30 kilometres (Freestyle), Women"),"unsupported LAP event");
 const ranked=e.rows.filter(r=>r.status==="OK"||r.status==="LAP");
 assert(ranked.length>=3,"missing podium");
 let lapped=false;
 for(let i=0;i<ranked.length;i++){
  const r=ranked[i];
  assert.equal(r.rank,i+1,"mass-start classification rank gap or tie");
  if(r.status==="LAP"){lapped=true;assert(r.rank>3&&r.time==null&&r.score==null&&!r.medal,"invalid ranked LAP");}
  else {assert(!lapped,"finisher after lapped athlete");assert(typeof r.time==="string"&&/^\d+(?::\d{1,2}){1,2}\.\d+$/.test(r.time),"missing finish time");assert.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"","mass-start podium mismatch");}
 }
 for(const r of e.rows)if(!["OK","LAP"].includes(r.status))assert(r.rank===null&&!r.medal&&r.time==null,"invalid unclassified row");
}
function selftest(){
 const scope={season:"Winter",sport:"Cross Country Skiing"};
 const rows=[{rank:1,status:"OK",time:"1:00.0",medal:"Gold"},{rank:2,status:"OK",time:"1:00.1",medal:"Silver"},{rank:3,status:"OK",time:"1:00.1",medal:"Bronze"},{rank:4,status:"LAP",medal:""},{rank:null,status:"DNF",medal:""}];
 const e={event:"Cross Country Skiing Skiathlon (20 kilometres), Men",resultType:"time",resultProfile:"cross-country-ranked-lap",rows};
 validateMassStart(scope,e);
 const beijing={...e,event:"Cross Country Skiing 30 kilometres (Freestyle), Women"};
 validateMassStart({...scope,year:"2022"},beijing);
 assert.throws(()=>validateMassStart({...scope,year:"2018"},beijing));
 const change=(i,p)=>({...e,rows:rows.map((r,j)=>i===j?{...r,...p}:r)});
 for(const bad of [change(3,{rank:null}),change(3,{time:"1:12.0"}),change(3,{medal:"Bronze"}),change(3,{rank:5}),change(4,{rank:5}),{...e,resultProfile:undefined},{...e,event:"Sprint"}])assert.throws(()=>validateMassStart(scope,bad));
 assert.throws(()=>validateMassStart({...scope,sport:"Gymnastics"},e));
 return 11;
}
if(require.main===module)console.log("MASS START TESTS",selftest());
module.exports={validateMassStart,selftest};
