// Promote only exact, explicitly reviewed candidate files. Default is dry run.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {publishedArticle} from '../public/biography-translation.mjs';
const root=new URL('../public/biographies/',import.meta.url);
const queue=JSON.parse(await fs.readFile(new URL('./biography-translation-queue.json',import.meta.url)));
const trusted=new Set(queue.map(x=>x.qid));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const [candidateDir,approvalFile]=process.argv.slice(2);
if(!candidateDir||!approvalFile)throw Error('Usage: node data-validation/promote_biographies.mjs CANDIDATES APPROVALS.json [--apply]');
const approvals=JSON.parse(await fs.readFile(approvalFile,'utf8'));
if(!Array.isArray(approvals)||!approvals.length)throw Error('No explicit approvals');
const index=JSON.parse(await fs.readFile(new URL('index.json',root)));
const entries={};
for(const qid of index.ids){
 const a=publishedArticle(JSON.parse(await fs.readFile(new URL(qid+'.json',root))),qid);
 if(!a)throw Error('Invalid existing archive: '+qid);
 entries[qid]={...index.entries?.[qid],lang:a.lang,revision:a.revision,sourceVersion:a.sourceVersion};
}
const writes=new Map();
for(const approval of approvals){
 const {qid,sha256,reviewer}=approval;
 if(!trusted.has(qid)||writes.has(qid)||!reviewer?.trim()||!/^[a-f0-9]{64}$/.test(sha256))throw Error('Invalid approval: '+qid);
 const bytes=await fs.readFile(path.join(candidateDir,qid+'.json'));
 if(digest(bytes)!==sha256)throw Error('Candidate changed since review: '+qid);
 const a=publishedArticle(JSON.parse(bytes),qid);
 if(!a)throw Error('Invalid candidate: '+qid);
 // A successful engine run is not an editorial review. Reject untouched output.
 const method=a.translation?.method||'';
 if(/^Maskinöversättning\s+[–-]/i.test(method))throw Error('Unreviewed machine translation: '+qid);
 if(/^Maskinöversättning/i.test(method)){
  if(approval.editorialReview!==true)throw Error('Explicit editorial review required: '+qid);
  const numberTokens=text=>(String(text).match(/\d+/g)||[]).sort().join('|');
  const differences=a.sections.some((section,i)=>section.paragraphs.some((text,j)=>numberTokens(text)!==numberTokens(a.translation.sections[i].paragraphs[j])));
  if(differences&&(typeof approval.numericReview!=='string'||!approval.numericReview.trim()))throw Error('Explain all numeric differences: '+qid);
 }
 const old=entries[qid];
 if(old?.lang===a.lang&&old.revision>a.revision)throw Error('Cannot downgrade: '+qid);
 entries[qid]={lang:a.lang,revision:a.revision,sourceVersion:a.sourceVersion,reviewer,sha256,reviewedAt:new Date().toISOString()};
 writes.set(qid,bytes);
}
const ids=Object.keys(entries).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
console.log(JSON.stringify({promoted:[...writes.keys()],total:ids.length,apply:process.argv.includes('--apply')},null,2));
if(process.argv.includes('--apply')){
 for(const [qid,bytes] of writes){const tmp=new URL(qid+'.json.tmp',root);await fs.writeFile(tmp,bytes);await fs.rename(tmp,new URL(qid+'.json',root));}
 const tmp=new URL('index.json.tmp',root);
 await fs.writeFile(tmp,JSON.stringify({version:2,ids,entries},null,2)+'\n');
 await fs.rename(tmp,new URL('index.json',root));
}
