"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const STATE="results-queue/state.json";
const digest=b=>crypto.createHash("sha256").update(b).digest("hex");
// Hash actual importer inputs, not presentation/UI changes in index.html.
function importContext(html){
 const registry=html.match(/const resultFiles\s*=\s*(\{[^\n]*\})\s*;/);
 const names=html.match(/const verifiedResultNames=(\[[\s\S]*?\]);\s*function applyResultNameCorrections/);
 const first=html.indexOf("const verifiedMissingAthletes="),last=html.indexOf("const verifiedNonAthleteRows=");
 if(!registry||!names||first<0||last<=first)throw Error("Cannot identify importer data sections; refusing unsafe queue fingerprint");
 const files=Object.values(JSON.parse(registry[1])).sort();
 if(files.some(f=>!/^\.\/results\/[a-z0-9-]+\.json$/.test(f)))throw Error("Unsafe result registry");
 return {registry:registry[1],names:names[1],missing:html.slice(first,last),files};
}
function inputs(){
 const h=crypto.createHash("sha256");
 const context=importContext(fs.readFileSync("public/index.html","utf8"));
 for(const k of ["registry","names","missing"])h.update(k+"\0"+context[k]+"\0");
 for(const p of ["results-pipeline/reviewed-aliases.json","name-quality/match.cjs","results-pipeline/import.cjs","results-pipeline/phase-results.cjs",...context.files.map(f=>"public/"+f.slice(2))]){h.update(p+"\0");h.update(fs.readFileSync(p));}
 return h.digest("hex");
}
function readState(){return fs.existsSync(STATE)?JSON.parse(fs.readFileSync(STATE,"utf8")):{schema:1,blocked:{}};}
function files(){return fs.existsSync("results-inbox")?fs.readdirSync("results-inbox").filter(n=>/^[a-zA-Z0-9._-]+\.json$/.test(n)).map(n=>"results-inbox/"+n).sort((a,b)=>{const year=x=>Number(path.basename(x).match(/^\d{4}/)?.[0]||0);return year(b)-year(a)||a.localeCompare(b)}):[];}
function eligible(entry,fingerprint,force=false){return force||!entry||entry.fingerprint!==fingerprint||entry.status!=="review";}
function fingerprint(file,context){return digest(context+"\0"+digest(fs.readFileSync(file)));}
function report(log){
 const start=log.lastIndexOf("\n{");
 if(start<0)return null;
 try{const r=JSON.parse(log.slice(start+1).trim());return Array.isArray(r.issues)?r:null;}catch{return null;}
}
function select(force){
 const s=readState(),context=inputs();
 return files().filter(f=>eligible(s.blocked[path.basename(f)],fingerprint(f,context),force));
}
function save(s){fs.mkdirSync(path.dirname(STATE),{recursive:true});fs.writeFileSync(STATE,JSON.stringify(s,null,2)+"\n");}
function record(file,logPath,exitCode){
 const s=readState(),name=path.basename(file),log=fs.readFileSync(logPath,"utf8"),r=report(log);
 // Only a structured identity/medal review failure is cached. Unexpected errors
 // remain eligible for retry; no failed batch is deleted or promoted.
 const status=exitCode===2&&r&&r.issues.length?"review":"retry";
 s.blocked[name]={status,fingerprint:fingerprint(file,inputs()),issues:r?.issues||[],error:status==="retry"?log.split("\n").filter(x=>/Error:|^Error|failed/i.test(x)).slice(-5).join("\n").slice(0,2000)||"Unstructured failure; see Actions log":undefined};
 save(s);
}
function finish(){
 const s=readState(),pending=files().map(f=>path.basename(f));
 for(const name of Object.keys(s.blocked))if(!pending.includes(name))delete s.blocked[name];
 s.blocked=Object.fromEntries(Object.entries(s.blocked).sort(([a],[b])=>a.localeCompare(b)));
 if(fs.existsSync(STATE)||Object.keys(s.blocked).length)save(s);
 const out={pending:pending.length,review:Object.values(s.blocked).filter(x=>x.status==="review").length,retry:Object.values(s.blocked).filter(x=>x.status==="retry").length,eligible:select(false).length};
 console.log(JSON.stringify(out));
}

// Read-only work handoff: do not infer identity equivalence from similar names.
function handoff(state){
 const tasks=new Map();
 for(const [batch,entry] of Object.entries(state.blocked||{})){
  if(entry.status!=="review")continue;
  for(const issue of entry.issues||[]){
   const owner=/^(?:unmatched ID|ambiguous ID|shared alias conflict|provided ID conflict)$/i.test(issue.reason||"")?"name":"quality";
   const key=JSON.stringify([owner,issue.name||"",issue.noc||"",issue.reason||""]);
   if(!tasks.has(key))tasks.set(key,{owner,name:issue.name||"",noc:issue.noc||"",reason:issue.reason||"",occurrences:[]});
   tasks.get(key).occurrences.push({batch,...issue});
  }
 }
 return [...tasks.values()].map(t=>({...t,affectedBatches:new Set(t.occurrences.map(i=>i.batch)).size})).sort((a,b)=>b.affectedBatches-a.affectedBatches||a.owner.localeCompare(b.owner)||a.name.localeCompare(b.name));
}
function test(){
 assert(eligible(undefined,"a"));assert(!eligible({status:"review",fingerprint:"a"},"a"));assert(eligible({status:"review",fingerprint:"a"},"b"));assert(eligible({status:"retry",fingerprint:"a"},"a"));assert(eligible({status:"review",fingerprint:"a"},"a",true));
 assert.deepEqual(report('TEST PASS\n{"issues":[{"reason":"unmatched ID"}]}\n').issues,[{reason:"unmatched ID"}]);assert.equal(report("unexpected error"),null);
 const sample='const resultFiles={"a":"./results/a.json"};\nconst verifiedMissingAthletes=[];\nconst verifiedNonAthleteRows=[];\nconst verifiedResultNames=[];\nfunction applyResultNameCorrections(){}';
 assert.deepEqual(importContext(sample),importContext("<h1>New UI</h1>"+sample+"<footer>UI</footer>"));
 assert.notDeepEqual(importContext(sample),importContext(sample.replace("verifiedResultNames=[]",'verifiedResultNames=[{"id":"1"}]')));
 assert.throws(()=>importContext("missing sections"));
 const jobs=handoff({blocked:{a:{status:"review",issues:[{name:"A",reason:"unmatched ID"}]},b:{status:"review",issues:[{name:"A",reason:"unmatched ID"},{name:"A",reason:"raw medalist missing"}]},c:{status:"retry",issues:[{name:"A",reason:"unmatched ID"}]}}});
 assert.equal(jobs[0].owner,"name");assert.equal(jobs[0].affectedBatches,2);assert.equal(jobs[1].owner,"quality");assert.equal(jobs.length,2);
 console.log("QUEUE SELFTEST PASS");
}
if(require.main===module){
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==="--selftest")test();
 else if(cmd==="select")console.log(select(args.includes("--force")).join("\n"));
 else if(cmd==="record")record(args[0],args[1],Number(args[2]));
 else if(cmd==="finish")finish();
 else if(cmd==="handoff")console.log(JSON.stringify(handoff(readState()),null,2));
 else throw Error("unknown queue command");
}
