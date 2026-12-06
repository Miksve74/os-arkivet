"use strict";
const check=(x,m)=>{if(!x)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
function vaultScore(r){
 if(r.status==="DNS"){check(r.rank===null&&r.score==null&&r.vaultScores==null,"DNS score/rank");return;}
 check(r.status==="OK"&&Number.isSafeInteger(r.rank)&&r.rank>0,"invalid vault rank/status");
 check(Number.isFinite(r.score)&&r.score>=0&&Array.isArray(r.vaultScores)&&r.vaultScores.length===2&&r.vaultScores.every(v=>Number.isFinite(v)&&v>=0&&Math.abs(v*1000-Math.round(v*1000))<1e-7),"invalid vault score");
 const [a,b]=r.vaultScores.map(v=>Math.round(v*1000));
 check(Math.abs(r.score*1000-Math.floor((a+b)/2))<1e-7,"vault average mismatch");
}
function allAroundScore(r,n){
 const v=r.apparatusScores;
 check(Array.isArray(v)&&v.length===n&&v.every(s=>s===null||Number.isFinite(s)&&s>=0&&Math.abs(s*1000-Math.round(s*1000))<1e-7),"invalid apparatus scores");
 if(r.status==="DNF"){check(r.rank===null&&r.score==null&&v.some(x=>x===null)&&v.some(x=>x!==null),"invalid incomplete all-around");return;}
 check(r.status==="OK"&&Number.isSafeInteger(r.rank)&&r.rank>0&&Number.isFinite(r.score)&&v.every(s=>s!==null),"invalid all-around score");
 check(Math.abs(r.score*1000-v.reduce((a,b)=>a+Math.round(b*1000),0))<1e-7,"all-around total mismatch");
}
function singleScore(r){
 if(r.status==="DNS"){check(r.rank===null&&r.score==null&&r.scoreParts==null,"DNS score/rank");return;}
 check(r.status==="OK"&&Number.isSafeInteger(r.rank)&&r.rank>0&&Number.isFinite(r.score)&&r.score>=0,"invalid single apparatus score");
 const p=r.scoreParts;check(p&&[p.difficulty,p.execution,p.penalty].every(x=>Number.isFinite(x)&&Math.abs(x*1000-Math.round(x*1000))<1e-7)&&p.difficulty>=0&&p.execution>=0&&p.execution<=10&&p.penalty<=0,"invalid D/E/penalty");
 check(Math.abs(r.score*1000-[p.difficulty,p.execution,p.penalty].reduce((n,x)=>n+Math.round(x*1000),0))<1e-7,"single apparatus total mismatch");
}
function checkSingleRanking(rows){
 const sorted=rows.filter(r=>r.status==="OK").sort((a,b)=>b.score-a.score||b.scoreParts.execution-a.scoreParts.execution||b.scoreParts.difficulty-a.scoreParts.difficulty);
 for(let i=0;i<sorted.length;i++){const r=sorted[i],p=sorted[i-1],tie=p&&r.score===p.score&&r.scoreParts.execution===p.scoreParts.execution&&r.scoreParts.difficulty===p.scoreParts.difficulty;check(r.rank===(tie?p.rank:i+1),"single apparatus rank/tie mismatch");}
}
function validatePhases(e){
 if(!e.phaseFormat){check(!e.rows.some(r=>r.stage||r.qualification||r.vaultScores||r.apparatusScores||r.scoreParts),"phase data without format");return;}
 check(["gymnastics-two-vault","gymnastics-all-around","gymnastics-single-apparatus"].includes(e.phaseFormat)&&e.resultType==="score","unsupported phase format");
 const rules=e.phaseRules;
 check(rules&&Number.isSafeInteger(rules.qualificationRows)&&rules.qualificationRows===e.rows.length&&Number.isSafeInteger(rules.finalists)&&rules.finalists>0&&Number.isSafeInteger(rules.maxPerNoc)&&rules.maxPerNoc>0&&/^\d{4}-\d{2}-\d{2}$/.test(rules.qualificationDate)&&/^\d{4}-\d{2}-\d{2}$/.test(rules.finalDate)&&rules.finalDate>=rules.qualificationDate,"missing phase rules or incomplete qualification");
 const aa=e.phaseFormat==="gymnastics-all-around",single=e.phaseFormat==="gymnastics-single-apparatus";
 if(aa)check(["VT,UB,BB,FX","FX,PH,SR,VT,PB,HB"].includes(rules.apparatus?.join(",")),"unsupported all-around apparatus list");
 const scoreCheck=single?singleScore:aa?r=>allAroundScore(r,rules.apparatus.length):vaultScore;
 const components=single?"scoreParts":aa?"apparatusScores":"vaultScores";
 const sharedCutoff=rules.sharedCutoff===true;
 if(sharedCutoff){
  check(single&&e.event==="Artistic Gymnastics Floor Exercise, Women"&&rules.qualificationDate==="2024-07-28"&&rules.finalDate==="2024-08-05"&&rules.finalists===9&&rules.qualificationRows===77,"unsupported qualification cutoff tie");
  const tied=e.rows.filter(r=>r.qualification.rank===8);
  check(tied.length===2&&tied.every(r=>r.qualification.qualified)&&e.rows.filter(r=>r.stage==="final").every(r=>r.qualification.rank<=8),"invalid ninth finalist");
 }else if(single)check(rules.finalists===8,"unsupported single apparatus finalist count");
 const sharedBronze=rules.sharedBronze===true;
 if(sharedBronze)check(single&&e.event==="Artistic Gymnastics Horizontal Bar, Men"&&rules.finalDate==="2024-08-05"&&rules.finalists===8,"unsupported final tie profile");
 const names=new Set(),qr=new Set(),fr=new Set(),countries=new Map();
 let finals=0,eligible=0;
 for(const r of e.rows){
  const k=r.noc+"|"+r.name;check(!names.has(k),"duplicate phase participant");names.add(k);
  check(["qualification","final"].includes(r.stage)&&r.qualification&&typeof r.qualification.qualified==="boolean","missing qualification");
  const q=r.qualification;scoreCheck(q);scoreCheck(r);
  if(q.rank!==null){if(!single)check(!qr.has(q.rank),"duplicate qualification rank (unsupported tie model)");qr.add(q.rank)}
  if(q.qualified){eligible++;check(q.status==="OK"&&r.stage==="final","qualified athlete missing final");}
  if(r.stage==="final"){
   check(q.qualified&&r.status==="OK"&&r.qualificationRank===q.rank,"final/qualification mismatch");
   check(!fr.has(r.rank)||(sharedBronze&&r.rank===3),"duplicate final rank (unsupported tie model)");fr.add(r.rank);
   check(r.medal===({1:"Gold",2:"Silver",3:"Bronze"}[r.rank]||""),"final medal mismatch");
   countries.set(r.noc,(countries.get(r.noc)||0)+1);check(countries.get(r.noc)<=rules.maxPerNoc,"NOC final cap");finals++;
  }else{
   check(!q.qualified&&!r.medal&&r.rank===q.rank&&r.status===q.status&&r.score===q.score&&JSON.stringify(r[components])===JSON.stringify(q[components]),"qualification-only mismatch");
  }
 }
 check(finals===rules.finalists&&eligible===finals,"incomplete final");
 if(single){checkSingleRanking(e.rows.map(r=>r.qualification));checkSingleRanking(e.rows.filter(r=>r.stage==="final"));}else for(let i=1;i<=qr.size;i++)check(qr.has(i),"qualification rank gap");
 if(sharedBronze){
  const bronze=e.rows.filter(r=>r.stage==="final"&&r.rank===3);
  check(bronze.length===2&&bronze.every(r=>r.medal==="Bronze")&&fr.size===7&&!fr.has(4)&&[1,2,3,5,6,7,8].every(r=>fr.has(r)),"invalid shared bronze");
 }else for(let i=1;i<=fr.size;i++)check(fr.has(i),"final rank gap");
 const qOrder=e.rows.filter(r=>r.qualification.status==="OK").sort((a,b)=>a.qualification.rank-b.qualification.rank);
 const byNoc=new Map();let selected=0;
 for(const r of qOrder){const n=byNoc.get(r.noc)||0;const should=selected<rules.finalists&&n<rules.maxPerNoc;check(r.qualification.qualified===should,"qualification selection mismatch");if(should){selected++;byNoc.set(r.noc,n+1)}}
}
function fromVaultDraft(d,event){
 check(d.draftSchema==="gymnastics-vault-phases-1"&&Array.isArray(d.phases)&&d.phases.length===2,"bad draft");
 const [q,f]=d.phases;check(q.phase==="qualification"&&f.phase==="final"&&q.rows.length===q.expectedRows&&f.rows.length===f.expectedRows,"phase counts");
 const profiles={"2024":{rows:20,qualification:"2024-07-28",final:"2024-08-03",sourcePage:"FIG qualification; official final p. 1"},"2016":{rows:19,qualification:"2016-08-07",final:"2016-08-14",sourcePage:"GAW002900_73J revised 13 Aug 2016; GAW002100_73J p. 1"}};
 const profile=profiles[d.year];
 check(profile&&d.eventLabel==="Women's Vault"&&q.expectedRows===profile.rows&&f.expectedRows===8&&q.date===profile.qualification&&f.date===profile.final,"unsupported source profile");
 const key=r=>r.noc+"|"+r.name, byQ=new Map(q.rows.map(r=>[key(r),r])), byF=new Map(f.rows.map(r=>[key(r),r]));
 check(byQ.size===q.rows.length&&byF.size===f.rows.length&&f.rows.every(r=>byQ.has(key(r))),"duplicate or unmatched phase identity");
 const fields=r=>({rank:r.rank,status:r.status,...(r.score==null?{}:{score:r.score,vaultScores:copy(r.vaultScores)})});
 const rows=q.rows.map(r=>{const final=byF.get(key(r));return {name:r.name,noc:r.noc,...fields(final||r),medal:final?.medal||"",stage:final?"final":"qualification",qualification:{...fields(r),qualified:r.qualified},...(final?{qualificationRank:final.qualificationRank}:{})}});
 const e={event,title:"Hopp, damer",date:f.date,sourcePage:profile.sourcePage,complete:true,expectedRows:q.expectedRows,resultType:"score",resultLabel:"Poäng",phaseFormat:"gymnastics-two-vault",phaseRules:{qualificationRows:q.expectedRows,finalists:8,maxPerNoc:2,qualificationDate:q.date,finalDate:f.date},rows};
 validatePhases(e);return e;
}
function rioSelftest(d){
 const e=fromVaultDraft(d,"Gymnastics Women\'s Horse Vault");let tests=0;
 check(e.rows.length===19&&e.rows.filter(r=>r.stage==="final").length===8,"Rio count");tests++;
 const mc=e.rows.find(r=>r.name==="Courtney McGregor");check(mc.qualification.rank===13&&mc.qualification.score===14.533&&mc.qualification.vaultScores[1]===14.4,"Rio appeal regression");tests++;
 const b=copy(d);b.phases[0].rows.pop();let rejected=false;try{fromVaultDraft(b,e.event)}catch{rejected=true}check(rejected,"missing Rio row accepted");tests++;
 const c=copy(d);c.year="2012";rejected=false;try{fromVaultDraft(c,e.event)}catch{rejected=true}check(rejected,"unsupported edition accepted");tests++;
 return tests;
}
function selftest(d){
 const e=fromVaultDraft(d,"Artistic Gymnastics Vault, Women");let tests=0;
 check(e.rows.length===20&&e.rows.filter(r=>r.stage==="final").length===8&&e.rows.filter(r=>r.status==="DNS").length===1,"fixture count");tests++;
 for(const change of [x=>x.rows.pop(),x=>x.rows[0].score=99,x=>x.rows[0].qualificationRank=2,x=>x.rows[3].medal="Gold",x=>x.rows[19].rank=20,x=>x.rows[0].qualification.qualified=false,x=>x.rows[1].qualification.rank=1,x=>delete x.phaseFormat]){
  const b=copy(e);change(b);let rejected=false;try{validatePhases(b)}catch{rejected=true}check(rejected,"negative test accepted "+tests);tests++;
 }
 return tests;
}
if(require.main===module){const fs=require("node:fs");console.log("GYMNASTICS PHASE TESTS",selftest(JSON.parse(fs.readFileSync("results-drafts/2024-gymnastics-women-vault-phases.json","utf8"))));}
module.exports={validatePhases,fromVaultDraft,selftest,rioSelftest};
