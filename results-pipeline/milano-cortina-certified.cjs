"use strict";
const A=require("node:assert/strict");
const {createHash}=require("node:crypto");
const evidence=require("./milano-cortina-certified.json");
const {restoreCertifiedIds}=require("./verified-profile-relinks.cjs");
const profile="milano-cortina-2026-verified";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const pick=r=>fields.map(k=>r[k]??null);
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(pick))).digest("hex");
function validateMilanoCortina(d,e){
 if(e.resultProfile!==profile)return false;
 const a=evidence[e.event],elig=d.year==='2026'&&d.season==='Winter'&&d.sport!=='Cross Country Skiing'&&a?.sport===d.sport;
 A(elig,'Milan certification scope: '+e.event);
 // The independently reviewed Gestblom profile link restores only a null
 // athlete ID. Preserve the originally certified sporting-result digest by
 // reversing that one exact link for the comparison; all other fields and
 // every other participant must still match the original certification.
 let certifiedRows=e.rows;
 if(d.sport==='Biathlon'&&e.event==='Biathlon Relay (4 × 6 kilometres), Women'){
  const links=e.rows.filter(r=>r.id==='149044'&&r.name==='Linn Gestblom'&&r.noc==='SWE'&&r.rank===2&&r.status==='OK'&&r.medal==='Silver'&&r.time==='1:11:14.0'&&r.historicalDetail==='Sträcka 1: 17:17.5; straffrundor + extraskott: 0+1, 0+1, 0+2');
  A.equal(links.length,1,'Exact reviewed Gestblom relay profile link');
  certifiedRows=e.rows.map(r=>r===links[0]?{...r,id:null}:r);
 }
 if(d.sport==="Short Track Speed Skating"&&e.event==="Short Track Speed Skating Relay (2,000 metres), Mixed"){
  const links=e.rows.filter(r=>r.id==="143495"&&r.name==="Florence Brunelle"&&r.noc==="CAN"&&r.rank===2&&r.status==="OK"&&r.medal==="Silver"&&r.time==="2:39.034");
  A.equal(links.length,1,"Exact reviewed Florence Brunelle profile link");
  certifiedRows=e.rows.map(r=>r===links[0]?{...r,id:null}:r);
 }
 if(d.sport==="Freestyle Skiing"&&e.event==="Freestyle Skiing Team Aerials, Mixed"){
  const links=e.rows.filter(r=>r.id==="143642"&&r.name==="Chris Lillis"&&r.noc==="USA"&&r.rank===1&&r.status==="OK"&&r.medal==="Gold"&&r.score===325.35&&r.historicalDetail==="Final 2: 117.19 p individuell poäng");
  A.equal(links.length,1,"Exact reviewed Chris Lillis profile link");
  certifiedRows=e.rows.map(r=>r===links[0]?{...r,id:null}:r);
 }
 if(d.sport==="Alpine Skiing"&&e.event==="Alpine Skiing Combined, Team, Women"){
  const links=e.rows.filter(r=>r.id==="143320"&&r.name==="Jackie Wiles"&&r.noc==="USA"&&r.rank===3&&r.status==="OK"&&r.medal==="Bronze"&&r.time==="2:21.91"&&r.historicalDetail==="Störtlopp: 1:37.04");
  A.equal(links.length,1,"Exact reviewed Jackie Wiles profile link");
  certifiedRows=e.rows.map(r=>r===links[0]?{...r,id:null}:r);
 }
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel??null,e.rows.length,digest(restoreCertifiedIds(d,e,certifiedRows))],
  [a.sourcePage,a.date,a.type,a.label??null,a.rows,a.digest], 'Milan exact certified result: '+e.event);
 const members=new Set,teams=new Map(),placed=[];
 let isTeam=e.rows.some(r=>r.historicalTeam);
 for(const r of e.rows){
  A(typeof r.name==="string"&&r.name.trim()&&/^[A-Z]{3}$/.test(r.noc),"Milan name / nation");
  A(r.id===null||/^\d+$/.test(r.id),"Only proven existing athlete IDs; alternate participants stay unlinked");
  const key=r.id||r.noc+"|"+r.name;
  A(!members.has(key),"Duplicate Milan participant "+key);members.add(key);
  A(["OK","DNS","DNF","DSQ","LAP","AC"].includes(r.status),"Milan classification status");
  A((r.status==="OK"||(r.status==="LAP"&&r.rank!=null))===!!r.rank,"Milan valid rank/status");
  A(r.medal===({1:"Gold",2:"Silver",3:"Bronze"}[r.rank]||""),"Milan medal/rank agreement");
  if(r.time!=null)A(/^\d+(?::\d{1,2}){0,2}(?:[.,]\d+)?$/.test(r.time));
  if(r.score!=null)A(Number.isFinite(r.score));
  if(!isTeam){if(r.rank)placed.push(r.rank);continue;}
  const t=r.historicalTeam;A(t&&t.key&&t.name&&t.noc===r.noc,"Milan team identity");
  const q=[t.name,t.noc,r.rank,r.status,r.time??null,r.score??null];
  if(teams.has(t.key))A.deepEqual(q,teams.get(t.key));else {teams.set(t.key,q);if(r.rank)placed.push(r.rank);}
 }
 A(placed.includes(1)&&placed.filter(x=>x<=3).length>=3,'Milan podium must include at least three finishers, permitting verified ties');
 return true;
}
module.exports={profile,validateMilanoCortina,digest};
