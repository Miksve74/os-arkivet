"use strict";
// Official SOCOG and federation results. Each published participant is pinned
// to the exact event, delegation and original archive identity.
const A=require("node:assert/strict"),{createHash}=require("node:crypto");
const evidence=require("./sochi-final-certified.json");
const {validateHockey,validateHockeyRaw,withHockeyRendering}=require("./sochi-hockey-certified.cjs");
const profile="sochi-2014-final-verified";
const fields=["id","name","noc","rank","status","medal","time","score","historicalTeam","historicalDetail"];
const digest=rows=>createHash("sha256").update(JSON.stringify(rows.map(r=>fields.map(k=>r[k]??null)))).digest("hex");
const komuro={id:"local-olympedia-119508",name:"Nozomi Komuro",aliases:["Komuro Nozomi","小室希"],noc:"JPN",sport:"Skeleton",sex:"F",birth:"1985-05-29",team:"Japan",source:"https://www.joc.or.jp/games/olympic/sochi/sports/skeleton/result/0214.html",identitySource:"https://www.joc.or.jp/athletes/nozomikomuro/index.html",editions:[{year:"2014",city:"Sochi",age:"28",events:["Skeleton"],rawEvents:["Skeleton Women's Skeleton"],ranks:[19]}]};
function validateSochiFinal(d,e){
 if(e.resultProfile!==profile)return false;
 if(d.sport==="Ice Hockey")return validateHockey(d,e);
 const a=evidence[e.event];
 A(d.year==="2014"&&d.season==="Winter"&&a&&e.event.startsWith(d.sport+" "),"2014 official certification scope");
 A.deepEqual([e.sourcePage,e.date,e.resultType,e.resultLabel,e.rows.length,digest(e.rows)],[a.sourcePage,a.date,a.type,a.label,a.rows,a.digest],"Certified exact source classification");
 const ids=new Set(),teams=new Map(),ranks=[];
 for(const r of e.rows){
  A((/^\d+$/.test(r.id)||(e.event==="Skeleton Women's Skeleton"&&r.id===komuro.id&&r.name===komuro.name&&r.noc==="JPN"&&r.rank===19))&&r.name&&/^[A-Z]{3}$/.test(r.noc)&&!ids.has(r.id)&&r.historicalDetail);ids.add(r.id);
  A(["OK","DSQ","DNS"].includes(r.status)&&r.score==null);
  if(r.status==="OK"){
   A(Number.isSafeInteger(r.rank)&&r.rank>0);A.equal(r.medal,({1:"Gold",2:"Silver",3:"Bronze"})[r.rank]||"");
   if(a.type==="rank")A(r.time==null);
   else if(d.sport==="Bobsleigh"&&r.historicalDetail.includes("Tre åk"))A(r.time==null);
   else A(/^\d+:\d{2}\.\d{2}$/.test(r.time));
  } else A(r.rank===null&&!r.medal&&r.time==null&&d.sport==="Bobsleigh");
  if(d.sport==="Skeleton"){A(!r.historicalTeam);ranks.push(r.rank);}
  else {const t=r.historicalTeam;A(t&&t.noc===r.noc&&t.name&&(d.sport==="Curling"?t.key===r.noc:t.key.startsWith(r.noc+"-")));if(!teams.has(t.key))teams.set(t.key,[]);teams.get(t.key).push(r);}
 }
 if(teams.size){
  A.equal(teams.size,a.teams);
  for(const [key,rs] of teams){
   const size=d.sport==="Curling"?[4,5]:e.event.endsWith("Four")?(key==="CAN-3"?[6]:["AUT-1","ROU-1"].includes(key)?[5]:[4]):e.event==="Bobsleigh Women's Two"&&key==="AUT-1"?[3]:[2];
   A(size.includes(rs.length),"Exact active crew size "+key);
   const pick=r=>[r.rank,r.status,r.medal,r.time??null,r.historicalTeam];rs.forEach(r=>A.deepEqual(pick(r),pick(rs[0])));
   if(rs[0].rank!==null)ranks.push(rs[0].rank);
  }
  A.deepEqual(ranks.sort((x,y)=>x-y),Array.from({length:a.ranked??a.teams},(_,i)=>i+1));
 }else A.deepEqual(ranks.sort((x,y)=>x-y),[1,2,3,4,5,6,7,8,9,10,11,11,13,14,14,16,17,18,19,20]);
 return true;
}
function applySochiFinalRaw(raw,b){
 if(b.year==="2014"&&b.season==="Winter"&&b.sport==="Ice Hockey"&&b.events.some(e=>e.resultProfile===profile))return validateHockeyRaw(raw,b);
 const changes=new Map();
 for(const e of b.events){
  if(!validateSochiFinal(b,e))continue;
  const a=evidence[e.event];A.equal(b.sourceUrl,a.sourceUrl);
  const actual=raw.filter(r=>r.year===b.year&&r.season===b.season&&r.sport===b.sport&&r.event===e.event);
  A.equal(actual.length,a.rows);A.equal(a.roster.length,e.rows.length);
  for(const [i,p] of a.roster.entries()){
   const r=e.rows[i];A.deepEqual([r.id,r.noc,r.medal],[p.id,p.noc,p.medal]);
   const q=actual.filter(x=>x.id===p.id&&x.name===p.rawName&&x.noc===p.noc&&(x.medal||"")===p.rawMedal);
   A.equal(q.length,1,"Pinned raw identity "+p.id);
   if(p.rawMedal!==p.medal)changes.set(q[0],p.medal);
  }
  A.equal(new Set(a.roster.map(x=>x.id)).size,actual.length);
 }
 return changes.size?raw.map(r=>changes.has(r)?{...r,medal:changes.get(r)}:r):raw;
}
function withSochiFinalRendering(html,b){
 if(!b.events.some(e=>e.resultProfile===profile))return html;
 html=withHockeyRendering(html,b);
 const replace=(old,repl)=>{if(html.includes(repl))return;A(html.includes(old),"Existing exact renderer not found");html=html.replace(old,repl);};
 const cond="e.resultProfile==='sochi-2014-sliding-jumping-verified'",repl=cond+"||e.resultProfile==='"+profile+"'";
 if(!html.includes(repl)){A.equal(html.split(cond).length,3);html=html.replaceAll(cond,repl);}
 if(b.events.some(e=>e.event==="Skeleton Women's Skeleton")){
  if(!html.includes('"id":"'+komuro.id+'"')){
   html=html.replace(/const verifiedMissingAthletes=(\[[^\n]*\]);/,(_,s)=>"const verifiedMissingAthletes="+JSON.stringify([...JSON.parse(s),komuro])+";");
   A(html.includes('"id":"'+komuro.id+'"'));
  }
  replace("team:'Norway',noc:a.noc","team:a.team??'Norway',noc:a.noc");
  replace('event:a.sport+" Men\'s "+ev','event:e.rawEvents?.[i]??a.sport+" Men\'s "+ev');
 }
 return html;
}
module.exports={profile,validateSochiFinal,applySochiFinalRaw,withSochiFinalRendering,digest};
