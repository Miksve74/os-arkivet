"use strict";
const assert=require("node:assert/strict");
const time=v=>typeof v==="string"&&/^\d+(?::[0-5]\d){1,2}\.\d{1,2}$/.test(v);
function validateTeam(scope,e){
 if(e.resultProfile!=="cross-country-team"){assert(!e.rows.some(r=>r.teamOrder!=null||r.teamSize!=null||r.teamQualification!=null||r.teamStage!=null),"team metadata outside team profile");return;}
 assert(scope.season==="Winter"&&scope.sport==="Cross Country Skiing"&&e.resultType==="time"&&!e.phaseFormat&&!e.detailLevel,"unsupported team scope");
 if(String(scope.year)==="2022"){validateBeijingTeam(e);return;}
 const sprint=/^Cross Country Skiing Team Sprint \(Freestyle\), (Men|Women)$/.test(e.event);
 assert(sprint||/^Cross Country Skiing Relay \(4 × 7\.5 kilometres\), (Men|Women)$/.test(e.event),"unsupported team event");
 const size=sprint?2:4,groups=new Map(),names=new Set();
 for(const r of e.rows){
  assert(/^[A-Z]{3}$/.test(r.noc)&&typeof r.name==="string"&&r.name.trim()&&r.teamSize===size&&Number.isInteger(r.teamOrder)&&r.teamOrder>=1&&r.teamOrder<=size,"invalid team member");
  const key=r.noc+"|"+r.name;assert(!names.has(key),"duplicate member");names.add(key);
  if(!groups.has(r.noc))groups.set(r.noc,[]);groups.get(r.noc).push(r);
 }
 const teams=[...groups.values()].sort((a,b)=>a[0].rank-b[0].rank);
 assert(teams.length>=3,"missing podium");
 const qRanks=new Set();let lapped=false;
 for(let i=0;i<teams.length;i++){
  const g=teams[i],r=g[0],rank=i+1;
  assert(g.length===size&&new Set(g.map(x=>x.teamOrder)).size===size,"incomplete team");
  assert(r.rank===rank&&r.medal===({1:"Gold",2:"Silver",3:"Bronze"})[rank]||r.rank===rank&&rank>3&&!r.medal,"team rank or medal mismatch");
  for(const x of g)for(const k of ["rank","status","medal","time","teamStage","teamQualification"])assert.deepEqual(x[k],r[k],"inconsistent team result "+k);
  if(sprint){const q=r.teamQualification;assert(r.status==="OK"&&q&&Number.isInteger(q.rank)&&q.rank>0&&q.rank<=teams.length&&time(q.time)&&q.qualified===(q.rank<=15)&&!qRanks.has(q.rank),"invalid qualification");qRanks.add(q.rank);
   assert(r.teamStage===(rank<=15?"final":"qualification")&&q.qualified===(rank<=15),"final qualification mismatch");
   assert(rank<=15?time(r.time):r.time==null,"invalid final time");
  }else{assert(r.teamStage==="final"&&r.teamQualification==null,"invalid relay phase");if(r.status==="LAP"){lapped=true;assert(rank>3&&r.time==null,"invalid lapped team");}else assert(!lapped&&r.status==="OK"&&time(r.time),"invalid relay finish");}
 }
}
// Beijing used two semifinals and ten final teams; the 2026 format is unchanged.
function validateBeijingTeam(e){
 const formats={
  "Cross Country Skiing Relay (4 × 5 kilometres), Women":{size:4,teams:18,ok:17,lap:0,other:"DSQ"},
  "Cross Country Skiing Relay (4 × 10 kilometres), Men":{size:4,teams:15,ok:12,lap:3},
  "Cross Country Skiing Team Sprint (Classical), Women":{size:2,teams:27,ok:22,lap:4,other:"DNS",tie:true},
  "Cross Country Skiing Team Sprint (Classical), Men":{size:2,teams:25,ok:25,lap:0}
 };
 const f=formats[e.event];assert(f,"unsupported Beijing team event");
 const groups=new Map(),names=new Set();
 for(const r of e.rows){
  assert(/^[A-Z]{3}$/.test(r.noc)&&typeof r.name==="string"&&r.name.trim()&&r.teamSize===f.size&&Number.isInteger(r.teamOrder)&&r.teamOrder>=1&&r.teamOrder<=f.size,"invalid Beijing member");
  const key=r.noc+"|"+r.name;assert(!names.has(key),"duplicate Beijing member");names.add(key);
  if(!groups.has(r.noc))groups.set(r.noc,[]);groups.get(r.noc).push(r);
 }
 assert.equal(groups.size,f.teams,"Beijing team count");
 const teams=[...groups.values()];
 for(const g of teams){
  const r=g[0];assert(g.length===f.size&&new Set(g.map(x=>x.teamOrder)).size===f.size,"incomplete Beijing team");
  for(const x of g)for(const k of ["rank","status","medal","time","teamStage","teamQualification"])assert.deepEqual(x[k],r[k],"inconsistent Beijing "+k);
  assert(r.teamQualification==null,"Beijing semifinal format differs from 2026");
  assert.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"","Beijing medal");
  const final=f.size===4||(r.status==="OK"&&r.rank<=10);
  assert.equal(r.teamStage,final?"final":"qualification","Beijing stage");
  if(r.status==="OK")assert(final?time(r.time):r.time==null,"Beijing finish time");
  else assert(r.time==null&&!r.medal,"Beijing non-finisher time");
 }
 const top=teams.map(g=>g[0]).filter(r=>r.status==="OK").sort((a,b)=>a.rank-b.rank);
 assert.equal(top.length,f.ok,"Beijing classified teams");
 top.forEach((r,i)=>assert.equal(r.rank,i+1,"Beijing classification rank"));
 const lapped=teams.map(g=>g[0]).filter(r=>r.status==="LAP").sort((a,b)=>a.rank-b.rank);
 assert.equal(lapped.length,f.lap,"Beijing lapped count");
 lapped.forEach((r,i)=>assert.equal(r.rank,f.ok+1+(f.tie?0:i),"Beijing lapped rank"));
 const other=teams.map(g=>g[0]).filter(r=>!["OK","LAP"].includes(r.status));
 assert.equal(other.length,f.other?1:0,"Beijing unclassified count");
 for(const r of other)assert(r.status===f.other&&r.rank===null,"Beijing unclassified team");
}
function selftest(){
 const scope={season:"Winter",sport:"Cross Country Skiing"};
 const rows=Array.from({length:3},(_,i)=>Array.from({length:4},(_,j)=>({noc:["SWE","NOR","FIN"][i],name:"Fixture "+i+" "+j,rank:i+1,medal:["Gold","Silver","Bronze"][i],status:"OK",time:"1:10:0"+i+".0",teamStage:"final",teamSize:4,teamOrder:j+1}))).flat();
 const e={event:"Cross Country Skiing Relay (4 × 7.5 kilometres), Women",resultType:"time",resultProfile:"cross-country-team",rows};
 validateTeam(scope,e);
 for(const bad of [{...e,rows:rows.slice(1)},{...e,rows:rows.map((r,i)=>i===0?{...r,time:"1:00.0"}:r)},{...e,rows:rows.map((r,i)=>i===0?{...r,medal:""}:r)},{...e,resultProfile:undefined}])assert.throws(()=>validateTeam(scope,bad));
 assert.throws(()=>validateTeam({...scope,sport:"Gymnastics"},e));
 const beijing={...scope,year:"2022"};
 const relay={event:"Cross Country Skiing Relay (4 × 10 kilometres), Men",resultType:"time",resultProfile:"cross-country-team",rows:Array.from({length:15},(_,i)=>Array.from({length:4},(_,j)=>({noc:"AA"+String.fromCharCode(65+i),name:"Fixture "+i+" "+j,rank:i+1,status:i<12?"OK":"LAP",time:i<12?"1:00:00.0":null,medal:["Gold","Silver","Bronze"][i]||"",teamStage:"final",teamSize:4,teamOrder:j+1}))).flat()};
 validateTeam(beijing,relay);assert.throws(()=>validateTeam(beijing,{...relay,rows:relay.rows.slice(1)}));assert.throws(()=>validateTeam({...beijing,year:"2018"},relay));
 return 9;
}
if(require.main===module)console.log("CROSS COUNTRY TEAM TESTS",selftest());
module.exports={validateTeam,selftest};
