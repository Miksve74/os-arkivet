import {BIOGRAPHY_SOURCE_VERSION,extractBiography,selectBiography,biographyScore} from './biography-sources.mjs';
import {validSource,validTranslation} from './biography-translation.mjs';

export const BIOGRAPHY_RECHECK_MS=30*86400000;
function sourceOnly(a){
 if(!validSource(a))return null;
 const {alternates,languageCheckedAt,translation,...source}=a;
 return source;
}
// Each alternate is an independently identity-checked Wikipedia article,
// not a translation of the selected source. Its revision and licence stay separate.
export function mergeLanguages(primary,cached){
 if(!validSource(primary))return null;
 const alternatives={};
 for(const a of [cached,primary]){
  for(const candidate of [a,...Object.values(a?.alternates||{})]){
   if(!validSource(candidate)||!['sv','en'].includes(candidate.lang)||candidate.lang===primary.lang)continue;
   if(!alternatives[candidate.lang]||candidate.revision>alternatives[candidate.lang].revision)
    alternatives[candidate.lang]=sourceOnly(candidate);
  }
 }
 return {...primary,alternates:alternatives,languageCheckedAt:Math.max(Number(primary.languageCheckedAt)||0,Number(cached?.languageCheckedAt)||0)};
}
export function fromCandidates(candidates,previous,{now=Date.now(),checked=true,preservePrimary=false}={}){
 const valid=candidates.filter(Boolean).filter(a=>Number.isSafeInteger(a.revision)&&a.revision>0);
 const articles=valid.map(({text,...source})=>({...source,...extractBiography(text,{lang:source.lang}),sourceVersion:BIOGRAPHY_SOURCE_VERSION})).filter(validSource);
 // Never displace an approved primary with raw newly fetched text.
 const selected=articles.find(a=>a.lang===selectBiography(valid)?.lang);
 const same=articles.find(a=>a.lang===previous?.lang&&a.revision>previous.revision);
 const winner=validSource(previous)?(preservePrimary?previous:same||previous):selected;
 if(!winner)return null;
 let result=mergeLanguages(winner,previous);
 for(const a of articles)result=mergeLanguages(result,a);
 if(checked)result.languageCheckedAt=now;
 return result;
}
export function needsLanguages(a,now=Date.now()){
 if(!validSource(a))return true;
 return !Number.isFinite(a.languageCheckedAt)||now-a.languageCheckedAt>=BIOGRAPHY_RECHECK_MS;
}
export function biographyViews(a){
 if(!validSource(a))return [];
 const views=[];
 const original=source=>({id:source.lang,lang:source.lang,sections:source.sections,source,method:null});
 if(a.lang==='sv')views.push(original(a));
 else if(validTranslation(a))views.push({id:'sv',lang:'sv',sections:a.translation.sections,source:a,method:a.translation.method});
 else if(validSource(a.alternates?.sv)&&a.alternates.sv.lang==='sv')views.push(original(a.alternates.sv));
 if(a.lang==='en')views.push(original(a));
 else if(validSource(a.alternates?.en)&&a.alternates.en.lang==='en')views.push(original(a.alternates.en));
 if(!['sv','en'].includes(a.lang))views.push(original(a));
 return views;
}
export function selectView(a,requested='sv'){
 const views=biographyViews(a);
 return views.find(v=>v.id===requested)||views[0]||null;
}
export function languageLabel(lang,locale='sv'){
 try{return new Intl.DisplayNames([locale==='en'?'en':'sv'],{type:'language'}).of(lang)||lang;}catch{return lang;}
}

const SHARED_API='https://os-kollen-api.miksve1.workers.dev/api/biographies/';
const SHARED_LANGS=['sv','en'];
const MAX_SHARED_TEXT=60000;
export const SHARED_RETRY_MS=5*60*1000;
// Shared endpoint is read-only from the browser. The server independently checks
// the Wikidata identity; the client rejects unexpected identities and metadata.
export function sharedBiographyPayload(payload,qid){
 if(!/^Q[1-9]\d{0,14}$/.test(qid||'')||payload?.qid!==qid||typeof payload.complete!=='boolean'||!Array.isArray(payload.candidates)||payload.candidates.length>2)return null;
 const candidates=[],seen=new Set();let complete=payload.complete;
 for(const a of payload.candidates){
  if(!a||!SHARED_LANGS.includes(a.lang)||seen.has(a.lang)||typeof a.title!=='string'||!a.title.trim()||typeof a.text!=='string'||a.text.length>MAX_SHARED_TEXT||!Number.isSafeInteger(a.revision)||a.revision<1||typeof a.license!=='string'||!/^https?:\/\/creativecommons\.org\/licenses\/by-sa\//.test(a.licenseUrl||'')){
   complete=false;continue;
  }
  let url;try{url=new URL(a.url);}catch{complete=false;continue;}
  if(url.origin!=='https://'+a.lang+'.wikipedia.org'||url.username||url.password||!url.pathname.startsWith('/wiki/')){complete=false;continue;}
  seen.add(a.lang);
  const score=biographyScore(a.text);
  if(a.text.trim().length<120||score<65){complete=false;continue;}
  candidates.push({lang:a.lang,title:a.title,text:a.text,score,revision:a.revision,url:url.href,license:a.license,licenseUrl:a.licenseUrl.replace(/^http:/,'https:')});
 }
 return {candidates,complete};
}
export function needsSharedBiography(a,now=Date.now()){
 if(!a)return true;
 return (!Number.isFinite(a.sharedCheckedAt)||now-a.sharedCheckedAt>=BIOGRAPHY_RECHECK_MS)&&
  (!Number.isFinite(a.sharedAttemptAt)||now-a.sharedAttemptAt>=SHARED_RETRY_MS);
}
export async function fetchSharedBiography(qid,signal,fetcher=globalThis.fetch,{timeout=8500}={}){
 if(!/^Q[1-9]\d{0,14}$/.test(qid||'')||signal?.aborted)return null;
 const controller=new AbortController(),abort=()=>controller.abort();
 signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,timeout);
 try{
  const res=await fetcher(SHARED_API+qid,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
  if(!res.ok)return null;
  const raw=await res.text();
  if(raw.length>800000)return null;
  return sharedBiographyPayload(JSON.parse(raw),qid);
 }catch{return null;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
