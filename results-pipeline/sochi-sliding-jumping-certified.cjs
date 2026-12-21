"use strict";
// Official SOCOG results, including the actual team rosters and qualification status.
// No inferred final ranking for eliminated qualifiers; no comparable 4-run time after 3 runs.
const A=require("node:assert/strict"),{createHash}=require("node:crypto");
const evidence=require("./sochi-sliding-jumping-certified.json");
const profile="sochi-2014-sliding-jumping-verified";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(r=>fields.map(k=>r[k]??null)))).digest("hex");
const formats={
 "Ski Jumping Men's Normal Hill, Individual":[61,48,"score",0,1,1],
 "Ski Jumping Men's Large Hill, Individual":[61,48,"score",0,2,0],
 "Skeleton Men's Skeleton":[27,27,"time",0,0,0],
 "Luge Mixed (Men)'s Doubles":[38,19,"time",2,0,0],
 "Luge Mixed Team Relay":[48,12,"time",4,0,0],
 "Ski Jumping Men's Large Hill, Team":[48,12,"score",4,0,0],
 "Nordic Combined Men's Team":[36,9,"time",4,0,0],
};
function certifiedNQ(d,e,r){
 return d.year==="2014"&&d.season==="Winter"&&d.sport==="Ski Jumping"&&e.resultProfile===profile&&Object.hasOwn(formats,e.event)&&e.event.endsWith(", Individual")&&r.status==="NQ"&&r.rank===null&&!r.medal&&r.time==null&&r.score==null;
}
function validateSochiSlidingJumping(d,e){
 if(e.resultProfile!==profile)return false;
 const a=evidence[e.event],f=formats[e.event];
 A(d.year==="2014"&&d.season==="Winter"&&a&&f&&e.event.startsWith(d.sport+" "),"Sochi sliding/jumping scope");
 const [count,ranked,type,size,dsq,dns]=f;
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel,e.rows.length,digest(e.rows)],[a.sourcePage,a.date,a.type,a.label,count,a.digest],"Exact official certification "+e.event);
 const members=new Set,teams=new Map,ranks=[];
 let nq=0,disqualified=0,absent=0;
 for(const r of e.rows){
  A(/^\d+$/.test(r.id)&&r.name&&/^[A-Z]{3}$/.test(r.noc)&&!members.has(r.id)&&r.historicalDetail,"Unique pinned participant");members.add(r.id);
  if(r.status==="OK"){
   A(Number.isSafeInteger(r.rank)&&r.rank>=1&&r.rank<=ranked);
   A.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"");
   if(type==="score")A(Number.isFinite(r.score)&&r.time==null,"Official jump score");
   else {A(r.score==null);if(d.sport==="Skeleton"&&r.rank>20)A(r.time==null&&r.historicalDetail.startsWith("Tre åk"));else A(/^\d+:\d{2}\.\d{1,3}$/.test(r.time),"Comparable elapsed time");}
  }else{
   A(!size&&r.rank===null&&!r.medal&&r.score==null&&r.time==null);
   if(certifiedNQ(d,e,r))nq++;else if(r.status==="DSQ")disqualified++;else if(r.status==="DNS")absent++;else A.fail("Unexpected status");
  }
  if(size){const t=r.historicalTeam;A(t&&t.noc===r.noc&&t.name&&(size===2?t.key.startsWith(r.noc+"-"):t.key===r.noc));if(!teams.has(t.key))teams.set(t.key,[]);teams.get(t.key).push(r);}
  else {A(!r.historicalTeam);if(r.status==="OK")ranks.push(r.rank);}
 }
 if(size){A.equal(teams.size,ranked);for(const rs of teams.values()){A.equal(rs.length,size);const pick=r=>[r.rank,r.status,r.medal,r.time??null,r.score??null,r.historicalTeam];rs.forEach(r=>A.deepEqual(pick(r),pick(rs[0])));ranks.push(rs[0].rank);}}
 A.deepEqual(ranks.sort((a,b)=>a-b),Array.from({length:ranked},(_,i)=>i+1),"Complete final classification");
 A.deepEqual([nq,disqualified,absent],[e.event.endsWith(", Individual")?11:0,dsq,dns]);
 return true;
}
function validateSochiSlidingJumpingRaw(raw,b){
 for(const e of b.events){
  if(!validateSochiSlidingJumping(b,e))continue;
  const a=evidence[e.event];A.equal(b.sourceUrl,a.sourceUrl);
  const actual=raw.filter(r=>r.year===b.year&&r.season===b.season&&r.sport===b.sport&&r.event===e.event);
  A.equal(actual.length,a.rows);A.equal(a.roster.length,e.rows.length);
  for(const [i,p] of a.roster.entries()){
   const r=e.rows[i];A.deepEqual([r.id,r.noc,r.medal],[p.id,p.noc,p.rawMedal]);
   A.equal(actual.filter(x=>x.id===p.id&&x.name===p.rawName&&x.noc===p.noc&&(x.medal||"")===p.rawMedal).length,1,"Pinned raw identity "+p.id);
  }
  A.equal(new Set(a.roster.map(x=>x.id)).size,actual.length);
 }
}
function withSochiSlidingJumpingRendering(html,b){
 if(!b.events.some(e=>e.resultProfile===profile))return html;
 const replace=(old,newText)=>{if(html.includes(newText))return;A(html.includes(old),"Existing exact renderer not found");html=html.replace(old,newText);};
 const cond="e.resultProfile==='sochi-2014-skating-team-verified'";
 replace(cond,cond+"||e.resultProfile==='"+profile+"'");
 const detail="e.resultProfile==='pyeongchang-2018-verified'))&&all.some(r=>r.historicalDetail)";
 replace(detail,detail.replace("'))","'||e.resultProfile===' "+profile+"'))").replace("' "+profile+"'","'"+profile+"'"));
 replace("LAP:'Varvad'}","LAP:'Varvad',NQ:'Ej kvalificerad'}");
 return html;
}
module.exports={profile,validateSochiSlidingJumping,validateSochiSlidingJumpingRaw,certifiedNQ,withSochiSlidingJumpingRendering,digest};
