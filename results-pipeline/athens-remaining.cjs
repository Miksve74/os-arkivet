"use strict";
const assert=require("node:assert/strict");
const allowed=new Set(["Cycling","Fencing","Gymnastics","Shooting","Swimming","Tennis","Weightlifting","Wrestling"]);
const date=/^1896-04-(0[6-9]|1[0-5])$/;
const clock=/^\d+(?::\d{1,2}){0,2}(?:[.,]\d+)?$/;
const teamEvents=new Set(["Gymnastics Men's Horizontal Bar, Teams","Gymnastics Men's Parallel Bars, Teams","Tennis Men's Doubles"]);
function validateAthensRemaining(d,e){
 const selected=e.resultProfile==="athens-1896-results";
 if(!selected){
  assert(e.rows.every(r=>!Object.hasOwn(r,"historicalTeam")&&!Object.hasOwn(r,"historicalDetail")),"athens fields outside profile");
  return false;
 }
 assert(d.year==="1896"&&d.season==="Summer"&&allowed.has(d.sport)&&e.event.startsWith(d.sport+" Men's "),"athens historical scope");
 assert(date.test(e.date)&&["time","score","rank"].includes(e.resultType),"athens historical date/mark type");
 if(e.resultType==="score")assert(["Poäng","Vikt (kg)","Höjd (m)","Distans (km)"].includes(e.resultLabel),"athens historical score label");
 const teams=new Map(),isTeam=teamEvents.has(e.event);
 for(const r of e.rows){
  assert(["OK","AC","DNF","DNS","DSQ"].includes(r.status),"athens historical status");
  assert(r.time==null||(e.resultType==="time"&&r.status==="OK"&&typeof r.time==="string"&&clock.test(r.time)),"athens historical time");
  assert(r.score==null||(e.resultType==="score"&&r.status==="OK"&&Number.isFinite(r.score)&&r.score>=0),"athens historical mark");
  if(r.historicalDetail!=null)assert(typeof r.historicalDetail==="string"&&r.historicalDetail.trim().length>0&&r.historicalDetail.length<=100,"athens historical detail");
  assert(isTeam===Boolean(r.historicalTeam),"athens team scope");
  if(!isTeam)continue;
  const t=r.historicalTeam;
  assert(/^[a-z0-9-]+$/.test(t.key)&&/^[A-Z]{3}$/.test(t.noc)&&typeof t.name==="string"&&t.name.trim()&&t.name.length<=100&&(t.noc===r.noc||t.noc==="MIX"&&d.sport==="Tennis"),"athens team metadata");
  const entry=[t.name,t.noc,r.rank,r.status,r.medal];
  if(teams.has(t.key))assert.deepEqual(teams.get(t.key),entry,"athens same team result");
  else teams.set(t.key,entry);
 }
 return true;
}
const addGym=[
 ["Gymnastics Men's Parallel Bars, Teams","4189","Gymnastics Men's Rope Climbing","GRE","Silver"],
 ["Gymnastics Men's Parallel Bars, Teams","93607","Gymnastics Men's Rings","GRE","Silver"],
 ["Gymnastics Men's Parallel Bars, Teams","131985","Gymnastics Men's Rope Climbing","GRE","Silver"],
 ["Gymnastics Men's Parallel Bars, Teams","80474","Gymnastics Men's Rings","GRE","Bronze"],
 ["Gymnastics Men's Rings","129362","Gymnastics Men's Horizontal Bar","HUN",""]
];
// Explicit team/participant rows in Olympedia 70000 and 70004/70005. Exact IDs
// are resolved from a documented participation by that person in the same Games.
function addAthensRoster(raw,d){
 if(d.year!=="1896"||d.season!=="Summer"||d.sport!=="Gymnastics")return raw;
 // Swiss nationality, but Sofia club / Bulgarian delegation. Olympedia 31002.
 const champaud=new Set(["Gymnastics Men's Horse Vault","Gymnastics Men's Pommelled Horse","Gymnastics Men's Parallel Bars"]);
 raw=raw.map(r=>r.year==="1896"&&r.season==="Summer"&&r.sport==="Gymnastics"&&champaud.has(r.event)&&r.id==="19657"&&r.name==="Charles Champaud"&&r.noc==="SUI"&&!r.medal?{...r,noc:"BUL"}:r);

 for(const [event,id,anchor,noc,medal] of addGym){
  if(!d.events.some(e=>e.event===event))continue;
  const existing=raw.filter(r=>r.year==="1896"&&r.season==="Summer"&&r.sport==="Gymnastics"&&r.event===event&&r.id===id);
  if(existing.length){assert(existing.length===1&&existing[0].noc===noc&&existing[0].medal===medal);continue}
  const match=raw.filter(r=>r.year==="1896"&&r.season==="Summer"&&r.sport==="Gymnastics"&&r.event===anchor&&r.id===id&&r.noc===noc);
  assert(match.length===1,"unresolved reviewed Athens athlete "+id);
  raw=[...raw,{...match[0],event,medal}];
 }
 return raw;
}
function withAthensRemainingRendering(html,d){
 if(d.year!=="1896"||d.season!=="Summer"||!d.events.some(e=>e.resultProfile==="athens-1896-results"))return html;
 const start=html.indexOf("const resultStatus="),end=html.indexOf("function bindResultPeople",start);
 assert(start>=0&&end>start,"athens historical renderer anchors");
 let view=html.slice(start,end);
 if(view.includes("function historicAthensTeams"))return html;
 const patch=[
  ['function fullResultsHTML(d,country=\'\',event=\'\'){',`function historicAthensTeams(e,country){
 const groups=new Map();
 for(const r of e.rows){const t=r.historicalTeam;let g=groups.get(t.key);if(!g){g={...t,rows:[]};groups.set(t.key,g)}g.rows.push(r)}
 const selected=[...groups.values()].filter(g=>!country||g.noc===country||g.rows.some(r=>r.noc===country));
 return '<article class="sportResult fullResultEvent"><h3>'+esc(e.title)+'</h3><p class="note">'+esc(e.date)+' · '+groups.size+' lag/par · '+e.rows.length+' namngivna deltagare</p><div class="fullResultScroll"><table class="fullResultTable"><thead><tr><th>Plats</th><th>Lag / par</th><th>Deltagare</th></tr></thead><tbody>'+selected.map(g=>{
   const r=g.rows[0];return '<tr><td class="fullResultPlace">'+esc(resultPlace(r))+'</td><td>'+flagHTML(g.noc)+esc(g.name)+'<br>'+esc(g.noc==='MIX'?'Mixlag':g.noc)+'</td><td>'+g.rows.map(a=>resultPerson(a)+' ('+esc(a.noc)+')').join(' · ')+'</td></tr>';
 }).join('')+'</tbody></table></div>'+(selected.length?'':'<p class="note">Inga resultat för vald nation.</p>')+(e.note?'<p class="note">'+esc(e.note)+'</p>':'')+'</article>';
}
function fullResultsHTML(d,country='',event=''){`],
  ["  const all=e.rows,rows=all.filter(r=>!country||r.noc===country);","  if(e.resultProfile==='athens-1896-results'&&e.rows[0]?.historicalTeam)return historicAthensTeams(e,country);\n  const all=e.rows,rows=all.filter(r=>!country||r.noc===country);"],
  ["const athens=e.resultProfile==='athens-1896-athletics',withHeats=athens&&all.some(r=>r.heat);","const athens=e.resultProfile==='athens-1896-athletics'||e.resultProfile==='athens-1896-results',withHeats=athens&&all.some(r=>r.heat),withDetails=e.resultProfile==='athens-1896-results'&&all.some(r=>r.historicalDetail);"],
  ["(withHeats?'<th>Försök</th>':'')","(withHeats?'<th>Försök</th>':'')+(withDetails?'<th>Notering</th>':'')"],
  ["(withHeats?'<td class=\"fullResultTime\">'+esc(heatLabel(r))+'</td>':'')","(withHeats?'<td class=\"fullResultTime\">'+esc(heatLabel(r))+'</td>':'')+(withDetails?'<td>'+esc(r.historicalDetail||'–')+'</td>':'')"]
 ];
 for(const [a,b] of patch){assert(view.includes(a)&&view.indexOf(a)===view.lastIndexOf(a),"athens historical renderer anchor "+a);view=view.replace(a,()=>b)}
 return html.slice(0,start)+view+html.slice(end);
}
module.exports={validateAthensRemaining,addAthensRoster,withAthensRemainingRendering};
