"use strict";
const fs=require('node:fs'),assert=require('node:assert/strict');
const {applyVerifiedIdentityMerges,injectIdentityRegistry}=require('../identity-agent/merge-core.cjs');
const {loadVerifiedRepairs,applyVerifiedIdentityRepairs}=require('../identity-agent/repairs.cjs');
const {loadVerifiedReallocations,applyVerifiedEventReallocations}=require('../identity-agent/reallocations.cjs');
const registry=JSON.parse(fs.readFileSync('identity-agent/verified-merges.json','utf8')),repairs=loadVerifiedRepairs(),reallocations=loadVerifiedReallocations();
const html=fs.readFileSync('public/index.html','utf8');
function slice(start,end){
 const a=html.indexOf(start),b=html.indexOf(end,a+start.length);
 assert(a>=0&&b>a,`Missing archive source marker: ${start} / ${end}`);
 return html.slice(a,b);
}
const names=slice('const verifiedResultNames=','\nfunction applyResultNameCorrections(');
const rawNames=names.slice('const verifiedResultNames='.length).trim().replace(/;$/,'');
const nameData=JSON.parse(rawNames);
assert(Array.isArray(nameData)&&nameData.length>1000);
const src=[
 slice('function csv(','async function load('),
 slice('function athleteKey(','const verifiedCorrections='),
 slice('const verifiedCorrections=','const verifiedBeijingTeamRows='),
 slice('const verifiedBeijingTeamRows=','const verifiedMissingAthletes='),
 slice('const verifiedMissingAthletes=','const verifiedNonAthleteRows='),
 slice('const verifiedNonAthleteRows=','const verifiedResultNames='),
 slice('const verifiedResultNames=','function buildPersonIndex('),
 slice('function correctParisGymnastNames(','function eventName('),
 slice('const verifiedProfileIds=','const archiveLoadPromise='),
].join('\n');
const api=new Function('const unique=a=>[...new Set(a)];\n'+src+'return {nameSearchForms,personNameForms,nameQueryTerms,csv,athleteKey,summarizePerson,applyVerifiedBeijingTeamRows,applyVerifiedMedals,verifiedCorrections,removeVerifiedNonAthleteRows,correctParisGymnastNames,applyVerifiedMissingAthletes,applyResultNameCorrections,resolveVerifiedNamePatches,linkKallaRecords,linkKenderesiRecords,applyVerifiedIdentitySplits,verifiedProfileIds,applyVerifiedVancouverBiathlonMedals};')();
const records=api.csv(fs.readFileSync(process.argv[2],'utf8'));
assert(records.length>300000);
const corrections=JSON.parse(fs.readFileSync('public/medal-corrections.json','utf8'));
for(const [fn,args] of [
 ['applyVerifiedBeijingTeamRows',[]],['applyVerifiedMedals',[[...api.verifiedCorrections,...corrections]]],
 ['applyVerifiedVancouverBiathlonMedals',[]],['removeVerifiedNonAthleteRows',[]],
]){
 const result=api[fn](records,...args);
 // Name patches can describe names in other source editions; match the browser's behaviour.
 if(fn!=='applyResultNameCorrections')assert.equal(result.unresolved.length,0,`Failed ${fn}`);
}
const reallocationAudit=applyVerifiedEventReallocations(records,reallocations);assert.deepEqual(reallocationAudit.unresolved,[]);
const repairAudit=applyVerifiedIdentityRepairs(records,repairs,api.applyVerifiedMedals);assert.deepEqual(repairAudit.unresolved,[]);
for(const fn of ['correctParisGymnastNames','applyVerifiedMissingAthletes'])assert.deepEqual(api[fn](records).unresolved,[]); // Same correction order as the browser fallback.
const profilesSource=fs.readFileSync('public/top-profiles.mjs','utf8');
const profiles=new Function(profilesSource.replaceAll('export ','')+';return topProfiles;')();
const {frontProfilePatches}=require('./front_profile_patches.cjs');
const effectivePatches=frontProfilePatches(records,nameData,profiles,api.resolveVerifiedNamePatches);
const nameAudit=api.applyResultNameCorrections(records,effectivePatches);
for(const [id,p] of Object.entries(profiles)){
 if((p.frontPage||p.verifiedName===true)&&/^\d+$/.test(id)){
  assert(!nameAudit.unresolved.includes(id),'Unresolved reviewed profile '+id);
  assert(records.some(r=>r.id===id&&r.name===p.curated.title),'Name not applied '+id);
 }
}
api.linkKallaRecords(records);api.linkKenderesiRecords(records);const splitAudit=api.applyVerifiedIdentitySplits(records);assert.deepEqual(splitAudit.unresolved,[]);
const identityAudit=applyVerifiedIdentityMerges(records,registry,api.verifiedProfileIds);
assert.deepEqual(identityAudit.held,[]);
const bolshunov=records.filter(r=>r.id==='136453');
assert.equal(bolshunov.length,9);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>bolshunov.filter(r=>r.medal===m).length),[3,4,2]);
assert(bolshunov.every(r=>r.noc===(r.year==='2018'?'OAR':'ROC')));
assert.equal(records.filter(r=>r.id==='63507'&&r.year==='2018'&&r.noc==='POL').length,5);
const olderEspen=records.filter(r=>r.id==='local-nordic-83595'),youngerEspen=records.filter(r=>r.id==='3717');
assert.equal(olderEspen.length,1);assert.equal(olderEspen[0].sourceAthleteId,'3717');assert.equal(olderEspen[0].year,'1984');assert.equal(olderEspen[0].medal,'');
assert.equal(youngerEspen.length,6);assert.deepEqual(youngerEspen.filter(r=>r.medal).map(r=>[r.year,r.medal]),[['2018','Silver'],['2022','Gold']]);
assert.equal(profiles['local-nordic-83595'].qid,'Q1368074');assert.equal(profiles['3717'].qid,'Q16160155');
for(const id of ['41785','43025']){assert(profiles[id].birthSource.includes('digital.la84.org'));assert(profiles[id].birthSourceNote.includes('Olympedia'));}
console.log('XC AND SCOPED NORDIC IDENTITIES PASS: Bolshunov 9 medals, Kowalczyk 5 exact 2018 rows, Espen identities separated');
for(const id of ['136725','157358']){const rr=records.filter(r=>r.canonicalAthleteId===id);assert.equal(rr.length,7);assert(rr.every(r=>r.noc==='LAT'));assert.equal(new Set(rr.map(r=>r.year)).size,5);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),[0,1,2]);}
const italianHuber=records.filter(r=>r.id==='50717'),polishHuber=records.filter(r=>r.id==='local-volleyball-155332');
assert.equal(italianHuber.length,7);assert(italianHuber.every(r=>r.sport==='Luge'&&r.noc==='ITA'));
assert.equal(polishHuber.length,1);assert.equal(polishHuber[0].sourceAthleteId,'50717');assert.equal(polishHuber[0].sport,'Volleyball');assert.equal(polishHuber[0].medal,'Silver');
assert.equal(profiles['50717'].qid,'Q957923');assert.equal(profiles['local-volleyball-155332'].qid,'Q30903360');
const shim=records.filter(r=>r.canonicalAthleteId==='135938');assert.equal(shim.length,9);assert.equal(new Set(shim.map(r=>r.year)).size,3);
assert.deepEqual(['Gold','Silver','Bronze'].map(m=>shim.filter(r=>r.medal===m).length),[3,1,1]);
assert.equal(shim.filter(r=>r.year==='2026'&&r.medal==='Gold').length,1);
assert.equal(records.filter(r=>r.id==='143503'&&r.year==='2022'&&r.noc==='CAN').length,4);
assert.equal(records.filter(r=>r.id==='149580'&&r.year==='2026'&&r.noc==='KOR').length,5);
for(const [id,n,name,q] of [['132561',10,'Yang Yang (A)','Q236282'],['132562',9,'Yang Yang (S)','Q180286']]){const rr=records.filter(r=>r.id===id);assert.equal(rr.length,n);assert(rr.every(r=>r.name===name&&!r.canonicalAthleteId));assert.equal(profiles[id].qid,q);}
console.log('LUGE AND SHORT TRACK IDENTITIES PASS: Šics brothers 7 starts each, Huber identities separated, Shim 9 starts/5 medals, Yang A/S distinct');
const dom=records.filter(r=>r.canonicalAthleteId==='136322');assert.equal(dom.length,2);assert(dom.every(r=>r.noc==='GBR'&&r.sport==='Skeleton'));assert.deepEqual(dom.map(r=>[r.year,r.medal]),[['2014',''],['2018','Bronze']]);
const linn=records.filter(r=>r.canonicalAthleteId==='149044');assert.equal(linn.length,15);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>linn.filter(r=>r.medal===m).length),[1,2,0]);
const olga=records.filter(r=>r.id==='97703');assert.equal(olga.length,10);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>olga.filter(r=>r.medal===m).length),[2,0,1]);assert(!olga.some(r=>r.year==='2006'&&r.medal==='Silver'));
const nicolien=records.filter(r=>r.id==='106106');assert.equal(nicolien.length,5);assert(nicolien.every(r=>r.noc==='NED'&&r.sport==='Snowboarding'));assert.equal(nicolien.filter(r=>r.year==='2010'&&r.medal==='Gold').length,1);
console.log('SKELETON AND BIATHLON IDENTITIES PASS: Dom Parsons two starts/bronze, Linn Gestblom 15 starts/3 medals, Olga disqualification retained');
const yutaBadminton=records.filter(r=>r.id==='151384'),yutaBasketball=records.filter(r=>r.id==='local-basketball-144554');
assert.equal(yutaBadminton.length,3);assert(yutaBadminton.every(r=>r.sport==='Badminton'&&r.noc==='JPN'));assert.equal(yutaBadminton.filter(r=>r.medal==='Bronze').length,2);
assert.equal(yutaBasketball.length,2);assert(yutaBasketball.every(r=>r.sport==='Basketball'&&r.noc==='JPN'&&r.sourceAthleteId==='151384'&&!r.medal));assert(yutaBasketball.every(r=>r.nameAliases.includes('渡邊雄太')&&!r.nameAliases.includes('渡辺勇大')));assert(yutaBadminton.every(r=>r.nameAliases.includes('渡辺勇大')&&!r.nameAliases.includes('渡邊雄太')));assert.equal(profiles['151384'].qid,'Q24326424');assert.equal(profiles['local-basketball-144554'].qid,'Q17492383');
const carolina=records.filter(r=>r.canonicalAthleteId==='146352');assert.equal(carolina.length,3);assert.deepEqual(carolina.map(r=>[r.year,r.medal]),[['2012',''],['2016','Gold'],['2024','']]);assert(carolina.every(r=>r.noc==='ESP'&&r.sport==='Badminton'));
console.log('BADMINTON IDENTITIES PASS: Yuta Watanabe 3+2 independent starts, Carolina 3 Games/1 Gold and no Tokyo start');
const pfeifer=records.filter(r=>r.canonicalAthleteId==='149660');assert.equal(pfeifer.length,4);assert.equal(new Set(pfeifer.map(r=>r.year)).size,3);assert(pfeifer.every(r=>r.noc==='GER'&&r.sport==='Skeleton'));assert.deepEqual(['Gold','Silver','Bronze'].map(m=>pfeifer.filter(r=>r.medal===m).length),[0,1,2]);assert.equal(profiles['149660'].qid,'Q1677822');assert(!profiles['136344']);
console.log('PFEIFER IDENTITY PASS: three Games, four starts, one silver and two bronze; seed moved to canonical149660');
const baseballBriefScopes={108056:[3,'CUB'],123219:[3,'CUB'],60446:[3,'CUB'],93754:[3,'CUB'],125907:[3,'CUB'],47980:[2,'CUB'],33328:[2,'CUB'],125296:[2,'CUB'],90816:[2,'CUB'],105157:[2,'CUB'],79003:[2,'CUB'],22799:[2,'CUB'],54522:[1,'KOR'],38336:[2,'KOR'],78893:[2,'CUB'],41623:[2,'CUB'],45427:[1,'KOR'],133203:[1,'USA'],32729:[2,'CUB'],44328:[1,'KOR'],79502:[1,'USA'],42097:[2,'CUB'],123473:[2,'CUB'],87989:[2,'CUB'],98630:[1,'CUB'],28246:[1,'CUB'],40897:[1,'KOR'],54511:[2,'KOR'],39545:[1,'USA']};
for(const [id,[count,noc]] of Object.entries(baseballBriefScopes)){
 const rr=records.filter(r=>r.id===id),p=profiles[id];assert.equal(rr.length,count);assert(rr.every(r=>r.noc===noc&&r.sport==='Baseball'&&r.name===p.name));assert(p.curated.story.verified&&p.curated.story.paragraphs[0].length>70&&p.curated.story.sources.some(x=>x.url.includes('olympedia.org/athletes/')));assert.equal(p.deferPortrait,true);
}
assert.equal(profiles['47980'].birth,null);assert.equal(profiles['87989'].birth.precision,9);assert.equal(records.filter(r=>r.id==='32729'&&r.year==='2000').length,0);
console.log('BASEBALL BRIEFS PASS: 29 exact identities, local sourced history available without article service, all event scopes retained');





const newCourtProfiles={127224:[4,'URS',1,2,1],9783:[4,'URS',1,0,3],112322:[3,'USA',3,0,0],74848:[3,'LTU,URS',1,0,2],100219:[4,'ESP',0,2,1],116443:[4,'AUS',0,2,1],151316:[5,'ESP',0,2,1],151317:[6,'ESP',0,2,1],83179:[2,'USA',2,0,0],103535:[2,'URS',2,0,0],13042:[2,'USA',2,0,0],140776:[8,'SGP',0,1,2],128456:[6,'CHN',2,3,0],133363:[7,'KOR',1,1,1],51421:[4,'KOR',1,0,2],69420:[2,'CHN',1,1,0],71915:[3,'CHN',1,1,0],69392:[7,'SGP',0,1,1],87611:[7,'KOR',0,1,1],128496:[4,'SGP',0,1,1],59910:[6,'KOR',0,0,2],60290:[6,'KOR',0,0,2],67813:[6,'KOR',0,0,2],132567:[2,'KOR',1,0,0],20249:[1,'CHN',1,0,0],133333:[4,'KOR',0,0,2],140785:[5,'KOR',0,0,2]};
for(const [id,[count,nocs,...medals]] of Object.entries(newCourtProfiles)){
 const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id),p=profiles[id];assert.equal(rr.length,count,id);assert.equal([...new Set(rr.map(r=>r.noc))].sort().join(','),nocs,id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);assert(rr.every(r=>r.sport===(['127224','9783','112322','74848','100219','116443','151316','151317','83179','103535','13042'].includes(id)?'Basketball':'Table Tennis')));assert(p.curated.story.verified&&p.curated.story.paragraphs[0].length>70&&p.deferPortrait===true);
}
assert.equal(profiles['128456'].birth.precision,9);assert.equal(profiles['128456'].qid,null);
assert(records.some(r=>r.id==='20248'&&r.sport==='Athletics'&&!r.canonicalAthleteId));
console.log('BASKETBALL AND TABLE TENNIS PASS: 27 source briefs, three exact merged careers, two country-only rows, all medal totals unchanged');
const liQian=records.filter(r=>r.canonicalAthleteId==='69465'),liRower=records.filter(r=>r.id==='local-rowing-104204');
assert.equal(liQian.length,3);assert(liQian.every(r=>r.sport==='Boxing'&&r.noc==='CHN'));assert.deepEqual(['Gold','Silver','Bronze'].map(m=>liQian.filter(r=>r.medal===m).length),[1,1,1]);assert.equal(liRower.length,1);assert.equal(liRower[0].sourceAthleteId,'69465');assert.equal(liRower[0].sport,'Rowing');assert(!liRower[0].medal);assert.equal(profiles['69465'].qid,'Q26267573');assert.equal(profiles['local-rowing-104204'].qid,null);
const boxingBriefs={'93901':2,'60445':2,'120505':2,'45190':2,'113662':2,'74128':2,'125085':3,'47990':2,'100810':2,'126737':2,'98669':2,'76972':2,'35435':2,'13332':2,'83716':2,'102324':2,'147543':1,'147528':1,'147544':1,'147545':1,'147529':1,'147527':1,'69465':3,'local-rowing-104204':1};
for(const [id,count] of Object.entries(boxingBriefs)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id),p=profiles[id];assert.equal(rr.length,count,id);assert(rr.every(r=>r.sport===p.sport&&p.nocs.includes(r.noc)),id);assert(p.curated.story.verified&&p.deferPortrait&&p.curated.story.paragraphs[0].length>70);}
assert.equal(profiles['47990'].birth,null);assert.equal(profiles['83716'].birth.precision,9);
for(const id of ['147543','147528','147544','147545','147529','147527']){const rr=records.find(r=>r.id===id);assert.equal(rr.name,profiles[id].name);assert(rr.nameAliases.includes(profiles[id].aliases.find(a=>['Ami','Dany Dann','Nicka','671','Victor','Phil Wizard'].includes(a))));}
console.log('BOXING AND BREAKING ORIGINAL BRIEFS PASS: 24 exact profiles including separate Li Qian careers');
const wrestlingBriefs={116976:[4,'SWE',2,2,0],94813:[4,'FIN',2,1,0],59021:[4,'EUN,RUS,URS,UZB',2,1,0],118056:[4,'IRI',1,2,0],91528:[3,'KOR',1,2,0],74654:[3,'KAZ,RUS',0,2,1],74926:[4,'CUB',0,2,1],125222:[2,'FIN',2,0,0],112312:[2,'USA',2,0,0],60005:[2,'PRK',2,0,0]};
for(const [id,[count,nocs,...medals]] of Object.entries(wrestlingBriefs)){const rr=records.filter(r=>r.id===id),p=profiles[id];assert.equal(rr.length,count,id);assert(rr.every(r=>r.sport==='Wrestling'&&r.name===p.name));assert.equal([...new Set(rr.map(r=>r.noc))].sort().join(','),nocs);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals);assert(p.curated.story.verified&&p.deferPortrait);}
assert.equal(profiles['74926'].birth.precision,9);assert(records.some(r=>r.id==='94812'&&r.noc==='FIN'&&!r.canonicalAthleteId));assert(records.some(r=>r.id==='112310'&&r.noc==='ZAM'&&!r.canonicalAthleteId));
console.log('WRESTLING BRIEFS PASS: ten careers with exact medal and NOC scope, homonyms remain separate');
const archeryBriefs={"128469":[2,"KOR",[1,1,0]],"8174":[4,"USA",[1,1,0]],"20936":[2,"KOR",[2,0,0]],"68931":[3,"FRA",[0,2,1]],"95712":[8,"FIN",[1,1,0]],"64487":[2,"KOR",[2,0,0]],"19760":[2,"KOR",[2,0,0]],"100580":[5,"FRA",[0,2,1]],"91600":[2,"KOR",[1,1,0]],"59922":[2,"KOR",[2,0,0]],"124273":[4,"BEL",[2,0,0]],"72810":[3,"FRA",[0,2,1]],"144557":[2,"KOR",[1,1,0]],"50932":[2,"USA",[2,0,0]],"37705":[10,"JPN",[0,1,2]],"34299":[3,"FRA",[0,2,1]],"60179":[2,"KOR",[1,1,0]],"48121":[2,"FRA",[2,0,0]],"32770":[3,"FRA",[0,2,1]],"119962":[3,"USA",[1,0,2]],"95906":[3,"USA",[1,0,2]],"85360":[11,"ITA",[1,2,0]],"35706":[4,"BEL",[2,0,1]],"124175":[3,"BEL",[2,1,0]],"87600":[4,"KOR",[1,1,1]],"137476":[4,"KOR",[2,0,1]],"35204":[3,"BEL",[2,1,0]],"27226":[3,"BEL",[2,1,0]],"36735":[8,"ITA",[1,1,1]],"47947":[4,"BEL",[2,0,1]],"124942":[3,"BEL",[2,1,0]],"68132":[4,"KOR",[2,1,0]],"134488":[4,"CHN",[1,2,0]],"51942":[6,"KOR",[2,0,1]],"91499":[4,"KOR",[2,1,0]],"26437":[3,"BEL",[2,1,0]],"130662":[3,"USA",[1,2,0]],"15893":[3,"USA",[2,0,1]],"38045":[8,"ITA",[2,1,0]],"53657":[6,"KOR",[2,1,0]],"91596":[4,"KOR",[3,1,0]],"local-speedskating-148599":[2,"KOR",[0,0,0]],"137508":[3,"KOR",[3,0,0]],"50366":[3,"USA",[3,0,0]],"59520":[4,"KOR",[3,0,1]],"22068":[4,"BEL",[3,0,0]],"133479":[4,"KOR",[3,0,0]],"124258":[4,"BEL",[2,2,0]],"124789":[4,"BEL",[3,0,0]],"2785":[3,"BEL",[2,1,0]],"43038":[5,"FRA",[1,2,1]],"144556":[3,"KOR",[3,0,0]],"90389":[4,"USA",[2,1,0]],"97860":[4,"FRA",[0,3,1]],"137475":[5,"KOR",[3,0,0]],"26231":[3,"BEL",[2,1,0]]};
for(const [id,[count,nocs,medals]] of Object.entries(archeryBriefs)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id),p=profiles[id];assert.equal(rr.length,count,id);assert(rr.every(r=>r.sport===p.sport&&p.nocs.includes(r.noc)),id);assert.equal([...new Set(rr.map(r=>r.noc))].sort().join(','),nocs,id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);assert(p.curated.story.verified&&p.deferPortrait,id);}
assert.equal(profiles['2785'].birth,null);assert.equal(profiles['124273'].birth,null);assert.equal(profiles['124942'].birth,null);
const parkArcher=records.filter(r=>r.id==='91596'),parkSkater=records.filter(r=>r.id==='local-speedskating-148599');assert.equal(parkArcher.length,4);assert(parkArcher.every(r=>r.sex==='F'));assert.equal(parkSkater.length,2);assert(parkSkater.every(r=>r.sex==='M'&&r.sourceAthleteId==='91596'&&r.name==='Seonghyeon Park'));assert.equal(parkSkater.find(r=>r.event==='Speed Skating Team Pursuit (8 laps), Men').rank,6);
assert(records.filter(r=>r.id==='85360').every(r=>r.noc==='ITA'));assert(records.filter(r=>r.id==='37705').every(r=>r.noc==='JPN'));
console.log('ARCHERY BRIEFS PASS: 55 archer careers and distinct Park skater; four country-only rows, one certified nonmedal participation restored, all medal scopes retained');
const incompleteWorkerProfiles=["91605", "20995", "143503", "59876", "135895", "149580", "131401", "19544", "135938", "59850", "40877", "98107", "7504", "67958", "79300", "67903", "151384", "local-basketball-144554", "146352", "54588", "109433", "136355", "149660", "103279", "22904", "88091", "136322", "49403", "80328", "40673", "97703", "52545", "35510", "15034", "9399", "149044", "106106"];
for(const id of incompleteWorkerProfiles){const p=profiles[id],rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id);assert(rr.length&&p.qid&&(p.verifiedName||id==='local-basketball-144554')&&p.curated.story.verified&&p.deferPortrait,id);assert(p.curated.story.paragraphs[0].length>80&&p.curated.story.sources.some(x=>x.url===p.curated.source),id);}
assert.equal(incompleteWorkerProfiles.length,37);assert.equal(Object.values(profiles).filter(p=>p.curated?.story?.verified).length,331);
console.log('VERIFIED BIOGRAPHY FALLBACK COVERAGE PASS: 331 original source briefs including 37 previously incomplete articles');
const crispin=records.filter(r=>r.canonicalAthleteId==='137468');assert.equal(crispin.length,6);assert(crispin.every(r=>r.noc==='CAN'&&r.sport==='Archery'&&!r.medal));assert.equal(new Set(crispin.map(r=>r.year)).size,4);console.log('CRISPIN DUENAS VERIFIED IDENTITY PASS: four Olympic Games, six starts, no medals');
const mariafe=records.filter(r=>r.canonicalAthleteId==='140987');assert.equal(mariafe.length,3);assert(mariafe.every(r=>r.noc==='AUS'&&r.sport==='Volleyball'));assert.deepEqual(mariafe.map(r=>[r.year,r.medal]),[['2016',''],['2020','Silver'],['2024','']]);assert.equal(profiles['140987'].qid,'Q13560482');assert(profiles['140987'].curated.story.verified);
console.log('MARIAFE ARTACHO DEL SOLAR VERIFIED MERGE PASS: three Games, Tokyo silver, exact Paris country only');
const strictQueue87={'12307':['Herbert Blöcker',5,0,2,1],'26437':['Jérôme De Mayer',3,2,1,0],'42720':['Horst-Günter Gregor',6,0,3,0],'1595':['Hüseyin Akbaş',3,0,1,1],'2367':['Émile Albrecht',2,1,0,1],'4042':['José Leandro Andrade',2,2,0,0],'6244':['Ahmet Ayık',2,1,1,0],'6505':['Björn Bach',2,0,2,0]};
for(const [id,[name,count,...medals]] of Object.entries(strictQueue87)){const rr=records.filter(r=>r.id===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name),id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);}
console.log('STRICT NAME QUEUE BATCH87 PASS: eight independently verified names, all medal scopes unchanged');
const strictQueue88={'12301':['Stefan Blöcher',2,0,2,0],'14874':['Bernard Brégeon',3,0,1,1],'24819':['Mustafa Dağıstanlı',2,2,0,0],'39849':['Hans-Jürgen Geschke',4,0,1,1],'41231':['Rolf Gölz',2,0,1,1],'43357':['Alfred Grütter',7,2,0,0],'43903':['Hasan Güngör',2,1,1,0],'44668':['Reinhard Häfner',2,1,0,1],'48250':['Lutz Heßlich',2,2,0,0]};
for(const [id,[name,count,...medals]] of Object.entries(strictQueue88)){const rr=records.filter(r=>r.id===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name),id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);}
for(const [id,name,count,noc,sport,medals] of [['152245','Earvin Ngapeth',3,'FRA','Volleyball',[2,0,0]],['141520','Varlam Liparteliani',3,'GEO','Judo',[0,1,0]],['142712','Rıza Kayaalp',4,'TUR','Wrestling',[0,1,2]]]){const rr=records.filter(r=>r.canonicalAthleteId===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name&&r.noc===noc&&r.sport===sport),id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);}
console.log('STRICT NAME QUEUE BATCH88 PASS: nine independently verified names, existing Kayaalp merge, two new exact careers; historical medal fields unchanged');

const cycling89={"134980":["Leontien van Moorsel","NED",9,4,1,1,3],"143083":["Lasse Norman Leth","DEN",6,2,1,2,3],"70806":["Joan Llaneras","ESP",8,2,2,0,4],"8729":["Grégory Baugé","FRA",6,0,3,1,3],"7303":["Félicia Ballanger","FRA",4,3,0,0,3],"55619":["Ben Jones","GBR",5,2,1,0,1],"127534":["Marianne Vos","NED",8,2,1,0,5],"66603":["Guy Lapébie","FRA",3,2,1,0,1],"74142":["Ragnar Malm","SWE",6,1,1,1,3],"35708":["Léon Flameng","FRA",4,1,1,1,1]};
for(const [id,[name,noc,count,g,s,b,games]] of Object.entries(cycling89)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name&&r.noc===noc&&r.sport==='Cycling'),id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),[g,s,b],id);assert.equal(new Set(rr.map(r=>r.year)).size,games,id);const p=profiles[id];assert(p.verifiedName&&p.curated.story.verified&&p.deferPortrait&&p.curated.story.sources.length>=2,id);assert(p.curated.story.paragraphs[0].length>100,id);}assert.equal(records.filter(r=>r.id==='55620'&&r.sport==='Equestrianism').length,4);
console.log('CYCLING USER PROFILE BATCH89 PASS: ten exact independently sourced careers, existing Lasse identity retained with current name, no result changes');

const history90={"67415":["Konstantinos Lazaros",["GRE"],["Tug-Of-War"],["1906"],1,[0,1,0]],"112258":["George Smith",["GBR"],["Tug-Of-War"],["1908"],1,[0,1,0]],"122328":["Antonios Tsitas",["GRE"],["Tug-Of-War","Wrestling"],["1906"],2,[0,1,0]],"88943":["Oscar Olsen",["USA"],["Tug-Of-War","Weightlifting"],["1904"],2,[1,0,0]],"21864":["Jim Clarke",["GBR"],["Tug-Of-War"],["1908"],1,[0,1,0]],"47727":["Francis Henríquez de Zubiría",["COL"],["Tug-Of-War"],["1900"],1,[0,1,0]],"59566":["Alexander Kidd",["GBR"],["Tug-Of-War"],["1908"],1,[0,1,0]],"114107":["Karl Gustaf Staaf",["SWE"],["Athletics","Tug-Of-War"],["1900"],5,[1,0,0]],"53797":["Henk Janssen",["NED"],["Tug-Of-War"],["1920"],1,[0,1,0]],"8484":["Roger Basset",["FRA"],["Tug-Of-War"],["1900"],1,[0,1,0]],"29549":["Willy Dörr",["GER"],["Athletics","Tug-Of-War"],["1906"],3,[1,0,0]],"63720":["Josef Krämer",["GER"],["Athletics","Gymnastics","Tug-Of-War"],["1906","1908"],6,[1,0,0]],"97334":["Georgios Psachos",["GRE"],["Tug-Of-War"],["1906"],1,[0,1,0]],"102551":["Chuck Rose",["USA"],["Tug-Of-War"],["1904"],1,[0,1,0]],"55459":["Sidney Johnson",["USA"],["Tug-Of-War"],["1904"],1,[1,0,0]],"108350":["Henry Seiling",["USA"],["Tug-Of-War"],["1904"],1,[1,0,0]],"91222":["Georgios Papachristou",["GRE"],["Athletics","Tug-Of-War"],["1906"],3,[0,1,0]],"124762":["Anton van Loon",["NED"],["Tug-Of-War"],["1920"],1,[0,1,0]],"35719":["Pat Flanagan",["USA"],["Tug-Of-War"],["1904"],1,[1,0,0]],"115223":["Harry Stiff",["GBR"],["Tug-Of-War"],["1920"],1,[1,0,0]],"127894":["Bruno Wagner",["GER","SUI"],["Athletics","Gymnastics","Tug-Of-War"],["1906","1908","1912"],13,[1,0,0]],"56975":["Karl Kaltenbach",["GER"],["Athletics","Tug-Of-War"],["1906"],6,[1,0,0]],"107090":["Eugen Schmidt",["DEN"],["Athletics","Shooting","Tug-Of-War"],["1896","1900"],3,[1,0,0]],"41687":["Frederick Goodfellow",["GBR"],["Tug-Of-War"],["1908"],1,[1,0,0]],"86368":["August Nilsson",["SWE"],["Athletics","Tug-Of-War"],["1900"],3,[1,0,0]],"112720":["Gustaf Söderström",["SWE"],["Athletics","Tug-Of-War"],["1900"],3,[1,0,0]],"107506":["Hermann Schreiber",["SUI"],["Aeronautics"],["1936"],1,[1,0,0]]};
for(const [id,[name,nocs,sports,years,count,medals]] of Object.entries(history90)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name),id);assert.deepEqual([...new Set(rr.map(r=>r.noc))].sort(),nocs,id);assert.deepEqual([...new Set(rr.map(r=>r.sport))].sort(),sports,id);assert.deepEqual([...new Set(rr.map(r=>r.year))].sort(),years,id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);const p=profiles[id];assert(p.verifiedName&&p.curated.story.verified&&p.deferPortrait&&p.curated.story.sources.length>=2,id);assert(p.curated.story.paragraphs[0].length>100,id);if(years.includes('1906'))assert(p.curated.story.paragraphs[0].includes('IOK:s ordinarie medaljstatistik'),id);}
assert.equal(profiles['8484'].birth,null);assert.equal(profiles['122328'].birth,null);assert(profiles['107506'].curated.story.paragraphs[0].includes('inte resultatet av en olympisk tävling'));assert.equal(records.filter(r=>r.id==='108352'&&r.sport==='Tug-Of-War').length,1);
console.log('HISTORICAL USER PROFILE BATCH90 PASS: 26 tug-of-war plus Schreiber special award; historical NOCs and 65 existing participant rows unchanged');

const football91={"89324":["Heather O’Reilly","USA",["2004","2008","2012"],3,[3,0,0]],"77131":["Andrés Mazali","URU",["1924","1928"],2,[2,0,0]],"128361":["Abby Wambach","USA",["2004","2012"],2,[2,0,0]],"90996":["Miklós Páncsics","HUN",["1968","1972"],2,[1,1,0]],"92507":["Christie Pearce","USA",["2000","2004","2008","2012"],4,[3,1,0]],"127873":["Aly Wagner","USA",["2004","2008"],2,[2,0,0]],"19207":["Pedro Cea","URU",["1924","1928"],2,[2,0,0]],"61830":["Lajos Kocsis","HUN",["1968","1972"],2,[1,1,0]],"86030":["Oskar Nørland","DEN",["1906","1908","1912"],3,[1,2,0]],"84580":["José Nasazzi","URU",["1924","1928"],2,[2,0,0]],"41851":["Jerzy Gorgoń","POL",["1972","1976"],2,[1,1,0]],"112668":["Kate Markgraf","USA",["2000","2004","2008"],3,[2,1,0]],"4042":["José Leandro Andrade","URU",["1924","1928"],2,[2,0,0]],"126390":["Blagoja Vidinić","YUG",["1956","1960"],2,[1,1,0]],"91717":["Cindy Parlow Cone","USA",["1996","2000","2004"],3,[2,1,0]],"106472":["Héctor Scarone","URU",["1924","1928"],2,[2,0,0]],"123467":["Santos Urdinarán","URU",["1924","1928"],2,[2,0,0]]};
for(const [id,[name,noc,years,count,medals]] of Object.entries(football91)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name&&r.sport==='Football'&&r.noc===noc),id);assert.deepEqual([...new Set(rr.map(r=>r.year))].sort(),years,id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);const p=profiles[id];assert(p.verifiedName&&p.curated.story.verified&&p.deferPortrait&&p.curated.story.sources.length>=2,id);assert(p.curated.story.paragraphs[0].length>100,id);}
for(const id of ['84580','4042','126390','123467','86030'])assert.equal(profiles[id].birth.precision,9,id);assert.equal(profiles['106472'].birth,null);assert(profiles['61830'].birthSourceNote.includes('18 juni'));assert(profiles['86030'].curated.story.paragraphs[0].includes('IOK:s ordinarie medaljstatistik'));
console.log('FOOTBALL USER PROFILE BATCH91 PASS: 17 exact independently verified careers, 40 existing rows, DNS reserves excluded, historical NOCs and medals unchanged');

const athletics92={"128757":["Jeremy Wariner",["USA"],["Athletics"],["2004","2008"],4,[3,1,0]],"118855":["Angelo Taylor",["USA"],["Athletics"],["2000","2004","2008","2012"],7,[3,1,0]],"28539":["Harrison Dillard",["USA"],["Athletics"],["1948","1952"],4,[4,0,0]],"90226":["Jesse Owens",["USA"],["Athletics"],["1936"],4,[4,0,0]],"12166":["Fanny Blankers-Koen",["NED"],["Athletics"],["1936","1948","1952"],8,[4,0,0]],"24448":["Betty Cuthbert",["AUS"],["Athletics"],["1956","1960","1964"],5,[4,0,0]],"44773":["Archie Hahn",["USA"],["Athletics"],["1904","1906"],4,[4,0,0]],"88073":["Al Oerter",["USA"],["Athletics"],["1956","1960","1964","1968"],4,[4,0,0]],"138901":["Gabby Thomas",["USA"],["Athletics"],["2020","2024"],5,[3,1,1]],"42872":["Florence Griffith Joyner",["USA"],["Athletics"],["1984","1988"],5,[3,2,0]],"97040":["Meyer Prinstein",["USA"],["Athletics"],["1900","1904","1906"],10,[4,1,0]],"62160":["Hannes Kolehmainen",["FIN"],["Athletics"],["1912","1920","1924"],7,[4,1,0]],"38860":["Robert Garrett",["USA"],["Athletics"],["1896","1900"],7,[2,2,2]],"28313":["Tirunesh Dibaba",["ETH"],["Athletics"],["2004","2008","2012","2016"],6,[3,0,3]],"56085":["Jackie Joyner-Kersee",["USA"],["Athletics"],["1984","1988","1992","1996"],8,[3,1,2]],"114573":["Renate Stecher",["GDR"],["Athletics"],["1972","1976"],6,[3,2,1]],"109587":["Mel Sheppard",["USA"],["Athletics"],["1908","1912"],7,[4,1,0]],"31337":["Bärbel Wöckel",["GDR"],["Athletics"],["1976","1980"],4,[4,0,0]],"34012":["Mo Farah",["GBR"],["Athletics"],["2008","2012","2016"],5,[4,0,0]],"90007":["Merlene Ottey",["JAM","SLO"],["Athletics"],["1980","1984","1988","1992","1996","2000","2004"],19,[0,3,6]],"102565":["Ralph Rose",["USA"],["Athletics","Tug-Of-War"],["1904","1908","1912"],10,[3,2,1]],"68647":["Eric Lemming",["SWE"],["Athletics","Tug-Of-War"],["1900","1906","1908","1912"],23,[4,0,3]],"115768":["Shirley Strickland de la Hunty",["AUS"],["Athletics"],["1948","1952","1956"],10,[3,1,3]],"117509":["Irena Szewińska",["POL"],["Athletics"],["1964","1968","1972","1976","1980"],11,[3,2,2]],"101050":["Ville Ritola",["FIN"],["Athletics"],["1924","1928"],9,[5,3,0]]};
for(const [id,[name,nocs,sports,years,count,medals]] of Object.entries(athletics92)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name),id);assert.deepEqual([...new Set(rr.map(r=>r.noc))].sort(),nocs,id);assert.deepEqual([...new Set(rr.map(r=>r.sport))].sort(),sports,id);assert.deepEqual([...new Set(rr.map(r=>r.year))].sort(),years,id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);const p=profiles[id];assert(p.verifiedName&&p.curated.story.verified&&p.deferPortrait&&p.curated.story.sources.length>=2,id);assert(p.curated.story.paragraphs[0].length>100,id);if(years.includes('1906'))assert(p.curated.story.paragraphs[0].includes('IOK:s ordinarie medaljstatistik'),id);}
assert.equal(profiles['28313'].birth.precision,9);assert.equal(profiles['117509'].birth.precision,9);assert.equal(profiles['102565'].birth,null);assert.equal(records.filter(r=>r.id==='38863'&&r.sport==='Basketball').length,1);assert.equal(records.filter(r=>r.id==='102551'&&r.sport==='Tug-Of-War').length,1);assert(records.filter(r=>r.id==='138901').every(r=>r.noc==='USA'));
console.log('ATHLETICS USER PROFILE BATCH92 PASS: 25 exact independently verified careers, 192 existing rows, multi-country/sport and 1906 special award scopes retained');

const fencing93={"26196":["Arie de Jong","NED",["1906","1908","1912","1920","1924","1928"],27,[0,0,5],"Adrianus Egbert Willem \"Arie\" de Jong"],"37412":["Jenő Fuchs","HUN",["1908","1912"],4,[4,0,0],"Jen Fuchs (-Fekete)"],"84025":["Aldo Nadi","ITA",["1920"],5,[3,1,0],"Aldo Nadi"],"18829":["Gustav Casmir","GER",["1904","1906"],7,[2,2,0],"Gustav Casmir"],"10310":["Tibor Berczelly","HUN",["1936","1948","1952"],6,[3,0,2],"Tibor Berczelly (Berczeller-)"],"36144":["Ramón Fonst","CUB",["1900","1904","1924"],7,[4,1,0],"Ramn Fonst Segundo"],"87160":["Yelena Belova","URS",["1968","1972","1976","1980"],8,[4,1,1],"Yelena Dmitriyevna Novikova-Belova"],"99869":["Ildikó Rejtő","HUN",["1960","1964","1968","1972","1976"],10,[2,3,2],"Ildik Rejt-Ujlaky-Sgi"],"127437":["Ödön Tersztyánszky","HUN",["1924","1928"],6,[2,1,1],"dn von Tersztynszky"],"92384":["Jerzy Pawłowski","POL",["1952","1956","1960","1964","1968","1972"],14,[1,3,1],"Jerzy Wadysaw Pawowski"],"63409":["Pál Kovács","HUN",["1936","1948","1952","1956","1960"],8,[6,0,1],"Pl dm Kovcs"]};
for(const [id,[name,noc,years,count,medals,rawName]] of Object.entries(fencing93)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.id===id&&r.name===name&&r.sport==='Fencing'&&r.noc===noc),id);assert.deepEqual([...new Set(rr.map(r=>r.year))].sort(),years,id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);const p=profiles[id];assert(p.verifiedName&&p.curated.story.verified&&p.deferPortrait&&p.curated.story.sources.length>=2,id);assert(p.curated.story.paragraphs[0].length>100,id);if(rawName!==name){assert(p.aliases.includes(rawName),id);assert(rr.some(r=>r.originalName===rawName||r.nameAliases?.includes(rawName)),id);}if(years.includes('1906'))assert(p.curated.story.paragraphs[0].includes('IOK:s ordinarie medaljstatistik'),id);}
assert(records.filter(r=>r.id==='18829'&&r.medal).every(r=>r.year==='1906'));assert.equal(profiles['10310'].qid,'Q653950');assert(!records.some(r=>r.id==='37412'&&r.year==='1924'));
console.log('FENCING USER PROFILE BATCH93 PASS: eleven common display names + aliases and 102 exact raw identity-linked participant rows, historical scope retained');

const golfGym94={"140676":["Lydia Ko","Golf",["NZL"],["2016","2020","2024"],3,[1,1,1],["140676","61640"],["Bo-Gyung \"Lydia\" Ko","Lydia Ko"]],"103689":["Walter Rutherford","Golf",["GBR"],["1900"],1,[0,1,0],["103689"],["Walter Mathers Rutherford"]],"140637":["Tommy Fleetwood","Golf",["GBR"],["2020","2024"],2,[0,1,0],["140637"],["Tommy Fleetwood"]],"140621":["C.T. Pan","Golf",["TPE"],["2016","2020","2024"],3,[0,0,1],["140621","90934"],["C. T. Pan","Cheng-Tsung \"C. T.\" Pan"]],"129131":["Harry Weber","Golf",["USA"],["1904"],2,[0,0,1],["129131"],["Harold \"Harry\" Weber"]],"98353":["John Rahm","Golf",["USA"],["1904"],2,[0,0,1],["98353"],["John B. Rahm"]],"115209":["Stu Stickney","Golf",["USA"],["1904"],2,[0,1,0],["115209"],["Stuart Grosvenor \"Stu\" Stickney"]],"17249":["Jack Cady","Golf",["USA"],["1904"],2,[0,1,0],["17249"],["John Deere Cady"]],"140619":["Xander Schauffele","Golf",["USA"],["2020","2024"],2,[1,0,0],["140619"],["Xander Schauffele"]],"140693":["Inbee Park","Golf",["KOR"],["2016","2020"],2,[1,0,0],["140693","91521"],["Park In-Bee","Park In-Bi"]],"140620":["Rory Sabbatini","Golf",["SVK"],["2020"],1,[0,1,0],["140620"],["Rory Sabbatini"]],"114934":["Henrik Stenson","Golf",["SWE"],["2016"],1,[0,1,0],["114934"],["Henrik Olof Stenson"]],"131494":["Warren Wood","Golf",["USA"],["1904"],2,[1,0,0],["131494"],["Warren Kenneth Wood"]],"55714":["Orus Jones","Golf",["USA"],["1904"],2,[0,0,1],["55714"],["Orus W. Jones"]],"96950":["Sim Price","Golf",["USA"],["1904"],2,[0,0,1],["96950"],["Simeon Taylor \"Sim\" Price, Jr."]],"96774":["Abbie Pratt","Golf",["USA"],["1900"],1,[0,0,1],["96774"],["Myra Abigail \"Abbie\" Pratt (Pankhurst-, Wright-, -Karageorgevich)"]],"64576":["Matt Kuchar","Golf",["USA"],["2016"],1,[0,0,1],["64576"],["Matthew Gregory \"Matt\" Kuchar"]],"18266":["Lee Carleton","Golf",["USA"],["1904"],2,[0,0,1],["18266"],["Jesse Landis \"Lee\" Carleton"]],"140681":["Xiyu Lin","Golf",["CHN"],["2016","2020","2024"],3,[0,0,1],["140681","70003"],["Janet Lin","Lin Xiyu"]],"140626":["Hideki Matsuyama","Golf",["JPN"],["2020","2024"],2,[0,0,1],["140626"],["Hideki Matsuyama"]],"36848":["Harry Fraser","Golf",["USA"],["1904"],2,[0,0,1],["36848"],["Harold William \"Harry\" Fraser"]],"88750":["George Oliver","Golf",["USA"],["1904"],2,[0,0,1],["88750"],["George Charles Oliver"]],"34618":["Feng Shanshan","Golf",["CHN"],["2016","2020"],2,[0,0,1],["34618"],["Feng Shanshan"]],"17246":["Doug Cadwallader","Golf",["USA"],["1904"],2,[0,0,1],["17246"],["Douglass Pope \"Doug\" Cadwallader"]],"101344":["David Robertson","Golf",["GBR"],["1900"],1,[0,0,1],["101344"],["David Donaldson Robertson"]],"51252":["Art Hussey","Golf",["USA"],["1904"],2,[0,0,1],["51252"],["Arthur Duncan \"Art\" Hussey"]],"66681":["Allan Lard","Golf",["USA"],["1904"],2,[0,0,1],["66681"],["Allan Edward Lard"]],"115208":["Art Stickney","Golf",["USA"],["1904"],2,[0,1,0],["115208"],["William Arthur \"Art\" Stickney"]],"140674":["Nelly Korda","Golf",["USA"],["2020","2024"],2,[1,0,0],["140674"],["Nelly Korda"]],"130096":["Pauline Whittier","Golf",["USA"],["1900"],1,[0,1,0],["130096"],["Pauline \"Polly\" Whittier (-Iselin)"]],"96487":["Harry Potter","Golf",["USA"],["1904"],2,[0,1,0],["96487"],["Harry Potter"]],"31547":["Walter Egan","Golf",["USA"],["1904"],2,[1,0,0],["31547"],["Walter Eugene Egan"]],"81675":["Nat Moore","Golf",["USA"],["1904"],2,[1,0,0],["81675"],["Nathaniel Ford Moore, III"]],"140675":["Mone Inami","Golf",["JPN"],["2020"],1,[0,1,0],["140675"],["Mone Inami"]],"147121":["Scottie Scheffler","Golf",["USA"],["2024"],1,[1,0,0],["147121"],["Scottie Scheffler"]],"94405":["Mason Phelps","Golf",["USA"],["1904"],2,[1,0,0],["94405"],["Mason Elliott Phelps"]],"76913":["John Maxwell","Golf",["USA"],["1904"],1,[0,1,0],["76913"],["John Riley Maxwell"]],"66137":["Al Lambert","Golf",["USA"],["1900","1904"],3,[0,1,0],["66137"],["Albert Bond \"Al\" Lambert"]],"51069":["Bob Hunter","Golf",["USA"],["1904"],2,[1,0,0],["51069"],["Robert Edward \"Bob\" Hunter"]],"150":["Margaret Abbott","Golf",["USA"],["1900"],1,[1,0,0],["150"],["Margaret Ives Abbott (-Dunne)"]],"77749":["Burt McKinnie","Golf",["USA"],["1904"],2,[0,1,1],["77749"],["Burt Plumb McKinnie"]],"72655":["George Lyon","Golf",["CAN"],["1904"],1,[1,0,0],["72655"],["George Seymour Lyon"]],"24307":["Ned Cummins","Golf",["USA"],["1904"],2,[1,0,0],["24307"],["Edward McClellan \"Ned\" Cummins"]],"106350":["Ned Sawyer","Golf",["USA"],["1904"],2,[1,0,0],["106350"],["Daniel Edward \"Ned\" Sawyer"]],"80033":["Lavinia Miloșovici","Gymnastics",["ROU"],["1992","1996"],12,[2,1,3],["80033"],["Lavinia Corina Miloovici"]],"80345":["Hryhoriy Misiutin","Gymnastics",["EUN","UKR"],["1992","1996"],14,[1,4,1],["80345"],["Hryhoriy Anatoliyovych Misiutin"]],"118708":["Olga Tass","Gymnastics",["HUN"],["1948","1952","1956","1960"],21,[1,3,2],["118708"],["Olga Tass-Lemhnyi (Todenbier-)"]],"117318":["Ecaterina Szabo","Gymnastics",["ROU"],["1984"],6,[4,1,0],["117318"],["Ecaterina (Katalin-) Szabo (-Tamas)"]],"53861":["Karin Janz","Gymnastics",["GDR"],["1968","1972"],12,[2,3,2],["53861"],["Karin Janz (-Bttner)"]],"60182":["Nelli Kim","Gymnastics",["URS"],["1976","1980"],12,[5,1,0],["60182"],["Nellya Vladimirovna \"Nelli\" Kim (-Achasov)"]],"129377":["Hermann Weingärtner","Gymnastics",["GER"],["1896"],7,[3,2,1],["129377"],["Hermann Otto Ludwig Weingrtner"]],"110459":["Daniela Silivaș","Gymnastics",["ROU"],["1988"],6,[3,2,1],["110459"],["Viorica Daniela Siliva (-Harper)"]],"83448":["Sofya Muratova","Gymnastics",["URS"],["1956","1960"],13,[2,2,4],["83448"],["Sofiya Ivanovna Muratova (Poduzdova-)"]],"3281":["Simona Amânar","Gymnastics",["ROU"],["1996","2000"],12,[3,1,3],["3281"],["Simona Amnar (-Tabr)"]],"107890":["Alfred Schwarzmann","Gymnastics",["GER"],["1936","1952"],16,[3,1,2],["107890"],["Karl Alfred Markus Schwarzmann"]],"50011":["Mariya Gorokhovskaya","Gymnastics",["URS"],["1952"],7,[2,5,0],["50011"],["Mariya Kindrativna Horokhovska"]],"5396":["Vladimir Artyomov","Gymnastics",["URS"],["1988"],8,[4,1,0],["5396"],["Vladimir Nikolayevich Artyomov"]]};
for(const [id,[name,sport,nocs,years,count,medals,members,rawNames]] of Object.entries(golfGym94)){const rr=records.filter(r=>(r.canonicalAthleteId||r.id)===id);assert.equal(rr.length,count,id);assert(rr.every(r=>members.includes(r.id)&&r.name===name&&r.sport===sport&&nocs.includes(r.noc)),id);assert.deepEqual([...new Set(rr.map(r=>r.id))].sort(),[...members].sort(),id);assert.deepEqual([...new Set(rr.map(r=>r.year))].sort(),years,id);assert.deepEqual(['Gold','Silver','Bronze'].map(m=>rr.filter(r=>r.medal===m).length),medals,id);const p=profiles[id];assert(p.verifiedName&&p.curated.story.verified&&p.deferPortrait&&p.curated.story.sources.length>=2,id);assert(p.curated.story.paragraphs[0].length>100,id);for(const rawName of rawNames.filter(n=>n!==name)){assert(p.aliases.includes(rawName),id);assert(rr.some(r=>r.originalName===rawName||r.nameAliases?.includes(rawName)),id);}if(members.length>1)for(const m of members)assert.equal(api.verifiedProfileIds.get(m),id);}
assert.deepEqual(golfGym94['140676'][5],[1,1,1]);assert.deepEqual(golfGym94['140621'][5],[0,0,1]);assert.deepEqual(golfGym94['140693'][5],[1,0,0]);assert.deepEqual(golfGym94['140681'][5],[0,0,1]);
console.log('GOLF GYMNASTICS BATCH94 PASS: 57 verified source profiles, four exact identity merges and 226 unchanged raw result links');

const batch95Names={"5935":["André Auffray",[["1908","Summer","FRA","Cycling",5]],5,"Andr Auffray"],"47176":["Hans-Jürgen Hehn",[["1972","Summer","FRG","Fencing",2],["1976","Summer","FRG","Fencing",2]],4,"Hans-Jrgen Hehn"],"56560":["Géza Kádas",[["1948","Summer","HUN","Swimming",3],["1952","Summer","HUN","Swimming",2]],5,"Gza Kdas"],"63361":["Zdravko-Ćiro Kovačić",[["1948","Summer","YUG","Water Polo",1],["1952","Summer","YUG","Water Polo",1],["1956","Summer","YUG","Water Polo",1]],3,"Zdravko-iro Kovai"],"63415":["Tamás Kovács",[["1968","Summer","HUN","Fencing",2],["1972","Summer","HUN","Fencing",2],["1976","Summer","HUN","Fencing",2]],6,"Tams Kovcs"],"65495":["Czesław Kwieciński",[["1964","Summer","POL","Wrestling",1],["1968","Summer","POL","Wrestling",1],["1972","Summer","POL","Wrestling",1],["1976","Summer","POL","Wrestling",1],["1980","Summer","POL","Wrestling",1]],5,"Czesaw Kwieciski"],"80453":["Rajko Mitić",[["1948","Summer","YUG","Football",1],["1952","Summer","YUG","Football",1]],2,"Rajko Miti"],"80470":["György Mitró",[["1948","Summer","HUN","Swimming",3]],3,"Gyrgy Mitr"],"83136":["Peter Müller",[["1980","Winter","SUI","Alpine Skiing",1],["1984","Winter","SUI","Alpine Skiing",1],["1988","Winter","SUI","Alpine Skiing",1]],3,"Peter Mller"]};for(const [id,[name,scopes,count,original]] of Object.entries(batch95Names)){const rr=records.filter(r=>r.id===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name&&r.id===id),id);assert(rr.every(r=>r.originalName===original||r.nameAliases?.includes(original)),id);}
{const rr=records.filter(r=>r.canonicalAthleteId==="152801");assert.equal(rr.length,2);assert.deepEqual(rr.map(r=>r.year),["2016","2020"]);assert.deepEqual(rr.map(r=>r.medal),["Silver",""]);assert(rr.every(r=>r.name==="Dan Norton"&&r.noc==="GBR"&&r.sport==="Rugby Sevens"));assert.equal(api.verifiedProfileIds.get("87011"),"152801");}
console.log("BATCH95 nine strict name cases and exact Dan Norton merge PASS");

const batch96Names={"84179":["László Nagy",[["1948","Winter","HUN","Figure Skating",1],["1952","Winter","HUN","Figure Skating",1],["1956","Winter","HUN","Figure Skating",1]],3,"Lszl Nagy"],"84399":["Mihovil Nakić",[["1980","Summer","YUG","Basketball",1],["1984","Summer","YUG","Basketball",1]],2,"Mihovil Naki-Vojnovi"],"85500":["Günther Neureuther",[["1976","Summer","FRG","Judo",2],["1984","Summer","FRG","Judo",1]],3,"Gnther Neureuther"],"86537":["Mirko Nišović",[["1980","Summer","YUG","Canoeing",1],["1984","Summer","YUG","Canoeing",2],["1988","Summer","YUG","Canoeing",1]],4,"Mirko Niovi"],"88131":["İsmail Oğan",[["1960","Summer","TUR","Wrestling",1],["1964","Summer","TUR","Wrestling",1]],2,"smail Oan"],"90986":["Zoran Pančić",[["1976","Summer","YUG","Rowing",1],["1980","Summer","YUG","Rowing",1],["1984","Summer","YUG","Rowing",1]],3,"Zoran Pani"],"90996":["Miklós Páncsics",[["1968","Summer","HUN","Football",1],["1972","Summer","HUN","Football",1]],2,"Mikls Pncsics"],"91930":["Žarko Paspalj",[["1988","Summer","YUG","Basketball",1],["1996","Summer","SCG","Basketball",1]],2,"arko Paspalj"],"93483":["Günter Perleberg",[["1960","Summer","GER","Canoeing",1],["1964","Summer","GER","Canoeing",1]],2,"Gnter Perleberg"],"97270":["Nélson Prudêncio",[["1968","Summer","BRA","Athletics",1],["1972","Summer","BRA","Athletics",1],["1976","Summer","BRA","Athletics",1]],3,"Nlson Prudncio"]};for(const [id,[name,scopes,count,original]] of Object.entries(batch96Names)){const rr=records.filter(r=>r.id===id);assert.equal(rr.length,count,id);assert(rr.every(r=>r.name===name&&r.id===id),id);assert(rr.every(r=>r.originalName===original||r.nameAliases?.includes(original)),id);}
{const rr=records.filter(r=>r.canonicalAthleteId==="137985");assert.equal(rr.length,12);assert.deepEqual([...new Set(rr.map(r=>r.year))].sort(),["1996","2004","2008","2012","2016","2024"]);assert.equal(rr.filter(r=>r.medal==="Silver").length,2);assert(rr.every(r=>r.name==="Rolf-Göran Bengtsson"&&r.noc==="SWE"&&r.sport==="Equestrianism"));assert.equal(api.verifiedProfileIds.get("10085"),"137985");assert(!records.some(r=>r.id==="137985"&&r.year==="2020"));assert.equal(rr.filter(r=>r.id==="137985"&&r.year==="2024"&&r.event==="Equestrian Jumping Team, Open"&&r.noc==="SWE"&&r.medal==="").length,1);}
console.log("BATCH96 ten strict name cases and exact Bengtsson six competed Games/reviewed DNS PASS");
{const rr=records.filter(r=>r.canonicalAthleteId==='136069');assert.equal(rr.length,9);assert.equal(rr.filter(r=>r.medal==='Bronze').length,1);assert(rr.every(r=>r.noc==='CZE'&&r.sport==='Biathlon'));assert.equal(new Set(rr.map(r=>r.year)).size,3);}
{const rr=records.filter(r=>r.canonicalAthleteId==='112180');assert.equal(rr.length,4);assert.equal(rr.filter(r=>r.medal==='Bronze').length,1);assert(rr.every(r=>r.noc==='AUS'&&r.sport==='Diving'));assert.equal(new Set(rr.map(r=>r.year)).size,4);const x=rr.find(r=>r.year==='2024');assert.deepEqual([x.id,x.event,x.medal],['paris24-div-aus-anabellesmith','Diving Synchronized Springboard, Women','']);assert.equal(api.verifiedProfileIds.get(x.id),'112180');}
console.log("IDENTITY_MERGES",JSON.stringify(identityAudit));
const index=new Map(),output={schema:3,lists:{},sports:[],countries:[]};
for(const r of records){
 if(!r.name)continue;
 const id=api.athleteKey(r);
 if(!index.has(id))index.set(id,{id,name:r.name,records:[]});
 index.get(id).records.push(r);
}
const medalists=[...index.values()].filter(p=>p.records.some(r=>['Gold','Silver','Bronze'].includes(r.medal)));
const bySport=new Map(),byCountry=new Map();
for(const p of medalists)for(const r of p.records){
 if(!['Gold','Silver','Bronze'].includes(r.medal)||!r.sport)continue;
 if(!bySport.has(r.sport))bySport.set(r.sport,new Set());
 bySport.get(r.sport).add(r.season);
 if(r.noc){if(!byCountry.has(r.noc))byCountry.set(r.noc,new Set());byCountry.get(r.noc).add(r.season)}
}
output.sports=[...bySport].map(([sport,seasons])=>({sport,seasons:[...seasons]}));
output.countries=[...byCountry].map(([noc,seasons])=>({noc,seasons:[...seasons]}));

for(const season of ['all','Summer','Winter']){
 output.lists[season]=medalists.map(p=>({p,summary:api.summarizePerson(p,season==='all'?p.records:p.records.filter(r=>r.season===season))}))
  .filter(x=>x.summary.total>0)
  .sort((a,b)=>b.summary.total-a.summary.total||b.summary.g-a.summary.g||b.summary.s-a.summary.s||a.p.name.localeCompare(b.p.name,'sv'))
  .slice(0,60).map(({p,summary})=>{
   const preferred=r=>({id:r.id,...(r.canonicalAthleteId?{canonicalAthleteId:r.canonicalAthleteId}:{}),sport:r.sport,noc:r.noc,year:r.year,age:r.age});
   // Preserve the same birth-year/sport evidence used by safe portrait lookup without loading the complete archive.
   const types=[...new Map(p.records.map(r=>[JSON.stringify([r.id,r.sport,r.noc,r.year,r.age,r.canonicalAthleteId]),r])).values()];
   const sports=[...new Set(p.records.filter(r=>(season==='all'||r.season===season)&&['Gold','Silver','Bronze'].includes(r.medal)).map(r=>r.sport))];
   return {id:p.id,name:p.name,total:summary.total,sports,countries:summary.nocs,records:[preferred(p.records[0]),...types.map(preferred)]};
  });
 assert.equal(output.lists[season].length,60);
 assert.equal(new Set(output.lists[season].map(r=>r.id)).size,60);
}
assert.deepEqual(['all','Summer'].map(k=>[output.lists[k][0].id,output.lists[k][0].total]),[['id:94406',28],['id:94406',28]]);
assert(output.lists.Winter.some(p=>p.id==='id:11943'&&p.total===15),'Verified Bjørgen career must have 15 medals');
const premium=fs.readFileSync('public/premium.js','utf8');
const rankingSource=premium.slice(premium.indexOf('function rankHomeScope(){'),premium.indexOf('function renderRankedProfiles(){'));
const rankedPeople=medalists.map(p=>({...p,summary:api.summarizePerson(p,p.records)}));
const run=new Function('personList','summarizePerson','profileSeason','profileSport','profileCountry','profileRankings','profilesReady','PROFILE_LIMIT',rankingSource+'return rankHomeScope();');
for(const [sport,season,country,id,total] of [['Cross Country Skiing','Winter','','id:11943',15],['Gymnastics','Summer','','id:67046',18],['Cross Country Skiing','Winter','NOR','id:11943',15]]){
 const ranked=run(rankedPeople,api.summarizePerson,season,sport,country,new Map(),true,60);
 assert.equal(ranked.length,60);
 assert.equal(ranked[0].summary.total,total,sport);
 assert.equal(ranked[0].p.id,id,sport);
 assert(ranked.every(x=>x.sports.length===1&&x.sports[0]===sport));
 if(country)assert(ranked.every(x=>x.countries.length===1&&x.countries[0]===country));
 console.log('HOME SPORT RANK',sport,ranked[0].p.name,ranked[0].summary.total,ranked.length,country);
}
// Verify exact country/sport/season combinations using the full corrected archive,
// not the homepage's global top 60. Compare independent medal sets for every card.
function independentRank(season,sport,noc){
 const a=[];
 for(const p of rankedPeople){
  const scoped=p.records.filter(r=>(season==='all'||r.season===season)&&(!sport||r.sport===sport)&&(!noc||r.noc===noc));
  const keys=new Set(),m={Gold:0,Silver:0,Bronze:0};
  for(const r of scoped){if(!Object.hasOwn(m,r.medal))continue;const key=[r.year,r.season,r.sport,r.event,r.medal].join('|');if(keys.has(key))continue;keys.add(key);m[r.medal]++}
  if(keys.size)a.push({id:p.id,name:p.name,total:keys.size,g:m.Gold,s:m.Silver,nocs:[...new Set(scoped.map(r=>r.noc).filter(Boolean))]})
 }
 return a.sort((a,b)=>b.total-a.total||b.g-a.g||b.s-a.s||a.name.localeCompare(b.name,'sv')).slice(0,60)
}
for(const [season,sport,noc] of [['all','','SWE'],['Summer','','SWE'],['Winter','','SWE'],['all','','NOR'],['Winter','Cross Country Skiing','SWE'],['Summer','Gymnastics','URS'],['all','','URS'],['Winter','Swimming','SWE']]){
 const actual=run(rankedPeople,api.summarizePerson,season,sport,noc,new Map(),true,60),expected=independentRank(season,sport,noc)
 assert.deepEqual(actual.map(x=>[x.p.id,x.summary.total]),expected.map(x=>[x.id,x.total]));
 assert(actual.every(x=>x.countries.length===1&&x.countries[0]===noc));
 if(noc==='URS'&&sport==='Gymnastics')assert.equal(actual[0].p.id,'id:67046');
 console.log('HOME COUNTRY RANK',season,sport||'all',noc,actual[0]?.p?.name||'empty',actual[0]?.summary?.total||0,actual.length)
}
const multi=rankedPeople.find(p=>new Set(p.records.filter(r=>['Gold','Silver','Bronze'].includes(r.medal)).map(r=>r.noc).filter(Boolean)).size>1);
assert(multi,'Need multi-NOC medalist regression');
const multiCountries=[...new Set(multi.records.filter(r=>['Gold','Silver','Bronze'].includes(r.medal)).map(r=>r.noc).filter(Boolean))];
const multiFull=run([multi],api.summarizePerson,'all','','',new Map(),true,60)[0];
assert(multiCountries.every(n=>multiFull.countries.includes(n)));
for(const noc of multiCountries){const r=run([multi],api.summarizePerson,'all','',noc,new Map(),true,60)[0];assert.deepEqual(r.countries,[noc]);assert.equal(r.summary.total,api.summarizePerson(multi,multi.records.filter(x=>x.noc===noc)).total);assert(r.summary.total<multiFull.summary.total)}
console.log('HOME MULTI NOC',multi.p?.name||multi.name,multi.id,multiCountries,multiFull.summary.total);
assert(output.lists.all.find(x=>x.id==='id:67046').countries.includes('URS'));
assert(output.countries.some(x=>x.noc==='SWE')&&output.countries.some(x=>x.noc==='NOR')&&output.countries.some(x=>x.noc==='URS'));

const patchLoad="(preparedFallback?Promise.resolve(preparedFallback.names):fetch('./athlete-name-patches.json',{priority:'low'}).then(x=>{if(!x.ok)throw Error('Name patches unavailable');return x.json()}))";
const noInline=html.replace(names,'let verifiedResultNames=[];')
 .replace('<meta charset="utf-8">','<meta charset="utf-8"><link rel="preload" href="./ski.webp" as="image" fetchpriority="high"><link rel="preload" href="./home-profiles.json" as="fetch" crossorigin fetchpriority="high">')
 .replace("return x})]).then(r=>","return x}),"+patchLoad+"]).then(r=>")
 .replace("return r[0]?.status==='fulfilled'&&r[3]?.status==='fulfilled'","return r[0]?.status==='fulfilled'&&r[3]?.status==='fulfilled'&&r[4]?.status==='fulfilled'")
 .replace('const resultNameAudit=applyResultNameCorrections(athletes);',"if(r[4]?.status==='fulfilled'&&Array.isArray(r[4].value))verifiedResultNames=r[4].value;else console.warn('Verified name patches unavailable');const resultNameAudit=applyResultNameCorrections(athletes);");
assert.notEqual(noInline,html);
assert(noInline.includes(patchLoad));
assert(noInline.includes('verifiedResultNames=r[4].value'));
assert(Buffer.byteLength(noInline)<500000);
fs.writeFileSync('public/athlete-name-patches.json',JSON.stringify(effectivePatches)+'\n');
fs.writeFileSync('public/home-profiles.json',JSON.stringify(output)+'\n');
const {versionResultAssets}=require('./version_result_assets.cjs');
const {prepareArchive}=require('./prepared_archive.cjs');
const medals=api.csv(fs.readFileSync(process.argv[3],'utf8')),editions=api.csv(fs.readFileSync(process.argv[4],'utf8'));
// The compact search files use the exact same aliases, normalization and ranking as the full archive.
const namesSource=slice('function nameSearchForms(','function nameSearchText(');
const slowNameSearch=new Function(namesSource.split('\n').filter(line=>!line.includes('const folded=raw.replace')).join('\n')+'return nameSearchForms;')();
const examples=['Zou Shiming','JOHN O’NEIL','M. J. Smith, II','Jose Alvarez','Östberg','Klaebo','Klæbo','Kläbo','Łukasz','中文','A B','   ','A-B','A\tB','ß'];
for(const example of examples)assert.deepEqual(api.nameSearchForms(example),slowNameSearch(example));
const prepared=prepareArchive({records,medals,editions,registry,repairs,reallocations,corrections,names:effectivePatches,identityMap:api.verifiedProfileIds,people:[...index.values()],nameForms:api.personNameForms,nameTerms:api.nameQueryTerms,summarize:api.summarizePerson});
let built=injectIdentityRegistry(noInline,registry,repairs,reallocations);
// Evidence is still published for the exact-version fallback, but no longer parsed on the home screen.
const evidenceFrom=built.indexOf('const reviewedIdentityRegistry='),evidenceTo=built.indexOf('\nfunction applyVerifiedEventReallocations',evidenceFrom);
assert(evidenceFrom>=0&&evidenceTo>evidenceFrom);
built=built.slice(0,evidenceFrom)+'let reviewedIdentityRegistry,reviewedIdentityResultRepairs,reviewedEventReallocations;'+built.slice(evidenceTo);
const fallbackCheck="if(preparedFallback.schema!==1)throw Error('Ogiltiga arkivkorrigeringar');";
assert.equal(built.split(fallbackCheck).length,2);
built=built.replace(fallbackCheck,fallbackCheck+'reviewedIdentityRegistry=preparedFallback.registry;reviewedIdentityResultRepairs=preparedFallback.repairs;reviewedEventReallocations=preparedFallback.reallocations;');
assert.equal(built.split('const preparedArchive=null;').length,2);
built=built.replace('const preparedArchive=null;','const preparedArchive='+JSON.stringify(prepared)+';');
const versioned=versionResultAssets(built,fs.readFileSync('public/premium.js','utf8'),fs.readFileSync('public/result-page.mjs','utf8'));
assert(Buffer.byteLength(versioned.html)<500000,'Home HTML must not contain identity evidence data');
fs.writeFileSync('public/premium.js',versioned.premium);
fs.writeFileSync('public/index.html',versioned.html);
console.log('HOME_PAYLOAD',JSON.stringify({namePatches:effectivePatches.length,before:Buffer.byteLength(html),after:Buffer.byteLength(noInline),profiles:Buffer.byteLength(JSON.stringify(output))}));
