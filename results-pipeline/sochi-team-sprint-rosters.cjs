"use strict";
const assert=require("node:assert/strict");
// The pinned archive omits two listed teams. The amended FIS reports list China as
// DNS and Ukraine as DSQ. The official report archived by FLGR gives the latter
// two names and bibs (17-1 and 17-2), cross-checked against the Olympic sprint.
const additions=[
 ["74035","Maryna Oleksandrivna Malets-Lisohor","UKR","Women's"],
 ["108784","Kateryna Serdyuk","UKR","Women's"],
 ["116485","Sun Qinghai","CHN","Men's"],
 ["132080","Xu Wenlong","CHN","Men's"]
];
function applyRosters(raw){
 const scope=r=>r.year==="2014"&&r.season==="Winter"&&r.sport==="Cross Country Skiing";
 const events=raw.filter(scope);
 const added=additions.map(([id,name,noc,gender])=>{
  const event="Cross Country Skiing "+gender+" Team Sprint";
  const evidence=events.filter(r=>r.id===id&&r.name===name&&r.noc===noc&&r.event==="Cross Country Skiing "+gender+" Sprint");
  assert.equal(evidence.length,1,"Unresolved Sochi sprint team identity: "+id);
  assert(!events.some(r=>r.id===id&&r.event===event),"Duplicate Sochi sprint team identity: "+id);
  return {...evidence[0],event,medal:""};
 });
 return [...raw,...added];
}
module.exports={applyRosters};
