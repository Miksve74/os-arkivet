"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const STATE="results-queue/state.json";
const digest=b=>crypto.createHash("sha256").update(b).digest("hex");
function inputs(){
 const h=crypto.createHash("sha256");
 for(const p of ["public/index.html","results-pipeline/reviewed-aliases.json","name-quality/match.cjs","results-pipeline/import.cjs","results-pipeline/phase-results.cjs"]){h.update(p+"\0");h.update(fs.readFileSync(p));}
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
function test(){
 assert(eligible(undefined,"a"));assert(!eligible({status:"review",fingerprint:"a"},"a"));assert(eligible({status:"review",fingerprint:"a"},"b"));assert(eligible({status:"retry",fingerprint:"a"},"a"));assert(eligible({status:"review",fingerprint:"a"},"a",true));
 assert.deepEqual(report('TEST PASS\n{"issues":[{"reason":"unmatched ID"}]}\n').issues,[{reason:"unmatched ID"}]);assert.equal(report("unexpected error"),null);
 console.log("QUEUE SELFTEST PASS");
}
if(require.main===module){
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==="--selftest")test();
 else if(cmd==="select")console.log(select(args.includes("--force")).join("\n"));
 else if(cmd==="record")record(args[0],args[1],Number(args[2]));
 else if(cmd==="finish")finish();
 else throw Error("unknown queue command");
}
