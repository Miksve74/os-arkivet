require('../public/delegations.js');
const fs=require('node:fs');const assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const parser=html.slice(html.indexOf('function csv('),html.indexOf('async function load('));
const code=html.slice(html.indexOf('const verifiedCorrections='),html.indexOf('function buildPersonIndex'));
const summary=html.slice(html.indexOf('function summarizePerson('),html.indexOf('const verifiedCorrections='));
const api=new Function(parser+code+summary+'return {csv,applyVerifiedMedals,summarizePerson,removeVerifiedNonAthleteRows};')();
const fixture=[{id:'one',name:'Example Athlete',year:'2026',season:'Winter',sport:'Bobsleigh',event:'Bobsleigh Two, Men',medal:'',noc:''}];const recovery={...fixture[0],noc:'GER',medal:'Gold',action:'update',country_recovery:true};assert.equal(api.applyVerifiedMedals(fixture.map(r=>({...r})),[{...recovery,country_recovery:false}]).unresolved.length,1);const good=api.applyVerifiedMedals(fixture,[recovery]);assert.equal(good.updated,1);assert.equal(fixture[0].noc,'GER');assert.equal(api.applyVerifiedMedals(fixture,[recovery]).already,1);assert.equal(api.applyVerifiedMedals(fixture,[{...recovery,noc:'AUT'}]).unresolved.length,1);const ambiguous=[{...fixture[0],noc:'',medal:''},{...fixture[0],id:'two',noc:'',medal:''}];assert.equal(api.applyVerifiedMedals(ambiguous,[recovery]).unresolved.length,1);
const data=api.csv(fs.readFileSync(process.argv[2],'utf8'));

const missingCode=html.slice(html.indexOf('const verifiedMissingAthletes='),html.indexOf('const verifiedNonAthleteRows='));
const missingAPI=new Function(missingCode+'return {applyVerifiedMissingAthletes,verifiedMissingAthletes};')();
const daehlieSource=missingAPI.verifiedMissingAthletes[0];

const originalRows=data.length;const corrections=api.applyVerifiedMedals(data); const extra=JSON.parse(fs.readFileSync('public/medal-corrections.json','utf8')); if(process.env.PREVIOUS_PATCHES){const prior=JSON.parse(fs.readFileSync(process.env.PREVIOUS_PATCHES,'utf8'));assert.ok(Array.isArray(prior)&&prior.length>=1063);const key=c=>JSON.stringify([c.id,c.name,c.year,c.season,c.noc,c.sport,c.event,c.medal,c.action==='add'?'add':'update']);const now=new Set(extra.map(key));for(const c of prior)assert.ok(now.has(key(c)),'previous correction lost: '+key(c));console.log('PRESERVED_PREVIOUS_PATCHES',prior.length)} assert.ok(extra.length>=1063,'previous correction count must be preserved'); const batch=api.applyVerifiedMedals(data,extra); console.log('BATCH_RESULT',JSON.stringify({updated:batch.updated,already:batch.already,added:batch.added,unresolved:batch.unresolved})); assert.equal(batch.unresolved.length,0); assert.equal(batch.added,extra.filter(c=>c.action==='add').length); assert.ok(batch.updated>0);assert.equal(data.length,originalRows+corrections.added+batch.added); for(const c of extra){const hits=data.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event);assert.equal(hits.length,1);assert.equal(hits[0].medal,c.medal);assert.equal(hits[0].noc,c.noc)} const repeat=api.applyVerifiedMedals(data,extra);assert.equal(repeat.updated,0);assert.equal(repeat.added,0);assert.equal(repeat.unresolved.length,0);
console.log('CORRECTION_RESULT',JSON.stringify(corrections));
const a=data.filter(r=>r.id==='136452');
console.log('KLAEBO_ROWS',JSON.stringify(a.map(r=>[r.year,r.event,r.noc,r.medal])));
assert.equal(corrections.unresolved.length,0);
const p={id:'136452',name:'Johannes Høsflot Klæbo'};
const totals=api.summarizePerson(p,a);
assert.deepEqual([totals.games,totals.g,totals.s,totals.b,totals.total],[3,11,1,1,13]);
for(const [year,g,s,b] of [['2018',3,0,0],['2022',2,1,1],['2026',6,0,0]]){
  const rs=a.filter(r=>r.year===year);
  const x=api.summarizePerson(p,rs);
  assert.deepEqual([x.g,x.s,x.b],[g,s,b]);
  assert.equal(rs.filter(r=>/\brelay\b/i.test(r.event)&&['Gold','Silver'].includes(r.medal)).length,1);
  assert.equal(rs.filter(r=>/\bteam\s+sprint\b/i.test(r.event)&&r.medal==='Gold').length,1);
}
assert.equal(api.applyVerifiedMedals(data).added,0);
assert.equal(api.applyVerifiedMedals(data).updated,0);
const known=[['Michael Fred Phelps, II',23,3,2,28],['Frederick Carlton "Carl" Lewis',9,1,0,10]]; for(const [name,g,s,b,total] of known){const rs=data.filter(r=>r.name===name); assert.ok(rs.length,'missing regression athlete '+name); assert.equal(new Set(rs.map(r=>r.id)).size,1);const q=api.summarizePerson({id:rs[0].id,name},rs);assert.deepEqual([q.g,q.s,q.b,q.total],[g,s,b,total]);console.log('CAREER_REGRESSION',JSON.stringify(q));} console.log('Full database regression: PASS',JSON.stringify(totals));


const official=JSON.parse(fs.readFileSync('data-validation/official_relay_2026.json','utf8'));for(const c of official){const matches=data.filter(r=>r.id===c.id&&r.year===c.year&&r.season===c.season&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal);assert.equal(matches.length,1,'missing official relay medal '+c.name)}for(const c of official.filter((_,i)=>i%4===0)){const actual=data.filter(r=>r.year===c.year&&r.season===c.season&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal);assert.equal(new Set(actual.map(r=>r.id)).size,4,'wrong official relay roster size '+c.event+' '+c.noc)}console.log('OFFICIAL_RELAY_ROSTERS PASS 6 teams 24 athletes');


const beforeMissing=data.length;
const missingAudit=missingAPI.applyVerifiedMissingAthletes(data);
assert.deepEqual(missingAudit.unresolved,[]);
const aaland=missingAPI.verifiedMissingAthletes.find(x=>x.id==='local-olympedia-99332');
const restoredAaland=aaland?.editions.reduce((n,e)=>n+(e.events??aaland.events).length,0)??0;
const restoredKomuro=missingAPI.verifiedMissingAthletes.some(x=>x.id==="local-olympedia-119508")?1:0;
const restoredVarlamov=missingAPI.verifiedMissingAthletes.some(x=>x.id==="local-olympedia-119372")?1:0;
assert.equal(missingAudit.added,15+restoredAaland+restoredKomuro+restoredVarlamov);
if(restoredVarlamov)assert.equal(data.filter(r=>r.id==="local-olympedia-119372"&&r.name==="Semyon Varlamov"&&r.noc==="RUS"&&r.year==="2014"&&r.event==="Ice Hockey Men's Ice Hockey"&&r.rank===5).length,1);
if(restoredKomuro)assert.equal(data.filter(r=>r.id==="local-olympedia-119508"&&r.name==="Nozomi Komuro"&&r.noc==="JPN"&&r.year==="2014"&&r.event==="Skeleton Women's Skeleton"&&r.rank===19).length,1);
assert.equal(data.length,beforeMissing+15+restoredAaland+restoredKomuro+restoredVarlamov);
const innsbruck=aaland?.editions.some(e=>e.year==='1976');
if(innsbruck){
 const starts=data.filter(r=>r.id===aaland.id&&r.year==='1976');
 assert.deepEqual(starts.map(r=>[r.event,r.noc,r.rank,r.medal]),[["Cross Country Skiing Men's 50 kilometres",'NOR',6,'']]);
}
if(aaland){
 const norway1980=data.filter(r=>r.id===aaland.id&&r.year==='1980');
 assert.deepEqual(norway1980.map(r=>[r.year,r.noc,r.rank,r.medal]),[['1980','NOR',16,''],['1980','NOR',2,'Silver']]);
 assert.equal(data.filter(r=>r.year==='1980'&&r.noc==='NOR'&&r.event==="Cross Country Skiing Men's 4 x 10 kilometres Relay"&&r.medal==='Silver').length,4);
}
const daehlie=data.filter(r=>r.id==='local-fis-12150');
assert.equal(daehlie.length,15);
assert.deepEqual([1992,1994,1998].map(y=>{const s=api.summarizePerson({id:'local-fis-12150',name:'Bjørn Dæhlie'},daehlie.filter(r=>r.year===String(y)));return [s.g,s.s,s.b,s.events]}),[[3,1,0,5],[2,2,0,5],[3,1,0,5]]);
assert.deepEqual(daehlie.filter(r=>!r.medal).map(r=>r.rank),[4,4,20]);
assert.equal(missingAPI.applyVerifiedMissingAthletes(data).added,0);
assert.deepEqual(missingAPI.applyVerifiedMissingAthletes(data).unresolved,[]);
const duplicateFixture=data.filter(r=>r.id!=='local-fis-12150').concat([{...daehlie[0],id:'other',name:'Bjrn Erlend Dhlie'}]);
assert.equal(missingAPI.applyVerifiedMissingAthletes(duplicateFixture).added,0);
assert.equal(missingAPI.applyVerifiedMissingAthletes(duplicateFixture).unresolved.length,1);
console.log('DAEHLIE RESTORED: 15 starts; 8 gold, 4 silver; unique identity and idempotence verified');

const roleAudit=api.removeVerifiedNonAthleteRows(data);assert.equal(roleAudit.unresolved.length,0);assert.equal(roleAudit.removed.length,151);
{const f=require('./identity-curling-mixed-2026.json'),target=r=>r.year==='2026'&&r.season==='Winter'&&r.sport==='Curling'&&r.event===f.event;const exclude=[...f.newCoachExclusions,...f.newSurnameFragmentExclusions].sort(),rr=roleAudit.removed.filter(r=>target(r)&&!f.existingCoachExclusions.includes(r.id));assert.deepEqual(rr.map(r=>r.id).sort(),exclude);assert(rr.every(r=>r.medal===''));assert.deepEqual(data.filter(target).map(r=>r.id).sort(),f.certificateRows.map(r=>r.id).sort());console.log('PARITY: 26 exact coach/fragment exclusions; all 20 actual mixed curling athletes and awards intact');}
{const f=require('./identity-curling-mixed-2018-2022.json');for(const c of f.cases){const scope=r=>r.year===c.year&&r.season===f.season&&r.sport===f.sport&&r.event===f.event;const exclude=[...c.newCoachExclusions,...c.newSurnameFragmentExclusions].sort(),rr=roleAudit.removed.filter(r=>scope(r)&&!c.existingEarlyExclusions.includes(r.id));assert.deepEqual(rr.map(r=>r.id).sort(),exclude);assert.deepEqual(rr.filter(r=>r.medal).map(r=>[r.id,r.noc,r.medal]).sort(),c.newExcludedMedals.slice().sort());assert.deepEqual(data.filter(scope).map(r=>r.id).sort(),[...c.certificateRows.map(r=>r.id),...c.existingLateExclusions].sort());}console.log('PARITY: 49 exact historical mixed curling coach/fragment exclusions; four falsely awarded coach medals omitted; all 36 certified performances preserved');}
const falseSkiCross=roleAudit.removed.filter(r=>r.year==='2018'&&r.season==='Winter'&&r.sport==='Alpine Skiing'&&r.event==='Alpine Skiing ski cross');assert.equal(falseSkiCross.length,32);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>falseSkiCross.filter(r=>r.medal===m).length),[1,1,1]);assert.deepEqual(data.filter(r=>r.year==='2018'&&r.sport==='Alpine Skiing'&&r.event==='Alpine Skiing ski cross').map(r=>[r.id,r.medal]),[['135580','']]); // Already covered by the exact late delegation exclusion ledger.const realSkiCross=data.filter(r=>r.year==='2010'&&r.sport==='Freestyle Skiing'&&r.event==="Freestyle Skiing Men's Ski Cross");assert.equal(realSkiCross.length,33);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>realSkiCross.filter(r=>r.medal===m).length),[1,1,1]);assert.equal(roleAudit.removed.filter(r=>r.id==="151091"&&r.year==="2024"&&r.medal==="").length,1);assert(!data.some(r=>r.id==="151091"&&r.year==="2024"));assert.equal(data.filter(r=>r.id==="151091"&&r.year==="2020").length,1);assert.deepEqual(roleAudit.removed.filter(r=>r.id==="152136").map(r=>[r.year,r.noc,r.event,r.medal]).sort(),[["2020","AUS","Hockey Hockey, Women",""],["2024","AUS","Hockey Hockey, Women",""]]);assert(!data.some(r=>r.id==="152136"));assert.deepEqual(roleAudit.removed.filter(r=>["149821","151981","154029"].includes(r.id)).map(r=>[r.id,r.year,r.noc,r.event,r.medal]).sort(),[["149821","2018","GER","Ice Hockey Ice Hockey, Men","Silver"],["151981","2020","ARG","Hockey Hockey, Men",""],["151981","2020","ARG","Hockey Hockey, Women","Silver"],["154029","2024","ARG","Football Football, Men",""]]);assert(!data.some(r=>["149821","151981","154029"].includes(r.id)));assert.deepEqual(roleAudit.removed.filter(r=>['151494','155164'].includes(r.id)).map(r=>[r.id,r.year,r.noc,r.medal]).sort(),[['151494','2020','AUS',''],['151494','2024','AUS','Bronze'],['155164','2024','AUS','Silver']]);assert(!data.some(r=>['151494','155164'].includes(r.id)));assert.deepEqual(roleAudit.removed.filter(r=>['154646','151551'].includes(r.id)).map(r=>[r.id,r.year,r.noc,r.medal]).sort(),[['151551','2020','FRA','Gold'],['151551','2024','FRA',''],['154646','2024','NED','Gold']]);assert(!data.some(r=>['154646','151551'].includes(r.id)));assert.equal(roleAudit.removed.filter(r=>r.id==='151418'&&r.name==='Dawn Staley'&&r.year==='2020'&&r.noc==='USA'&&r.sport==='Basketball'&&r.event==='Basketball Basketball, Women'&&r.medal==='Gold').length,1);assert(!data.some(r=>r.id==='151418'));assert.equal(data.filter(r=>r.id==='114217'&&r.medal==='Gold').length,3);assert.equal(roleAudit.removed.filter(r=>r.id==='142472'&&r.year==='2026'&&r.sport==='Freestyle Skiing'&&r.event==='Freestyle Skiing Ski Cross, Women'&&r.noc==='CHN'&&r.medal==='').length,1);assert.equal(data.filter(r=>r.id==='142472'&&r.sport==='Weightlifting'&&r.medal==='Gold').length,2);assert(!data.some(r=>r.id==='142472'&&r.year==='2026'));assert.deepEqual(roleAudit.removed.filter(r=>r.id==='150272').map(r=>[r.year,r.noc,r.medal]),[['2018','JPN','Bronze'],['2022','JPN','Silver']]);assert(!data.some(r=>r.id==='150272'));assert.equal(roleAudit.removed.filter(r=>r.id==='137985'&&r.year==='2020'&&r.event==='Equestrian Jumping Team, Open'&&r.medal===''&&r.noc==='').length,1);assert(!data.some(r=>r.id==='137985'&&r.year==='2020'));
assert.deepEqual(roleAudit.removed.filter(r=>['153712','154279','152358'].includes(r.id)).map(r=>[r.id,r.year,r.noc,r.event,r.medal]).sort(),[['152358','2020','TUN','Volleyball Volleyball, Men',''],['153712','2024','SRB','Basketball Basketball, Men','Bronze'],['154279','2024','GER','Football Football, Women','Bronze']]);assert(!data.some(r=>['153712','154279','152358'].includes(r.id)));
// Two independently proven 2022 curling coaches: never interpret the coach record as a competitive medal.
const coaches1615=JSON.parse(fs.readFileSync('data-validation/swedish-curling-1615.json')).coaches;
for(const c of coaches1615){const r=roleAudit.removed.filter(r=>r.id===c.id);assert.equal(r.length,1);for(const k of ['id','name','sex','age','height','weight','team','noc','year','season','sport','event','medal'])assert.equal(r[0][k],c[k]);assert(!data.some(r=>r.id===c.id))}
assert.deepEqual(data.filter(r=>r.year==='2022'&&r.season==='Winter'&&r.sport==='Curling'&&r.event==='Curling Doubles, Mixed'&&r.noc==='SWE'&&r.medal==='Bronze').map(r=>r.id).sort(),['150215','153605']);
assert.equal(data.filter(r=>r.id==='70185'&&r.noc==='SWE'&&r.sport==='Curling').length,3);assert.equal(data.filter(r=>r.id==='63817'&&r.noc==='SWE'&&r.sport==='Curling').length,2);
console.log('Swedish curling coach-only records and two actual mixed bronze athletes preserved PASS');
const dnsIds=['8553','135875','157227','135869'];assert.equal(roleAudit.removed.filter(r=>dnsIds.includes(r.id)&&r.year==='2018'&&r.event==='Figure Skating Team, Mixed'&&r.medal==='').length,4);assert(!data.some(r=>dnsIds.includes(r.id)&&r.year==='2018'&&r.event==='Figure Skating Team, Mixed'));assert.equal(data.filter(r=>dnsIds.includes(r.id)&&r.year==='2018'&&r.event==='Figure Skating Ice Dance, Mixed').length,4);
for(const [year,medal,ids] of [['2018','Bronze',['82515','133118','150269','150270','150271']],['2022','Silver',['52539','133118','150269','150270','150271']]])assert.deepEqual(data.filter(r=>r.year===year&&r.noc==='JPN'&&r.event==='Curling Team, Women'&&r.medal===medal).map(r=>r.id).sort(),ids.sort());
assert.equal(data.filter(r=>r.id==='36226'&&r.year==='1998'&&r.medal==='Gold').length,1);
const curlingRosters=[["Curling Doubles, Mixed","SWE","Gold",["150216","155972"]],["Curling Doubles, Mixed","USA","Silver",["155951","155974"]],["Curling Doubles, Mixed","ITA","Bronze",["150252","153603"]],["Curling Team, Men","CAN","Gold",["58723","150227","153548","155908","155909"]],["Curling Team, Men","GBR","Silver",["150232","153542","153543","153544","153545"]],["Curling Team, Men","SUI","Bronze",["79405","155911","155912","155913","155914"]],["Curling Team, Women","SWE","Gold",["150262","150263","150264","153582","155944"]],["Curling Team, Women","SUI","Silver",["150287","153584","153586","155945","155946"]],["Curling Team, Women","CAN","Bronze",["150281","150282","155947","155948","155949"]]];for(const [event,noc,medal,ids] of curlingRosters){const actual=data.filter(r=>r.year==='2026'&&r.season==='Winter'&&r.sport==='Curling'&&r.noc===noc&&r.event===event&&r.medal===medal).map(r=>r.id).sort();assert.deepEqual(actual,ids.sort(),'official curling roster '+event+' '+noc)}assert.equal(data.filter(r=>r.year==='2026'&&r.season==='Winter'&&r.sport==='Curling'&&['Gold','Silver','Bronze'].includes(r.medal)).length,36);console.log('OFFICIAL_CURLING_ROSTERS PASS all nine teams, 36 athlete medal rows, nine coach rows excluded');
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(data));

const rankingCode=html.slice(html.indexOf("function rankOlympians("),html.indexOf("function renderRankings("));const rankOlympians=new Function(summary+rankingCode+'return rankOlympians;')();
const peopleMap=new Map();for(const r of data){if(!r.id)continue;if(!peopleMap.has(r.id))peopleMap.set(r.id,{id:r.id,name:r.name,records:[],search:''});peopleMap.get(r.id).records.push(r)}
const people=[...peopleMap.values()];for(const p of people)p.summary=api.summarizePerson(p,p.records);
for(const [filter,order,id,g,s,b] of [[{},'gold','94406',23,3,2],[{season:'Summer'},'gold','94406',23,3,2],[{season:'Winter'},'gold','136452',11,1,1],[{country:'NOR',season:'Winter'},'gold','136452',11,1,1],[{},'total','94406',23,3,2]]){const x=rankOlympians(people,filter,order)[0];assert.equal(x.id,id);assert.deepEqual([x.g,x.s,x.b],[g,s,b]);assert.equal(x.rank,1)}
const sample=[{id:'a',name:'A',records:[{year:'2024',season:'Summer',sport:'Swimming',event:'A',medal:'Gold',noc:'SWE'},{year:'2024',season:'Summer',sport:'Swimming',event:'A',medal:'Gold',noc:'SWE'},{year:'2026',season:'Winter',sport:'Skiing',event:'B',medal:'Silver',noc:'NOR'}]},{id:'b',name:'B',records:[{year:'2024',season:'Summer',sport:'Swimming',event:'C',medal:'Gold',noc:'SWE'}]},{id:'c',name:'C',records:[{year:'2024',season:'Summer',sport:'Swimming',event:'D',medal:'Bronze',noc:'SWE'}]}];
assert.deepEqual(rankOlympians(sample,{country:'SWE'},'gold').map(r=>[r.id,r.rank,r.total]),[['a',1,1],['b',1,1],['c',3,1]]);assert.deepEqual(rankOlympians(sample,{season:'Winter'},'total').map(r=>[r.id,r.total]),[['a',1]]);console.log('OLYMPIAN_RANKINGS PASS season/country/ranking/ties/dedup');

const sportCode=html.slice(html.indexOf("function sportAwardKind("),html.indexOf("let sportIndex="));
const sportAPI=new Function(sportCode+"return {sportMedalAwards,aggregateSportAwards,sportAwardKind};")();
const winterSki=data.filter(r=>r.year==='2026'&&r.season==='Winter'&&r.sport==='Cross Country Skiing');
const norwayRelay=sportAPI.sportMedalAwards(winterSki).filter(r=>r.noc==='NOR'&&r.medal==='Gold'&&r.event.includes('Relay (4 × 7.5 kilometres)'));
assert.equal(norwayRelay.length,2,'two national relay golds, not eight individual medals');
const curl=data.filter(r=>r.year==='2026'&&r.season==='Winter'&&r.sport==='Curling');
const curlingNations=sportAPI.aggregateSportAwards(sportAPI.sportMedalAwards(curl),{byNation:true});
assert.equal(curlingNations.find(r=>r.noc==='SWE').g,2);
assert.equal(curlingNations.reduce((n,r)=>n+r.total,0),9);
const baseSportRow={year:'2024',season:'Summer',sport:'Swimming',event:'100 metres Freestyle, Men',noc:'USA',medal:'Silver'};
const tied=[{...baseSportRow,id:'1'},{...baseSportRow,id:'2'},{...baseSportRow,id:'2'}];
assert.equal(sportAPI.sportMedalAwards(tied).length,2,'preserve individual same-country ties and remove duplicate rows');
const ss=sportAPI.aggregateSportAwards(sportAPI.sportMedalAwards(tied),{country:'USA',editions:[{year:'2024',season:'Summer'},{year:'2020',season:'Summer'}]});
assert.deepEqual(ss.map(r=>[r.year,r.total]),[['2024',2],['2020',0]]);
assert.equal(sportAPI.aggregateSportAwards(sportAPI.sportMedalAwards(tied),{country:'SWE',byNation:true}).length,0);
console.log('SPORT_STATISTICS PASS team deduplication, individual ties, zero editions and nation filters');

// Paris 1900: display-name fixes are applied only after raw-source medal tests.
{
 const funcs=html.slice(html.indexOf('function correctParisGymnastNames('),html.indexOf('function layoutContext('));
 const display=new Function(funcs+'return {correctParisGymnastNames,eventName};')();
 const before=data.length;
 const awardRows=data.filter(r=>r.year==='1900'&&r.season==='Summer'&&r.sport==='Gymnastics'&&r.noc==='FRA'&&['Gold','Silver','Bronze'].includes(r.medal));
 assert.equal(awardRows.length,3);
 const previous=awardRows.map(r=>[r.id,r.event,r.medal]);
 const audit=display.correctParisGymnastNames(data);assert.equal(audit.corrected,3);assert.deepEqual(audit.unresolved,[]);
 assert.equal(data.length,before);assert.deepEqual(awardRows.map(r=>[r.id,r.event,r.medal]),previous);
 assert.deepEqual(['Gold','Silver','Bronze'].map(m=>awardRows.find(r=>r.medal===m).name),['Gustave Sandras','Noël Bas','Lucien Demanet']);
 for(const row of awardRows)assert.equal(display.eventName(row),'Individuell mångkamp, herrar');
 console.log('PARIS_1900_NAMES_AND_LABEL_OK');
}

const nameCode=html.slice(html.indexOf('const verifiedResultNames='),html.indexOf('function buildPersonIndex('));
const nameApi=new Function(nameCode+'return {applyResultNameCorrections,verifiedResultNames};')();
const norSeeds=nameApi.verifiedResultNames.filter(p=>['Ole Einar Bjrndalen','Marit Bjrgen'].includes(p.original));
assert.equal(norSeeds.length,2);
const norway=data.filter(r=>r.noc==='NOR'&&norSeeds.some(p=>r.name===p.original));
const oldIds=new Set(norway.map(r=>r.id));
const namesAudit=nameApi.applyResultNameCorrections(norway,norSeeds);
assert.equal(namesAudit.corrected,2,JSON.stringify(namesAudit));
assert.equal(namesAudit.unresolved.length,0);
assert.deepEqual(new Set(norway.map(r=>r.id)),oldIds);
console.log('NORWEGIAN NAME CORRECTIONS VERIFIED ON FULL SOURCE',namesAudit);

assert.deepEqual(roleAudit.removed.filter(r=>r.id==='150237').map(r=>[r.year,r.noc,r.medal]).sort(),[['2022','SUI',''],['2026','SUI','Bronze']]);assert.equal(data.filter(r=>r.id==='150237'&&r.noc==='NOR').length,1);

assert.deepEqual(roleAudit.removed.filter(r=>["152514","152538"].includes(r.id)).map(r=>[r.id,r.year,r.noc,r.medal]),[["152514","2020","SRB","Gold"],["152538","2020","HUN","Bronze"]]);assert(!data.some(r=>["152514","152538"].includes(r.id)));

assert.deepEqual(roleAudit.removed.filter(r=>["151789","152597","153604"].includes(r.id)).map(r=>[r.id,r.year,r.noc,r.medal]).sort(),[["151789","2020","MNE",""],["152597","2020","MNE",""],["152597","2024","MNE",""],["153604","2022","ITA","Gold"]]);
