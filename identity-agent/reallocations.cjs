"use strict";
const fs=require('node:fs'),assert=require('node:assert/strict');
function loadVerifiedReallocations(){
 const groups=JSON.parse(fs.readFileSync('identity-agent/verified-event-reallocations.json','utf8')),keys=new Set();
 for(const g of groups){
  assert(/^\d{4}-(?:winter|summer)-[a-z-]+-v[1-9]\d*\.json$/.test(g.resultFile)&&/^https:\/\//.test(g.source));
  const d=JSON.parse(fs.readFileSync('public/results/'+g.resultFile,'utf8'));
  assert.deepEqual([g.year,g.season,g.sport],[d.year,d.season,d.sport]);
  const events=d.events.filter(e=>e.event===g.event);assert.equal(events.length,1);
  const event=events[0],nocs=new Set(g.rows.map(r=>r.noc));
  const roster=g.completeMedalRoster===true;
  const ids=new Set(g.rows.map(r=>r.id));assert.equal(ids.size,g.rows.length,'Unique identity in event');
  const actual=event.rows.filter(r=>roster?ids.has(r.id):nocs.has(r.noc));
  if(roster){assert(event.rows.filter(r=>r.medal).every(r=>ids.has(r.id)),'All official medallists required');assert(g.rows.some(r=>r.previousMedal!==r.medal),'At least one changed medal');}
  assert.equal(actual.length,g.rows.length,'All affected team members must be included');
  for(const p of g.rows){
   const key=[g.year,g.season,g.sport,g.event,p.id].join('|');assert(!keys.has(key));keys.add(key);
   assert(['','Gold','Silver','Bronze'].includes(p.previousMedal)&&['','Gold','Silver','Bronze'].includes(p.medal)&&(roster?(p.previousMedal||p.medal):p.previousMedal!==p.medal));
   assert.equal(actual.filter(r=>r.id===p.id&&r.name===p.supplementName&&r.noc===p.noc&&r.medal===p.medal&&(p.medal||r.status==='DSQ')).length,1,'Exact verified result row required');
  }
 }
 return groups;
}
// Embedded unchanged into the published app. Apply each reviewed event
// atomically, retaining every raw row, original identity and event scope.
function applyVerifiedEventReallocations(rows,groups){
 const result={updated:0,already:0,unresolved:[]};
 for(const g of groups){
  const changes=[],scope=rows.filter(r=>r.year===g.year&&r.season===g.season&&r.sport===g.sport&&r.event===g.event),nocs=new Set(g.rows.map(p=>p.noc));
  if(g.completeMedalRoster===true){
    const ids=new Set(g.rows.map(p=>p.id));
    if(ids.size!==g.rows.length||scope.filter(r=>ids.has(r.id)).length!==g.rows.length||scope.some(r=>r.medal&&!ids.has(r.id))){result.unresolved.push({event:g.event,reason:'incomplete affected medal roster'});continue}
   }else if(scope.filter(r=>nocs.has(r.noc)).length!==g.rows.length){result.unresolved.push({event:g.event,reason:'incomplete affected team scope'});continue}
  let reason='';
  for(const p of g.rows){
   const hits=scope.filter(r=>r.id===p.id&&r.name===p.name&&r.noc===p.noc);
   if(hits.length!==1){reason='identity mismatch '+p.id;break}
   const r=hits[0];if(r.medal===p.medal){changes.push([r,p,false]);continue}
   if(r.medal!==p.previousMedal){reason='prior medal mismatch '+p.id;break}
   changes.push([r,p,true]);
  }
  if(reason){result.unresolved.push({event:g.event,reason});continue}
  for(const [r,p,change] of changes){if(change){r.medal=p.medal;result.updated++}else result.already++}
 }
 return result;
}
module.exports={loadVerifiedReallocations,applyVerifiedEventReallocations};
