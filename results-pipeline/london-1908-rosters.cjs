"use strict";
const assert=require("node:assert/strict");
const ath="Athletics Men's ";
const source="https://www.olympedia.org/results/";
const bio="https://www.olympedia.org/athletes/";
const touches={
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
   const [id,name,noc,medal,olympediaId,from]=entry;
   assert(!targets.some(r=>r.id===id),"London corrected roster ID already present "+id);
   if(from){
    assert.equal(raw.filter(r=>scoped(r)&&r.event===from&&matches(r,entry)).length,1,"London exact anchor missing "+id);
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
