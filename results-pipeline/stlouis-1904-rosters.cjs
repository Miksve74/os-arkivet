"use strict";
const assert=require("node:assert/strict");
const target="Gymnastics Men's Individual All-Around";
const apparatus=target+", Apparatus Work";
const source="https://www.olympedia.org/results/70009";
const documented=[["114703","Otto I. Steffen","USA"],["129111","Adolph Weber","GER"]];
// Two named gymnasts placed sixth and nineteenth in the combined July contest.
// The pinned file includes both in the apparatus component but omits their
// combined entries. Extend validation only, leaving the global data unchanged.
function applyStLouisRosters(raw,b){
 if(b.year!=="1904"||b.season!=="Summer"||b.sport!=="Gymnastics")return raw;
 const e=b.events.find(e=>e.event===target);
 if(!e)return raw;
 assert(e.resultProfile==="stlouis-1904-results"&&e.sourcePage===source,"St. Louis combined gymnastics source");
 const inScope=r=>r.year==="1904"&&r.season==="Summer"&&r.sport==="Gymnastics";
 const extra=documented.map(([id,name,noc])=>{
  const rr=raw.filter(r=>inScope(r)&&r.event===apparatus&&r.id===id&&r.name===name&&r.noc===noc&&!r.medal);
  assert.equal(rr.length,1,"St. Louis corroborating apparatus result "+id);
  assert(!raw.some(r=>inScope(r)&&r.event===target&&r.id===id),"St. Louis combined result already present "+id);
  return {...rr[0],event:target};
 });
 return [...raw,...extra];
}
module.exports={applyStLouisRosters};
