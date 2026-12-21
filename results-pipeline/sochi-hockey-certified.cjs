"use strict";
// SOCOG final player statistics and IIHF historical classification.
// Exact event/NOC/jersey/raw ID anchors; active participants only.
// The two individually disqualified Latvians do not change the team rank.
const A=require("node:assert/strict"),{createHash}=require("node:crypto");
const evidence=require("./sochi-hockey-certified.json");
const profile="sochi-2014-final-verified",men="Ice Hockey Men's Ice Hockey",women="Ice Hockey Women's Ice Hockey";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(r=>fields.map(k=>r[k]??null)))).digest("hex");
// SOCOG p278 and official IIHF registration confirm Varlamov played three
// matches (not 2010 non-starter); actual independent identity ID 119372.
const varlamov={id:"local-olympedia-119372",name:"Semyon Varlamov",aliases:["Semyon Aleksandrovich Varlamov","Semion Varlamov","Semen Varlamov","Семён Александрович Варламов"],noc:"RUS",sport:"Ice Hockey",sex:"M",birth:"1988-04-27",team:"Russia",source:"https://digital.la84.org/digital/api/collection/p17103coll8/id/73311/download#page=278",identitySource:"https://stats.iihf.com/Hydra/388/IHM400000_33_7_3_RUS.pdf#page=1",editions:[{year:"2014",city:"Sochi",age:"25",events:["Ice Hockey"],rawEvents:[men],ranks:[5]}]};
function validateHockey(d,e){
 const a=evidence[e.event];
 A(d.year==="2014"&&d.season==="Winter"&&d.sport==="Ice Hockey"&&[men,women].includes(e.event)&&e.resultProfile===profile&&a,"Exact Sochi hockey scope");
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel,e.rows.length,digest(e.rows)],[a.sourcePage,a.date,a.type,a.label,a.rows,a.digest],"Certified source classification");
 const ids=new Set(),teams=new Map(),jerseys=new Set(),ranked=[];
 A.equal(a.roster.length,e.rows.length);
 A.equal(e.rows.length,e.event===men?286:158);
 for(const [i,r] of e.rows.entries()){
  const p=a.roster[i],t=r.historicalTeam,rank=a.ranks[r.noc];
  A((/^\d+$/.test(r.id)||(e.event===men&&r.id===varlamov.id&&r.name===varlamov.name&&r.noc==="RUS"&&r.rank===5))&&!ids.has(r.id)&&r.name&&t?.noc===r.noc&&t.key===r.noc&&t.name&&Object.hasOwn(a.ranks,r.noc));ids.add(r.id);
  A.deepEqual([r.id,r.noc,r.medal],[p.id,p.noc,p.medal]);
  A(Number.isSafeInteger(p.jersey)&&p.jersey>=1&&p.jersey<=99&&Number.isSafeInteger(p.played)&&p.played>=1&&p.played<=6);
  const j=r.noc+"|"+p.jersey;A(!jerseys.has(j));jerseys.add(j);
  A(r.historicalDetail.startsWith("Nr "+p.jersey+", ")&&r.historicalDetail.includes(p.played+" spelade matcher")&&r.score==null&&r.time==null);
  const dsq=rank===null||(e.event===men&&r.noc==="LAT"&&["37020","92344"].includes(r.id));
  A.deepEqual([r.status,r.rank,r.medal],dsq?["DSQ",null,""]:["OK",rank,({1:"Gold",2:"Silver",3:"Bronze"})[rank]||""]);
  if(!teams.has(t.key))teams.set(t.key,[]);
  teams.get(t.key).push(r);
 }
 A.equal(teams.size,e.event===men?12:8);
 for(const [noc,rs] of teams){
  A.equal(rs.length,a.counts[noc]);A.equal(rs[0].rank,a.ranks[noc],"Retain official team rank");
  A(rs.every(r=>JSON.stringify(r.historicalTeam)===JSON.stringify(rs[0].historicalTeam)));
  if(rs[0].rank!==null)ranked.push(rs[0].rank);
 }
 A.deepEqual(ranked.sort((x,y)=>x-y),e.event===men?[1,2,3,4,5,6,7,8,9,10,11,12]:[1,2,3,4,5,7,8]);
 A.equal(e.rows.filter(r=>r.status==="DSQ").length,e.event===men?2:20);
 // Published source books contain 300 registered men and 168 women; unused
 // goaltenders and three skaters without time on ice excluded individually.
 A.equal(a.excluded.length,e.event===men?14:10);
 A.equal(a.excluded.length+e.rows.length,e.event===men?300:168);
 for(const p of a.excluded){const j=p.noc+"|"+p.jersey;A(!jerseys.has(j));jerseys.add(j);A(["No ice time","GPI 0","GP 0"].includes(p.reason)&&p.sourceName);}
 return true;
}
function validateHockeyRaw(raw,b){
 for(const e of b.events){
  validateHockey(b,e);const a=evidence[e.event];
  A.equal(b.sourceUrl,a.sourceUrl);
  const actual=raw.filter(r=>r.year===b.year&&r.season===b.season&&r.sport===b.sport&&r.event===e.event);
  A.equal(actual.length,a.rows);
  for(const [i,p] of a.roster.entries()){
   const r=e.rows[i];A.deepEqual([r.id,r.noc,r.medal],[p.id,p.noc,p.medal]);
   A.equal(actual.filter(x=>x.id===p.id&&x.name===p.rawName&&x.noc===p.noc&&(x.medal||"")===p.rawMedal).length,1,"Pinned raw identity "+p.id);
   A.equal(p.rawMedal,p.medal);
  }
  A.equal(new Set(a.roster.map(x=>x.id)).size,actual.length);
 }
 return raw;
}
function withHockeyRendering(html,b){
 if(b.year!=="2014"||b.season!=="Winter"||b.sport!=="Ice Hockey"||!b.events.some(e=>e.event===men&&e.resultProfile===profile))return html;
 if(html.includes('"id":"'+varlamov.id+'"'))return html;
 html=html.replace(/const verifiedMissingAthletes=(\[[^\n]*\]);/,(_,s)=>"const verifiedMissingAthletes="+JSON.stringify([...JSON.parse(s),varlamov])+";");
 A(html.includes('"id":"'+varlamov.id+'"'),"Missing participant registry insertion");
 return html;
}
module.exports={validateHockey,validateHockeyRaw,withHockeyRendering,digest};
