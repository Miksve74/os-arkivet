"use strict";
const A=require("node:assert/strict");
const evidence=require("./paris-2024-evidence.json");
const {restoreCertifiedIds,relinkRawForImport}=require("./verified-profile-relinks.cjs");
const profile="paris-2024-verified";
const fields=["name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail","stage","qualification","qualificationRank","apparatusScores","vaultScores","scoreParts","heat","finalDns"];
const exact=r=>fields.map(k=>r[k]??null);
function validateParis2024(b,e){
 if(e.resultProfile!==profile)return false;
 const a=evidence[e.event];
 A(b.year==="2024"&&b.season==="Summer"&&a?.sport===b.sport&&a.sourcePage===e.sourcePage&&a.type===e.resultType&&a.date===e.date&&a.resultLabel===(e.resultLabel??null),"Paris 2024 exact event authority "+e.event+" "+JSON.stringify([a?.sport,a?.date,a?.resultLabel,e.date,e.resultLabel]));
 A.equal(e.rows.length,Object.keys(a.rows).length);
 const seen=new Set(),teams=new Map();
 for(const r of restoreCertifiedIds(b,e)){
  A(r.id&&Object.hasOwn(a.rows,r.id)&&!seen.has(r.id),"Paris 2024 verified identity");
  seen.add(r.id);A.deepEqual(exact(r),a.rows[r.id],"Paris 2024 exact official result tuple");
  if(r.historicalTeam){
   const t=r.historicalTeam;A(t.key&&t.name&&t.noc===r.noc,"Paris 2024 signed team identity");
   const q=[r.noc,r.rank,r.status,r.time??null,r.score??null];
   if(teams.has(t.key))A.deepEqual(q,teams.get(t.key));else teams.set(t.key,q);
  }
 }
 return true;
}
function applyParis2024Rosters(raw,b){
 for(const e of b.events.filter(e=>e.resultProfile===profile)){
  validateParis2024(b,e);
  raw=relinkRawForImport(raw,b,e);
  const a=evidence[e.event], scope=r=>r.year==="2024"&&r.season==="Summer"&&r.sport===b.sport&&r.event===e.event;
  const rows=new Map(e.rows.map(r=>[r.id,r]));
  const remove=new Set(), kept=new Set();
  for(const [id,[name,noc,medal]] of Object.entries(a.rosterExclusions??{})){
   const rem=raw.filter(r=>scope(r)&&r.id===id&&r.name===name&&r.noc===noc&&r.medal===medal);
   A(rem.length===1&&!rows.has(id),"Paris 2024 exact exclusion "+e.event+" "+JSON.stringify([id,name,noc,medal,raw.filter(r=>scope(r)&&r.id===id)]));
   remove.add(rem[0]);
  }
  raw=raw.filter(r=>!remove.has(r)).map(r=>{
   if(!scope(r))return r;
   const o=rows.get(r.id), delta=a.rosterOverrides?.[r.id];
   if(delta)A.deepEqual([r.name,r.noc,r.medal],delta,"Paris 2024 correction against exact input tuple");
   A(o&&((r.name===o.name&&(!r.noc||r.noc===o.noc)&&(!r.medal||r.medal===o.medal))||delta)&&!kept.has(r.id),"Paris 2024 full raw roster and exact name, delegation and medal");
   kept.add(r.id);return {...r,name:o.name,noc:o.noc,medal:o.medal};
  });
  const newRows=e.rows.filter(r=>!kept.has(r.id));
  for(const r of newRows){
   const local=/^paris24-[a-z0-9-]+$/.test(r.id)&&!raw.some(o=>o.id===r.id&&(!o.id.startsWith("paris24-")||o.year!=="2024"||o.season!=="Summer"||scope(o)||o.name!==r.name||o.noc!==r.noc));
   const crossEvent=/^\d+$/.test(r.id)&&!raw.some(o=>scope(o)&&o.id===r.id)&&raw.some(o=>o.year==="2024"&&o.season==="Summer"&&o.sport===b.sport&&o.id===r.id&&o.name===r.name&&(o.noc===r.noc||(!o.noc&&b.sport==="Canoeing"&&e.event.startsWith("Canoe Sprint ")&&evidence[o.event]?.rows[r.id]?.slice(0,2).every((v,i)=>v===[r.name,r.noc][i]))));
   A(local||crossEvent,"Paris 2024 reviewed local or same-sport athlete identity only: "+e.event+" "+r.id);
  }
  raw=[...raw,...newRows.map(r=>({year:"2024",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}))];
 }
 return raw;
}
module.exports={exact,profile,validateParis2024,applyParis2024Rosters};
