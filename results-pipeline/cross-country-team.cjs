"use strict";
const assert=require("node:assert/strict");
const time=v=>typeof v==="string"&&/^\d+(?::[0-5]\d){1,2}\.\d{1,2}$/.test(v);
function validateTeam(scope,e){
 if(e.resultProfile!=="cross-country-team"){assert(!e.rows.some(r=>r.teamOrder!=null||r.teamSize!=null||r.teamQualification!=null||r.teamStage!=null),"team metadata outside team profile");return;}
 assert(scope.season==="Winter"&&scope.sport==="Cross Country Skiing"&&e.resultType==="time"&&!e.phaseFormat&&!e.detailLevel,"unsupported team scope");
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
function selftest(){
 const scope={season:"Winter",sport:"Cross Country Skiing"};
 const rows=Array.from({length:3},(_,i)=>Array.from({length:4},(_,j)=>({noc:["SWE","NOR","FIN"][i],name:"Fixture "+i+" "+j,rank:i+1,medal:["Gold","Silver","Bronze"][i],status:"OK",time:"1:10:0"+i+".0",teamStage:"final",teamSize:4,teamOrder:j+1}))).flat();
 const e={event:"Cross Country Skiing Relay (4 × 7.5 kilometres), Women",resultType:"time",resultProfile:"cross-country-team",rows};
 validateTeam(scope,e);
 for(const bad of [{...e,rows:rows.slice(1)},{...e,rows:rows.map((r,i)=>i===0?{...r,time:"1:00.0"}:r)},{...e,rows:rows.map((r,i)=>i===0?{...r,medal:""}:r)},{...e,resultProfile:undefined}])assert.throws(()=>validateTeam(scope,bad));
 assert.throws(()=>validateTeam({...scope,sport:"Gymnastics"},e));
 return 6;
}
if(require.main===module)console.log("CROSS COUNTRY TEAM TESTS",selftest());
module.exports={validateTeam,selftest};
