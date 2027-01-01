"use strict";
const fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
function slice(start,end){const a=html.indexOf(start),b=html.indexOf(end,a+start.length);assert(a>=0&&b>a);return html.slice(a,b)}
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
const api=new Function(src+'return {csv,athleteKey,summarizePerson,applyVerifiedBeijingTeamRows,applyVerifiedMedals,verifiedCorrections,applyVerifiedVancouverBiathlonMedals,removeVerifiedNonAthleteRows,correctParisGymnastNames,applyVerifiedMissingAthletes,splitKimHyunSoo,applyResultNameCorrections,resolveVerifiedNamePatches,linkKallaRecords,linkKenderesiRecords,applyVerifiedIdentitySplits,applyVerifiedDuplicateRows,linkVerifiedDuplicateProfiles,verifiedProfileIds};')();
function prepare(base,corrections){
 const records=api.csv(fs.readFileSync(base,'utf8'));
 const extras=JSON.parse(fs.readFileSync(corrections,'utf8'));
 for(const [fn,args] of [['applyVerifiedBeijingTeamRows',[]],['applyVerifiedMedals',[[...api.verifiedCorrections,...extras]]],['applyVerifiedVancouverBiathlonMedals',[]],['removeVerifiedNonAthleteRows',[]],['correctParisGymnastNames',[]],['applyVerifiedMissingAthletes',[]]]) {
  const result=api[fn](records,...args);assert.equal(result.unresolved.length,0,'Failed '+fn);
 }
 const {loadVerifiedReallocations,applyVerifiedEventReallocations}=require('./reallocations.cjs');const reallocationAudit=applyVerifiedEventReallocations(records,loadVerifiedReallocations());assert.deepEqual(reallocationAudit.unresolved,[]);
 const {loadVerifiedRepairs,applyVerifiedIdentityRepairs}=require('./repairs.cjs');const repairs=loadVerifiedRepairs();const repairAudit=applyVerifiedIdentityRepairs(records,repairs,api.applyVerifiedMedals);assert.equal(repairAudit.unresolved.length,0,'Identity-related result repairs failed');
 const kimSplitAudit=api.splitKimHyunSoo(records);assert.deepEqual(kimSplitAudit.unresolved,[]);
 const profiles=new Function(fs.readFileSync('public/top-profiles.mjs','utf8').replaceAll('export ','')+';return topProfiles;')();
 const nameData=JSON.parse(slice('const verifiedResultNames=','\nfunction applyResultNameCorrections(').slice('const verifiedResultNames='.length).trim().replace(/;$/,''));
 const {frontProfilePatches}=require('../data-validation/front_profile_patches.cjs');
 const effective=frontProfilePatches(records,nameData,profiles,api.resolveVerifiedNamePatches);
 api.applyResultNameCorrections(records,effective);
 api.linkKallaRecords(records);api.linkKenderesiRecords(records);const splitAudit=api.applyVerifiedIdentitySplits(records);assert.deepEqual(splitAudit.unresolved,[]);const duplicateAudit=api.applyVerifiedDuplicateRows(records);assert.deepEqual(duplicateAudit,{removed:1,already:0,unresolved:[]});
 return records;
}
if(require.main===module){
 const records=prepare(process.argv[2],process.argv[3]);
 fs.writeFileSync(process.argv[4],JSON.stringify(records.map(r=>Object.fromEntries(['id','name','originalName','nameAliases','sex','noc','sport','year','season','event','medal','age','canonicalAthleteId','sourceAthleteId'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]])))));
 console.log('Prepared corrected archive rows',records.length);
}
module.exports={prepare,api};
