"use strict";
const fs=require("node:fs"),path=require("node:path"),{parseArgs}=require("node:util");
const HOST="https://api.isuresults.eu",DISTANCES=new Set([500,1000,1500,3000,5000,10000]);
const MEDALS={1:"Gold",2:"Silver",3:"Bronze"};
const resultStatus={0:"OK",3:"DSQ"}; // Other codes are intentionally blocked until documented and tested.
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const olympicId=id=>{need(/^\d{4}_[A-Z]{3}_\d{4}$/.test(id),"Invalid ISU Olympic event ID");return id};
const isoDate=(s,zone)=>new Intl.DateTimeFormat("sv-SE",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(s));
const text=s=>typeof s==="string"&&s.trim().length>0;
const int=v=>Number.isSafeInteger(v)&&v>0;
const norm=s=>s.toLowerCase().replace(/ł/g,"l").replace(/ø/g,"o").replace(/ß/g,"ss").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim().split(/\s+/).sort().join(" ");
function millis(s){
 if(s==null)return null;
 need(/^\d+(?::[0-5]\d)?\.\d{1,3}$/.test(s),"Unrecognised finish time: "+s);
 const [whole,frac]=s.split("."),cs=whole.split(":").reverse();
 return (Number(cs[0])+Number(cs[1]||0)*60)*1000+Number(frac.padEnd(3,"0"));
}
function scope(meta,c,id){
 olympicId(id);
 need(meta.isuId===id&&meta.isPublished===true&&!meta.isCancelled&&meta.tags?.includes("olympic")&&text(meta.name)&&/\bOlympic (?:Winter )?Games\b/i.test(meta.name),"Not a published Olympic Winter Games event");
 const year=id.slice(0,4);
 need(meta.start?.slice(0,4)===year&&meta.end?.slice(0,4)===year,"Edition year mismatch");
 const m=c.distance?.distance,sex=c.category==="F"?"Women":c.category==="M"?"Men":null;
 need(c.type==="ID"&&DISTANCES.has(m)&&sex&&int(c.scheduleNumber)&&c.isOfficial===true&&c.isMedalEvent===true&&!c.isLive,"Not an official individual Olympic distance");
 const date=isoDate(c.start,meta.track?.timeZone);
 need(date>=meta.start&&date<=meta.end&&text(meta.track?.timeZone),"Race date outside Olympic edition");
 const event="Speed Skating "+m.toLocaleString("en-US")+" metres, "+sex,title=m+" meter, "+(sex==="Women"?"damer":"herrar");
 return {year,season:"Winter",sport:"Speed Skating",event,title,date,slug:year+"-winter-skating-"+m+"-"+sex.toLowerCase(),url:HOST+"/events/"+id+"/competitions/"+c.scheduleNumber+"/results/"};
}
function officialRows(rows){
 need(Array.isArray(rows)&&rows.length>=3,"No complete-looking ISU classification");
 const seen=new Set(),bi=new Set();
 const out=rows.map(r=>{
  const c=r.competitor,s=c?.skater,status=resultStatus[r.status],rank=r.rank;
  need(r.isOfficial===true&&r.type==="ind"&&int(s?.id)&&int(c.number)&&text(s.firstName)&&text(s.lastName)&&/^(?:[A-Z]{3}|AIN[1-9])$/.test(s.country),"Unofficial or incomplete skater record");
  need(!seen.has(s.id),"Duplicate ISU athlete");seen.add(s.id);
  need(int(r.startNumber)&&["I","O"].includes(r.startLane),"Missing pair/lane");
  const pair=r.startNumber+":"+r.startLane;need(!bi.has(pair),"Duplicate pair/lane");bi.add(pair);
  need(status&&(status==="OK"?int(rank)&&typeof r.time==="string":rank==null&&r.time==null),"Unknown or inconsistent result status");
  const medal=r.medal?r.medal[0].toUpperCase()+r.medal.slice(1).toLowerCase():"";
  need(medal===(MEDALS[rank]||""),"ISU medal/rank mismatch");
  millis(r.time??null);
  return {name:s.firstName+" "+s.lastName,profileCountry:s.country,rank:rank??null,status,medal,time:r.time??null,pair:r.startNumber,lane:r.startLane};
 });
 const classified=out.filter(r=>r.status==="OK").sort((a,b)=>a.rank-b.rank);
 need(classified.length>=3&&["Gold","Silver","Bronze"].every(m=>classified.filter(r=>r.medal===m).length===1),"Classification missing or ambiguous podium");
 for(let i=0;i<classified.length;i++)need(classified[i].rank===i+1||(i>0&&classified[i].rank===classified[i-1].rank&&millis(classified[i].time)===millis(classified[i-1].time)),"Non-contiguous ranks");
 return out;
}
function adapt(meta,comp,rows,ref,id){
 const s=scope(meta,comp,id),official=officialRows(rows);
 const prefix={schema:1,year:s.year,season:s.season,sport:s.sport};
 const makeEvent=(base,checked)=>({event:s.event,title:s.title,sourcePage:"Final classification",date:s.date,expectedRows:base.length,complete:checked,resultType:"time",rows:base});
 if(!ref){
  return {slug:s.slug,batch:{...prefix,source:"ISU speed skating results (comparison draft)",sourceUrl:s.url,rights:"Not cleared for republication; source comparison only.",sourceVerified:false,note:"profileCountry identifies the current skater profile and is not a verified Olympic delegation.",events:[makeEvent(official,false)]}};
 }
 const e=ref.events?.[0];
 need(ref.schema===1&&ref.year===s.year&&ref.season===s.season&&ref.sport===s.sport&&ref.events.length===1&&e.event===s.event&&e.date===s.date&&e.resultType==="time","Reference scope mismatch");
 need(ref.sourceVerified===true&&e.complete===true&&text(ref.rights)&&text(ref.source)&&/^https:\/\//.test(ref.sourceUrl)&&new URL(ref.sourceUrl).hostname!==new URL(s.url).hostname,"Missing independent reviewed source and reuse basis");
 need(Array.isArray(e.rows)&&e.expectedRows===official.length&&e.rows.length===official.length,"Start list count mismatch");
 const unused=new Set(official), result=[];
 for(const a of e.rows){
  need(text(a.name)&&/^[A-Z]{3}$/.test(a.noc),"Missing reviewed name or Olympic delegation");
  const rowMatches=official.filter(b=>a.rank===b.rank&&a.status===b.status&&a.medal===b.medal&&millis(a.time??null)===millis(b.time)
   &&(a.noc===b.profileCountry||(s.year==="2018"&&a.noc==="OAR"&&b.profileCountry==="RUS"))
   &&(a.isuPair!=null ? a.isuPair===b.pair&&a.isuLane===b.lane : norm(a.isuName??a.name)===norm(b.name)));
  need(rowMatches.length===1&&unused.delete(rowMatches[0]),"No unique ISU match for reviewed row: "+a.name);
  const {name,noc,rank,status,medal}=a;
  const r={name,noc,rank,status,medal};
  if(a.time!=null)r.time=a.time;
  if(a.reviewedAlias!=null)r.reviewedAlias=a.reviewedAlias;
  result.push(r);
 }
 need(!unused.size,"ISU results were omitted");
 return {slug:s.slug,batch:{...prefix,source:ref.source,sourceUrl:ref.sourceUrl,rights:ref.rights,sourceVerified:true,
  note:[ref.note,"All ranks, statuses, times and medals checked against the official ISU classification: "+s.url+". Uses the independently reviewed Olympic delegation."].filter(Boolean).join(" "),
  events:[makeEvent(result,true)]}};
}
async function run(){
 const {values:v}=parseArgs({options:{event:{type:"string"},competitions:{type:"string"},snapshots:{type:"string"},references:{type:"string"},out:{type:"string"}}});
 const id=olympicId(v.event??"");need(v.out&&v.competitions,"Usage: node results-pipeline/isu-adapter.cjs --event EDITION_ID --competitions 1,3 --out DIR [--snapshots DIR] [--references DIR]");
 const picks=v.competitions.split(",").map(Number);need(picks.length<=20&&picks.every(int)&&new Set(picks).size===picks.length,"Select a small list of distinct competition numbers");
 const base=HOST+"/events/"+id+"/";
 const json=async(name,url)=>{
  if(v.snapshots)return JSON.parse(fs.readFileSync(path.join(v.snapshots,name),"utf8"));
  const r=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:"error",headers:{accept:"application/json"}});
  need(r.ok,"ISU HTTP "+r.status+" for "+name);
  return r.json();
 };
 const meta=await json("event.json",base),comp=await json("competitions.json",base+"competitions/");
 need(Array.isArray(comp),"Unrecognised ISU schedule");
 fs.mkdirSync(v.out,{recursive:true});
 if(!v.references)need(path.basename(path.resolve(v.out))!=="results-inbox","Use a drafts directory until reuse and identity have been reviewed");
 let failed=0;
 for(const n of picks){
  try{
   const matches=comp.filter(c=>c.scheduleNumber===n);need(matches.length===1,"Unknown or repeated competition");
   const c=matches[0],s=scope(meta,c,id),name=s.slug+".json";
   const ref=v.references?JSON.parse(fs.readFileSync(path.join(v.references,name),"utf8")):null;
   const {batch}=adapt(meta,c,await json(n+".json",s.url),ref,id);
   const item=path.join(v.out,batch.sourceVerified?name:s.slug+".isu-draft.json");
   fs.writeFileSync(item,JSON.stringify(batch,null,2)+"\n",{flag:"wx"});
   console.log(JSON.stringify({n,file:item,rows:batch.events[0].expectedRows,reviewed:batch.sourceVerified}));
  }catch(e){failed++;console.error(JSON.stringify({n,blocked:e.message}));}
 }
 if(failed)process.exitCode=2;
}
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={adapt,scope,officialRows,millis};
