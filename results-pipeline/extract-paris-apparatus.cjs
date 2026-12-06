"use strict";
// Paris 2024 Omega non-vault apparatus text profile. Output is a draft until source review.
const check=(v,m)=>{if(!v)throw Error(m)};
const profiles={
 PB:{label:"Parallel Bars",title:"Barr, herrar",n:66,dns:1,firstPage:8,lastPage:9,secondary:"https://www.gymart.org/en/events/2024-olympic-games-paris/men/apparatus/parallelbars",finalSecondary:"https://www.gymart.org/en/events/2024-olympic-games-paris/men/apparatus-finals/apparatus/parallelbars"},
 HB:{label:"Horizontal Bar",title:"Räck, herrar",n:68,dns:1,firstPage:10,lastPage:11,secondary:"https://www.gymart.org/en/events/2024-olympic-games-paris/men/apparatus/highbar",finalSecondary:"https://www.olympedia.org/results/2012243",sharedBronze:true}
};
const norm=s=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).sort().join(" ");
function displayName(source,noc,known){
 const matches=[...new Set(known.filter(r=>r.noc===noc&&norm(r.name)===norm(source)).map(r=>r.name))];
 check(matches.length<=1,"ambiguous display name "+source);
 if(matches.length)return matches[0];
 const parts=source.split(/\s+/),ix=parts.findIndex(w=>/[a-z]/.test(w)&&!["van","den","de","der"].includes(w));
 check(ix>0,"unrecognised name order "+source);
 const surname=parts.slice(0,ix).map(w=>w===w.toUpperCase()?w[0]+w.slice(1).toLowerCase():w).join(" ");
 const given=parts.slice(ix).join(" ");
 return ["CHN","JPN","KOR","TPE","HKG","PRK"].includes(noc)?surname+" "+given:given+" "+surname;
}
function parse(text,phase){
 const rows=[];
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim().replace(/\s+/g," ");
  if(!/^\d{1,3} /.test(line))continue;
  const dns=line.match(/^(\d{3}) (.+?) ([A-Z]{3}) DNS$/);
  if(dns){check(phase==="qualification","DNS final unsupported");rows.push({bib:+dns[1],sourceName:dns[2],noc:dns[3],rank:null,status:"DNS",qualified:false});continue;}
  const m=line.match(/^(\d{1,2}) (\d{3}) (.+?) ([A-Z]{3}) (\d+\.\d{3}) (\d+\.\d{3})(?: (-\d+\.\d{1,3}))? (\d+\.\d{3})(?: (.*))?$/);
  if(!m){check(!/^\d{1,2} \d{3} |^\d{3} .+ [A-Z]{3} /.test(line),"unparsed candidate "+line);continue;}
  const [,rank,bib,sourceName,noc,d,e,p="0",total,tail=""]=m;
  const ms=x=>Math.round(Number(x)*1000);
  check(ms(d)+ms(e)+ms(p)===ms(total),"score sum "+line);
  const fields={bib:+bib,sourceName,noc,rank:+rank,status:"OK",score:+total,scoreParts:{difficulty:+d,execution:+e,penalty:+p}};
  if(phase==="qualification"){check(/^(?:Q|NR|R[1-3])?$/.test(tail),"unknown qualification code");fields.qualified=tail==="Q";fields.qualificationCode=tail;}
  else{check(/^\d{1,2} [1-9]$/.test(tail),"missing final qualification rank/order");const [qr,order]=tail.split(" ").map(Number);fields.qualificationRank=qr;fields.startOrder=order;}
  rows.push(fields);
 }
 check(new Set(rows.map(r=>r.bib)).size===rows.length,"duplicate bib");
 return rows;
}
function build(code,qualText,finalText,known=[]){
 const p=profiles[code];check(p,"unsupported profile");
 const q=parse(qualText,"qualification"),f=parse(finalText,"final"),fm=new Map(f.map(r=>[r.bib,r]));
 check(q.length===p.n&&q.filter(r=>r.status==="DNS").length===p.dns&&f.length===8&&new Set(f.map(r=>r.startOrder)).size===8,"source row count");
 const fields=({rank,status,score,scoreParts})=>({rank,status,...(score==null?{}:{score,scoreParts})});
 const rows=q.map(r=>{
  const fin=fm.get(r.bib);
  check(!!fin===r.qualified,"printed Q/final mismatch");
  if(fin)check(fin.sourceName===r.sourceName&&fin.noc===r.noc&&fin.qualificationRank===r.rank,"bib identity/qualification mismatch");
  return {name:displayName(r.sourceName,r.noc,known),noc:r.noc,...fields(fin||r),medal:fin?(["Gold","Silver","Bronze"][fin.rank-1]||""):"",stage:fin?"final":"qualification",qualification:{...fields(r),qualified:r.qualified},...(fin?{qualificationRank:r.rank}:{})};
 });
 const e={event:"Artistic Gymnastics "+p.label+", Men",title:p.title,date:"2024-08-05",sourcePage:"GARM1AP"+code+" qualification pp. 1–2 and final p. 1",complete:true,expectedRows:p.n,resultType:"score",resultLabel:"Poäng",phaseFormat:"gymnastics-single-apparatus",phaseRules:{qualificationRows:p.n,finalists:8,maxPerNoc:2,qualificationDate:"2024-07-27",finalDate:"2024-08-05",...(p.sharedBronze?{sharedBronze:true}:{})},rows};
 require("./phase-results.cjs").validatePhases(e);
 return {schema:1,year:"2024",season:"Summer",sport:"Gymnastics",source:"Official Paris 2024 qualification report https://static.usagym.org/PDFs/Results/2024/m_24olympics_eventqual.pdf#page="+p.firstPage+" and final report. Printed ranks, bibs, scores and Q codes. Corroboration: "+p.secondary+" and "+p.finalSecondary,sourceUrl:"https://static.usagym.org/PDFs/Results/2024/m_24olympics_"+code.toLowerCase()+".pdf",rights:"Independent extraction of factual results from official protocols; no source prose, images or original layout reused. Secondary databases for corroboration only.",sourceVerified:false,note:(p.n-p.dns)+" startande, "+p.dns+" DNS, åtta finalister."+(p.sharedBronze?" Två delade bronsmedaljer enligt officiell finalrapport.":""),events:[e]};
}
if(require.main===module){
 const fs=require("node:fs"),[code,q,f,knownPath]=process.argv.slice(2);
 check(code&&q&&f&&knownPath,"Usage: node extract-paris-apparatus.cjs PB|HB qualification.txt final.txt existing-supplement.json");
 const known=JSON.parse(fs.readFileSync(knownPath,"utf8")).events.flatMap(e=>e.rows);
 console.log(JSON.stringify(build(code,fs.readFileSync(q,"utf8"),fs.readFileSync(f,"utf8"),known),null,2));
}
module.exports={parse,build,profiles};
