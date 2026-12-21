"use strict";
// Source-certified Sochi figure skating pairs, ice dance and team tournament.
// FNR retains the official overall classification, but no comparable final score.
const A=require("node:assert/strict"),{createHash}=require("node:crypto");
const evidence=require("./sochi-figure-skating-certified.json");
const profile="sochi-2014-figure-skating-verified";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(r=>fields.map(k=>r[k]??null)))).digest("hex");
function validateSochiFigure(d,e){
 if(e.resultProfile!==profile)return false;
 const a=evidence[e.event];
 A(d.year==="2014"&&d.season==="Winter"&&d.sport==="Figure Skating"&&a,"Sochi figure skating scope");
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel,e.rows.length,digest(e.rows)],
 [a.sourcePage,a.date,a.type,a.label,a.rows,a.digest],"Sochi exact source certification "+e.event);
 const members=new Set,teams=new Map;
 for(const r of e.rows){
  A(/^\d+$/.test(r.id)&&r.name&&/^[A-Z]{3}$/.test(r.noc),"Certified figure skating participant ID");
  A(!members.has(r.id),"Duplicate participant");members.add(r.id);
  const t=r.historicalTeam;A(t&&t.key&&t.noc===r.noc&&t.name,"Pair/team identity");
  A(r.status==="OK"&&Number.isSafeInteger(r.rank)&&r.rank>=1&&r.rank<=a.teams,"Official overall classified rank");
  A.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"","Medal rank");
  A(r.rank<=a.finals?Number.isFinite(r.score)&&r.score>0:r.score==null,"Comparable final score only");
  A(r.time==null&&typeof r.historicalDetail==="string"&&r.historicalDetail.length,"No fictitious time; segment evidence retained");
  if(!teams.has(t.key))teams.set(t.key,[]);
  teams.get(t.key).push(r);
 }
 A.equal(teams.size,a.teams);
 const ranks=[];
 for(const rs of teams.values()){
  A(e.event==="Figure Skating Mixed Team"?rs.length>=6&&rs.length<=10:rs.length===2,"Full pair/team roster");
  const pick=r=>[r.rank,r.status,r.medal,r.score??null,r.historicalTeam];
  rs.forEach(r=>A.deepEqual(pick(r),pick(rs[0]),"Team classification consistent"));
  ranks.push(rs[0]);
 }
 ranks.sort((x,y)=>x.rank-y.rank);
 A.deepEqual(ranks.map(r=>r.rank),Array.from({length:a.teams},(_,i)=>i+1),"Official complete final classification");
 for(let i=1;i<a.finals;i++)A(ranks[i-1].score>ranks[i].score,"Official total score order");
 return true;
}
function validateSochiFigureRaw(raw,b){
 for(const e of b.events){
  if(!validateSochiFigure(b,e))continue;
  const a=evidence[e.event];
  A.equal(b.sourceUrl,a.sourceUrl,"Exact official result URL");
  const actual=raw.filter(r=>r.year===b.year&&r.season===b.season&&r.sport===b.sport&&r.event===e.event);
  A.equal(actual.length,a.rows,"Full pinned raw roster");
  A.equal(a.roster.length,e.rows.length);
  for(const [i,p] of a.roster.entries()){
   const r=e.rows[i];A.deepEqual([r.id,r.noc,r.medal],[p.id,p.noc,p.rawMedal],"Certified exact roster and unchanged medal");
   A.equal(actual.filter(x=>x.id===p.id&&x.name===p.rawName&&x.noc===p.noc&&(x.medal||"")===p.rawMedal).length,1,"Pinned raw identity changed "+p.id);
  }
  A.equal(new Set(a.roster.map(x=>x.id)).size,actual.length);
 }
}
function withSochiFigureRendering(html,b){
 if(!b.events.some(e=>e.resultProfile===profile))return html;
 const old="e.resultProfile==='sochi-2014-biathlon-relay-verified'",replacement=old+"||e.resultProfile==='sochi-2014-figure-skating-verified'";
 if(html.includes(replacement))return html;
 A(html.includes(old),"Existing certified team renderer missing");
 return html.replace(old,replacement);
}
module.exports={profile,validateSochiFigure,validateSochiFigureRaw,withSochiFigureRendering,digest};
