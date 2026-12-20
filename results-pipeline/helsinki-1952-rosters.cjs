"use strict";
const assert=require("node:assert/strict");
const patches=require("./helsinki-1952-rosters.json");
const validEvent=/^https:\/\/www\.olympedia\.org\/results\/\d+$/;
const validMedal=new Set(["","Gold","Silver","Bronze"]);
const tuple=r=>[r.id,r.name,r.noc,r.medal];
const same=(r,a)=>JSON.stringify(tuple(r))===JSON.stringify(a);
function applyHelsinki1952Rosters(raw,b){
 if(b.year!=="1952"||b.season!=="Summer")return raw;
 const scoped=r=>r.year==="1952"&&r.season==="Summer"&&r.sport===b.sport;
 let out=raw;
 for(const e of b.events){
  const p=patches[e.event];if(!p)continue;
  assert(p.sport===b.sport&&e.resultProfile==="helsinki-1952-results"&&validEvent.test(p.source)&&e.sourcePage===p.source&&p.reason.length>=20,"Helsinki1952 exact reviewed event and source");
  const targets=out.filter(r=>scoped(r)&&r.event===e.event),removes=new Set();
  if(p.splitFrom)assert(!targets.length&&raw.some(r=>scoped(r)&&r.event===p.splitFrom)&&!p.remove.length,"Helsinki1952 split scope");
  else assert(targets.length,"Helsinki1952 exact pinned event");
  for(const a of p.remove){
   const rr=targets.filter(r=>same(r,a)&&!removes.has(r));
   assert.equal(rr.length,1,"Helsinki1952 exact removed participant "+a[0]);removes.add(rr[0]);
  }
  const add=[];
  for(const a of p.add){
   assert(Array.isArray(a.row)&&a.row.length===4,"Helsinki1952 review row tuple");
   const [id,name,noc,medal]=a.row;
   assert(typeof name==="string"&&name.length>1&&/^[A-Z]{3}$/.test(noc)&&validMedal.has(medal),"Helsinki1952 reviewed row values");
   if(a.anchor){
    const from=a.anchor.event;
    assert(a.anchor.row[0]===id&&(!p.splitFrom||from===p.splitFrom),"Helsinki1952 exact linked identity");
    const external=a.anchor.year!=null||a.anchor.season!=null;
    if(external)assert(/^\d{4}$/.test(a.anchor.year)&&["Winter","Summer"].includes(a.anchor.season)&&/^https:\/\/www\.olympedia\.org\/athletes\/\d+$/.test(a.evidence),"Helsinki1952 exact cross-edition biography");
    const hits=raw.filter(r=>(external?r.year===a.anchor.year&&r.season===a.anchor.season&&r.sport===b.sport:scoped(r))&&r.event===from&&same(r,a.anchor.row));
    assert(hits.length&&new Set(hits.map(r=>JSON.stringify(tuple(r)))).size===1,"Helsinki1952 exact cross-event evidence "+id);
   }else{
    assert(typeof a.evidence==="string"&&/^https:\/\/www\.olympedia\.org\/athletes\/\d+$/.test(a.evidence)&&id==="local-olympedia-"+a.evidence.split("/").at(-1)&&!raw.some(r=>r.id===id),"Helsinki1952 reviewed unlinked identity "+id);
   }
   assert(!add.some(r=>r.id===id)&&!targets.some(r=>r.id===id&&!removes.has(r)),"Helsinki1952 duplicate event identity "+id);
   add.push({year:"1952",season:"Summer",sport:b.sport,event:e.event,id,name,noc,medal});
  }
  out=[...out.filter(r=>!removes.has(r)),...add];
 }
 return out;
}
module.exports={applyHelsinki1952Rosters};
