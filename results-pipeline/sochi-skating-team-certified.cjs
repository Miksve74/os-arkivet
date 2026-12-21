"use strict";
// SOCOG final classifications, full actual round rosters, and final-heat times.
// Only China in the women's relay has a classified PEN (rank 7).
const A=require("node:assert/strict"),{createHash}=require("node:crypto");
const evidence=require("./sochi-skating-team-certified.json");
const profile="sochi-2014-skating-team-verified";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(r=>fields.map(k=>r[k]??null)))).digest("hex");
function rankedSochiPenalty(d,e,r){
 return d.year==="2014"&&d.season==="Winter"&&d.sport==="Short Track Speed Skating"&&e.event==="Short Track Speed Skating Women's 3,000 metres Relay"&&e.resultProfile===profile&&r.noc==="CHN"&&r.rank===7&&r.status==="DSQ"&&!r.medal&&r.time==null;
}
function validateSochiSkating(d,e){
 if(e.resultProfile!==profile)return false;
 const a=evidence[e.event];
 A(d.year==="2014"&&d.season==="Winter"&&["Speed Skating","Short Track Speed Skating"].includes(d.sport)&&e.event.startsWith(d.sport+" ")&&a,"Sochi skating team scope");
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel,e.rows.length,digest(e.rows)],
 [a.sourcePage,a.date,a.type,a.label,a.rows,a.digest],"Sochi exact source certification "+e.event);
 const members=new Set,teams=new Map;
 for(const r of e.rows){
  A(/^\d+$/.test(r.id)&&r.name&&/^[A-Z]{3}$/.test(r.noc),"Certified skating participant ID");
  A(!members.has(r.id),"Duplicate participant");members.add(r.id);
  const t=r.historicalTeam;A(t&&t.key===r.noc&&t.noc===r.noc&&t.name,"Team identity");
  if(r.status==="OK"){
   A(Number.isSafeInteger(r.rank)&&r.rank>=1&&r.rank<=8,"Official final rank");
   A(/^\d+:\d{2}\.\d{2,3}$/.test(r.time),"Official final heat time");
  }else{
   A(r.status==="DSQ"&&r.time==null&&e.event==="Short Track Speed Skating Women's 3,000 metres Relay"&&(rankedSochiPenalty(d,e,r)||r.noc==="NED"&&r.rank===null),"Official penalty classification");
  }
  A.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"","Medal rank");
  A(r.score==null&&r.historicalDetail,"Round evidence");
  if(!teams.has(t.key))teams.set(t.key,[]);
  teams.get(t.key).push(r);
 }
 A.equal(teams.size,8);
 const ranks=[];
 for(const rs of teams.values()){
  A(d.sport==="Speed Skating"?rs.length>=3&&rs.length<=4:rs.length>=4&&rs.length<=5,"Full team roster");
  const pick=r=>[r.rank,r.status,r.medal,r.time??null,r.historicalTeam];
  rs.forEach(r=>A.deepEqual(pick(r),pick(rs[0]),"Consistent team classification"));
  ranks.push(rs[0].rank);
 }
 A.deepEqual(ranks.filter(r=>r!==null).sort((a,b)=>a-b),Array.from({length:e.event==="Short Track Speed Skating Women's 3,000 metres Relay"?7:8},(_,i)=>i+1),"Official complete final classification");
 return true;
}
function validateSochiSkatingRaw(raw,b){
 for(const e of b.events){
  if(!validateSochiSkating(b,e))continue;
  const a=evidence[e.event];A.equal(b.sourceUrl,a.sourceUrl,"Exact official result URL");
  const actual=raw.filter(r=>r.year===b.year&&r.season===b.season&&r.sport===b.sport&&r.event===e.event);
  A.equal(actual.length,a.rows,"Full pinned raw roster");A.equal(a.roster.length,e.rows.length);
  for(const [i,p] of a.roster.entries()){
   const r=e.rows[i];A.deepEqual([r.id,r.noc,r.medal],[p.id,p.noc,p.rawMedal],"Certified exact roster and unchanged medal");
   A.equal(actual.filter(x=>x.id===p.id&&x.name===p.rawName&&x.noc===p.noc&&(x.medal||"")===p.rawMedal).length,1,"Pinned raw identity changed "+p.id);
  }
  A.equal(new Set(a.roster.map(x=>x.id)).size,actual.length);
 }
}
function withSochiSkatingRendering(html,b){
 if(!b.events.some(e=>e.resultProfile===profile))return html;
 const old="e.resultProfile==='sochi-2014-figure-skating-verified'",replacement=old+"||e.resultProfile==='sochi-2014-skating-team-verified'";
 if(html.includes(replacement))return html;
 A(html.includes(old),"Existing certified team renderer missing");return html.replace(old,replacement);
}
module.exports={profile,validateSochiSkating,validateSochiSkatingRaw,rankedSochiPenalty,withSochiSkatingRendering,digest};
