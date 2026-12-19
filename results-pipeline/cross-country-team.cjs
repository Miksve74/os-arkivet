"use strict";
const assert=require("node:assert/strict");
const time=v=>typeof v==="string"&&/^\d+(?::[0-5]\d){1,2}\.\d{1,2}$/.test(v);
function validateTeam(scope,e){
 if(e.resultProfile!=="cross-country-team"){assert(!e.rows.some(r=>r.teamOrder!=null||r.teamSize!=null||r.teamQualification!=null||r.teamStage!=null),"team metadata outside team profile");return;}
 assert(scope.season==="Winter"&&scope.sport==="Cross Country Skiing"&&e.resultType==="time"&&!e.phaseFormat&&!e.detailLevel,"unsupported team scope");
 if(["1936","1948","1952","1956","1960","1964","1968","1972","1976","1980","1984","1988","1992","1994","1998","2002","2006","2010","2014","2018","2022"].includes(String(scope.year))){validateHistoricalTeam(e,String(scope.year));return;}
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
// Historical relays use the edition’s team size, official classification and recorded timing precision.
function validateHistoricalTeam(e,year){
 const formats=year==="1936"?{
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:16,ok:15,lap:0,special:{TUR:["DNF","final"]}}
 }:year==="1948"?{
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:11,ok:11,lap:0}
 }:year==="1952"?{
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:13,ok:12,lap:0,special:{BUL:["DNF","final"]}}
 }:year==="1956"?{
  "Cross Country Skiing Women's 3 x 5 kilometres Relay":{size:3,teams:10,ok:9,lap:0,special:{ROU:["DSQ","final"]}},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:14,ok:14,lap:0}
 }:year==="1960"?{
  "Cross Country Skiing Women's 3 x 5 kilometres Relay":{size:3,teams:5,ok:5,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:11,ok:11,lap:0}
 }:year==="1964"?{
  "Cross Country Skiing Women's 3 x 5 kilometres Relay":{size:3,teams:8,ok:8,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:15,ok:15,lap:0}
 }:year==="1968"?{
  "Cross Country Skiing Women's 3 x 5 kilometres Relay":{size:3,teams:8,ok:8,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:15,ok:15,lap:0}
 }:year==="1972"?{
  "Cross Country Skiing Women's 3 x 5 kilometres Relay":{size:3,teams:11,ok:11,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:14,ok:13,lap:0,special:{AUT:["DNF","final"]}}
 }:year==="1976"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:9,ok:9,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:16,ok:14,lap:0,special:{GDR:["DNF","final"],TUR:["DNF","final"]}}
 }:year==="1980"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:8,ok:8,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:10,ok:10,lap:0}
 }:year==="1984"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:12,ok:12,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:17,ok:17,lap:0}
 }:year==="1988"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:12,ok:12,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:16,ok:16,lap:0}
 }:year==="1992"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:13,ok:13,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:16,ok:16,lap:0}
 }:year==="1994"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:14,ok:14,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:14,ok:14,lap:0}
 }:year==="1998"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:16,ok:16,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:20,ok:20,lap:0}
 }:year==="2002"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:15,ok:13,lap:0,special:{RUS:["DNS","final"],UKR:["DNS","final"]}},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:15,ok:15,lap:0}
 }:year==="2006"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:17,ok:17,lap:0},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:16,ok:15,lap:0,other:"DSQ",disqualified:["AUT"]},
  "Cross Country Skiing Women's Team Sprint":{size:2,teams:16,ok:16,lap:0},
  "Cross Country Skiing Men's Team Sprint":{size:2,teams:25,ok:23,lap:0,rankGap:23,special:{AUT:["DSQ","qualification"],BLR:["DNS","qualification"]}}
 }:year==="2010"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:16,ok:15,lap:0,other:"DSQ",disqualified:["POL"]},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:14,ok:14,lap:0},
  "Cross Country Skiing Women's Team Sprint":{size:2,teams:18,ok:17,lap:0,finalCount:9,special:{POL:["DSQ","final"]}},
  "Cross Country Skiing Men's Team Sprint":{size:2,teams:22,ok:20,lap:0,special:{GBR:["DNF","qualification"],BLR:["DNF","qualification"]}}
 }:year==="2014"?{
  "Cross Country Skiing Women's 4 x 5 kilometres Relay":{size:4,teams:14,ok:12,lap:0,other:"DSQ",disqualified:["ITA","RUS"]},
  "Cross Country Skiing Men's 4 x 10 kilometres Relay":{size:4,teams:16,ok:15,lap:1},
  "Cross Country Skiing Women's Team Sprint":{size:2,teams:17,ok:15,lap:0,finalCount:9,special:{RUS:["DSQ","final"],UKR:["DSQ","qualification"]}},
  "Cross Country Skiing Men's Team Sprint":{size:2,teams:23,ok:20,lap:0,finalCount:9,rankGap:10,special:{FRA:["DNS","final"],CHN:["DNS","qualification"],GBR:["DNF","qualification"]}}
 }:year==="2018"?{
  "Cross Country Skiing Relay (4 × 5 kilometres), Women":{size:4,teams:14,ok:14,lap:0},
  "Cross Country Skiing Team Sprint (Freestyle), Women":{size:2,teams:21,ok:21,lap:0},
  "Cross Country Skiing Team Sprint (Freestyle), Men":{size:2,teams:28,ok:25,lap:0,other:"DSQ",disqualified:["AUT","EST","KAZ"]},
  "Cross Country Skiing Relay (4 × 10 kilometres), Men":{size:4,teams:14,ok:11,lap:0,other:"DSQ",disqualified:["AUT","EST","KAZ"]}
 }:{
  "Cross Country Skiing Relay (4 × 5 kilometres), Women":{size:4,teams:18,ok:17,lap:0,other:"DSQ"},
  "Cross Country Skiing Relay (4 × 10 kilometres), Men":{size:4,teams:15,ok:12,lap:3},
  "Cross Country Skiing Team Sprint (Classical), Women":{size:2,teams:27,ok:22,lap:4,other:"DNS",tie:true},
  "Cross Country Skiing Team Sprint (Classical), Men":{size:2,teams:25,ok:25,lap:0}
 };
 const f=formats[e.event];assert(f,"unsupported historical relay or sprint team event");
 const wholeSeconds=["1936","1948","1952","1956"].includes(year);
 const officialTime=v=>time(v)||(wholeSeconds&&typeof v==="string"&&/^\d+(?::[0-5]\d){1,2}$/.test(v));
 const groups=new Map(),names=new Set();
 for(const r of e.rows){
  assert(/^[A-Z]{3}$/.test(r.noc)&&typeof r.name==="string"&&r.name.trim()&&r.teamSize===f.size&&Number.isInteger(r.teamOrder)&&r.teamOrder>=1&&r.teamOrder<=f.size,"invalid historical relay or sprint member");
  const key=r.noc+"|"+r.name;assert(!names.has(key),"duplicate historical relay or sprint member");names.add(key);
  if(!groups.has(r.noc))groups.set(r.noc,[]);groups.get(r.noc).push(r);
 }
 assert.equal(groups.size,f.teams,"historical relay or sprint team count");
 const teams=[...groups.values()];
 for(const g of teams){
  const r=g[0];assert(g.length===f.size&&new Set(g.map(x=>x.teamOrder)).size===f.size,"incomplete historical relay or sprint team");
  for(const x of g)for(const k of ["rank","status","medal","time","teamStage","teamQualification"])assert.deepEqual(x[k],r[k],"inconsistent historical relay or sprint "+k);
  assert(r.teamQualification==null,"historical relay or sprint semifinal format differs from 2026");
  assert.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"","historical relay or sprint medal");
  const final=f.size>2||(r.status==="OK"&&r.rank<=(f.finalCount??10))||f.special?.[r.noc]?.[1]==="final";
  assert.equal(r.teamStage,final?"final":"qualification","historical relay or sprint stage");
  if(r.status==="OK")assert(final?officialTime(r.time):r.time==null,"historical relay or sprint finish time");
  else assert(r.time==null&&!r.medal,"historical relay or sprint non-finisher time");
 }
 const top=teams.map(g=>g[0]).filter(r=>r.status==="OK").sort((a,b)=>a.rank-b.rank);
 assert.equal(top.length,f.ok,"historical relay or sprint classified teams");
 top.forEach((r,i)=>assert.equal(r.rank,i+1+(f.rankGap&&i+1>=f.rankGap?1:0),"historical relay or sprint classification rank"));
 const lapped=teams.map(g=>g[0]).filter(r=>r.status==="LAP").sort((a,b)=>a.rank-b.rank);
 assert.equal(lapped.length,f.lap,"historical relay or sprint lapped count");
 lapped.forEach((r,i)=>assert.equal(r.rank,f.ok+1+(f.tie?0:i),"historical relay or sprint lapped rank"));
 const other=teams.map(g=>g[0]).filter(r=>!["OK","LAP"].includes(r.status));
 if(f.disqualified)assert.deepEqual(other.map(r=>r.noc).sort(),f.disqualified,"incorrect 2018 disqualifications");
 if(f.special){
  assert.deepEqual(other.map(r=>r.noc).sort(),Object.keys(f.special).sort(),"incorrect exceptional team classifications");
  for(const r of other)assert(r.status===f.special[r.noc][0]&&r.rank===null,"incorrect exceptional team status");
  return;
 }
 assert.equal(other.length,f.disqualified?.length??(f.other?1:0),"historical relay or sprint unclassified count");
 for(const r of other)assert(r.status===f.other&&r.rank===null,"historical relay or sprint unclassified team");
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
 const early={...scope,year:"1972"};
 const womensRelay={...e,event:"Cross Country Skiing Women's 3 x 5 kilometres Relay",rows:Array.from({length:11},(_,i)=>Array.from({length:3},(_,j)=>({noc:"AA"+String.fromCharCode(65+i),name:"Fixture "+i+" "+j,rank:i+1,status:"OK",time:"53:00.0",medal:["Gold","Silver","Bronze"][i]||"",teamStage:"final",teamSize:3,teamOrder:j+1}))).flat()};
 validateTeam(early,womensRelay);
 assert.throws(()=>validateTeam(early,{...womensRelay,rows:womensRelay.rows.slice(1)}));
 assert.throws(()=>validateTeam({...early,year:"1976"},womensRelay));
 const cortinaRelay={...womensRelay,rows:womensRelay.rows.slice(0,30).map((r,i)=>i<27?{...r,time:"1:09:"+String(i/3|0).padStart(2,"0")}:{...r,noc:"ROU",rank:null,status:"DSQ",time:null})};
 validateTeam({...early,year:"1956"},cortinaRelay);
 assert.throws(()=>validateTeam({...early,year:"1956"},{...cortinaRelay,rows:cortinaRelay.rows.map(r=>r.noc==="ROU"?{...r,status:"DNF"}:r)}));
 assert.throws(()=>validateTeam({...early,year:"1956"},{...cortinaRelay,rows:cortinaRelay.rows.map((r,i)=>i<3?{...r,time:"1:09:64"}:r)}));
 const garmisch={...e,event:"Cross Country Skiing Men's 4 x 10 kilometres Relay",rows:Array.from({length:16},(_,i)=>Array.from({length:4},(_,j)=>({noc:i===15?"TUR":"AA"+String.fromCharCode(65+i),name:"Fixture "+i+" "+j,rank:i===15?null:i+1,status:i===15?"DNF":"OK",time:i===15?null:"2:10:"+String(i).padStart(2,"0"),medal:["Gold","Silver","Bronze"][i]||"",teamStage:"final",teamSize:4,teamOrder:j+1}))).flat()};
 validateTeam({...early,year:"1936"},garmisch);
 assert.throws(()=>validateTeam({...early,year:"1936"},{...garmisch,rows:garmisch.rows.map(r=>r.noc==="TUR"?{...r,status:"DNS"}:r)}));
 validateTeam({...early,year:"1948"},{...garmisch,rows:garmisch.rows.slice(0,44)});
 return 18;
}
if(require.main===module)console.log("CROSS COUNTRY TEAM TESTS",selftest());
module.exports={validateTeam,selftest};
