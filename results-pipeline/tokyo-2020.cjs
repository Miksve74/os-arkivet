"use strict";
const assert=require("node:assert/strict");
const evidence=require("./tokyo-2020-evidence.json");
const {restoreCertifiedIds,relinkRawForImport}=require("./verified-profile-relinks.cjs");
const tuple=r=>[r.name,r.noc,r.rank,r.status,r.medal,r.time??null,r.score??null,r.historicalTeam??null,r.historicalDetail??null];
function validateTokyo(b,e){
 if(!e.resultProfile?.startsWith("tokyo-2020-"))return false;
 const a=evidence[e.event];
 assert(b.year==="2020"&&b.season==="Summer"&&a?.sport===b.sport&&a.profile===e.resultProfile&&a.type===e.resultType,"Tokyo exact official result profile");
 assert(a.sourcePage===e.sourcePage&&a.date===e.date&&Object.keys(a.rows).length===e.rows.length,"Tokyo evidence date/size");
 const ids=new Set(),teams=new Map();
 for(const r of restoreCertifiedIds(b,e)){
  assert(r.id&&Object.hasOwn(a.rows,r.id)&&!ids.has(r.id),"Tokyo exact official profile IDs");
  ids.add(r.id);assert.deepEqual(tuple(r),a.rows[r.id],"Tokyo exact verified official tuple");
  if(r.historicalTeam){
   const t=r.historicalTeam;assert(t.key&&t.name&&t.noc===r.noc,"Tokyo team NOC");
   const q=[r.noc,r.rank,r.status,r.medal,r.time??null,r.score??null];
   if(teams.has(t.key))assert.deepEqual(q,teams.get(t.key));else teams.set(t.key,q);
  }
 }
 if(e.resultProfile==="tokyo-2020-triathlon"){
  assert(b.sport==="Triathlon"&&/^Triathlon (Olympic Distance, (Men|Women)|Relay, Mixed)$/.test(e.event));
  const lapped=e.rows.filter(r=>r.status==="LAP");
  assert(lapped.length===(e.event.endsWith("Women")?12:0));
  for(const r of lapped)assert(r.rank===null&&r.time==null&&!r.medal);
 }
 if(e.resultProfile==="tokyo-2020-mountain-bike"){
  assert(b.sport==="Cycling"&&/^Cycling Mountain Bike Cross-Country, (Men|Women)$/.test(e.event)&&e.resultType==="time");
  const groups=e.event.endsWith(", Men")?[33,3,2]:[28,9,1];
  assert.deepEqual([e.rows.filter(r=>r.status==="OK").length,e.rows.filter(r=>r.status==="LAP").length,e.rows.filter(r=>r.rank==null).length],groups);
  for(const r of e.rows)if(r.status==="LAP")assert(r.rank>3&&r.time==null&&!r.medal);
 }
 if(e.resultProfile==="tokyo-2020-rowing-team"){
  assert.equal(teams.size*2<=e.rows.length,true);
  assert.deepEqual([...teams.values()].map(q=>q[1]).sort((a,b)=>a-b),Array.from({length:teams.size},(_,i)=>i+1));
 }
 return true;
}
function applyTokyoRosters(raw,b){
 for(const e of b.events.filter(e=>e.resultProfile?.startsWith("tokyo-2020-"))){
  validateTokyo(b,e);
  const scope=r=>r.year==="2020"&&r.season==="Summer"&&r.sport===b.sport&&r.event===e.event;
  if(e.event==="Rowing Coxless Fours, Men"){
   const old=raw.filter(r=>scope(r)&&r.id==="156149"&&r.name==="Sergiu Bejan"&&!r.noc&&!r.medal);
   assert(old.length===1&&!raw.some(r=>scope(r)&&r.id==="148251"),"Tokyo rowing original erroneous roster");
   assert(raw.some(r=>r.year==="2024"&&r.season==="Summer"&&r.sport==="Rowing"&&r.event===e.event&&r.id==="148251"&&r.name==="Ștefan Berariu"),"Tokyo rowing pinned Berariu profile");
   raw=raw.map(r=>r===old[0]?{...r,id:"148251",name:"Ștefan Berariu"}:r);
  }
  if(e.resultProfile==="tokyo-2020-wrestling-corrected"){
   assert(b.sport==="Wrestling"&&e.event==="Wrestling Light-Heavyweight, Greco-Roman (≤87 kg), Men");
   const old=raw.filter(r=>scope(r)&&r.noc==="SRB"&&r.medal==="Bronze"), newMedal=raw.filter(r=>scope(r)&&r.noc==="CRO"&&r.name==="Ivan Huklek"&&!r.medal);
   assert(old.length===1&&newMedal.length===1,"Tokyo confirmed IOC 87kg medal reallocation");
   assert(e.rows.some(r=>r.id===old[0].id&&r.status==="DSQ"&&r.rank===null&&!r.medal)&&e.rows.some(r=>r.id===newMedal[0].id&&r.rank===3&&r.medal==="Bronze"));
   raw=raw.map(r=>r===old[0]?{...r,medal:""}:r===newMedal[0]?{...r,medal:"Bronze"}:r);
  }
  if(e.resultProfile==="tokyo-2020-cycling-track-team"){
   const excluded={
     "Cycling Track Team Pursuit (4,000 metres), Men":{"126933":"Elia Viviani","143088":"Matthew Walls","148510":"Corbin Strong","156839":"Julius Johansen"},
     "Cycling Track Team Pursuit (4,000 metres), Women":{"156861":"Laura Süßemilch"},
   }[e.event]||{};
   for(const [id,name] of Object.entries(excluded)){
    const hit=raw.filter(r=>scope(r)&&r.id===id&&r.name===name&&!r.noc&&!r.medal);
    assert(hit.length===1&&!e.rows.some(r=>r.id===id),"Tokyo track roster lists unused alternates only as entrants");
    raw=raw.filter(r=>r!==hit[0]);
   }
  }
  if(e.resultProfile==="tokyo-2020-triathlon"&&e.event==="Triathlon Olympic Distance, Women"){
   assert(b.sport==="Triathlon");
   const u=raw.filter(a=>scope(a)&&a.id==="141977"&&a.name==="Yuliya Yelistratova-Sapunova"&&a.noc==="UKR"&&!a.medal);
   assert(u.length===1&&!e.rows.some(r=>r.id===u[0].id),"Removed from start list by World Triathlon before the race");
   raw=raw.filter(a=>a!==u[0]);
  }
  if(e.resultProfile==="tokyo-2020-canoe-sprint-team"){
   assert(b.sport==="Canoeing"&&/^Canoe Sprint (Kayak|Canoe) (Doubles|Fours) \([KC][24]\), (500|1,000) metres, (Men|Women)$/.test(e.event));
   const fours=e.event.includes("Fours");
   const counted={
    "Canoe Sprint Kayak Doubles (K2), 1,000 metres, Men":32,
    "Canoe Sprint Canoe Doubles (C2), 1,000 metres, Men":28,
    "Canoe Sprint Kayak Doubles (K2), 500 metres, Women":40,
    "Canoe Sprint Canoe Doubles (C2), 500 metres, Women":28,
    "Canoe Sprint Kayak Fours (K4), 500 metres, Men":44,
    "Canoe Sprint Kayak Fours (K4), 500 metres, Women":48,
   }[e.event];
   const anchors=raw.filter(scope);
   assert(counted===e.rows.length&&anchors.length===(fours?counted/4:0));
   if(fours)assert.equal(new Set(anchors.map(a=>e.rows.find(r=>r.id===a.id)?.historicalTeam?.key)).size,counted/4);
   const more=e.rows.filter(r=>!anchors.some(a=>a.id===r.id));
   for(const r of more)assert((/^tokyo-csp-[a-z]{3}-[0-9]{1,3}$/.test(r.id)&&!raw.some(a=>a.id===r.id))||raw.some(a=>a.year==="2020"&&a.season==="Summer"&&a.sport==="Canoeing"&&a.event.startsWith("Canoe Sprint ")&&a.event!==e.event&&a.id===r.id&&a.name===r.name&&a.noc===r.noc));
   raw=[...raw,...more.map(r=>({year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}))];
  }
  if(e.resultProfile==="tokyo-2020-canoe-sprint"&&/^Canoe Sprint Kayak Singles \(K1\), (200|500) metres, Women$/.test(e.event)){
   assert(b.sport==="Canoeing");
   if(e.event.includes("500")){
    const conflated=raw.filter(a=>scope(a)&&a.id==="142053"&&a.name==="Teresa Portela"&&a.noc==="POR"&&!a.medal);
    assert(conflated.length===1&&!e.rows.some(r=>r.id===conflated[0].id),"Portugal and Spain's Teresa Portela are two distinct athletes");
    raw=raw.filter(a=>a!==conflated[0]);
   }
   const r=e.rows.find(r=>r.id==="tokyo-csp-por-196"&&r.name==="Teresa Portela"&&r.noc==="POR"&&!r.medal);
   assert(r&&!raw.some(a=>a.id===r.id),"Use the ICF Portuguese entry ID, not Spain's namesake");
   raw=[...raw,{year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}];
  }
  if(e.resultProfile==="tokyo-2020-sailing"&&e.event==="Sailing Two-Person Dinghy (470), Men"){
   assert(b.sport==="Sailing");
   const u=raw.filter(a=>scope(a)&&a.id==="151195"&&a.name==="Park Geon-U"&&!a.noc&&!a.medal);
   const r=e.rows.find(r=>r.id==="tokyo-sal-kor-park-gunwoo"&&r.name==="Gunwoo Park"&&r.noc==="KOR"&&r.rank===14&&!r.medal);
   assert(u.length===1&&r&&!raw.some(a=>a.id===r.id),"Use the World Sailing athlete, not his baseball namesake");
   raw=raw.map(a=>a===u[0]?{...a,id:r.id,name:r.name,noc:r.noc}:a);
  }
  if(e.resultProfile==="tokyo-2020-rugby"){
   assert(b.sport==="Rugby Sevens"&&/^Rugby Sevens Rugby Sevens, (Men|Women)$/.test(e.event));
   const u=evidence[e.event].rosterExclusions;
   const men=e.event.endsWith(", Men");
   assert(Object.keys(u).length===(men?13:12)&&e.rows.length===156);
   for(const [id,[name,noc,medal]] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&a.noc===noc&&a.medal===medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo official rugby roster players, not coaches or the baseball namesake");
    raw=raw.filter(a=>a!==hits[0]);
   }
   if(men){
    const r=e.rows.find(r=>r.id==="tokyo-rug-kor-kim-hyunsoo"&&r.name==="Kim Hyun-soo"&&r.noc==="KOR"&&r.rank===12&&!r.medal);
    assert(r&&!raw.some(a=>a.id===r.id),"Use the World Rugby athlete, not the baseball athlete of the same name");
    raw=[...raw,{year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}];
   }
  }
  if(["tokyo-2020-football","tokyo-2020-hockey","tokyo-2020-equestrian"].includes(e.resultProfile)){
   const spec={
    "Football Football, Men":["Football",344,25,9],
    "Football Football, Women":["Football",264,19,7],
    "Hockey Hockey, Men":["Hockey",212,16,0],
    "Hockey Hockey, Women":["Hockey",209,19,0],
    "Equestrian Dressage Team, Open":["Equestrianism",45,10,0],
    "Equestrian Eventing Team, Open":["Equestrianism",49,8,0],
    "Equestrian Jumping Team, Open":["Equestrianism",59,14,0],
    "Equestrian Dressage Individual, Open":["Equestrianism",59,0,0],
    "Equestrian Eventing Individual, Open":["Equestrianism",63,0,0],
    "Equestrian Jumping Individual, Open":["Equestrianism",73,0,0],
   }[e.event];
   assert(spec&&spec[0]===b.sport&&spec[1]===e.rows.length,"Tokyo official sport and roster size");
   const u=evidence[e.event].rosterExclusions||{};
   assert(Object.keys(u).length===spec[2],"Tokyo exact count of roster exclusions");
   for(const [id,[name,noc,medal]] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&a.noc===noc&&a.medal===medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo exact reserve, coach or conflated athlete exclusion");
    raw=raw.filter(a=>a!==hits[0]);
   }
   const local=e.rows.filter(r=>/^tokyo-fbl-[mw]-[a-z]{3}-[a-z0-9-]+$/.test(r.id));
   assert(local.length===spec[3]&&local.every(r=>!raw.some(a=>a.id===r.id)),"Tokyo exact reviewed football identities");
   raw=[...raw,...local.map(r=>({year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}))];
  }
  if(e.resultProfile==="tokyo-2020-handball"){
   assert(b.sport==="Handball"&&/^Handball Handball, (Men|Women)$/.test(e.event));
   const men=e.event.endsWith(", Men"), u=evidence[e.event].rosterExclusions;
   assert(Object.keys(u).length===(men?13:12)&&e.rows.length===(men?184:183));
   for(const [id,[name,noc,medal]] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&a.noc===noc&&a.medal===medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo handball official players, excluding coaches and unused reserve");
    raw=raw.filter(a=>a!==hits[0]);
   }
   if(men){
    const r=e.rows.find(r=>r.id==="tokyo-hbl-brn-95-mohamed-mohamed"&&r.name==="Mohamed Mohamed"&&r.noc==="BRN"&&r.rank===8&&!r.medal);
    assert(r&&!raw.some(a=>a.id===r.id),"Use the distinct Bahrain handball player with official bib 95");
    raw=[...raw,{year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}];
   }
  }
  if(e.resultProfile==="tokyo-2020-water-polo"){
   assert(b.sport==="Water Polo"&&e.event.startsWith("Water Polo "));
   const n=e.event.endsWith(", Men")?12:10;
   const u=evidence[e.event].rosterExclusions;
   assert(Object.keys(u).length===n&&e.rows.length===13*n);
   for(const [id,[name,noc,medal]] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&a.noc===noc&&a.medal===medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo water polo official player rosters, not coaches");
    raw=raw.filter(a=>a!==hits[0]);
   }
  }
  if(e.resultProfile==="tokyo-2020-volleyball"){
   assert(b.sport==="Volleyball"&&/^Volleyball Volleyball, (Men|Women)$/.test(e.event));
   const u=evidence[e.event].rosterExclusions;
   assert(Object.keys(u).length===12&&e.rows.length===144);
   for(const [id,[name,noc,medal]] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&a.noc===noc&&a.medal===medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo indoor volley: teams' exact active athlete rosters, not coaches");
    raw=raw.filter(a=>a!==hits[0]);
   }
  }
  if(e.resultProfile==="tokyo-2020-diamond"){
   assert((b.sport==="Baseball"&&e.event==="Baseball Baseball, Men")||(b.sport==="Softball"&&e.event==="Softball Softball, Women"));
   const u=evidence[e.event].rosterExclusions;
   assert(Object.keys(u).length===6);
   for(const [id,[name,noc,medal]] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&a.noc===noc&&a.medal===medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo official roster players only, excluding listed managers");
    raw=raw.filter(a=>a!==hits[0]);
   }
  }
  if(e.resultProfile==="tokyo-2020-basketball"){
   assert(b.sport==="Basketball"&&/^Basketball Basketball, (Men|Women)$/.test(e.event));
   const u=evidence[e.event].rosterExclusions;
   assert(Object.keys(u).length===(e.event.endsWith("Women")?13:12));
   for(const [id,[name,noc,medal]] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&a.noc===noc&&a.medal===medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo basketball official players only, excluding listed coaches and the withdrawn reserve");
    raw=raw.filter(a=>a!==hits[0]);
   }
   if(e.event.endsWith("Women")){
    const r=e.rows.find(r=>r.id==="tokyo-bkb-bel-billie-massey"&&r.name==="Billie Massey"&&r.noc==="BEL"&&r.rank===7&&!r.medal);
    assert(r&&!raw.some(a=>a.id===r.id),"Use the official player, not her twin Becky");
    raw=[...raw,{year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}];
   }
  }
  if(e.resultProfile==="tokyo-2020-diving-team"){
   assert(b.sport==="Diving"&&/^Diving Synchronized (Platform|Springboard), (Men|Women)$/.test(e.event));
   const anchors=raw.filter(scope);
   assert(anchors.length===8&&e.rows.length===16&&new Set(e.rows.map(r=>r.noc)).size===8);
   assert.equal(new Set(anchors.map(a=>e.rows.find(r=>r.id===a.id)?.noc)).size,8);
   const more=e.rows.filter(r=>!anchors.some(a=>a.id===r.id));
   for(const r of more)assert((/^tokyo-div-[mw](3|10)m[a-z]{3}-[a-z0-9]+$/.test(r.id)&&!raw.some(a=>a.id===r.id))||raw.some(a=>a.year==="2020"&&a.season==="Summer"&&a.sport==="Diving"&&a.event===e.event.replace("Synchronized ","")&&a.id===r.id&&a.name===r.name&&a.noc===r.noc));
   raw=[...raw,...more.map(r=>({year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}))];
  }
  if(e.resultProfile==="tokyo-2020-basketball3x3"){
   assert(b.sport==="Basketball"&&/^Basketball 3×3, (Men|Women)$/.test(e.event));
   assert(!raw.some(scope)&&e.rows.length===32&&new Set(e.rows.map(r=>r.noc)).size===8);
   assert(e.rows.every(r=>/^tokyo-bk3-[mw]-[a-z]{3}-[0-9]{1,2}$/.test(r.id)&&!raw.some(a=>a.id===r.id)));
   raw=[...raw,...e.rows.map(r=>({year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}))];
  }
  if(e.resultProfile==="tokyo-2020-fencing"){
   assert(b.sport==="Fencing");
   const u=evidence[e.event].rosterExclusions||{};
   for(const [id,name] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&!a.noc&&!a.medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo fencing unused reserve");
    raw=raw.filter(a=>a!==hits[0]);
   }
   if(e.event==="Fencing Foil, Individual, Men"){
    const r=e.rows.find(r=>r.name==="Alex Cai"&&r.noc==="CAN"&&r.rank===36&&!r.medal);
    const anchor=raw.filter(a=>a.year==="2020"&&a.season==="Summer"&&a.sport==="Fencing"&&a.event==="Fencing Foil, Team, Men"&&a.name===r?.name&&a.id===r?.id);
    assert(r&&anchor.length===1&&!raw.some(a=>scope(a)&&a.id===r.id),"Official Olympic and Team Canada men's foil individual ranking");
    raw=[...raw,{...anchor[0],event:e.event,noc:"CAN",medal:""}];
   }
  }
  if(e.resultProfile==="tokyo-2020-judo-team"){
   assert(b.sport==="Judo"&&e.event==="Judo Team, Mixed");
   const anchors=raw.filter(scope);
   assert(anchors.length===12&&e.rows.length===123&&new Set(e.rows.map(r=>r.noc)).size===12);
   assert.equal(new Set(anchors.map(a=>e.rows.find(r=>r.id===a.id)?.noc)).size,12);
   const more=e.rows.filter(r=>!anchors.some(a=>a.id===r.id));
   for(const r of more)assert(raw.some(a=>a.year==="2020"&&a.season==="Summer"&&a.sport==="Judo"&&a.event!==e.event&&a.id===r.id&&a.name===r.name&&a.noc===r.noc),"Tokyo judo official team member has exact individual ID");
   raw=[...raw,...more.map(r=>({year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}))];
  }
  if(e.resultProfile==="tokyo-2020-athletics-relay"){
   assert(b.sport==="Athletics"&&/^Athletics 4 × (100|400) metres Relay, (Men|Women|Mixed)$/.test(e.event));
   const u=evidence[e.event].rosterExclusions;
   for(const [id,name] of Object.entries(u)){
    const hits=raw.filter(a=>scope(a)&&a.id===id&&a.name===name&&!a.noc&&!a.medal);
    assert(hits.length===1&&!e.rows.some(r=>r.id===id),"Tokyo relay excluded entry absent from all official race rosters");
    raw=raw.filter(a=>a!==hits[0]);
   }
  }
  if(e.resultProfile==="tokyo-2020-athletics-distance"&&e.event==="Athletics Marathon, Men"){
   assert(b.sport==="Athletics");
   const old=raw.filter(a=>scope(a)&&a.id==="138358"&&a.name==="José Juan Esparza"&&a.noc==="MEX"&&!a.medal);
   const r=e.rows.find(r=>r.id==="tokyo-wa-14388745"&&r.name==="Jesús Arturo Esparza"&&r.noc==="MEX"&&r.rank===73&&r.time==="2:31:51");
   assert(old.length===1&&r&&!raw.some(a=>a.id===r.id),"Tokyo men's marathon twin disambiguation from the official entry and World Athletics athlete biography");
   raw=raw.map(a=>a===old[0]?{...a,id:r.id,name:r.name}:a);
  }
  if(e.resultProfile==="tokyo-2020-archery"&&e.event==="Archery Team, Recurve, Mixed"){
   assert(b.sport==="Archery");
   const swaps=[
    ["95474","Pierre Plihon","124031","Jean-Charles Valladont","FRA","Men"],
    ["137479","Wei Shaoxuan","128433","Wang Dapeng","CHN","Men"],
    ["137534","Yang Xiaolei","131792","Wu Jiaxin","CHN","Women"],
   ];
   for(const [oldId,oldName,id,name,noc,sex] of swaps){
    const hits=raw.filter(a=>scope(a)&&a.id===oldId&&a.name===oldName&&!a.noc&&!a.medal);
    assert(hits.length===1&&raw.some(a=>a.year==="2020"&&a.season==="Summer"&&a.sport==="Archery"&&a.event==="Archery Individual, Recurve, "+sex&&a.id===id&&a.name===name&&a.noc===noc));
    assert(!raw.some(a=>scope(a)&&a.id===id)&&e.rows.some(r=>r.id===id&&r.name===name&&r.noc===noc));
    raw=raw.map(a=>a===hits[0]?{...a,id,name,noc}:a);
   }
  }
  if(e.resultProfile==="tokyo-2020-gymnastics-group"){
   assert(b.sport==="Gymnastics"&&e.event==="Rhythmic Gymnastics Group, Women");
   const anchors=raw.filter(scope);
   const names=e.rows.filter(r=>/^tokyo-fig-gry-[0-9]{3,5}$/.test(r.id));
   assert(anchors.length===14&&names.length===56&&e.rows.length===70,"Tokyo group official licensed names");
   assert.equal(new Set(anchors.map(a=>e.rows.find(r=>r.id===a.id)?.noc)).size,14);
   assert(names.every(r=>!raw.some(a=>a.id===r.id)),"Tokyo local FIG ID collision");
   for(const r of e.rows)assert(e.rows.filter(q=>q.noc===r.noc).length===5,"Tokyo official group team size");
   raw=[...raw,...names.map(r=>({year:"2020",season:"Summer",sport:b.sport,event:e.event,id:r.id,name:r.name,noc:r.noc,medal:r.medal}))];
  }
  raw=relinkRawForImport(raw,b,e);
  const refs=new Map(e.rows.map(r=>[r.id,r])), pin=raw.filter(scope);
  assert.equal(pin.length,refs.size,"Tokyo full pinned roster");
  for(const a of pin){
   const r=refs.get(a.id);
   assert(r&&a.name===r.name&&(!a.noc||a.noc===r.noc)&&(!a.medal||a.medal===r.medal),"Tokyo exact identity and official delegation");
  }
  raw=raw.map(a=>scope(a)?{...a,noc:refs.get(a.id).noc,medal:refs.get(a.id).medal}:a);
 }
 return raw;
}
module.exports={validateTokyo,applyTokyoRosters};
