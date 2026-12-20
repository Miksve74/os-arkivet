"use strict";
const assert=require("node:assert/strict");
const patches=require("./paris-1900-rosters.json");
const validEvent=/^https:\/\/www\.olympedia\.org\/results\/\d+$/;
const validAthlete=/^https:\/\/www\.olympedia\.org\/athletes\/\d+$/;
const allowedMedals=new Set(["","Gold","Silver","Bronze"]);
const match=(r,key)=>["id","name","noc","medal"].every(k=>r[k]===key[k]);

// This is an event-local validation overlay. It never writes to the pinned
// DB, the application medal tables, or another event's participation record.
function applyParisRosters(raw,b){
 if(b.year==="1976")return require("./montreal-1976-rosters.cjs").applyMontreal1976Rosters(raw,b);
 if(b.year==="1980")return require("./moscow-1980-rosters.cjs").applyMoscow1980Rosters(raw,b);
 if(b.year==="1984")return require("./los-angeles-1984-rosters.cjs").applyLosAngeles1984Rosters(raw,b);
 if(b.year==="1988")return require("./seoul-1988-rosters.cjs").applySeoul1988Rosters(raw,b);
 if(b.year==="1992")return require("./barcelona-1992-rosters.cjs").applyBarcelona1992Rosters(raw,b);
 if(b.year==="2016")return require("./rio-2016-rosters.cjs").applyRio2016Rosters(raw,b);
 if(b.year==="2012")return require("./london-2012-rosters.cjs").applyLondon2012Rosters(raw,b);
 if(b.year==="2008")return require("./beijing-2008-rosters.cjs").applyBeijing2008Rosters(raw,b);
 if(b.year==="2004")return require("./athens-2004-rosters.cjs").applyAthens2004Rosters(raw,b);
 if(b.year==="2000")return require("./sydney-2000-rosters.cjs").applySydney2000Rosters(raw,b);
 if(b.year==="1996")return require("./atlanta-1996-rosters.cjs").applyAtlanta1996Rosters(raw,b);
 if(b.year==="1972")return require("./munich-1972-rosters.cjs").applyMunich1972Rosters(raw,b);
 if(b.year==="1968")return require("./mexico-1968-rosters.cjs").applyMexico1968Rosters(raw,b);
 if(b.year==="1964")return require("./tokyo-1964-rosters.cjs").applyTokyo1964Rosters(raw,b);
 if(b.year==="1960")return require("./rome-1960-rosters.cjs").applyRome1960Rosters(raw,b);
 if(b.year==="1956")return require("./melbourne-1956-rosters.cjs").applyMelbourne1956Rosters(raw,b);
 if(b.year==="1952")return require("./helsinki-1952-rosters.cjs").applyHelsinki1952Rosters(raw,b);
 if(b.year==="1948")return require("./london-1948-rosters.cjs").applyLondon1948Rosters(raw,b);
 if(b.year==="1936")return require("./berlin-1936-rosters.cjs").applyBerlin1936Rosters(raw,b);
 if(b.year==="1932")return require("./los-angeles-1932-rosters.cjs").applyLosAngeles1932Rosters(raw,b);
 if(b.year==="1928")return require("./amsterdam-1928-rosters.cjs").applyAmsterdam1928Rosters(raw,b);
 if(b.year==="1924")return require("./paris-1924-rosters.cjs").applyParis1924Rosters(raw,b);
 if(b.year==="1920")return require("./antwerp-1920-rosters.cjs").applyAntwerpRosters(raw,b);
 if(b.year==="1912")return require("./stockholm-1912-rosters.cjs").applyStockholmRosters(raw,b);
 if(b.year==="1908")return require("./london-1908-rosters.cjs").applyLondonRosters(raw,b);
 if(b.year!=="1900"||b.season!=="Summer")return raw;
 const scoped=r=>r.year==="1900"&&r.season==="Summer"&&r.sport===b.sport;
 let out=raw;
 for(const e of b.events){
  const key=b.sport+"|"+e.event;
  const p=patches[key];
  if(!p)continue;
  assert(e.resultProfile==="paris-1900-results"&&validEvent.test(p.source)&&p.source===e.sourcePage,"Paris reviewed roster citation");
  assert(typeof p.reason==="string"&&p.reason.length>=15,"Paris reviewed roster reason");
  const targets=out.filter(r=>scoped(r)&&r.event===e.event);
  if(p.splitFrom){
   assert(!targets.length&&out.some(r=>scoped(r)&&r.event===p.splitFrom),"Paris split must not replace an existing event");
   assert(p.removes.length===0,"Paris splits preserve the underlying event");
  }else assert(targets.length,"Paris reviewed replacement requires a pinned event");
  const removes=new Set(),add=[];
  for(const a of p.removes){
   const rr=targets.filter(r=>match(r,a)&&!removes.has(r));assert.equal(rr.length,1,"Paris ambiguous removed anchor "+a.id);
   removes.add(rr[0]);
  }
  for(const a of p.adds){
   assert(allowedMedals.has(a.medal)&&typeof a.name==="string"&&a.name.length>1&&/^[A-Z]{3}$/.test(a.noc),"Paris reviewed roster row");
   if(a.anchor){
    const from=a.anchor.event,year=a.anchor.year??"1900";
    assert(typeof from==="string"&&/^\d{4}$/.test(year),"Paris exact reviewed source scope");
    if(year!=="1900")assert(validAthlete.test(a.evidence),"Paris cross-edition anchor needs biography");
    const rr=raw.filter(r=>r.year===year&&r.season==="Summer"&&r.sport===b.sport&&r.event===from&&match(r,a.anchor));
    // The pinned data sometimes duplicates identical athlete/medal rows when
    // it combines two races. Both identify the same person, not two entries.
    assert(rr.length&&a.id===a.anchor.id,"Paris exact anchor ID "+a.id);
   }else{
    assert(/^local-olympedia-\d+$/.test(a.id)&&validAthlete.test(a.evidence)&&a.evidence.endsWith("/"+a.id.split("-").at(-1)),"Paris reviewed source-only ID");
    assert(!raw.some(r=>r.id===a.id),"Paris new historical ID already exists");
   }
   assert(!add.some(r=>r.id===a.id),"Paris duplicate event identity");
   add.push({year:"1900",season:"Summer",sport:b.sport,event:e.event,id:a.id,name:a.name,noc:a.noc,medal:a.medal});
  }
  out=[...out.filter(r=>!removes.has(r)),...add];
 }
 return out;
}
module.exports={applyParisRosters};
