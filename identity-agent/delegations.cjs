'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
// Reviewed delegation edits are derived from immutable certified participant rows.
// This exact portable implementation is emitted to the immutable fallback module.
function applyVerifiedDelegationEdits(rows,ledger){
 const result={updated:0,excluded:0,membership:0,silver:0,unresolved:[]};
 if(ledger?.schema!==1||!Array.isArray(ledger.edits))throw Error('Invalid delegation ledger');
 const keys=['id','year','season','sport','event'],index=new Map(),claimed=new Set(),pending=[];
 const key=r=>JSON.stringify(keys.map(k=>r[k]));
 for(const row of rows){const k=key(row);if(!index.has(k))index.set(k,[]);index.get(k).push(row)}
 for(const patch of ledger.edits){const k=key(patch),hits=index.get(k)||[],p=patch.before,a=patch.after,r=hits[0];
  const trueMixed=patch.kind==='membership'&&['1896','1900','1904'].includes(patch.year)&&patch.season==='Summer'&&['club','mixed'].includes(a?.mixedTeamMembership)&&typeof a.mixedTeamAward==='boolean'&&(!a.mixedTeamAward||a.mixedTeamMembership==='mixed'&&['Gold','Silver','Bronze'].includes(p?.medal))&&Object.keys(a).length===2;
  const safeOar=patch.kind==='country'&&patch.year==='2018'&&patch.season==='Winter'&&['ROC',''].includes(p?.noc)&&p.team===p.noc&&a?.noc==='OAR'&&a.team==='OAR'&&(a.medal===p.medal||p.medal===''&&a.medal==='Silver'&&['136527','136570','136518','135822','135842','112988','135841'].includes(patch.id))&&Object.keys(a).length===3;
  const safeRho=patch.kind==='country'&&patch.year==='1960'&&patch.season==='Summer'&&patch.sport==='Swimming'&&['22946','116695','80146','130832'].includes(patch.id)&&p?.noc==='ZIM'&&p.team==='Zimbabwe'&&p.medal===''&&a?.noc==='RHO'&&a.team==='Rhodesia'&&a.medal===''&&Object.keys(a).length===3;
  const exclusion=patch.kind==='exclude'&&patch.year==='2018'&&patch.season==='Winter'&&['150327','150304','149798','150135','135580','150209','67861','150203','150204','150205','150206','60301','150207','150208','20968'].includes(patch.id)&&a&&Object.keys(a).length===0;
  if(claimed.has(k)||hits.length!==1||!r||!(trueMixed||safeOar||safeRho||exclusion)||!Array.isArray(patch.sources)||!patch.sources.length||!patch.sources.every(s=>typeof s==='string'&&s.startsWith('https://'))||!p||!['noc','team','medal'].every(x=>r[x]===p[x])||!(r.name===patch.name||(r.originalName||r.name)===patch.rawName)){result.unresolved.push(k);continue}
  claimed.add(k);pending.push([r,patch]);
 }
 // An incomplete exact correction set is not applied partially.
 if(result.unresolved.length)return result;
 const remove=new Set();for(const [r,p] of pending){if(p.kind==='exclude'){remove.add(r);result.excluded++}else{if(p.kind==='membership')result.membership++;else{result.updated++;if(r.medal!==p.after.medal)result.silver++}Object.assign(r,p.after)}}
 if(remove.size){let out=0;for(const r of rows)if(!remove.has(r))rows[out++]=r;rows.length=out}
 return result;
}
// Only the two certified Soloviev OAR country edits precede his merge, so the
// existing identity gate sees a nonblank exact NOC. All other edits retain order.
function partitionVerifiedDelegationEdits(ledger){
 if(ledger?.schema!==1||!Array.isArray(ledger.edits))throw Error('Invalid delegation phase ledger');
 const early=ledger.edits.filter(p=>p.id==='112988'&&p.year==='2018'&&p.season==='Winter'&&p.sport==='Figure Skating'&&p.kind==='country'&&p.before.noc===''&&p.after.noc==='OAR'&&['Figure Skating Ice Dance, Mixed','Figure Skating Team, Mixed'].includes(p.event));
 if(early.length!==2||new Set(early.map(p=>p.event)).size!==2)throw Error('Exact Soloviev OAR pre-merge repair scope changed');
 return {early:{schema:1,edits:early},late:{schema:1,edits:ledger.edits.filter(p=>!early.includes(p))}};
}
function applyVerifiedDelegationMedalMetadata(rows){
 if(!rows.length)return;
 const exact=rows.filter(r=>r.year==='2018'&&r.season==='Winter'&&r.noc==='ROC');
 if(exact.length!==1||rows.some(r=>r.year==='2018'&&r.season==='Winter'&&r.noc==='OAR')||!['2','6','9','17'].every((v,i)=>String(exact[0][['gold','silver','bronze','total'][i]])===v)||!exact[0].notes.includes('officially designated'))throw Error('Unexpected 2018 OAR medal-table source scope');
 const kaz=rows.filter(r=>r.year==='2012'&&r.season==='Summer'&&r.noc==='KAZ');
 if(kaz.length!==1||!['3','1','7','11'].every((v,i)=>String(kaz[0][['gold','silver','bronze','total'][i]])===v))throw Error('Unexpected 2012 KAZ medal-table source scope');
 const usa=rows.filter(r=>r.year==='2012'&&r.season==='Summer'&&r.noc==='USA'),ken=rows.filter(r=>r.year==='2012'&&r.season==='Summer'&&r.noc==='KEN');
 if(usa.length!==1||usa[0].country!=='United States'||!['48','26','31','105'].every((v,i)=>String(usa[0][['gold','silver','bronze','total'][i]])===v))throw Error('Unexpected 2012 USA medal-table source scope');
 if(ken.length!==1||ken[0].country!=='Kenya'||!['2','4','7','13'].every((v,i)=>String(ken[0][['gold','silver','bronze','total'][i]])===v))throw Error('Unexpected 2012 KEN medal-table source scope');
 exact[0].noc='OAR';exact[0].country='Olympic Athletes from Russia';
 // 25 May 2024 NOC confirms actual Nurmukhambetova Olympic silver replaces the contested earlier bronze.
 kaz[0].silver='2';kaz[0].bronze='6';
 // IOC confirmed final reallocations 2025/2026; detailed 106 USA and 13 KEN award ledgers independently reconciled.
 usa[0].bronze='32';usa[0].total='106';ken[0].silver='5';ken[0].bronze='6';
}
function loadVerifiedDelegationEdits(){
 const ledger=JSON.parse(fs.readFileSync('identity-agent/verified-delegation-edits.json','utf8')),cache=new Map(),seen=new Set();
 assert.equal(ledger.schema,1);assert.equal(ledger.edits.length,291);
 for(const p of ledger.edits){const key=JSON.stringify([p.id,p.year,p.season,p.sport,p.event]);assert(!seen.has(key));seen.add(key);assert(p.sources.length&&p.sources.every(s=>/^https:\/\//.test(s))&&p.note.length>20);
  if(p.certificate){const c=p.certificate;assert(/^\d{4}-(summer|winter)-[a-z-]+-v1\.json$/.test(c.file));if(!cache.has(c.file))cache.set(c.file,JSON.parse(fs.readFileSync('public/results/'+c.file,'utf8')));const d=cache.get(c.file);assert.deepEqual([p.year,p.season,p.sport,p.event],[d.year,d.season,d.sport,c.event]);const hits=d.events.filter(e=>e.event===c.event).flatMap(e=>e.rows).filter(r=>r.id===c.id&&r.name===c.name&&r.noc===c.noc&&r.rank===c.rank&&r.status===c.status&&(r.medal||'')===c.medal&&(r.historicalTeam?.key??null)===c.teamKey&&(!c.historicalDetail||r.historicalDetail===c.historicalDetail));assert.equal(hits.length,1,key+' certified event mismatch');if(p.kind==='membership')assert.equal(hits[0].historicalTeam.noc,'MIX');if(p.kind==='country'){assert.equal(c.noc,p.after.noc);assert.equal(c.medal,p.after.medal)}}
  else assert(p.sources.length>=2,'Independent exception evidence required');
 }
 return ledger;
}
module.exports={loadVerifiedDelegationEdits,applyVerifiedDelegationEdits,partitionVerifiedDelegationEdits,applyVerifiedDelegationMedalMetadata};
