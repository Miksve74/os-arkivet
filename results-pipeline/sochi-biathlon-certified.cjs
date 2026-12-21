"use strict";
// Exact 2014 relay profile: original SOCOG / IBU final report, IOC and CAS
// amended results; every published row is certified and every relay member is
// separately checked against the exact pinned raw event, delegation and ID.
const A=require("node:assert/strict"),{createHash}=require("node:crypto");
const evidence=require("./sochi-biathlon-certified.json");
const profile="sochi-2014-biathlon-relay-verified";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(r=>fields.map(k=>r[k]??null)))).digest("hex");
function validateSochiBiathlon(d,e){
 if(e.resultProfile!==profile)return false;
 const a=evidence[e.event];
 A(d.year==="2014"&&d.season==="Winter"&&d.sport==="Biathlon"&&a,"Sochi certification scope");
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel,e.rows.length,digest(e.rows)],
 [a.sourcePage,a.date,a.type,a.label,a.rows,a.digest],"Sochi exact source certification "+e.event);
 const members=new Set,teams=new Map;
 for(const r of e.rows){
  A(/^\d+$/.test(r.id)&&typeof r.name==="string"&&r.name.trim()&&/^[A-Z]{3}$/.test(r.noc),"Sochi relay identity");
  A(!members.has(r.id),"Duplicate relay member");members.add(r.id);
  const t=r.historicalTeam;A(t&&t.key===r.noc&&t.noc===r.noc&&t.name,"Relay team identity");
  A(["OK","LAP","DNF","DSQ"].includes(r.status),"Relay status");
  A(["OK","LAP"].includes(r.status)?Number.isSafeInteger(r.rank)&&r.rank>0:r.rank===null,"Relay rank/status");
  A.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"","Relay medal/rank");
  A(r.status==="OK"?/^\d+:\d{2}:\d{2}\.\d$/.test(r.time):r.time==null,"Relay official time");
  A(r.score==null,"No invented team scores");
  if(!teams.has(t.key))teams.set(t.key,[]);
  teams.get(t.key).push(r);
 }
 A.equal(teams.size,a.teams);const ranks=[];
 for(const rs of teams.values()){
  A.equal(rs.length,4,"Full four-person relay roster");
  A.deepEqual(rs.map(r=>r.historicalDetail),["Sträcka 1","Sträcka 2","Sträcka 3","Sträcka 4"],"Source leg order");
  const pick=r=>[r.rank,r.status,r.medal,r.time??null,r.historicalTeam];
  rs.forEach(r=>A.deepEqual(pick(r),pick(rs[0]),"Team classification consistent"));
  if(rs[0].rank!==null) ranks.push(rs[0].rank);
 }
 A.deepEqual(ranks.sort((x,y)=>x-y),Array.from({length:ranks.length},(_,i)=>i+1),"Official amended contiguous team classification");
 A(ranks.length>=3);
 return true;
}
function applySochiBiathlonMedals(raw,b){
 const changes=new Map();
 for(const e of b.events){
  if(!validateSochiBiathlon(b,e))continue;
  const a=evidence[e.event];
  A.equal(b.sourceUrl,a.sourceUrl,"Exact official report URL");
  const actual=raw.filter(r=>r.year===b.year&&r.season===b.season&&r.sport===b.sport&&r.event===e.event);
  A.equal(actual.length,a.rows,"Exact complete raw relay roster");
  A.equal(a.roster.length,e.rows.length);
  for(const [i,p] of a.roster.entries()){
   const r=e.rows[i];A.deepEqual([r.id,r.noc,r.medal],[p.id,p.noc,p.medal],"Certified relay ID / nation / awarded medal");
   const q=actual.filter(x=>x.id===p.id&&x.name===p.rawName&&x.noc===p.noc&&(x.medal||"")===p.rawMedal);
   A.equal(q.length,1,"Pinned raw relay identity or original medal changed: "+p.id);
   if(p.rawMedal!==p.medal) changes.set(q[0],p.medal);
  }
  A.equal(new Set(a.roster.map(x=>x.id)).size,actual.length);
 }
 // Validation-only projection; no alteration to the raw data, medal patches,
 // or any other event. Changed medals are explicitly certified per exact ID.
 return changes.size?raw.map(r=>changes.has(r)?{...r,medal:changes.get(r)}:r):raw;
}
function withSochiBiathlonRendering(html,b){
 if(!b.events.some(e=>e.resultProfile===profile))return html;
 const old="e.resultProfile==='pyeongchang-2018-verified'",replacement=old+"||e.resultProfile==='sochi-2014-biathlon-relay-verified'";
 if(html.includes(replacement))return html;
 A(html.includes(old),"Existing certified team renderer missing");
 return html.replace(old,replacement);
}
module.exports={profile,validateSochiBiathlon,applySochiBiathlonMedals,withSochiBiathlonRendering,digest};
