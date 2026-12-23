import {BIOGRAPHY_SOURCE_VERSION} from './biography-sources.mjs';
export const TRANSLATION_VERSION=1;
const qidOK=qid=>/^Q\d+$/.test(qid||'');
const supportedLanguage=lang=>typeof lang==='string'&&/^[a-z]{2,3}(?:-[a-zA-Z]{2,10})?$/.test(lang);
const validSections=sections=>Array.isArray(sections)&&sections.length>0&&sections.every(s=>Array.isArray(s.path)&&s.path.every(h=>typeof h.title==='string'&&h.title.trim()&&Number.isInteger(h.level)&&h.level>=2&&h.level<=6)&&Array.isArray(s.paragraphs)&&s.paragraphs.length>0&&s.paragraphs.every(p=>typeof p==='string'&&p.trim()));
export function validTranslation(article,translation=article?.translation){
 return article?.sourceVersion===BIOGRAPHY_SOURCE_VERSION&&supportedLanguage(article.lang)&&translation?.version===TRANSLATION_VERSION&&translation.lang==='sv'&&translation.sourceLang===article.lang&&translation.sourceRevision===article.revision&&typeof translation.method==='string'&&validSections(article.sections)&&validSections(translation.sections)&&article.sections.length===translation.sections.length&&article.sections.every((s,i)=>s.path.length===translation.sections[i].path.length&&s.path.every((h,j)=>h.level===translation.sections[i].path[j].level)&&s.paragraphs.length===translation.sections[i].paragraphs.length);
}
export function publishedArticle(payload,qid){
 const a=payload?.article;
 if(!qidOK(qid)||payload?.qid!==qid||!a||!supportedLanguage(a.lang)||!Number.isSafeInteger(a.revision)||a.revision<=0||typeof a.title!=='string'||!/^https:\/\/creativecommons\.org\/licenses\/by-sa\//.test(a.licenseUrl||'')||!a.url?.startsWith('https://'+a.lang+'.wikipedia.org/wiki/')||a.sourceVersion!==BIOGRAPHY_SOURCE_VERSION||!validSections(a.sections)||(a.lang!=='sv'&&!validTranslation(a)))return null;
 return a;
}
// A separate browser cache survives ordinary service-worker upgrades.
const localCacheName='os-biography-local-v1';
const localKey=qid=>new URL('./biographies/local/'+qid+'.json',globalThis.location.href).href;
export async function readLocalBiography(qid,{maxAge=30*86400000}={}){
 if(!qidOK(qid)||!globalThis.caches||!globalThis.location)return null;
 try{const c=await caches.open(localCacheName),r=await c.match(localKey(qid));if(!r)return null;
 const x=await r.json();if(x.qid!==qid||Date.now()-x.savedAt>maxAge)return null;
 const a=x.article;return validSource(a)?a:null;}catch{return null;}
}
export function validSource(a){return a?.sourceVersion===BIOGRAPHY_SOURCE_VERSION&&supportedLanguage(a.lang)&&Number.isSafeInteger(a.revision)&&a.revision>0&&validSections(a.sections)&&a.url?.startsWith('https://'+a.lang+'.wikipedia.org/wiki/')&&/^https:\/\/creativecommons\.org\/licenses\/by-sa\//.test(a.licenseUrl||'');}
export async function saveLocalBiography(qid,article){
 if(!qidOK(qid)||!validSource(article)||!globalThis.caches||!globalThis.location)return;
 try{const c=await caches.open(localCacheName);await c.put(localKey(qid),new Response(JSON.stringify({qid,article,savedAt:Date.now()}),{headers:{'Content-Type':'application/json'}}));}catch{}
}
let manifestPromise,manifestAt=0,manifestFetcher;
async function manifest(fetcher){
 if(!manifestPromise||manifestFetcher!==fetcher||Date.now()-manifestAt>300000){
  manifestAt=Date.now();manifestFetcher=fetcher;
  manifestPromise=fetcher('./biographies/index.json',{cache:'no-cache'}).then(async r=>{if(!r.ok)throw Error('Missing translation index');const j=await r.json();return j;}).catch(()=>{manifestPromise=null;return null;});
 }
 return manifestPromise;
}
export async function loadPublishedBiography(qid,signal,fetcher=globalThis.fetch){
 if(!qidOK(qid)||signal?.aborted)return null;
 try{const j=await manifest(fetcher);if(!j?.ids?.includes(qid)||signal?.aborted)return null;
 const meta=j.entries?.[qid],res=await fetcher('./biographies/'+qid+'.json',{signal,cache:'no-cache'});
 const a=res.ok?publishedArticle(await res.json(),qid):null;
 if(!a||meta&&(meta.lang!==a.lang||meta.revision!==a.revision||meta.sourceVersion!==a.sourceVersion))return null;
 return a;}catch{return null;}
}
function options(lang){return {sourceLanguage:({nb:'no',nn:'no','zh-hant':'zh-Hant'}[lang]||lang),targetLanguage:'sv'};}
export async function nativeAvailability(article,Translator=globalThis.Translator){
 if(!Translator||article?.lang==='sv'||!validSections(article?.sections)||!supportedLanguage(article.lang))return 'unavailable';
 try{return await Translator.availability(options(article.lang));}catch{return 'unavailable';}
}
export async function translateSections(article,translate,signal){
 if(!validSections(article?.sections))throw Error('Invalid source sections');
 const headings=new Map(),sections=[];
 async function run(text){if(signal?.aborted)throw Error('Cancelled');const result=await translate(text);if(signal?.aborted)throw Error('Cancelled');if(typeof result!=='string'||!result.trim())throw Error('Missing translation');return result.trim();}
 for(const s of article.sections){
  const path=[];
  for(const h of s.path){if(!headings.has(h.title))headings.set(h.title,await run(h.title));path.push({...h,title:headings.get(h.title)});}
  const paragraphs=[];for(const p of s.paragraphs)paragraphs.push(await run(p));
  sections.push({path,paragraphs});
 }
 return sections;
}
export async function translateNative(article,{signal,allowDownload=false,Translator=globalThis.Translator}={}){
 const availability=allowDownload?'downloadable':await nativeAvailability(article,Translator);
 if(!Translator||article?.lang==='sv'||!validSections(article?.sections)||availability!=='available'&&!allowDownload)return null;
 if(signal?.aborted)return null;
 let engine;
 try{
  // Download creation is invoked directly in the button gesture when required.
  engine=await Translator.create({...options(article.lang),signal});
  const sections=await translateSections(article,text=>engine.translate(text,{signal}),signal);
  const digits=text=>(text.match(/\d+/g)||[]).sort().join('|');
  if(article.sections.some((s,i)=>s.paragraphs.some((p,j)=>digits(p)!==digits(sections[i].paragraphs[j]))))return null;
  const t={version:TRANSLATION_VERSION,lang:'sv',sourceLang:article.lang,sourceRevision:article.revision,method:'Webbläsarens maskinöversättning',sections};
  return validTranslation(article,t)?t:null;
 }catch{return null;}finally{try{engine?.destroy();}catch{}}
}
