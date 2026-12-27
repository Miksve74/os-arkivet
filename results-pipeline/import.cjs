const {validateSochiFinal,applySochiFinalRaw,withSochiFinalRendering}=require("./sochi-final-certified.cjs");
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {validatePhases}=require("./phase-results.cjs");
const {validateMassStart}=require("./cross-country-mass-start.cjs");
const {validateTeam}=require("./cross-country-team.cjs");
const {validateSochiBiathlon,applySochiBiathlonMedals,withSochiBiathlonRendering}=require("./sochi-biathlon-certified.cjs");
const {validateSochiSlidingJumping,validateSochiSlidingJumpingRaw,certifiedNQ,withSochiSlidingJumpingRendering}=require("./sochi-sliding-jumping-certified.cjs");
const {validateSochiSkating,validateSochiSkatingRaw,rankedSochiPenalty,withSochiSkatingRendering}=require("./sochi-skating-team-certified.cjs");
const {validateSochiFigure,validateSochiFigureRaw,withSochiFigureRendering}=require("./sochi-figure-skating-certified.cjs");
const {validateAthens,withAthensResultsRendering}=require("./athens-athletics.cjs");
const {validateTokyo,applyTokyoRosters}=require("./tokyo-2020.cjs");
const {relinkRawForImport}=require("./verified-profile-relinks.cjs");
const {validateParis2024,applyParis2024Rosters}=require("./paris-2024.cjs");
const {validateParis,withParisRendering,sydneyMedalAllowed,historicMedalAllowed}=require("./paris-1900.cjs");
const {validateAthensRemaining,addAthensRoster,withAthensRemainingRendering}=require("./athens-remaining.cjs");
const {orthographicMatch,existingAliases,resolveVerifiedNamePatches}=require("../name-quality/match.cjs");
const normForAlias=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
function appendEditionNameAliases(sharedAliases,verified,raw,batch){
 const key=a=>JSON.stringify([a.sport,a.noc,normForAlias(a.name)]);
 const existingKeys=new Set(sharedAliases.map(key));
 const rawScopes=new Set(raw.filter(r=>r.year===batch.year&&r.season===batch.season&&r.sport===batch.sport)
  .map(r=>JSON.stringify([r.id,r.name,r.noc])));
 for(const a of verified){
  // Verified spellings are tied to the raw ID within an edition. A later edition
  // can contain the same athlete with a different ID and an already correct name.
  if(a.year!==batch.year||a.season!==batch.season||a.sport!==batch.sport||!rawScopes.has(JSON.stringify([a.id,a.original,a.noc])))continue;
  for(const name of [a.name,...(a.aliases||[])]){
   if(normForAlias(name)===normForAlias(a.original))continue;
   const alias={id:a.id,name,rawName:a.original,noc:a.noc,sport:a.sport,evidence:a.source};
   if(existingKeys.has(key(alias)))continue;
   existingKeys.add(key(alias));sharedAliases.push(alias);
  }
 }
}
function prepare(b,raw,reg,old,known=[],reviewedAliases=[]){
 const need=(v,m)=>{if(!v)throw Error(m)},norm=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim(),str=s=>typeof s==="string"&&s.trim().length>0;
 need(b.schema===1&&typeof b.year==="string"&&/^\d{4}$/.test(b.year)&&["Winter","Summer"].includes(b.season)&&str(b.sport),"bad scope");
 need(str(b.source)&&/^https:\/\//.test(b.sourceUrl||"")&&str(b.rights)&&b.sourceVerified===true,"missing source/rights attestation");
 need(Array.isArray(b.events)&&b.events.length,"empty batch");
 const scope=[b.year,b.season,b.sport].join("|"),path=reg[scope]||"./results/"+b.year+"-"+b.season.toLowerCase()+"-"+b.sport.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-v1.json";
 need(/^\.\/results\/[a-z0-9-]+\.json$/.test(path)&&!Object.entries(reg).some(([k,v])=>k!==scope&&v===path),"unsafe/colliding path");
 if(reg[scope])need(old&&[old.year,old.season,old.sport].join("|")===scope&&Array.isArray(old.events),"existing scope missing");
 const data=old?JSON.parse(JSON.stringify(old)):{schema:1,year:b.year,season:b.season,sport:b.sport,source:b.source+" ("+b.sourceUrl+")",note:b.note||"",events:[]};
 if(b.year==="2018"&&b.season==="Winter"&&b.sport==="Cross Country Skiing"&&b.events.some(e=>/^Cross Country Skiing Team Sprint /.test(e.event))){
  raw=require("./pyeongchang-team-sprint-rosters.cjs").applyRosters(raw);
 }
 if(b.year==="2014"&&b.season==="Winter"&&b.sport==="Cross Country Skiing"&&b.events.some(e=>/Team Sprint$/.test(e.event))){
  raw=require("./sochi-team-sprint-rosters.cjs").applyRosters(raw);
 }
 // In the pinned CSV the US men's relay lists an extra fifth athlete.
 // The organising committees' official relay rosters (Albertville p.40; Lillehammer PDF p.64)
 // both name John Aalberg and exactly three other starters. Restrict the correction to relay validation.
 if(["1992","1994"].includes(b.year)&&b.season==="Winter"&&b.sport==="Cross Country Skiing"&&b.events.some(e=>e.event==="Cross Country Skiing Men's 4 x 10 kilometres Relay")){
  const scope=r=>r.year===b.year&&r.season==="Winter"&&r.sport==="Cross Country Skiing"&&r.noc==="USA"&&r.event==="Cross Country Skiing Men's 4 x 10 kilometres Relay";
  const roster=raw.filter(scope);
  const extra=roster.filter(r=>r.id==="6"&&r.name==="Per Knut Aaland"&&!r.medal);
  need(roster.length===5&&extra.length===1&&roster.some(r=>r.id==="7"&&r.name==="John Aalberg"),"Unresolved "+b.year+" US men's relay roster");
  raw=raw.filter(r=>r!==extra[0]);
 }
 raw=addAthensRoster(require("./milano-cortina-team-rosters.cjs").applyRosters(raw,b),b);
 raw=require("./paris-1900-rosters.cjs").applyParisRosters(raw,b);
 raw=applyParis2024Rosters(applyTokyoRosters(require("./stlouis-1904-rosters.cjs").applyStLouisRosters(raw,b),b),b);
 if(b.sport==="Alpine Skiing"||b.sport==="Gymnastics")for(const e of b.events.filter(e=>!e.resultProfile))raw=relinkRawForImport(raw,b,e);
 if(b.sport==="Alpine Skiing")for(const e of b.events.filter(e=>e.resultProfile))raw=relinkRawForImport(raw,b,e);
 if(b.year==="2018"&&b.season==="Winter"&&["Snowboarding","Short Track Speed Skating"].includes(b.sport))for(const e of b.events)raw=relinkRawForImport(raw,b,e);
 raw=applySochiBiathlonMedals(raw,b);
 validateSochiFigureRaw(raw,b);
 validateSochiSkatingRaw(raw,b);
 validateSochiSlidingJumpingRaw(raw,b);
 raw=applySochiFinalRaw(raw,b);
 const idx=new Map(),eventRows=new Map();
 for(const r of raw){if(r.year!==b.year||r.season!==b.season||r.sport!==b.sport)continue;let a=eventRows.get(r.event)||[];a.push(r);eventRows.set(r.event,a);let k=JSON.stringify([r.event,r.noc,norm(r.name)]),v=idx.get(k)||[];v.push(r);idx.set(k,v)}
 const knownNames=new Map();
 for(const d of known){if(d.year!==b.year||d.season!==b.season||d.sport!==b.sport)continue;
  for(const e of d.events)for(const r of e.rows)if(r.id&&r.name&&r.noc){
   const k=JSON.stringify([r.noc,norm(r.name)]),ids=knownNames.get(k)||new Set();ids.add(String(r.id));knownNames.set(k,ids);
  }
 }
 const aliasIndex=new Map();
 for(const a of reviewedAliases){
  need(str(a.name)&&str(a.rawName)&&str(a.id)&&str(a.evidence)&&str(a.sport)&&/^[A-Z]{3}$/.test(a.noc),"invalid shared alias");
  if(a.sport!==b.sport||a.onlyYear!=null&&String(a.onlyYear)!==b.year)continue;
  const k=JSON.stringify([a.noc,norm(a.name)]),prior=aliasIndex.get(k);
  need(!prior||prior.id===a.id&&norm(prior.rawName)===norm(a.rawName),"conflicting shared alias "+a.name);
  aliasIndex.set(k,a);
 }
 const issues=[];let added=0,matched=0,dns=0,addedEvents=0,upgradedEvents=0;
 for(const e of b.events){
  need(str(e.event)&&str(e.title)&&str(String(e.sourcePage??""))&&Number.isSafeInteger(e.expectedRows)&&e.expectedRows>0&&Array.isArray(e.rows)&&e.rows.length===e.expectedRows&&e.complete===true,"incomplete event "+e.event);
  need(["time","score","rank"].includes(e.resultType),"unsupported resultType");
  const existingIndex=data.events.findIndex(x=>x.event===e.event),existing=data.events[existingIndex];
  const ranking=e.detailLevel==="classification";
  if(e.detailLevel!=null)need(ranking&&!e.phaseFormat&&e.resultType==="rank"&&e.classificationBasis==="official-overall","invalid classification profile");
  const upgrade=!!existing&&existing.detailLevel==="classification"&&!ranking&&!e.phaseFormat&&["score","time"].includes(e.resultType);
  need(!existing||upgrade,"already registered event "+e.event);
  need(eventRows.has(e.event),"unknown exact raw event "+e.event);
  validatePhases(e);
  const sochi=validateSochiBiathlon(b,e)||validateSochiFigure(b,e)||validateSochiSkating(b,e)||validateSochiSlidingJumping(b,e)||validateSochiFinal(b,e);
  if(!sochi&&!["tokyo-2020-mountain-bike","tokyo-2020-triathlon"].includes(e.resultProfile)&&!(e.resultProfile==="paris-2024-verified"&&["Triathlon","Cycling"].includes(b.sport)))validateMassStart(b,e);
  validateTeam(b,e);
  const historical=sochi||validateParis2024(b,e)||validateTokyo(b,e)||validateParis(b,e)||validateAthensRemaining(b,e),athens=historical||validateAthens(b,e);
  const rows=[],ids=new Set(),names=new Set();
  for(const r of e.rows){
   const label=e.event+": "+r.name;
   need(str(r.name)&&/^[A-Z]{3}$/.test(r.noc)&&(["OK","DNF","DNS","DSQ","LAP"].includes(r.status)||(athens&&r.status==="AC")||certifiedNQ(b,e,r)),"bad row "+label);
   need((rankedSochiPenalty(b,e,r)||r.status==="OK"||r.status==="LAP"&&e.resultProfile!=="tokyo-2020-triathlon"&&(e.resultProfile!=="paris-2024-verified"||r.rank!=null))?Number.isSafeInteger(r.rank)&&r.rank>0:r.rank===null,"bad rank/status "+label);
   if(r.status==="OK"&&(!athens||r.time!=null)&&e.resultType==="time"&&!(e.resultProfile==="cross-country-team"&&r.teamStage==="qualification"))need(str(r.time)&&/^\d+(?::\d{1,2}){0,2}(?:[.,]\d+)?$/.test(r.time),"bad time "+label);
   if(r.status==="OK"&&(!athens||r.score!=null)&&e.resultType==="score")need(typeof r.score==="number"&&Number.isFinite(r.score),"bad score "+label);
   need(["","Gold","Silver","Bronze"].includes(r.medal),"bad medal "+label);
   if(r.medal)need(r.status==="OK"&&(( {1:"Gold",2:"Silver",3:"Bronze"} )[r.rank]===r.medal||require("./stockholm-1912-rosters.cjs").stockholmMedalAllowed(b,e,r)||historicMedalAllowed(b,e,r)),"medal/rank mismatch "+label);
   const name=JSON.stringify([r.noc,norm(r.name)]);need(!names.has(name),"duplicate name/NOC "+label);names.add(name);
   let candidates=(idx.get(JSON.stringify([e.event,r.noc,norm(r.name)]))||[]).filter(x=>x.id);
   if(r.reviewedAlias){
    const alias=r.reviewedAlias;
    need(str(alias.rawName)&&str(alias.evidence)&&str(alias.id),"incomplete reviewed alias "+label);
    need(!candidates.length,"unnecessary alias "+label);
    const rawNoc=alias.rawNoc??r.noc;
    // Explicit, reviewed archive mismatches only. Keep the actual delegation in
    // published results; never infer or rewrite an NOC from a name alone.
    const olympicAthleteFromRussia=b.year==="2018"&&b.season==="Winter"&&r.noc==="OAR"&&rawNoc==="ROC";
    const borghiSwiss1948=b.year==="1948"&&b.season==="Winter"&&b.sport==="Cross Country Skiing"
      &&e.event==="Cross Country Skiing Men's 50 kilometres"&&r.noc==="SUI"&&rawNoc==="ITA"
      &&r.status==="DNF"&&r.rank===null&&!r.medal&&alias.id==="13478"&&norm(alias.rawName)==="victor borghi"&&norm(r.name)==="victor borghi";
    // FIL official Sochi men's singles, p.39, IOP; pinned CSV line 255968 uses IOA.
    // The IOC reinstated the Indian NOC on 11 February, after this event.
    const keshavanSochi2014=b.year==="2014"&&b.season==="Winter"&&b.sport==="Luge"
      &&e.event==="Luge Men's Singles"&&r.noc==="IOP"&&rawNoc==="IOA"
      &&r.status==="OK"&&r.rank===37&&r.time==="3:37.149"&&!r.medal
      &&alias.id==="58899"&&norm(alias.rawName)==="shiva keshavan"&&norm(r.name)==="shiva keshavan";
    need(rawNoc===r.noc||olympicAthleteFromRussia||borghiSwiss1948||keshavanSochi2014,"unsupported reviewed raw NOC "+label);
    candidates=(idx.get(JSON.stringify([e.event,rawNoc,norm(alias.rawName)]))||[]).filter(x=>x.id===alias.id);
    need(candidates.length>0,"reviewed alias does not identify a raw row "+label);
   }
   // Reuse only already published mappings with a matching raw event and NOC.
   if(!candidates.length&&!r.reviewedAlias){
    const previous=knownNames.get(name);
    if(previous&&previous.size===1)candidates=eventRows.get(e.event).filter(x=>x.noc===r.noc&&previous.has(x.id));
   }
   // Shared reviewed mapping is stable across editions only when the exact current
   // event, NOC, raw ID and raw-name variant agree. Never use a fuzzy or medal-only match.
   const shared=aliasIndex.get(name);
   if(!candidates.length&&!r.reviewedAlias&&shared)candidates=eventRows.get(e.event).filter(x=>x.noc===r.noc&&x.id===shared.id&&norm(x.name)===norm(shared.rawName));
   if(shared&&candidates.length&&candidates.some(x=>x.id!==shared.id))issues.push({event:e.event,name:r.name,reason:"shared alias conflict"});
   // Check orthographic collisions even when the ordinary spelling matches.
   // Scope stays exact; an explicit reviewed mapping can resolve a collision.
   if(!r.reviewedAlias&&!shared){
    const previous=knownNames.get(name);
    if(!previous||previous.size===1){
     const variants=eventRows.get(e.event).filter(x=>x.id&&x.noc===r.noc&&orthographicMatch(x.name,r.name));
     candidates=[...new Set([...candidates,...variants])];
    }
   }
   const unique=[...new Set(candidates.map(x=>x.id))];let id=null;
   if(unique.length===1){id=unique[0];need(!ids.has(id),"duplicate ID "+label);ids.add(id);const medals=new Set(candidates.map(x=>x.medal||""));if(medals.size!==1||!medals.has(r.medal))issues.push({event:e.event,name:r.name,reason:"raw medal conflict",sourceMedal:r.medal,rawMedals:[...medals]});matched++}
   else if(!unique.length&&r.status==="DNS"&&!r.medal){dns++}
   else issues.push({event:e.event,name:r.name,noc:r.noc,reason:unique.length?"ambiguous ID":"unmatched ID",candidates:unique,reviewCandidates:eventRows.get(e.event).filter(x=>x.noc===r.noc&&x.id).map(x=>({id:x.id,rawName:x.name,medal:x.medal}))});
   if(r.id!=null&&String(r.id)!==id)issues.push({event:e.event,name:r.name,reason:"provided ID conflict"});
   let row={id,name:r.name,noc:r.noc,rank:r.rank,status:r.status,medal:r.medal};
   if(e.resultProfile==="cross-country-team"){row.teamOrder=r.teamOrder;row.teamSize=r.teamSize;row.teamStage=r.teamStage;if(r.teamQualification)row.teamQualification=r.teamQualification;}
   if(athens){if(r.heat)row.heat=r.heat;if(r.finalDns)row.finalDns=true;}
   if(historical){if(r.historicalTeam)row.historicalTeam=r.historicalTeam;if(r.historicalDetail)row.historicalDetail=r.historicalDetail;}
   if(r.time!=null)row.time=r.time;if(r.score!=null)row.score=r.score;if(r.inferredRank===true)row.inferredRank=true;if(e.phaseFormat){row.stage=r.stage;row.qualification=r.qualification;if(r.vaultScores)row.vaultScores=r.vaultScores;if(r.apparatusScores)row.apparatusScores=r.apparatusScores;if(r.scoreParts)row.scoreParts=r.scoreParts;if(r.qualificationRank!=null)row.qualificationRank=r.qualificationRank;}rows.push(row);
  }
  for(const a of eventRows.get(e.event))if(["Gold","Silver","Bronze"].includes(a.medal)&&!rows.some(r=>r.id===a.id&&r.medal===a.medal))issues.push({event:e.event,name:a.name,reason:"raw medalist missing"});
  if(athens||e.phaseFormat||ranking||["cross-country-ranked-lap","cross-country-team"].includes(e.resultProfile)){for(const a of eventRows.get(e.event))if(a.id&&!ids.has(a.id))issues.push({event:e.event,name:a.name,reason:"raw participant missing from full phase batch"});}
  if(ranking){
   need(e.rows.every(r=>r.time==null&&r.score==null&&!r.inferredRank),"classification must preserve official ranks only");
   const sorted=rows.filter(r=>r.status==="OK").sort((a,b)=>a.rank-b.rank);
   need(sorted.length>0&&sorted[0].rank===1,"classification missing winner");
   for(let i=1;i<sorted.length;i++)need(sorted[i].rank===sorted[i-1].rank||sorted[i].rank===i+1,"classification rank gap");
   for(const r of rows)need(r.medal===({1:"Gold",2:"Silver",3:"Bronze"}[r.rank]||""),"classification medal/rank mismatch");
  }
  if(upgrade){
   const key=r=>r.id?String(r.id):JSON.stringify([r.noc,norm(r.name)]);
   const byId=new Map(existing.rows.map(r=>[key(r),r]));
   need(rows.length===existing.rows.length&&rows.every(r=>{const p=byId.get(key(r));return p&&p.noc===r.noc&&p.rank===r.rank&&p.status===r.status&&p.medal===r.medal}),"classification upgrade changes verified results");
  }
  const ev={event:e.event,title:e.title,sourcePage:e.sourcePage,source:b.source+" ("+b.sourceUrl+")",resultType:e.resultType,rows};if(e.resultProfile)ev.resultProfile=e.resultProfile;if(e.resultLabel)ev.resultLabel=e.resultLabel;if(e.phaseFormat){ev.phaseFormat=e.phaseFormat;ev.phaseRules=e.phaseRules;validatePhases(ev);}if(e.date)ev.date=e.date;if(e.note)ev.note=e.note;if(ranking){ev.detailLevel="classification";ev.classificationBasis="official-overall";}if(upgrade){data.events[existingIndex]=ev;upgradedEvents++;}else{data.events.push(ev);added+=rows.length;addedEvents++;}
 }
 if(issues.length)return {issues,added:0,addedEvents:0,matched,dns};
 if(old&&!data.source.includes(b.sourceUrl))data.source+="; "+b.source+" ("+b.sourceUrl+")";
 return {issues,scope,path,data,registry:{...reg,[scope]:path},added,addedEvents,matched,dns,upgradedEvents};
}
function parseCsv(s){
 let rows=[],row=[],field="",quoted=false;const finish=()=>{row.push(field);field="";rows.push(row);row=[]};s=s.replace(/^\uFEFF/,"");
 for(let i=0;i<s.length;i++){let c=s[i];if(quoted){if(c==='"'&&s[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}else if(c==='"'&&field===""){quoted=true}else if(c===","){row.push(field);field=""}else if(c==="\n"){finish()}else if(c==="\r"&&s[i+1]==="\n"){}else field+=c}
 if(quoted)throw Error("unterminated CSV");if(row.length||field)finish();let headers=rows.shift().map(x=>x.trim().toLowerCase());for(let k of ["id","name","year","season","noc","sport","event","medal"])if(!headers.includes(k))throw Error("missing CSV header "+k);
 return rows.filter(r=>r.length>1).map(r=>{if(r.length!==headers.length)throw Error("malformed CSV row");return Object.fromEntries(headers.map((k,i)=>[k,["NA","NaN"].includes(r[i].trim())?"":r[i].trim()]))});
}
function selftest(){
 const a={schema:1,year:"1924",season:"Winter",sport:"Example",source:"Fixture",sourceUrl:"https://example.org/source",rights:"synthetic test",sourceVerified:true,events:[{event:"Example event",title:"Test",sourcePage:1,complete:true,expectedRows:2,resultType:"score",rows:[{name:"Éva Test",noc:"SWE",rank:1,score:10,status:"OK",medal:"Gold"},{name:"Bob Test",noc:"NOR",rank:2,score:9,status:"OK",medal:"Silver"}]}]};
 const raw=[{year:"1924",season:"Winter",sport:"Example",event:"Example event",name:"Eva Test",noc:"SWE",id:"1",medal:"Gold"},{year:"1924",season:"Winter",sport:"Example",event:"Example event",name:"Bob Test",noc:"NOR",id:"2",medal:"Silver"}];
 const copy=x=>JSON.parse(JSON.stringify(x));let n=0;const check=x=>{if(!x)throw Error("selftest "+n);n++};const rejects=fn=>{let b=false;try{fn()}catch{b=true}check(b)};
 // The exact Olympic medal exception is also used by the deployment validator.
 const syd={year:"2000",season:"Summer",sport:"Athletics"};
 const sprint={event:"Athletics Women's 100 metres",resultProfile:"sydney-2000-results",sourcePage:"https://www.olympedia.org/results/65683"};
 const thanou={id:"119503",noc:"GRE",rank:1,status:"OK",medal:"Silver"};
 check(sydneyMedalAllowed(syd,sprint,thanou));
 check(!sydneyMedalAllowed(syd,sprint,{...thanou,id:"67335"}));
 check(!sydneyMedalAllowed({...syd,year:"2004"},sprint,thanou));
 check(!sydneyMedalAllowed(syd,{...sprint,sourcePage:"https://www.olympedia.org/results/65684"},thanou));
 let p=prepare(a,raw,{},null);check(p.added===2&&p.matched===2&&p.data.events[0].rows[0].id==="1");
 let b=copy(a);b.events[0].rows[0].rank=null;rejects(()=>prepare(b,raw,{},null));
 b=copy(a);b.events[0].rows[0].score="10";rejects(()=>prepare(b,raw,{},null));
 b=copy(a);b.events[0].expectedRows=3;rejects(()=>prepare(b,raw,{},null));
 b=copy(a);b.events[0].rows[0].name="Unknown";check(prepare(b,raw,{},null).issues.length>0);
 check(prepare(a,[...raw,{...raw[0],id:"3"}],{},null).issues.length>0);
 b=copy(a);b.events[0].rows[1]=copy(b.events[0].rows[0]);rejects(()=>prepare(b,raw,{},null));
 rejects(()=>prepare(a,raw,p.registry,p.data));
 b=copy(a);b.events[0].rows[0].medal="";check(prepare(b,raw,{},null).issues.length>0);
 check(parseCsv('id,name,year,season,noc,sport,event,medal\r\n1,"Test, Eva",1924,Winter,SWE,Example,"A ""quoted"" event",Gold\n')[0].event==='A "quoted" event');
 let long=copy(raw);long[0].name="Eva Maria Test";
 check(prepare(a,long,{},null).issues.length>0);
 check(prepare(a,long,{},null,[p.data]).added===2);
 let ambiguous=copy(p.data);ambiguous.events[0].rows[0].id="3";
 check(prepare(a,long,{},null,[p.data,ambiguous]).issues.length>0);
 let different=copy(p.data);different.year="1928";
 check(prepare(a,long,{},null,[different]).issues.length>0);
 const scoped=copy(a);scoped.year="2018";scoped.events[0].rows[0].noc="OAR";
 const exactRaw=raw.map(r=>({...r,year:"2018"}));exactRaw[0].noc="ROC";
 scoped.events[0].rows[0].reviewedAlias={rawNoc:"ROC",rawName:"Eva Test",id:"1",evidence:"Verified event and Olympic delegation"};
 const crossNoc=prepare(scoped,exactRaw,{},null);
 check(crossNoc.data.events[0].rows[0].noc==="OAR"&&crossNoc.data.events[0].rows[0].id==="1");
 const badNoc=copy(scoped);badNoc.events[0].rows[0].reviewedAlias.rawNoc="NOR";rejects(()=>prepare(badNoc,exactRaw,{},null));
 const badID=copy(scoped);badID.events[0].rows[0].reviewedAlias.id="missing";rejects(()=>prepare(badID,exactRaw,{},null));
 const badYear=copy(scoped);badYear.year="2022";rejects(()=>prepare(badYear,exactRaw.map(r=>({...r,year:"2022"})),{},null));
 const badMedal=exactRaw.map(r=>r.id==="1"?{...r,medal:"Silver"}:r);check(prepare(scoped,badMedal,{},null).issues.some(i=>i.reason==="raw medal conflict"));
 const keshavanEvent="Luge Men's Singles", keshavanRaw=[{id:"58899",name:"Shiva Keshavan",year:"2014",season:"Winter",sport:"Luge",event:keshavanEvent,noc:"IOA",medal:""}];
 const keshavanBatch={...copy(a),year:"2014",sport:"Luge",events:[{event:keshavanEvent,title:"Luge",sourcePage:"39",complete:true,expectedRows:1,resultType:"time",rows:[{rank:37,name:"Shiva Keshavan",noc:"IOP",time:"3:37.149",status:"OK",medal:"",reviewedAlias:{rawNoc:"IOA",id:"58899",rawName:"Shiva Keshavan",evidence:"FIL page 39 and pinned CSV line 255968"}}]}]};
 const keshavanResult=prepare(keshavanBatch,keshavanRaw,{},null);
 check(keshavanResult.issues.length===0&&keshavanResult.data.events[0].rows[0].id==="58899"&&keshavanResult.data.events[0].rows[0].noc==="IOP");
 const badKeshavan=copy(keshavanBatch);badKeshavan.events[0].rows[0].reviewedAlias.id="58898";rejects(()=>prepare(badKeshavan,keshavanRaw,{},null));
 const badKeshavanNoc=copy(keshavanBatch);badKeshavanNoc.events[0].rows[0].reviewedAlias.rawNoc="IND";rejects(()=>prepare(badKeshavanNoc,keshavanRaw,{},null));
 const badKeshavanRank=copy(keshavanBatch);badKeshavanRank.events[0].rows[0].rank=36;rejects(()=>prepare(badKeshavanRank,keshavanRaw,{},null));
 const editionAliases=[], verified=[{id:"1",original:"Eva Test",name:"Eva Marie Test",noc:"SWE",year:"1924",season:"Winter",sport:"Example",source:"fixture"}];
 appendEditionNameAliases(editionAliases,verified,raw,a);check(editionAliases.length===1);
 appendEditionNameAliases(editionAliases,verified,raw,a);check(editionAliases.length===1);
 const later={...a,year:"1928"},laterAliases=[];
 appendEditionNameAliases(laterAliases,verified,[{...raw[0],year:"1928",id:"3",name:"Eva Marie Test"}],later);check(laterAliases.length===0);
 const scopedAlias={sport:"Example",noc:"SWE",name:"Éva Test",rawName:"Eva Maria Test",id:"99",evidence:"other edition",onlyYear:"1928"};
 check(prepare(a,raw,{},null,[],[scopedAlias]).added===2);
 return n;
}
if(require.main===module){
 console.log("BATCH SELFTEST PASS",selftest());
 console.log("ATHENS 1896 ATHLETICS TESTS",require("./athens-athletics.cjs").selftest());
 console.log("CROSS COUNTRY MASS START TESTS",require("./cross-country-mass-start.cjs").selftest());
 console.log("CROSS COUNTRY TEAM TESTS",require("./cross-country-team.cjs").selftest());
 console.log("CLASSIFICATION / ALIAS TESTS",require("./classification-test.cjs").selftest(prepare));
 console.log("BOOK EXTRACTION TESTS",require("./extract-gymnastics-book.cjs").selftest());
 console.log("WOMEN FLOOR CUTOFF TESTS",require("./floor-cutoff-test.cjs").selftest());
 console.log("PDF PARSER / SHARED BRONZE TESTS",require("./extract-paris-test.cjs").selftest());
 console.log("APPARATUS TESTS",require("./apparatus-test.cjs").selftest());
 console.log("ALL-AROUND TESTS",require("./all-around-test.cjs").selftest());
 console.log("GYMNASTICS PHASE TESTS",require("./phase-results.cjs").selftest(JSON.parse(fs.readFileSync("results-drafts/2024-gymnastics-women-vault-phases.json","utf8"))));
 console.log("RIO PHASE TESTS",require("./phase-results.cjs").rioSelftest(JSON.parse(fs.readFileSync("results-drafts/2016-gymnastics-women-vault-phases.json","utf8"))));
 if(process.argv[2]!=="--selftest"){
  const [batchPath,csvPath,mode]=process.argv.slice(2);
  if(!batchPath||!csvPath)throw Error("Usage: node results-pipeline/import.cjs batch.json athletes.csv [--apply]");
  const batch=JSON.parse(fs.readFileSync(batchPath,"utf8")),raw=parseCsv(fs.readFileSync(csvPath,"utf8"));
  const file="public/index.html",html=withSochiFinalRendering(withSochiSlidingJumpingRendering(withSochiSkatingRendering(withSochiFigureRendering(withSochiBiathlonRendering(withParisRendering(withAthensRemainingRendering(withAthensResultsRendering(require("./lake-placid-identity.cjs").withLakePlacidIdentity(fs.readFileSync(file,"utf8"),batch),batch),batch),batch),batch),batch),batch),batch),batch),rx=/const resultFiles\s*=\s*(\{[^\n]*\})\s*;/;
  const beijingStart=html.indexOf("const verifiedBeijingTeamRows="),beijingEnd=html.indexOf("const verifiedMissingAthletes=");
  if(beijingStart<0||beijingEnd<=beijingStart)throw Error("Missing verified Beijing team registry");
  const beijingAudit=new Function(html.slice(beijingStart,beijingEnd)+"return applyVerifiedBeijingTeamRows")()(raw);
  if(beijingAudit.unresolved.length)throw Error("Unresolved Beijing team corrections: "+JSON.stringify(beijingAudit.unresolved));
  const missingCode=html.slice(html.indexOf("const verifiedMissingAthletes="),html.indexOf("const verifiedNonAthleteRows="));
  const missingAudit=new Function(missingCode+"return applyVerifiedMissingAthletes")()(raw);
  if(missingAudit.unresolved.length)throw Error("Unresolved supplemental identities: "+JSON.stringify(missingAudit.unresolved));
  const registry=JSON.parse(html.match(rx)[1]),scope=[batch.year,batch.season,batch.sport].join("|");
  const old=registry[scope]?JSON.parse(fs.readFileSync(path.join("public",registry[scope]),"utf8")):null;
  const known=Object.values(registry).map(url=>JSON.parse(fs.readFileSync(path.join("public",url),"utf8")));
  const sharedAliases=JSON.parse(fs.readFileSync("results-pipeline/reviewed-aliases.json","utf8")).aliases;
  const verified=resolveVerifiedNamePatches(raw,existingAliases(html)).patches;
  appendEditionNameAliases(sharedAliases,verified,raw,batch);
  const r=prepare(batch,raw,registry,old,known,sharedAliases);
  console.log(JSON.stringify({batch:batchPath,issues:r.issues,added:r.added,addedEvents:r.addedEvents,upgradedEvents:r.upgradedEvents||0,matched:r.matched,dns:r.dns},null,2));
  if(r.issues.length)process.exitCode=2;
  else if(mode==="--apply"){
   const target=path.join("public",r.path);
   if(!old&&fs.existsSync(target))throw Error("unregistered existing result file");
   fs.mkdirSync(path.dirname(target),{recursive:true});
   fs.writeFileSync(target,JSON.stringify(r.data,null,2)+"\n");
   fs.writeFileSync(file,html.replace(rx,()=> "const resultFiles="+JSON.stringify(r.registry)+";"));
  }
 }
}
module.exports={prepare,parseCsv,selftest,appendEditionNameAliases};
