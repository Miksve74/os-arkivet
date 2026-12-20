"use strict";
const assert=require("node:assert/strict");
const ath="Athletics Men's ";
const source="https://www.olympedia.org/results/";
const bio="https://www.olympedia.org/athletes/";
const b2=require("./london-1908-b2-overlays.json");
const touches={
 ...b2.rosters,
 [ath+"1,500 metres"]:[56349,[["35639","John Ebenezer Fitzgerald","CAN",""]], [["local-olympedia-66045","Jimmy Fitzgerald","CAN","",66045]]],
 [ath+"5 mile"]:[56360,[["35639","John Ebenezer Fitzgerald","CAN",""]],[["local-olympedia-66045","Jimmy Fitzgerald","CAN","",66045]]],
 [ath+"3,200 metres Steeplechase"]:[56412,[["35639","John Ebenezer Fitzgerald","CAN",""]],[["local-olympedia-66045","Jimmy Fitzgerald","CAN","",66045]]],
 [ath+"3,500 metres Walk"]:[56421,[["15474",'William C. "Bill" Brown',"GBR",""]],[["local-olympedia-68920","Bernard Brown","GBR","",68920]]],
 [ath+"400 metres"]:[56313,[],[["114904","Knut Stenborg","SWE","",76390,ath+"200 metres"]]],
 [ath+"Standing Long Jump"]:[56475,[],[["123144","Ludwig Uettwiller","GER","",70554,ath+"Long Jump"]]],
 "Lacrosse Men's Lacrosse":[28503,[["2570","Gustav Bernhard Franck Alexander","GBR","Silver"]],[["local-olympedia-17935","George Percival Alexander","GBR","Silver",17935]]]
};
const matches=(r,[id,name,noc,medal])=>r.id===id&&r.name===name&&r.noc===noc&&r.medal===medal;
// Validation-only patch for the documented London scope. A distinct historical
// person gets a source ID rather than inheriting the older person's profile.
function applyLondonRosters(raw,b){
 if(b.year!=="1908"||b.season!=="Summer")return raw;
 const scoped=r=>r.year==="1908"&&r.season==="Summer"&&r.sport===b.sport;
 let out=raw;
 for(const e of b.events){
  if(b.sport==="Cycling"&&["Cycling Men's Sprint","Cycling Men's Sprint, 1,000 metres"].includes(e.event)){
   const sprint="Cycling Men's Sprint", isVoid=e.event!==sprint;
   const targets=out.filter(r=>scoped(r)&&r.event===sprint);
   const pin=raw.filter(r=>scoped(r)&&r.event===sprint);
   assert(pin.length===86&&new Set(pin.map(r=>r.id)).size===51&&pin.filter(r=>r.medal).length===3,"London pinned combined sprint roster");
   assert(e.resultProfile==="london-1908-results"&&e.sourcePage===source+(isVoid?153156:153131),"London exact sprint source");
   if(isVoid){
    assert(!out.some(r=>scoped(r)&&r.event===e.event),"London void sprint already exists");
    const additions=b2.cycling.void.map(key=>{
     const entries=pin.filter(r=>matches(r,key));assert(entries.length>=1&&entries.length<=2,"London exact 1000m anchor");
     return {...entries[0],event:e.event,medal:""};
    });
    assert(additions.length===40&&new Set(additions.map(r=>r.id)).size===40,"London void sprint athlete count");
    out=[...out,...additions];
   }else{
    assert.equal(targets.length,86,"London exact 660 yard roster baseline");
    const removed=new Set(b2.cycling.omits.map(key=>{
     const entries=targets.filter(r=>matches(r,key));assert.equal(entries.length,1,"London exact 1000m-only anchor");
     return entries[0];
    }));
    const revised=new Map(b2.cycling.medals.map(([key,medal])=>{
     const entries=targets.filter(r=>matches(r,key));assert.equal(entries.length,1,"London exact 660 yard medalist");
     return [entries[0],medal];
    }));
    const distinct=new Map();
    for(const r of targets){
     if(removed.has(r))continue;
     const prior=distinct.get(r.id);
     if(!prior||r.medal)distinct.set(r.id,r);
     if(prior)assert(prior.name===r.name&&prior.noc===r.noc,"London exact sprint duplicate identity");
    }
    assert.equal(distinct.size,46,"London 660 yard starter roster");
    // All three medals are present in the pinned 660-yard result rows; their
    // other rows belong to the unranked 1000-metre sprint, not duplicate medals.
    for(const [r,m] of revised)assert.equal(distinct.get(r.id).medal,m,"London 660 yard gold/silver/bronze");
    out=[...out.filter(r=>!targets.includes(r)),...distinct.values()];
   }
   continue;
  }
  const cfg=touches[e.event];if(!cfg)continue;
  const [eventId,removes,adds]=cfg;
  assert(e.resultProfile==="london-1908-results"&&e.sourcePage===source+eventId,"London exact roster scope");
  const targets=out.filter(r=>scoped(r)&&r.event===e.event);
  assert(targets.length,"London roster patch requires an existing event");
  const omitted=new Set();
  for(const entry of removes){
   const rr=targets.filter(r=>matches(r,entry));
   assert.equal(rr.length,1,"London correction must replace the exact prior row "+entry[0]);
   omitted.add(rr[0]);
  }
  const added=adds.map(entry=>{
   const [id,name,noc,medal,olympediaId,from,fromMedal=medal]=entry;
   assert(!targets.some(r=>r.id===id),"London corrected roster ID already present "+id);
   if(from){
    assert.equal(raw.filter(r=>scoped(r)&&r.event===from&&matches(r,[id,name,noc,fromMedal])).length,1,"London exact anchor missing "+id);
   }else{
    assert.equal(id,"local-olympedia-"+olympediaId,"London new source ID");
    assert(!raw.some(r=>r.id===id),"London local ID overlaps pinned data");
   }
   return {year:"1908",season:"Summer",sport:b.sport,event:e.event,id,name,noc,medal,evidence:bio+olympediaId};
  });
  out=[...out.filter(r=>!omitted.has(r)),...added];
 }
 return out;
}
module.exports={applyLondonRosters};
