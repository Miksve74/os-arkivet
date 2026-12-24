"use strict";
const assert=require('node:assert/strict'),fs=require('fs');
const {applyVerifiedIdentityMerges}=require('./merge-core.cjs');
const row=(id,year,age)=>({id,name:'A Name',year,season:'Winter',sport:'Skiing',noc:'SWE',event:'Race',medal:'Gold',sex:'F',age});
const pair=[row('10','2010','20'),row('20','2014','24')];
const group={status:'verified',canonicalId:'10',displayName:'A Name',birthDate:'1990-01-01',sex:'F',externalId:{id:'x',url:'https://example.org/athletes/x'},sources:[{url:'https://example.org/athletes/x',evidence:'Verified exact dates and years for both profiles.'},{url:'https://example.net/competitor/x',evidence:'Independent confirmation of all Olympic editions.'}],aliases:['A. Name'],members:pair.map(r=>({id:r.id,names:[r.name],scopes:[[r.year,r.season,r.noc,r.sport]]}))};
const clone=x=>JSON.parse(JSON.stringify(x));
const reg={schema:1,merges:[group]};
let rows=clone(pair),map=new Map();let audit=applyVerifiedIdentityMerges(rows,reg,map);
assert.equal(audit.mappedIds,1);assert.equal(rows[1].canonicalAthleteId,'10');assert.equal(map.get('20'),'10');assert(rows.every(r=>r.nameAliases.includes('A. Name')));
assert.deepEqual(rows.map(r=>[r.id,r.medal,r.event,r.noc]),pair.map(r=>[r.id,r.medal,r.event,r.noc]));
assert.equal(applyVerifiedIdentityMerges(rows,reg,map).held.length,0);
for(const corrupt of [r=>r[1].age='40',r=>r[1].name='Other Name',r=>r[1].sex='M',r=>r[1].noc='NOR',r=>r[1].canonicalAthleteId='50']){
 rows=clone(pair);corrupt(rows);assert.equal(applyVerifiedIdentityMerges(rows,reg).held.length,1);assert.equal(rows[0].canonicalAthleteId,undefined);
}
const coll=clone(pair);coll[1].year='2010';coll[1].age='20';const collReg=clone(reg);collReg.merges[0].members[1].scopes[0][0]='2010';assert.equal(applyVerifiedIdentityMerges(coll,collReg).held[0].reason,'same event across two IDs');
assert.throws(()=>applyVerifiedIdentityMerges(clone(pair),{schema:1,merges:[group,group]}));
const bad=clone(reg);bad.merges[0].sources.pop();assert.throws(()=>applyVerifiedIdentityMerges(clone(pair),bad));
// A known blank country row is safe only when the reviewed same-edition/sport
// country scope is anchored. Its original NOC remains blank after linkage.
const anchored=clone(pair);anchored.push({...anchored[1],event:'Team',noc:''});
const anchoredReg=clone(reg);anchoredReg.merges[0].members[1].scopes.push(['2014','Winter','','Skiing']);
assert.equal(applyVerifiedIdentityMerges(anchored,anchoredReg).held.length,0);
assert.equal(anchored[2].noc,'');
const noAnchor=clone(anchoredReg);noAnchor.merges[0].members[1].scopes.shift();
assert.throws(()=>applyVerifiedIdentityMerges(clone(pair),noAnchor));
// Validate complete event-scope medal replacement and rollback on any conflict.
const {loadVerifiedReallocations,applyVerifiedEventReallocations}=require('./reallocations.cjs');
const eventGroups=loadVerifiedReallocations(),eventGroup=eventGroups[0];
const eventRows=eventGroup.rows.map(p=>({id:p.id,name:p.name,noc:p.noc,year:eventGroup.year,season:eventGroup.season,sport:eventGroup.sport,event:eventGroup.event,medal:p.previousMedal}));
const eventOriginal=clone(eventRows),eventAudit=applyVerifiedEventReallocations(eventRows,eventGroups);
assert.equal(eventAudit.updated,12);assert.deepEqual(eventAudit.unresolved,[]);
for(const r of eventRows)assert.equal(r.medal,eventGroup.rows.find(p=>p.id===r.id).medal);
assert.equal(applyVerifiedEventReallocations(eventRows,eventGroups).already,12);
const corruptEvent=clone(eventOriginal);corruptEvent[0].medal='Gold';const beforeEvent=clone(corruptEvent);
assert.equal(applyVerifiedEventReallocations(corruptEvent,eventGroups).updated,0);assert.deepEqual(corruptEvent,beforeEvent);
const incomplete=clone(eventOriginal);incomplete.pop();assert.equal(applyVerifiedEventReallocations(incomplete,eventGroups).updated,0);
// Tokyo relay country recovery is deliberately restricted to the exact official
// result supplement and one unambiguous previously blank row. It is not a
// general-purpose way to add a country to all historical competition records.
const {applyVerifiedIdentityRepairs,loadVerifiedRepairs}=require('./repairs.cjs');
const {api:repairApi}=require('./prepare.cjs');
const TOKYO='Swimming 4 × 100 metres Freestyle Relay, Men';
const tokyo={id:'12345',name:'Exact Swimmer',year:'2020',season:'Summer',sport:'Swimming',event:TOKYO,noc:'',team:'',medal:''};
const verifiedTokyo={...tokyo,noc:'USA',medal:'Gold',action:'update',country_recovery:true,source:'https://digital.la84.org/digital/collection/p17103coll8/id/87056/',resultFile:'2020-summer-swimming-v1.json'};
const recoveryRows=[clone(tokyo)];
assert.equal(applyVerifiedIdentityRepairs(recoveryRows,[verifiedTokyo],repairApi.applyVerifiedMedals).updated,1);
assert.deepEqual(recoveryRows,[{...tokyo,noc:'USA',team:'USA',medal:'Gold'}]);
assert.equal(applyVerifiedIdentityRepairs(recoveryRows,[verifiedTokyo],repairApi.applyVerifiedMedals).already,1);
for(const [rs,correction] of [
 [[clone(tokyo)],{...verifiedTokyo,source:'https://example.org/unreviewed'}],
 [[clone(tokyo)],{...verifiedTokyo,resultFile:'2020-summer-swimming-v2.json'}],
 [[{...tokyo,event:'Swimming 100 metres Freestyle, Men'}],{...verifiedTokyo,event:'Swimming 100 metres Freestyle, Men'}],
 [[clone(tokyo),{...tokyo,id:'67890'}],verifiedTokyo],
 [[clone(tokyo),clone(tokyo)],verifiedTokyo],
 [[clone(tokyo),{...tokyo,event:'Other',noc:'GBR'}],verifiedTokyo],
 [[{...tokyo,medal:'Silver'}],verifiedTokyo],
 [[clone(tokyo)],{...verifiedTokyo,action:'add'}],
 [[clone(tokyo)],{...verifiedTokyo,country_recovery:false}]
]){
 const before=clone(rs);const audit=applyVerifiedIdentityRepairs(rs,[correction],repairApi.applyVerifiedMedals);
 assert.equal(audit.updated,0);assert.equal(audit.added,0);assert.equal(audit.unresolved.length,1);assert.deepEqual(rs,before);
}
const atomicRows=[clone(tokyo),{...tokyo,id:'23456',name:'Another Swimmer'}],atomicBefore=clone(atomicRows);
const badPatch={...verifiedTokyo,id:'23456',name:'Another Swimmer',source:'https://example.org/unreviewed'};
assert.equal(applyVerifiedIdentityRepairs(atomicRows,[verifiedTokyo,badPatch],repairApi.applyVerifiedMedals).updated,0);
assert.deepEqual(atomicRows,atomicBefore);
// Track recovery is equally narrow: exact source, filename and team event only.
const trackRow={...tokyo,sport:'Cycling',event:'Cycling Track Madison, Men'};
const trackCorrection={...verifiedTokyo,sport:trackRow.sport,event:trackRow.event,source:'https://downloads.ctfassets.net/761l7gh5x5an/367zzq3cwgHovtbjnPkMrK/3165702398682b1b78751c8c3dc1b6d1/OG2020_CTR_ResultsBook.pdf',resultFile:'2020-summer-cycling-v1.json'};
const trackRows=[clone(trackRow)];assert.equal(applyVerifiedIdentityRepairs(trackRows,[trackCorrection],repairApi.applyVerifiedMedals).updated,1);
assert.equal(applyVerifiedIdentityRepairs(trackRows,[trackCorrection],repairApi.applyVerifiedMedals).already,1);
for(const [r,c] of [[trackRow,{...trackCorrection,source:verifiedTokyo.source}],[trackRow,{...trackCorrection,resultFile:verifiedTokyo.resultFile}],[{...trackRow,event:'Cycling Track Sprint, Men'},{...trackCorrection,event:'Cycling Track Sprint, Men'}]]){
 const rs=[clone(r)],before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);
}
// Rowing country recovery requires a verified team event in the named report.
const rowingRow={...tokyo,sport:'Rowing',event:'Rowing Coxless Pairs, Men'};
const rowingCorrection={...verifiedTokyo,sport:rowingRow.sport,event:rowingRow.event,source:'https://digital.la84.org/digital/api/collection/p17103coll8/id/93414/download',resultFile:'2020-summer-rowing-v1.json'};
const rowingRows=[clone(rowingRow)];assert.equal(applyVerifiedIdentityRepairs(rowingRows,[rowingCorrection],repairApi.applyVerifiedMedals).updated,1);
assert.equal(applyVerifiedIdentityRepairs(rowingRows,[rowingCorrection],repairApi.applyVerifiedMedals).already,1);
for(const [r,c] of [[rowingRow,{...rowingCorrection,source:verifiedTokyo.source}],[rowingRow,{...rowingCorrection,resultFile:verifiedTokyo.resultFile}],[{...rowingRow,event:'Rowing Single Sculls, Men'},{...rowingCorrection,event:'Rowing Single Sculls, Men'}]]){
 const rs=[clone(r)],before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);
}
// Athletics recovery authorizes the updated World Athletics source for the reallocated men's 4x100 only.
const athleticsRow={...tokyo,sport:'Athletics',event:'Athletics 4 × 100 metres Relay, Men'};
const athleticsCorrection={...verifiedTokyo,sport:athleticsRow.sport,event:athleticsRow.event,source:'https://worldathletics.org/competition/calendar-results/results/7132391?eventId=204593&gender=M',resultFile:'2020-summer-athletics-v1.json'};
const athleticsRows=[clone(athleticsRow)];assert.equal(applyVerifiedIdentityRepairs(athleticsRows,[athleticsCorrection],repairApi.applyVerifiedMedals).updated,1);
assert.equal(applyVerifiedIdentityRepairs(athleticsRows,[athleticsCorrection],repairApi.applyVerifiedMedals).already,1);
for(const [r,c] of [[athleticsRow,{...athleticsCorrection,source:'https://digital.la84.org/digital/api/collection/p17103coll8/id/88278/download'}],[athleticsRow,{...athleticsCorrection,resultFile:verifiedTokyo.resultFile}],[{...athleticsRow,event:'Athletics 100 metres, Men'},{...athleticsCorrection,event:'Athletics 100 metres, Men'}]]){
 const rs=[clone(r)],before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);
}
// Equestrian historical recovery authorizes the exact official report and only team events.
const equestrianRow={...tokyo,sport:'Equestrianism',event:'Equestrian Jumping Team, Open'};
const equestrianCorrection={...verifiedTokyo,sport:equestrianRow.sport,event:equestrianRow.event,source:'https://digital.la84.org/digital/api/collection/p17103coll8/id/89698/download',resultFile:'2020-summer-equestrianism-v1.json'};
const equestrianRows=[clone(equestrianRow)];assert.equal(applyVerifiedIdentityRepairs(equestrianRows,[equestrianCorrection],repairApi.applyVerifiedMedals).updated,1);
assert.equal(applyVerifiedIdentityRepairs(equestrianRows,[equestrianCorrection],repairApi.applyVerifiedMedals).already,1);
for(const [r,c] of [[equestrianRow,{...equestrianCorrection,source:verifiedTokyo.source}],[equestrianRow,{...equestrianCorrection,resultFile:verifiedTokyo.resultFile}],[{...equestrianRow,event:'Equestrian Jumping Individual, Open'},{...equestrianCorrection,event:'Equestrian Jumping Individual, Open'}]]){
 const rs=[clone(r)],before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);
}
 {const c={...verifiedTokyo,...{"sport": "Fencing", "event": "Fencing Épée, Team, Men", "resultFile": "2020-summer-fencing-v1.json", "source": "https://digital.la84.org/digital/api/collection/p17103coll8/id/91396/download"}};const r={...tokyo,sport:c.sport,event:c.event};let rs=[clone(r)];assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,1);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).already,1);for(const wrong of [{...c,source:verifiedTokyo.source},{...c,resultFile:verifiedTokyo.resultFile},{...c,event:"Unverified event"}]){rs=[{...clone(r),event:wrong.event}];let before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[wrong],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);}}
 {const c={...verifiedTokyo,...{"sport": "Sailing", "event": "Sailing Two-Person Dinghy (470), Men", "resultFile": "2020-summer-sailing-v1.json", "source": "https://digital.la84.org/digital/api/collection/p17103coll8/id/95051/download"}};const r={...tokyo,sport:c.sport,event:c.event};let rs=[clone(r)];assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,1);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).already,1);for(const wrong of [{...c,source:verifiedTokyo.source},{...c,resultFile:verifiedTokyo.resultFile},{...c,event:"Unverified event"}]){rs=[{...clone(r),event:wrong.event}];let before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[wrong],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);}}
 {const c={...verifiedTokyo,...{"sport": "Synchronized Swimming", "event": "Artistic Swimming Duet, Women", "resultFile": "2020-summer-synchronized-swimming-v1.json", "source": "https://digital.la84.org/digital/api/collection/p17103coll8/id/87090/download"}};const r={...tokyo,sport:c.sport,event:c.event};let rs=[clone(r)];assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,1);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).already,1);for(const wrong of [{...c,source:verifiedTokyo.source},{...c,resultFile:verifiedTokyo.resultFile},{...c,event:"Unverified event"}]){rs=[{...clone(r),event:wrong.event}];let before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[wrong],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);}}
 {const c={...verifiedTokyo,...{"sport": "Diving", "event": "Diving Synchronized Platform, Women", "resultFile": "2020-summer-diving-v1.json", "source": "https://digital.la84.org/digital/api/collection/p17103coll8/id/89799/download"}};const r={...tokyo,sport:c.sport,event:c.event};let rs=[clone(r)];assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,1);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).already,1);for(const wrong of [{...c,source:verifiedTokyo.source},{...c,resultFile:verifiedTokyo.resultFile},{...c,event:"Unverified event"}]){rs=[{...clone(r),event:wrong.event}];let before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[wrong],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);}}
 {const c={...verifiedTokyo,...{"sport": "Badminton", "event": "Badminton Doubles, Men", "resultFile": "2020-summer-badminton-v1.json", "source": "https://digital.la84.org/digital/api/collection/p17103coll8/id/88660/download"}};const r={...tokyo,sport:c.sport,event:c.event};let rs=[clone(r)];assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,1);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).already,1);for(const wrong of [{...c,source:verifiedTokyo.source},{...c,resultFile:verifiedTokyo.resultFile},{...c,event:"Unverified event"}]){rs=[{...clone(r),event:wrong.event}];let before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[wrong],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);}}
 {const c={...verifiedTokyo,...{"sport": "Tennis", "event": "Tennis Doubles, Men", "resultFile": "2020-summer-tennis-v1.json", "source": "https://digital.la84.org/digital/api/collection/p17103coll8/id/96712/download"}};const r={...tokyo,sport:c.sport,event:c.event};let rs=[clone(r)];assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).updated,1);assert.equal(applyVerifiedIdentityRepairs(rs,[c],repairApi.applyVerifiedMedals).already,1);for(const wrong of [{...c,source:verifiedTokyo.source},{...c,resultFile:verifiedTokyo.resultFile},{...c,event:"Unverified event"}]){rs=[{...clone(r),event:wrong.event}];let before=clone(rs);assert.equal(applyVerifiedIdentityRepairs(rs,[wrong],repairApi.applyVerifiedMedals).updated,0);assert.deepEqual(rs,before);}}
if(process.argv[2]){
 const {prepare,api}=require('./prepare.cjs'),rows=prepare(process.argv[2],process.argv[3]),reg=JSON.parse(fs.readFileSync('identity-agent/verified-merges.json','utf8'));
 const relayPatches=loadVerifiedRepairs().filter(c=>c.year==='2020'&&c.season==='Summer'&&c.sport==='Swimming'&&c.source==='https://digital.la84.org/digital/collection/p17103coll8/id/87056/');
 assert.equal(relayPatches.length,124);for(const c of relayPatches)assert.equal(rows.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal).length,1);
 const trackPatches=loadVerifiedRepairs().filter(c=>c.year==='2020'&&c.sport==='Cycling'&&c.resultFile==='2020-summer-cycling-v1.json'&&c.source.includes('OG2020_CTR_ResultsBook.pdf'));assert.equal(trackPatches.length,54);for(const c of trackPatches)assert.equal(rows.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal).length,1);
 const rowingPatches=loadVerifiedRepairs().filter(c=>c.year==='2020'&&c.sport==='Rowing'&&c.resultFile==='2020-summer-rowing-v1.json'&&c.source.includes('id/93414/download'));assert.equal(rowingPatches.length,138);for(const c of rowingPatches)assert.equal(rows.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal).length,1);
 const athleticsPatches=loadVerifiedRepairs().filter(c=>c.year==='2020'&&c.sport==='Athletics'&&c.resultFile==='2020-summer-athletics-v1.json'&&(c.source.includes('id/88278/download')||c.source.includes('eventId=204593')));assert.equal(athleticsPatches.length,53);for(const c of athleticsPatches)assert.equal(rows.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal).length,1);
 const batch31Patches=loadVerifiedRepairs().filter(c=>c.source.includes('id/89698/download')||c.source.includes('Overall-Equestrian-Sports-Results-book-OG2024_EQU_B99')||c.source==='https://iaafmedia.s3.amazonaws.com/misc/olympics/OG2024_ATHLETICS.pdf');assert.equal(batch31Patches.length,62);for(const c of batch31Patches)assert.equal(rows.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal).length,1);
 const batch32=loadVerifiedRepairs().filter(c=>c.year==='2020'&&['id/91396/download','id/95051/download','id/87090/download'].some(x=>c.source.includes(x)));assert.equal(batch32.length,95);for(const c of batch32)assert.equal(rows.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal).length,1);
 assert.equal(rows.filter(r=>r.id==='81455'&&r.year==='2020'&&r.medal).length,0);
 const batch33=loadVerifiedRepairs().filter(c=>['id/86516/download','id/95168/download','id/89799/download','id/88660/download','id/96712/download','sok.se/arkiv-for-artiklar/2024-08-08-os-brons-i-470-mixed.html','teamgb.com/athlete/tom-daley'].some(x=>c.source.includes(x)));assert.equal(batch33.length,89);for(const c of batch33)assert.equal(rows.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal).length,1);
 const emma=rows.filter(r=>r.id==='77716');assert.equal(api.summarizePerson({id:'id:77716',records:emma},emma).total,14);
 const sochi=rows.filter(r=>r.year==='2014'&&r.event===eventGroup.event&&['RUS','NOR','CZE'].includes(r.noc));
 assert.equal(sochi.length,12);for(const r of sochi)assert.equal(r.medal,{NOR:'Silver',CZE:'Bronze',RUS:''}[r.noc]);
 const baseline=rows.map(r=>[r.id,r.year,r.event,r.medal,r.noc]);
 const audit=applyVerifiedIdentityMerges(rows,reg,api.verifiedProfileIds);assert.deepEqual(audit.held,[]);assert.equal(audit.applied.length,reg.merges.length);
 assert.deepEqual(rows.map(r=>[r.id,r.year,r.event,r.medal,r.noc]),baseline);
 for(const [id,total] of [['11943',15],['135978',8],['137056',7],['136118',5],['140250',6],['139506',3],['150889',2],['34551',11],['139632',5],['152502',4],['152506',4],['152510',4],['152511',4],['137332',3],['135951',5],['140522',4],['136907',4],['139538',3],['135741',3],['135976',3],['136705',3],['136732',3],['137755',3],['139661',3],['142712',3],['142796',3],['150086',3],['151558',3],['151742',3],['152501',3],['152504',3],['152508',3],['152509',3],['152512',3],['143020',4],['152556',3],['151927',2],['149269',3],['136050',3],['142784',2],['152553',2],['143164',2],['152244',2],['150099',2],['140890',2],['136643',2],['141936',2],['137047',2],['136106',2],['136804',2],['137190',2],['137270',2],['137447',2],['152406',2],['136037',3],['136592',3],['138734',2],['138799',2],['138903',2],['140931',2],['141026',2],['141534',2],['142668',2],['142736',2],['149903',2],['150143',2],['150236',2],['151434',2],['151546',2],['151547',2],['151609',2],['151719',2],['151721',2],['151880',2],['151881',2],['151885',2],['151888',2],['151922',2],['152086',2],['152242',2],['152397',2],['152400',2],['152401',2],['152405',2],['152513',2],['152530',2],['152555',2],['152557',2],['152559',2],['152791',1],['151975',1],['139493',1],['142912',1],['136184',1],['139749',1],['136755',1],['152139',1],['152787',1],['137245',1],['139406',1],['142654',1],['151444',1],['150146',1],['152667',1],['141489',1],['138584',1],['136762',1],['135739',1],['138725',1],['139752',1],['152528',1],['152295',1],['135632',1],['135963',1],['136165',1],['136198',1],['136237',1],['136831',1],['137013',1],['137192',1],['137269',1],['137284',1],['137430',1],['137441',1],['138692',1],['138748',1],['139471',1],['139642',1],['139650',1],['140410',1],['141047',1],['141101',1],['141435',1],['141563',1],['141555',1],['141649',1],['142190',1],['142217',1],['142376',1],['142543',1],['142684',1],['142706',1],['142905',1],['150221',1],['151430',1],['151439',1],['151440',1],['151442',1],['151445',1],['151611',1],['151784',1],['152146',1],['152271',1],['152272',1],['152290',1],['152536',1],['152673',1],['152927',1],['153168',1],['153184',1],['135983',1],['152561',1],['138840',6],['153395',4],['143317',3],['152100',2],['139532',1],['139432',1],['142876',1],['151713',3],['141763',2],['153706',2],['141742',2],['135742',3],['152533',1],['152404',2],['141759',1],['142487',1],['142517',1],['142002',2],['142132',2],['153703',2],['154647',2],['136524',1],['137324',1],['137331',1],['137386',1],['137757',1],['140169',1],['140489',1],['140774',1],['155068',2],['146941',1],['150285',1],['152408',1],['136390',1],['136454',1],['146391',1],['148357',1],['137413',3],['153588',1],['137966',1],['152923',1],['136036',7],['136054',8],['139692',1],['155019',1],['155521',2],['151414',6],['137749',6],['151408',5],['140286',6],['137183',6],['137773',6],['141775',6],['136463',5],['136596',5],['137006',5],['136045',6],['137342',5],['137464',5],['142710',5],['150067',5],['136520',4],['136516',4],['136969',4],['139457',4],['140209',4],['140296',4],['140411',4],['141692',4],['141982',4],['136733',4],['136910',6],['136917',1],['135750',4],['150077',4],['139736',4],['146938',4],['142054',4],['153817',5],['150363',3],['139382',1],['150091',4],['150056',4],['150873',2],['150877',2],['150880',2],['150881',2],['143602',3],['143594',1],['23930',3],['136787',3],['140375',14],['140378',10],['139873',10],['139982',8],['140494',7],['140289',8],['140292',7],['140491',5],['140146',6],['140071',6],['143059',9],['143137',6],['148529',3],['143076',2],['143083',5],['143128',3],['144382',4],['156126',4],['156127',4],['156168',3],['156265',2],['156169',2],['156179',3],['156106',1],['156108',2],['156212',1],['142616',1],['139272',2],['139270',2],['139271',2],['139269',1],['138115',1],['139583',2],['148616',1],['156303',2],['142624',2],['137562',14],['137861',6],['137567',4],['137926',4],['137929',2],['137928',1],['137959',3],['137573',3],['137563',6],['137925',3],['150431',7],['150428',3],['137916',2],['156625',2],['150432',3],['150430',3],['150433',2],['137097',5]]){
  const rr=rows.filter(r=>r.canonicalAthleteId===id);const s=api.summarizePerson({id:'id:'+id,records:rr},rr);assert.equal(s.total,total,id);
 }
 console.log('Verified groups applied safely:',audit.applied.length);
}
console.log('IDENTITY MERGE TESTS PASS');
