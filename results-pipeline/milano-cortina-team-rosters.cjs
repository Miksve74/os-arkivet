"use strict";
const assert=require("node:assert/strict");
const roster=require("./milano-cortina-team-rosters.json");
const counts=new Map([
 ["Cross Country Skiing Relay (4 × 7.5 kilometres), Men",40],
 ["Cross Country Skiing Relay (4 × 7.5 kilometres), Women",76],
 ["Cross Country Skiing Team Sprint (Freestyle), Men",54],
 ["Cross Country Skiing Team Sprint (Freestyle), Women",52]
]);
const scope=r=>r.year==="2026"&&r.season==="Winter"&&r.sport==="Cross Country Skiing";
function applyRosters(raw,b){
 if(!scope(b))return raw;
 const active=new Set(b.events.filter(e=>e.resultProfile==="cross-country-team"&&counts.has(e.event)).map(e=>e.event));
 if(!active.size)return raw;
 const identities=new Map(),oth=new Map(),patched=new Map();
 const key=(e,id)=>JSON.stringify([e,id]);
 for(const r of raw){
  if(!scope(r))continue;
  if(active.has(r.event)){
   const k=key(r.event,r.id);
   assert(r.id&&!identities.has(k),"duplicate Milano Cortina team row");
   identities.set(k,r);
  }
  if(r.noc){
   if(!oth.has(r.id))oth.set(r.id,new Set());
   oth.get(r.id).add(r.noc);
  }
 }
 const identityToFis=new Map(),fisToIdentity=new Map();
 for(const event of active){
  const list=roster.events[event];
  assert.equal(roster.schema,1);
  assert.match(roster.sources[event],/^https:\/\/www\.fis-ski\.com\/DB\/general\/results\.html\?raceid=497(?:30|31|34|35)&sectorcode=CC$/);
  assert.equal(list.length,counts.get(event),"wrong official Milano Cortina roster size");
  assert.equal(list.filter(r=>r[4]).length,event.includes("Team Sprint")?6:12,"wrong podium size");
  for(const [id,rawName,name,noc,medal,fis] of list){
   const k=key(event,id),r=identities.get(k),other=oth.get(id);
   assert(r&&r.name===rawName&&!r.noc&&!r.medal&&!patched.has(k),"official roster must match one exact blank source row: "+id);
   assert(name&&/^[A-Z]{3}$/.test(noc)&&["","Gold","Silver","Bronze"].includes(medal)&&/^\d{7}$/.test(fis),"invalid official Milano Cortina roster entry");
   assert(!other||(other.size===1&&other.has(noc)),"edition country conflict: "+id);
   assert(!identityToFis.has(id)||identityToFis.get(id)===fis,"ID has conflicting FIS codes");
   assert(!fisToIdentity.has(fis)||fisToIdentity.get(fis)===id,"FIS code linked to conflicting IDs");
   identityToFis.set(id,fis);fisToIdentity.set(fis,id);
   patched.set(k,{...r,name,noc,medal});
  }
 }
 assert.equal(patched.size,identities.size,"incomplete reviewed Milano Cortina rosters");
 return raw.map(r=>scope(r)?patched.get(key(r.event,r.id))||r:r);
}
module.exports={applyRosters};
