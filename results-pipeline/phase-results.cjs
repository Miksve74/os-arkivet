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
function validatePhases(e){
 if(!e.phaseFormat){check(!e.rows.some(r=>r.stage||r.qualification||r.vaultScores),"phase data without format");return;}
 check(e.phaseFormat==="gymnastics-two-vault"&&e.resultType==="score","unsupported phase format");
 const rules=e.phaseRules;
 check(rules&&Number.isSafeInteger(rules.qualificationRows)&&rules.qualificationRows===e.rows.length&&Number.isSafeInteger(rules.finalists)&&rules.finalists>0&&Number.isSafeInteger(rules.maxPerNoc)&&rules.maxPerNoc>0&&/^\d{4}-\d{2}-\d{2}$/.test(rules.qualificationDate)&&/^\d{4}-\d{2}-\d{2}$/.test(rules.finalDate)&&rules.finalDate>=rules.qualificationDate,"missing phase rules or incomplete qualification");
 const names=new Set(),qr=new Set(),fr=new Set(),countries=new Map();
 let finals=0,eligible=0;
 for(const r of e.rows){
  const k=r.noc+"|"+r.name;check(!names.has(k),"duplicate phase participant");names.add(k);
  check(["qualification","final"].includes(r.stage)&&r.qualification&&typeof r.qualification.qualified==="boolean","missing qualification");
  const q=r.qualification;vaultScore(q);vaultScore(r);
  if(q.rank!==null){check(!qr.has(q.rank),"duplicate qualification rank (unsupported tie model)");qr.add(q.rank)}
  if(q.qualified){eligible++;check(q.status==="OK"&&r.stage==="final","qualified athlete missing final");}
  if(r.stage==="final"){
   check(q.qualified&&r.status==="OK"&&r.qualificationRank===q.rank,"final/qualification mismatch");
   check(!fr.has(r.rank),"duplicate final rank (unsupported tie model)");fr.add(r.rank);
   check(r.medal===({1:"Gold",2:"Silver",3:"Bronze"}[r.rank]||""),"final medal mismatch");
   countries.set(r.noc,(countries.get(r.noc)||0)+1);check(countries.get(r.noc)<=rules.maxPerNoc,"NOC final cap");finals++;
  }else{
   check(!q.qualified&&!r.medal&&r.rank===q.rank&&r.status===q.status&&r.score===q.score&&JSON.stringify(r.vaultScores)===JSON.stringify(q.vaultScores),"qualification-only mismatch");
  }
 }
 check(finals===rules.finalists&&eligible===finals,"incomplete final");
 for(let i=1;i<=qr.size;i++)check(qr.has(i),"qualification rank gap");
 for(let i=1;i<=fr.size;i++)check(fr.has(i),"final rank gap");
 const qOrder=e.rows.filter(r=>r.qualification.status==="OK").sort((a,b)=>a.qualification.rank-b.qualification.rank);
 const byNoc=new Map();let selected=0;
 for(const r of qOrder){const n=byNoc.get(r.noc)||0;const should=selected<rules.finalists&&n<rules.maxPerNoc;check(r.qualification.qualified===should,"qualification selection mismatch");if(should){selected++;byNoc.set(r.noc,n+1)}}
}
function fromVaultDraft(d,event){
 check(d.draftSchema==="gymnastics-vault-phases-1"&&Array.isArray(d.phases)&&d.phases.length===2,"bad draft");
 const [q,f]=d.phases;check(q.phase==="qualification"&&f.phase==="final"&&q.rows.length===q.expectedRows&&f.rows.length===f.expectedRows,"phase counts");
 check(d.year==="2024"&&d.eventLabel==="Women's Vault"&&q.expectedRows===20&&f.expectedRows===8,"unsupported source profile");
 const key=r=>r.noc+"|"+r.name, byQ=new Map(q.rows.map(r=>[key(r),r])), byF=new Map(f.rows.map(r=>[key(r),r]));
 check(byQ.size===q.rows.length&&byF.size===f.rows.length&&f.rows.every(r=>byQ.has(key(r))),"duplicate or unmatched phase identity");
 const fields=r=>({rank:r.rank,status:r.status,...(r.score==null?{}:{score:r.score,vaultScores:copy(r.vaultScores)})});
 const rows=q.rows.map(r=>{const final=byF.get(key(r));return {name:r.name,noc:r.noc,...fields(final||r),medal:final?.medal||"",stage:final?"final":"qualification",qualification:{...fields(r),qualified:r.qualified},...(final?{qualificationRank:final.qualificationRank}:{})}});
 const e={event,title:"Hopp, damer",date:f.date,sourcePage:"FIG qualification; official final p. 1",complete:true,expectedRows:q.expectedRows,resultType:"score",resultLabel:"Poäng",phaseFormat:"gymnastics-two-vault",phaseRules:{qualificationRows:q.expectedRows,finalists:8,maxPerNoc:2,qualificationDate:q.date,finalDate:f.date},rows};
 validatePhases(e);return e;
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
module.exports={validatePhases,fromVaultDraft,selftest};
