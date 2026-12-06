"use strict";
// One approved Tokyo artifact, five independent source-backed event profiles.
// Exact tokens / previously reviewed aliases only. Unknown identities stay in inbox.
const {validatePhases}=require("./phase-results.cjs");
const {parseCsv,prepare}=require("./import.cjs");
const check=(x,m)=>{if(!x)throw Error(m)};
const sourceUrl="https://static.usagym.org/PDFs/Results/Olympics_2020_CompleteResults.pdf";
const profiles={
 MFX:{label:"Floor Exercise",legacy:"Floor Exercise",title:"Fristående, herrar",n:70,starts:68,date:"2021-08-01",pages:[55,56,110],medals:[["DOLGOPYAT Artem","ISR",14.933],["ZAPATA Rayderley","ESP",14.933],["XIAO Ruoteng","CHN",14.766]]},
 MPH:{label:"Pommel Horse",legacy:"Pommelled Horse",title:"Bygelhäst, herrar",n:76,starts:74,date:"2021-08-01",pages:[57,58,111],medals:[["WHITLOCK Max","GBR",15.583],["LEE Chih Kai","TPE",15.4],["KAYA Kazuma","JPN",14.9]]},
 MSR:{label:"Rings",legacy:"Rings",title:"Ringar, herrar",n:75,starts:72,date:"2021-08-02",pages:[59,60,112],medals:[["LIU Yang","CHN",15.5],["YOU Hao","CHN",15.3],["PETROUNIAS Eleftherios","GRE",15.2]]},
 MPB:{label:"Parallel Bars",legacy:"Parallel Bars",title:"Barr, herrar",n:73,starts:70,date:"2021-08-03",pages:[63,64,114],medals:[["ZOU Jingyuan","CHN",16.233],["DAUSER Lukas","GER",15.7],["ARICAN Ferhat","TUR",15.633]]},
 MHB:{label:"Horizontal Bar",legacy:"Horizontal Bar",title:"Räck, herrar",n:74,starts:71,date:"2021-08-03",pages:[65,66,115],medals:[["HASHIMOTO Daiki","JPN",15.066],["SRBIC Tin","CRO",14.9],["NAGORNYY Nikita","ROC",14.533]]}
};
const tokens=s=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).sort().join("|");
const aliasKey=(noc,name)=>noc+"|"+tokens(name);
function approvedAliases(processed){
 const map=new Map();
 function add(noc,from,to){const k=aliasKey(noc,from);let set=map.get(k)||new Set();set.add(tokens(to));map.set(k,set);}
 for(const b of processed)if(b.year==="2024"&&b.sport==="Gymnastics"&&b.sourceVerified===true){
  for(const e of b.events)for(const r of e.rows)if(r.reviewedAlias?.evidence&&r.reviewedAlias?.rawName)add(r.noc,r.name,r.reviewedAlias.rawName);
 }
 // Independent Tokyo medal list corroborates this romanisation.
 add("ROC","NAGORNYY Nikita","Nikita Nagorny");
 return map;
}
function identity(r,raw,aliases){
 const allowed=new Set([tokens(r.sourceName),...(aliases.get(aliasKey(r.noc,r.sourceName))||[])]);
 const candidates=raw.filter(a=>a.noc===r.noc&&a.id&&allowed.has(tokens(a.name)));
 const ids=[...new Set(candidates.map(a=>a.id))];
 // No approximate matching, no NOC change, no selection based on medal alone.
 return ids.length===1&&new Set(candidates.map(a=>a.name)).size===1?candidates[0].name:r.sourceName;
}
function convert(id,d,raw,aliases){
 const p=profiles[id];check(p&&d.reportId===id&&d.year==="2020"&&d.season==="Summer"&&d.sourceUrl===sourceUrl&&d.sourceVerified===false&&d.draftSchema==="gymnastics-apparatus-book-candidate-1","unexpected source artifact");
 check(Array.isArray(d.warnings)&&!d.warnings.length,"substitution review required");
 const q=d.qualification.rows,f=d.final.rows;
 check(JSON.stringify([...d.qualification.pages,...d.final.pages])===JSON.stringify(p.pages),"wrong source pages");
 check(q.length===p.n&&q.filter(r=>r.status==="OK").length===p.starts&&q.every(r=>["OK","DNS"].includes(r.status))&&f.length===8,"source participant count mismatch");
 for(let i=0;i<3;i++){const r=f.find(r=>r.rank===i+1),[name,noc,score]=p.medals[i];check(r&&r.sourceName===name&&r.noc===noc&&r.score===score,"medal anchor mismatch "+id);}
 const names=["Artistic Gymnastics "+p.label+", Men","Gymnastics Men's "+p.legacy,"Gymnastics Men's "+p.label];
 const events=[...new Set(raw.filter(r=>r.year==="2020"&&r.season==="Summer"&&r.sport==="Gymnastics"&&names.includes(r.event)).map(r=>r.event))];
 check(events.length===1,"exact raw event mapping ambiguous/missing "+id);
 const ev=events[0],scope=raw.filter(r=>r.year==="2020"&&r.season==="Summer"&&r.sport==="Gymnastics"&&r.event===ev);
 const fm=new Map(f.map(r=>[r.bib,r]));
 check(fm.size===8&&new Set(q.map(r=>r.bib)).size===p.n,"duplicate bib");
 const fields=r=>({rank:r.rank,status:r.status,...(r.score==null?{}:{score:r.score,scoreParts:r.scoreParts})});
 const rows=q.map(r=>{
  const fin=fm.get(r.bib);
  check(!!fin===r.qualified,"qualification/final mismatch");
  if(fin)check(fin.sourceName===r.sourceName&&fin.noc===r.noc&&fin.qualificationRank===r.rank,"bib identity mismatch");
  return {name:identity(r,scope,aliases),sourceName:r.sourceName,sourceBib:r.bib,noc:r.noc,...fields(fin||r),medal:fin?(["Gold","Silver","Bronze"][fin.rank-1]||""):"",stage:fin?"final":"qualification",qualification:{...fields(r),qualified:r.qualified},...(fin?{qualificationRank:r.rank}:{})};
 });
 const e={event:ev,title:p.title,date:p.date,sourcePage:p.pages.join(", "),complete:true,expectedRows:p.n,resultType:"score",resultLabel:"Poäng",phaseFormat:"gymnastics-single-apparatus",phaseRules:{qualificationRows:p.n,finalists:8,maxPerNoc:2,qualificationDate:"2021-07-24",finalDate:p.date},rows};
 validatePhases(e);
 return {schema:1,year:"2020",season:"Summer",sport:"Gymnastics",sourceUrl,source:"Official Tokyo 2020 results book, V1 3 August 2021, pages "+p.pages.join(", ")+". Independent factual extraction by OS Gymnastics Book Drafts run 47698304086, artifact 16007273809. Source page screenshots reviewed and all five event starter counts, medal order/NOCs cross-checked against https://www.olympedia.org/editions/61/sports/GAR . Names mapped by exact tokens or explicitly reviewed name variants; unresolved IDs remain subject to import review.",rights:"Independent factual extraction of official competition scores, ranks and participant facts; no source prose, images or original layout reused. Secondary source used only to corroborate counts and medal order.",sourceVerified:true,note:p.starts+" startande, "+(p.n-p.starts)+" DNS, åtta finalister. Tokyo 2020 genomfördes 2021.",events:[e]};
}
function selftest(){
 const a={sourceName:"DOE Jane",noc:"AAA"},r={name:"Jane Doe",noc:"AAA",id:"1"},alias=new Map();
 check(identity(a,[r],alias)==="Jane Doe","exact reorder");
 check(identity(a,[r,{...r,id:"2"}],alias)==="DOE Jane","ambiguous");
 check(identity(a,[{...r,noc:"BBB"}],alias)==="DOE Jane","wrong NOC");
 check(identity(a,[{...r,name:"Jan Doe"}],alias)==="DOE Jane","no fuzzy");
 alias.set(aliasKey("AAA","DOE Jane"),new Set([tokens("Janie Doe")]));
 check(identity(a,[{...r,name:"Janie Doe"}],alias)==="Janie Doe","reviewed alias");
 check(identity(a,[r,{...r,id:"2",name:"Janie Doe"}],alias)==="DOE Jane","conflicting alias");
 return 6;
}
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),[dir,csv]=process.argv.slice(2);
 if(dir==="--selftest")console.log("TOKYO PROMOTION TESTS",selftest());
 else{
  check(dir&&csv,"Usage: promote-tokyo-men.cjs artifact-directory pinned.csv");
  selftest();
  const raw=parseCsv(fs.readFileSync(csv,"utf8"));
  const processed=fs.readdirSync("results-processed").filter(n=>n.endsWith(".json")).map(n=>JSON.parse(fs.readFileSync(path.join("results-processed",n),"utf8")));
  const aliases=approvedAliases(processed),ready=[],reports=[];
  const html=fs.readFileSync("public/index.html","utf8");
  const registry=JSON.parse(html.match(/const resultFiles\s*=\s*(\{[^\n]*\})\s*;/)[1]);
  const known=Object.values(registry).map(u=>JSON.parse(fs.readFileSync(path.join("public",u),"utf8")));
  const old=known.find(d=>d.year==="2020"&&d.season==="Summer"&&d.sport==="Gymnastics")||null;
  for(const id of Object.keys(profiles)){
   const d=JSON.parse(fs.readFileSync(path.join(dir,"2020-"+id+".json"),"utf8"));
   const b=convert(id,d,raw,aliases),target="results-inbox/2020-gymnastics-men-"+id.toLowerCase()+".json";
   check(!fs.existsSync(target)&&!fs.existsSync(target.replace("results-inbox","results-processed")),"batch already exists");
   const result=prepare(b,raw,registry,old,known);
   reports.push({id,event:b.events[0].event,sourceRows:b.events[0].rows.length,matched:result.matched,dns:result.dns,issues:result.issues});
   ready.push({target,b});
  }
  // All five source profiles must be validated before any file is written.
  for(const {target,b} of ready)fs.writeFileSync(target,JSON.stringify(b,null,2)+"\n",{flag:"wx"});
  console.log(JSON.stringify({reports},null,2));
 }
}
module.exports={selftest,convert,identity,approvedAliases};
