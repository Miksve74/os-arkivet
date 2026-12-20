"use strict";
const assert=require("node:assert/strict");
// IOC 15 July 2022: Thorpe is the sole gold medallist; Bie and Wieslander
// receive silver. Medals previously recorded for the other athletes remain.
const iocThorpe="https://www.olympics.com/ioc/news/ioc-to-display-the-name-of-jim-thorpe-as-sole-stockholm-1912-pentathlon-and-decathlon-gold-medallist";
const thorpe={
 "Athletics Men's Pentathlon":{source:"https://www.olympedia.org/results/57014",restore:["11340","Ferdinand Reinhardt Bie","NOR"],retained:{"29319":[3,"Silver","USA"],"72192":[4,"Bronze","CAN"]}},
 "Athletics Men's Decathlon":{source:"https://www.olympedia.org/results/56970",restore:["130286","Karl Hugo Wieslander","SWE"],retained:{"71154":[3,"Silver","SWE"],"49477":[4,"Bronze","SWE"]}}
};
function fixture(d,e){
 const t=thorpe[e.event];
 return d.year==="1912"&&d.season==="Summer"&&d.sport==="Athletics"&&e.resultProfile==="stockholm-1912-results"&&t&&e.sourcePage===t.source?t:null;
}
function stockholmMedalAllowed(d,e,r){
 const row=fixture(d,e)?.retained[String(r.id)];
 return !!row&&r.status==="OK"&&r.rank===row[0]&&r.medal===row[1]&&r.noc===row[2];
}
const participantCorrections={
 "Athletics Men's 800 metres":{
  source:"https://www.olympedia.org/results/56609",
  remove:["4482","Jnos Antal","HUN",""],
  add:["117505","Ervin Szerelemhegyi","HUN","",71305,"Athletics Men's 400 metres"]
 },
 "Athletics Men's Standing High Jump":{
  source:"https://www.olympedia.org/results/56733",
  remove:["50063","Andor Horvag","HUN",""],
  add:["local-olympedia-922807","Helmer Måhl","SWE","",922807,null]
 }
};
function applyStockholmRosters(raw,b){
 if(b.year!=="1912"||b.season!=="Summer")return raw;
 for(const e of b.events){
  const fix=participantCorrections[e.event];
  if(fix&&b.sport==="Athletics"){
   assert(e.resultProfile==="stockholm-1912-results"&&e.sourcePage===fix.source,"Stockholm exact roster citation");
   const scoped=r=>r.year==="1912"&&r.season==="Summer"&&r.sport===b.sport;
   const [oldId,oldName,oldNoc,oldMedal]=fix.remove;
   const old=raw.filter(r=>scoped(r)&&r.event===e.event&&r.id===oldId&&r.name===oldName&&r.noc===oldNoc&&r.medal===oldMedal);
   assert.equal(old.length,1,"Stockholm exact historic participant correction");
   const [id,name,noc,medal,olympediaId,from]=fix.add;
   assert(!raw.some(r=>scoped(r)&&r.event===e.event&&r.id===id),"Stockholm corrected competitor already listed");
   if(from)assert.equal(raw.filter(r=>scoped(r)&&r.event===from&&r.id===id&&r.name===name&&r.noc===noc&&r.medal===medal).length,1,"Stockholm cross-event identity");
   else assert(id==="local-olympedia-"+olympediaId&&!raw.some(r=>r.id===id),"Stockholm new source identity");
   raw=[...raw.filter(r=>r!==old[0]),{year:"1912",season:"Summer",sport:b.sport,event:e.event,id,name,noc,medal,evidence:"https://www.olympedia.org/athletes/"+olympediaId}];
  }
  const t=fixture(b,e);if(!t)continue;
  const [id,name,noc]=t.restore;
  const hits=raw.filter(r=>r.year==="1912"&&r.season==="Summer"&&r.sport==="Athletics"&&r.event===e.event&&r.id===id&&r.name===name&&r.noc===noc&&r.medal==="Gold");
  assert.equal(hits.length,1,"Exact Stockholm 1912 IOC medal adjustment");
  raw=raw.map(r=>r===hits[0]?{...r,medal:"Silver",evidence:iocThorpe}:r);
 }
 return raw;
}
module.exports={applyStockholmRosters,stockholmMedalAllowed};
