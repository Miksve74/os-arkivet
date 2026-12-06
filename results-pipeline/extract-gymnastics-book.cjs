"use strict";
// Read-only factual extraction from the official results book text layer.
// This produces private review candidates, never publication-ready import batches.
const {parse}=require("./extract-paris-apparatus.cjs");
const check=(x,m)=>{if(!x)throw Error(m)};
const labels={MFX:"Floor Exercise",MPH:"Pommel Horse",MSR:"Rings",MPB:"Parallel Bars",MHB:"Horizontal Bar",WUB:"Uneven Bars",WBB:"Balance Beam",WFX:"Floor Exercise"};
const books={
 "2020":"https://static.usagym.org/PDFs/Results/Olympics_2020_CompleteResults.pdf",
 "2024":"https://www.gymnastics.sport/asset.php?id=fidb_16652"
};
function indexPages(text){
 const groups=new Map();
 for(const [index,page] of text.split("\f").entries()){
  const m=page.match(/\bGAR([MW])1AP([A-Z]{2})-+(QUAL|FNL)-+_?73I\b/i);
  if(!m)continue;
  const event=(m[1]+m[2]).toUpperCase(),phase=m[3].toUpperCase();
  if(!labels[event])continue;
  const pg=page.match(/\bPage\s+(\d+)\s*\/\s*(\d+)\b/i);
  check(pg,"missing page count: "+event+" "+phase);
  const k=event+":"+phase,a=groups.get(k)||[];
  a.push({pdfPage:index+1,part:+pg[1],parts:+pg[2],text:page});
  groups.set(k,a);
 }
 return groups;
}
function phasePages(groups,k){
 const a=groups.get(k)||[];
 check(a.length,"missing report "+k);
 const n=a[0].parts;
 check(n>0&&n<=10&&a.length===n&&a.every(p=>p.parts===n),"incomplete/duplicate report "+k);
 const sorted=[...a].sort((a,b)=>a.part-b.part);
 check(sorted.every((p,i)=>p.part===i+1),"page number gap "+k);
 const phase=k.endsWith(":QUAL")?"qualification":"final";
 const text=sorted.map(p=>p.text).join("\n").replace(/^(\s*)=(\d{1,2})(?=\s+\d{3}\s)/gm,"$1$2");
 const rows=parse(text,phase);
 check(rows.length>0,"empty report "+k);
 return {pages:sorted.map(p=>p.pdfPage),rows};
}
function ranks(rows){
 const a=rows.filter(r=>r.status==="OK").sort((x,y)=>x.rank-y.rank);
 check(a.length,"no completed results");
 const seen=new Set(a.map(r=>r.bib));
 check(seen.size===a.length,"duplicate ranked bib");
 for(let i=0;i<a.length;i++){
  const p=a[i-1],r=a[i];
  const tie=p&&r.score===p.score&&r.scoreParts.execution===p.scoreParts.execution&&r.scoreParts.difficulty===p.scoreParts.difficulty;
  check(r.rank===(tie?p.rank:i+1),"rank or tie gap at "+r.sourceName);
  if(p)check(r.score<p.score||r.score===p.score&&(r.scoreParts.execution<p.scoreParts.execution||r.scoreParts.execution===p.scoreParts.execution&&r.scoreParts.difficulty<=p.scoreParts.difficulty),"rank/score order at "+r.sourceName);
 }
}
function candidate(groups,year,id){
 const q=phasePages(groups,id+":QUAL"),f=phasePages(groups,id+":FNL");
 ranks(q.rows);ranks(f.rows);
 check(q.rows.length>=f.rows.length&&[8,9].includes(f.rows.length),"unexpected final count");
 const byQ=new Map(q.rows.map(r=>[r.bib,r])),warnings=[];
 for(const r of f.rows){
  const before=byQ.get(r.bib);
  check(before&&before.sourceName===r.sourceName&&before.noc===r.noc&&before.rank===r.qualificationRank,"unmatched final bib "+r.bib);
  if(!before.qualified)warnings.push("Reserve/substitution requires review: "+r.sourceName);
 }
 for(const r of q.rows.filter(r=>r.qualified))if(!f.rows.some(x=>x.bib===r.bib))warnings.push("Qualified but missing in final: "+r.sourceName);
 const noc=new Map();for(const r of f.rows){const n=(noc.get(r.noc)||0)+1;check(n<=2,"final NOC cap");noc.set(r.noc,n)}
 return {draftSchema:"gymnastics-apparatus-book-candidate-1",sourceVerified:false,year,season:"Summer",discipline:"Artistic Gymnastics",sourceUrl:books[year],reportId:id,eventLabel:labels[id]+", "+(id[0]==="M"?"Men":"Women"),qualification:q,final:f,warnings,reviewRequired:["Confirm complete counts and final substitutions against independent source","Map exact raw event label and athlete IDs including historical NOCs","Review rights/provenance and medal consistency; do not infer medal changes"]};
}
function extractBook(text,year){
 check(books[year],"unsupported official results book");
 const groups=indexPages(text),drafts=[],failures=[];
 for(const id of Object.keys(labels)){
  try{drafts.push(candidate(groups,year,id));}
  catch(e){failures.push({id,reason:e.message});}
 }
 return {year,drafts,failures};
}
function selftest(){
 const a="1 101 TEST One AAA 5.000 9.000 14.000 Q\n2 102 TEST Two BBB 5.000 8.000 13.000 Q\n";
 const p=(s,i,n)=>s+"\nGARM1APFX-----------QUAL--------_73I 1\nPage "+i+"/"+n;
 const groups=indexPages(p(a,1,2)+"\f"+p("3 103 TEST Three CCC 5.000 7.000 12.000",2,2));
 check(phasePages(groups,"MFX:QUAL").rows.length===3,"multipage fixture");
 check(phasePages(groups,"MFX:QUAL").rows[0].qualificationCode==="Q","printed code missing");
 ranks(phasePages(groups,"MFX:QUAL").rows);
 let n=3;const reject=fn=>{let b=false;try{fn()}catch{b=true}check(b,"negative accepted");n++};
 reject(()=>phasePages(indexPages(p(a,1,2)),"MFX:QUAL"));
 reject(()=>phasePages(indexPages(p(a,1,2)+"\f"+p(a,1,2)),"MFX:QUAL"));
 reject(()=>phasePages(indexPages(p(a.replace("14.000","14.001"),1,1)),"MFX:QUAL"));
 reject(()=>ranks([{bib:1,status:"OK",rank:2,score:14,scoreParts:{execution:9,difficulty:5}}]));
 const r=extractBook(p(a,1,1),"2020");check(r.failures.length===8&&r.drafts.length===0,"partial book must not yield candidates");n++;
 return n;
}
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),[year,input,out]=process.argv.slice(2);
 if(year==="--selftest")console.log("BOOK EXTRACTION TESTS",selftest());
 else{
  check(year&&input&&out,"Usage: node extract-gymnastics-book.cjs YEAR book.txt output-directory");
  const r=extractBook(fs.readFileSync(input,"utf8"),year);
  fs.mkdirSync(out,{recursive:true});
  for(const d of r.drafts)fs.writeFileSync(path.join(out,year+"-"+d.reportId+".json"),JSON.stringify(d,null,2)+"\n");
  const report={year,sourceUrl:books[year],candidates:r.drafts.map(d=>({event:d.eventLabel,qualificationRows:d.qualification.rows.length,finalRows:d.final.rows.length,pages:[...d.qualification.pages,...d.final.pages],warnings:d.warnings})),failures:r.failures};
  fs.writeFileSync(path.join(out,year+"-report.json"),JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify(report,null,2));
  check(r.drafts.length>0,"no parseable event reports; review needed");
 }
}
module.exports={extractBook,indexPages,phasePages,selftest};
