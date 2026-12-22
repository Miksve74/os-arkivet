"use strict";
const A=require("node:assert/strict");
const {createHash}=require("node:crypto");
const evidence=require("./innsbruck64-certified.json");
const profile="innsbruck-1964-verified";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const pick=r=>fields.map(k=>r[k]??null);
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(pick))).digest("hex");
function rankedInnsbruck64DQ(d,e,r){return d.year==="1964"&&d.season==="Winter"&&["Short Track Speed Skating","Snowboarding","Freestyle Skiing","Figure Skating"].includes(d.sport)&&e.resultProfile===profile&&["DSQ","DNS","DNF","NQ"].includes(r.status)&&Number.isSafeInteger(r.rank)&&r.rank>3&&r.historicalDetail?.includes("officiell slutplacering");}
function validateInnsbruck64(d,e){
 if(e.resultProfile!==profile)return false;
 const a=evidence[e.event],elig=d.year==='1964'&&d.season==='Winter'&&d.sport!=='Cross Country Skiing'&&a?.sport===d.sport;
 A(elig,'Innsbruck64 certification scope: '+e.event);
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel??null,e.rows.length,digest(e.rows)],
  [a.sourcePage,a.date,a.type,a.label??null,a.rows,a.digest], 'Innsbruck64 exact certified result: '+e.event);
 const members=new Set,teams=new Map(),placed=[];
 let isTeam=e.rows.some(r=>r.historicalTeam);
 for(const r of e.rows){
  A(typeof r.name==="string"&&r.name.trim()&&/^[A-Z]{3}$/.test(r.noc),"Innsbruck64 name / nation");
  A(r.id===null||/^\d+$/.test(r.id),"Only proven existing athlete IDs; alternate participants stay unlinked");
  const key=r.id||r.noc+"|"+r.name;
  A(!members.has(key),"Duplicate Innsbruck64 participant "+key);members.add(key);
  A(["OK","DNS","DNF","DSQ","LAP","AC","NQ"].includes(r.status),"Innsbruck64 classification status");
  A((r.status==="OK"||(r.status==="LAP"&&r.rank!=null)||rankedInnsbruck64DQ(d,e,r))===!!r.rank,"Innsbruck64 valid rank/status");
  A(r.medal===({1:"Gold",2:"Silver",3:"Bronze"}[r.rank]||""),"Innsbruck64 medal/rank agreement");
  if(r.time!=null)A(/^\d+(?::\d{1,2}){0,2}(?:[.,]\d+)?$/.test(r.time));
  if(r.score!=null)A(Number.isFinite(r.score));
  if(!isTeam){if(r.rank)placed.push(r.rank);continue;}
  const t=r.historicalTeam;A(t&&t.key&&t.name&&t.noc===r.noc,"Innsbruck64 team identity");
  const q=[t.name,t.noc,r.rank,r.status,r.time??null,r.score??null];
  if(teams.has(t.key))A.deepEqual(q,teams.get(t.key));else {teams.set(t.key,q);if(r.rank)placed.push(r.rank);}
 }
 A(placed.includes(1)&&placed.filter(x=>x<=3).length>=3,'Innsbruck64 podium must include at least three finishers, permitting verified ties');
 return true;
}
module.exports={profile,validateInnsbruck64,rankedInnsbruck64DQ,digest};
