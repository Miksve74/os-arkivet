// Prepare reviewed athlete identities for an offline, no-per-call-cost translation batch.
import fs from 'node:fs/promises';
import {biographyPages,verifiedBiography,selectBiography,extractBiography,BIOGRAPHY_SOURCE_VERSION} from '../public/biography-sources.mjs';
const queue=JSON.parse(await fs.readFile(new URL('./biography-translation-queue.json',import.meta.url)));
const limit=Math.max(1,Math.min(10,Number(process.argv[2])||3));
const out=process.argv[3]||'/tmp/os-biography-sources.json';
async function query(host,params){
 const u=new URL('https://'+host+'/w/api.php');
 for(const [k,v] of Object.entries({format:'json',...params}))u.searchParams.set(k,v);
 const res=await fetch(u,{headers:{'User-Agent':'OS-arkivet biography preparation (https://os-arkivet.web.app)'},signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error('HTTP '+res.status);const j=await res.json();if(j.error)throw Error(j.error.code);return j;
}
const archive=new URL('../public/biographies/',import.meta.url);
const index=JSON.parse(await fs.readFile(new URL('index.json',archive)));
const refresh=process.argv.includes('--refresh');
const offset=Math.max(0,Math.floor(Number(process.argv[4])||0));
const eligible=queue.filter(p=>refresh||!index.ids.includes(p.qid));
const results=[];
for(const person of eligible.slice(offset,offset+limit)){
 try{
  if(!/^Q\d+$/.test(person.qid))throw Error('Invalid reviewed QID');
  const j=await query('www.wikidata.org',{action:'wbgetentities',ids:person.qid,props:'sitelinks'});
  const e=j.entities?.[person.qid];if(e?.id!==person.qid)throw Error('Missing identity');
  const pages=biographyPages(e.sitelinks,(person.nocs||[]).map(noc=>({noc})));
  const candidates=await Promise.all(pages.map(async p=>{try{
   const j=await query(p.lang+'.wikipedia.org',{action:'query',titles:p.title,prop:'extracts|pageprops|info',inprop:'url',explaintext:1,exsectionformat:'wiki',formatversion:2,meta:'siteinfo',siprop:'rightsinfo'});
   return verifiedBiography(j.query?.pages?.[0],j.query?.rightsinfo,p.lang,person.qid);
  }catch{return null;}}));
  const winner=selectBiography(candidates);if(!winner||!Number.isSafeInteger(winner.revision))throw Error('No licensed biography revision');
  if(index.ids.includes(person.qid)){
   const existing=JSON.parse(await fs.readFile(new URL(person.qid+'.json',archive))).article;
   if(existing.lang===winner.lang&&existing.revision===winner.revision&&existing.sourceVersion===BIOGRAPHY_SOURCE_VERSION){console.log(person.qid,'unchanged');continue;}
  }
  const {text,...source}=winner;const content=extractBiography(text,{lang:source.lang});
  if(!content.sections.length)throw Error('No narrative');
  results.push({qid:person.qid,article:{...source,...content,sourceVersion:BIOGRAPHY_SOURCE_VERSION}});
  console.log(person.qid,source.lang,content.characterCount);
 }catch(e){console.warn(person.qid,e.message);}
}
await fs.writeFile(out,JSON.stringify(results,null,2));
if(!results.length)console.warn('No new translations needed or sources unavailable');
