// Local, identity-checked top profiles; other athletes retain lazy enrichment.
import {verifiedTopProfile} from './top-profiles.mjs';
import {getLocale,t,getFormatLocale} from './i18n.mjs';
import {editorialBrief,sourceLabel,editorialLanguageNote,photoCreditText,birthSourceText,translationMethodText,loadEnglishEditorial} from './profile-editorial-i18n.mjs';
import {listPortraitSeeds} from './list-portrait-seeds.mjs';
// Reviewed exact archive identity, source and license only. Never match a seed by name.
export function verifiedListSeed(records,registry=listPortraitSeeds){const first=records?.[0],id=String(first?.canonicalAthleteId||first?.id||'');if(!/^\d+$/.test(id)||!records.every(r=>String(r.canonicalAthleteId||r.id)===id))return null;const p=registry[id],local=verifiedTopProfile(records);if(!p||!/^Q\d+$/.test(p.qid)||local?.qid&&local.qid!==p.qid||!records.some(r=>(p.sports||[p.sport]).includes(r.sport)&&p.nocs?.includes(r.noc))||!records.every(r=>(p.sports||[p.sport]).includes(r.sport)&&(r.noc===''||p.nocs?.includes(r.noc))&&(!p.rawIds||p.rawIds.includes(String(r.id)))))return null;const photo=p.photo;if(!photo||photo.illustration||photo.src!=='./athlete-portraits/'+p.qid+'.webp'||!photo.file||!photo.author||!photo.short||!(photo.short==='Public domain'&&photo.url===''||/^https:\/\/creativecommons\.org\//.test(photo.url||''))||!/^https:\/\/commons\.wikimedia\.org\//.test(photo.source||''))return null;return structuredClone(p);}
import {mountProfileInterview} from './profile-interviews.mjs';
import {biographyPages,verifiedBiography,omitDuplicateBirth,BIOGRAPHY_SOURCE_VERSION} from './biography-sources.mjs';
import {validTranslation,validSource,loadPublishedBiography,nativeAvailability,translateNative,readLocalBiography,saveLocalBiography} from './biography-translation.mjs';
import {mergeLanguages,fromCandidates,needsLanguages,needsSharedBiography,fetchSharedBiography,biographyViews,selectView,languageLabel} from './biography-languages.mjs';
const WD='https://www.wikidata.org/w/api.php',WC='https://commons.wikimedia.org/w/api.php';
const CACHE='os.profile.v5', TTL=7*86400000, MAX=80;
const known={'94406':{name:'Michael Fred Phelps, II',qid:'Q39562'},'136452':{name:'Johannes Høsflot Klæbo',qid:'Q19376368'}};
const normal=s=>String(s??'').toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'o').replace(/ł/g,'l').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const tokens=s=>normal(s).split(' ').filter(Boolean);
const uniq=a=>[...new Set(a)];
function variants(name){const clean=name.replace(/\([^)]*\)/g,' ').replace(/,\s*(?:jr\.?|sr\.?|i{1,3}|iv)\s*$/i,'').trim();const parts=clean.replace(/"/g,'').split(/\s+/);const quoted=clean.match(/"([^"]+)"/);return uniq([clean.replace(/"/g,''),parts.length>2?parts[0]+' '+parts.at(-1):'',quoted?quoted[1]+' '+parts.at(-1):''].filter(Boolean));}
function nameMatch(name,e){const a=variants(name).flatMap(v=>[tokens(v).join(' '),tokens(v).sort().join(' ')]);const labels=[...Object.values(e.labels||{}).map(v=>v.value),...Object.values(e.aliases||{}).flat().map(v=>v.value)];return labels.some(v=>tokens(v).length>=2&&(a.includes(tokens(v).join(' '))||a.includes(tokens(v).sort().join(' '))));}
function vals(e,p){const rows=(e.claims?.[p]||[]).filter(r=>r.rank!=='deprecated'&&r.mainsnak?.snaktype==='value');const pref=rows.filter(r=>r.rank==='preferred');return (pref.length?pref:rows).map(r=>r.mainsnak.datavalue?.value).filter(v=>v!=null);}
function dateValue(e,p){const d=vals(e,p).filter(v=>typeof v.time==='string'&&v.precision>=9&&/^\+\d{4}-\d\d-\d\dT/.test(v.time));const times=uniq(d.map(v=>v.time.slice(1,11)+'|'+v.precision));if(times.length!==1)return null;const [iso,precision]=times[0].split('|');return {iso,precision:+precision};}
function yearMatch(records,birth){if(!birth)return false;const y=Number(birth.iso.slice(0,4));const ages=records.filter(r=>Number(r.age)>0&&Number(r.age)<100&&Number(r.year)>1800).map(r=>Number(r.year)-Number(r.age));return ages.length>0&&ages.every(v=>Math.abs(v-y)<=1);}
const sportsPatterns={Swimming:/\bswimm(?:er|ing)\b/,Athletics:/\b(?:athletics|sprinter|runner|marathon|race walk|pole vault|long jump|high jump|shot put|discus|javelin|decathlet|heptathlet|hurdler|hammer throw)/,Gymnastics:/gymnast/,Cycling:/cyclist|cycling/,Canoeing:/canoe|kayak/,Equestrianism:/equestrian|dressage|show jump|eventing/,Wrestling:/wrestl/,Fencing:/fenc/,Shooting:/shoot|marksman/,Rowing:/rower|rowing/,Sailing:/sailor|sailing|yachtsman/,'Cross Country Skiing':/cross country ski/,'Alpine Skiing':/alpine ski/,'Ski Jumping':/ski jump/,'Nordic Combined':/nordic combined/,Biathlon:/biathl/,'Speed Skating':/speed skat/,'Short Track Speed Skating':/short track/,'Figure Skating':/figure skat/,'Ice Hockey':/ice hockey/,Curling:/curl/,Football:/football|soccer/,Hockey:/field hockey/,Basketball:/basketball/,Boxing:/boxer|boxing/,Weightlifting:/weightlift/,Judo:/judoka|judo/,Taekwondo:/taekwondo/,Tennis:/tennis/,Badminton:/badminton/,Volleyball:/volleyball/,Handball:/handball/,Bobsleigh:/bobsle|bobsled/,Luge:/luge/,Skeleton:/skeleton/,Diving:/diver|diving/,'Table Tennis':/table tennis/,Triathlon:/triathl/,Snowboarding:/snowboard/,'Freestyle Skiing':/freestyle ski/,'Ski Mountaineering':/\b(?:ski\s*mountaineer(?:ing|s)?|ski\s+alpinis(?:t|ts|m)|skimo)\b/};
function sportMatch(e,records){const d=normal(e.descriptions?.en?.value||'');return records.some(r=>(sportsPatterns[r.sport]||new RegExp('\\b'+normal(r.sport).replace(/ /g,'\\s+')+'\\b')).test(d));}
function verifiedCandidate(e,records,name){return vals(e,'P31').some(v=>v.id==='Q5')&&nameMatch(name,e)&&yearMatch(records,dateValue(e,'P569'))&&sportMatch(e,records)&&['P8286','P5815','P3171','P1447','P3520'].some(p=>vals(e,p).length);}
// List and exact reviewed portrait requests share a bounded backoff; article and unreviewed profile requests retain their established flow.
const portraitListBudget=new WeakMap();let portraitListBlockedUntil=0;
async function api(url,params,signal,timeout=6500){const budget=signal&&portraitListBudget.get(signal);if(budget){if(Date.now()<portraitListBlockedUntil||budget.remaining<=0)throw Error('List portrait cooldown');budget.remaining--;}const controller=new AbortController();const abort=()=>controller.abort();if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,timeout);try{const u=new URL(url);for(const [k,v] of Object.entries({format:'json',origin:'*',...params}))u.searchParams.set(k,v);const res=await fetch(u,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',headers:{'Api-User-Agent':'OS-arkivet/0.4.33 (https://os-arkivet.web.app)'}});if(!res.ok){const err=Error('API '+res.status);err.status=res.status;err.retryAfter=res.headers?.get?.('Retry-After');if(budget&&[403,429,503].includes(res.status))portraitListBlockedUntil=Date.now()+reviewedBackoff(err);throw err;}const j=await res.json();if(j.error)throw Error('API error');return j;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}}
async function entities(ids,signal,props='labels|aliases|descriptions|claims|sitelinks'){const j=await api(WD,{action:'wbgetentities',ids:ids.join('|'),props,languages:'sv|en',languagefallback:1,sitefilter:'svwiki|enwiki|nowiki|commonswiki'},signal);return Object.values(j.entities||{}).filter(e=>!('missing'in e));}
async function resolve(name,records,signal){const id=records[0]?.id;const exact=known[id];if(exact&&exact.name===name){const [e]=await entities([exact.qid],signal);return e?.id===exact.qid&&vals(e,'P31').some(v=>v.id==='Q5')?e:null;}
 if(!records.some(r=>Number(r.age)>0))return null;
 const queries=variants(name).slice(0,2);const hits=await Promise.all(queries.map(search=>api(WD,{action:'wbsearchentities',search,language:'en',uselang:'en',type:'item',limit:6},signal)));
 const ids=uniq(hits.flatMap(j=>(j.search||[]).map(x=>x.id))).filter(id=>/^Q\d+$/.test(id));if(!ids.length)return null;
 const candidates=(await entities(ids,signal)).filter(e=>verifiedCandidate(e,records,name));return candidates.length===1?candidates[0]:null;}
function plain(html){const t=document.createElement('template');t.innerHTML=String(html??'');for(const n of t.content.querySelectorAll('script,style'))n.remove();return t.content.textContent.trim().slice(0,1500);}
function license(meta){const value=k=>plain(meta?.[k]?.value);const short=value('LicenseShortName'),url=value('LicenseUrl');const allowed=/^(?:CC BY(?:-SA)? [234]\.0|CC BY(?:-SA)? 2\.5|CC0 1\.0|Public domain|PDM 1\.0)$/i;if(!allowed.test(short))return null;const pd=/public domain|^CC0|^PDM/i.test(short);const author=value('Artist'),credit=value('Credit'),notice=value('CopyrightNotice'),terms=value('UsageTerms'),attribution=value('Attribution');if(!pd&&(!author||!/^https?:\/\/creativecommons\.org\//i.test(url)))return null;return {short,url,author,credit,notice,terms,attribution};}
function safeImage(url){return /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(String(url));}
const klaeboFallback={"qid":"Q19376368","birth":{"iso":"1996-10-22","precision":11},"death":null,"place":"Oslo","placeId":"","wiki":[{"lang":"sv","title":"Johannes Høsflot Klæbo"},{"lang":"no","title":"Johannes Høsflot Klæbo"},{"lang":"en","title":"Johannes Høsflot Klæbo"}],"article":null};const klaeboBiography={"intro":"Klæbo växte upp i Trondheim. Han fick sina första skidor av morfadern Kåre Høsflot som tvååring; morfadern blev senare hans tränare. Klæbo började tävla i världscupen 2016 och tog VM-brons i sprint i Lahtis 2017.","career":"Vid OS-debuten i Pyeongchang 2018 vann han tre guld. I Peking 2022 följde ytterligare två guld. På hemmaplan vid skid-VM i Trondheim 2025 vann han samtliga sex längdgrenar för herrar. Vid vinter-OS 2026 vann han återigen sex guld, från sprint till femmil.","source":"FIS: From Trondheim trails to the Olympic throne; FIS Athlete Biography, competitor 184205; Olympedia, athlete 137724."};
function knownPhoto(qid){if(qid==='Q104346771')return {src:"https://upload.wikimedia.org/wikipedia/commons/7/78/Franjo_von_Allmen_%28SUI%29_-_Bormio_-_Alpine_skiing_at_the_2026_Winter_Olympics_%E2%80%93_Men%27s_downhill_-_13_%28cropped%29.jpg",file:"Franjo von Allmen (SUI) - Bormio - Alpine skiing at the 2026 Winter Olympics – Men's downhill - 13 (cropped).jpg",author:"Dispe",short:"CC0 1.0",url:"https://creativecommons.org/publicdomain/zero/1.0/",source:"https://commons.wikimedia.org/wiki/File:Franjo_von_Allmen_(SUI)_-_Bormio_-_Alpine_skiing_at_the_2026_Winter_Olympics_–_Men%27s_downhill_-_13_(cropped).jpg",credit:"Wikimedia Commons · beskuren bild från störtloppet 7 februari 2026"};if(qid!=='Q19376368')return null;return {src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Johannes_H%C3%B8sflot_Kl%C3%A6bo_0736.jpg/250px-Johannes_H%C3%B8sflot_Kl%C3%A6bo_0736.jpg',file:'Johannes Høsflot Klæbo 0736.jpg',author:'Stein Langørgen',short:'CC BY 4.0',url:'https://creativecommons.org/licenses/by/4.0/',source:'https://commons.wikimedia.org/wiki/File:Johannes_H%C3%B8sflot_Kl%C3%A6bo_0736.jpg',credit:'Wikimedia Commons · förminskad bild'};}
function wikiPages(e){return ['sv','no','en'].map(lang=>({lang,title:e.sitelinks?.[lang+'wiki']?.title})).filter(p=>p.title);}
// A locally authored, identity-checked brief is independent of transient article availability.
// Require explicit reviewed source URLs; never treat an arbitrary article fragment as local history.
export function verifiedBrief(info){
 const story=info?.curated?.story;
 if(story?.verified!==true||!Array.isArray(story.paragraphs)||story.paragraphs.length<1||story.paragraphs.length>3||!story.paragraphs.every(p=>typeof p==='string'&&p.trim().length>30)||!Array.isArray(story.sources)||!story.sources.length||!story.sources.every(x=>typeof x.label==='string'&&x.label.trim()&&/^https:\/\//.test(x.url||'')))return null;
 return story;
}
// Exact reviewed sitelinks are a primary route, not a bypass after a blocked
// shared request. A single bounded attempt per language; never search by name.
const reviewedArticleAttempts=new Map();let reviewedArticleBlockedUntil=0;
function reviewedBackoff(err){const raw=err?.retryAfter||'',seconds=Number(raw),date=Date.parse(raw);return Math.max(5*60*1000,raw&&Number.isFinite(seconds)?seconds*1000:0,Number.isFinite(date)?date-Date.now():0);}
async function reviewedArticlePrimary(info,records,signal,previous,published){
 const now=Date.now(),key=info.qid;
 if(now<reviewedArticleBlockedUntil||now-(reviewedArticleAttempts.get(key)||0)<5*60*1000)return previous;
 reviewedArticleAttempts.set(key,now);if(reviewedArticleAttempts.size>80)reviewedArticleAttempts.delete(reviewedArticleAttempts.keys().next().value);
 const pages=biographyPages({},records,info.wiki).filter(p=>['sv','en'].includes(p.lang));
 if(getLocale()==='en')pages.sort((a,b)=>Number(b.lang==='en')-Number(a.lang==='en'));
 const candidates=[];let checked=true;
 for(const p of pages){
  if(signal.aborted)return previous;
  try{const j=await api('https://'+p.lang+'.wikipedia.org/w/api.php',{action:'query',titles:p.title,prop:'extracts|pageprops|info',inprop:'url',explaintext:1,exsectionformat:'wiki',formatversion:2,meta:'siteinfo',siprop:'rightsinfo'},signal,12000);
   const a=verifiedBiography(j.query?.pages?.[0],j.query?.rightsinfo,p.lang,info.qid);if(a&&Number.isSafeInteger(a.revision)&&a.revision>0)candidates.push(a);
  }catch(err){checked=false;if(signal.aborted)return previous;if(err.status===403||err.status===429)reviewedArticleBlockedUntil=Date.now()+reviewedBackoff(err);break;}
 }
 const article=fromCandidates(published?candidates.filter(a=>a.lang!==published.lang):candidates,previous,{checked,preservePrimary:!!published});
 if(article){article.sharedAttemptAt=now;if(checked)article.sharedCheckedAt=now;await saveLocalBiography(info.qid,article);}
 return article||previous;
}
async function biography(info,records,signal){
 if(!/^Q\d+$/.test(info.qid||''))return null;
 const [published,local]=await Promise.all([loadPublishedBiography(info.qid,signal),readLocalBiography(info.qid,{maxAge:Infinity})]);
 const cached=validSource(local)?local:validSource(info.article)?info.article:null;
 const primary=published||cached;
 const previous=primary?{...mergeLanguages(primary,cached),sharedCheckedAt:cached?.sharedCheckedAt??primary.sharedCheckedAt,sharedAttemptAt:cached?.sharedAttemptAt??primary.sharedAttemptAt}:null;
 const localFresh=previous&&!needsLanguages(previous);
 if(localFresh&&!needsSharedBiography(previous))return previous;
 const exactReviewed=!!verifiedBrief(info)&&info.verifiedName===true&&info.wiki?.some(p=>['sv','en'].includes(p.lang)&&typeof p.title==='string'&&p.title.trim());
 if(exactReviewed)return reviewedArticlePrimary(info,records,signal,previous,published);
 let shared=null,attempted=false;
 if(needsSharedBiography(previous)||!localFresh){
  attempted=true;
  shared=await fetchSharedBiography(info.qid,signal,globalThis.fetch,{timeout:info.verifiedName===true&&info.wiki?.length?18000:8500});
  if(signal.aborted)return previous;
 }
 const candidates=shared?.candidates||[];
 const served=new Set(candidates.map(a=>a.lang));
 let checked=shared?.complete===true&&served.size===2;
 // Both verified editions are available: avoid duplicate Wikimedia calls.
 // Otherwise retain the existing direct lookup, including other languages.
 const brief=verifiedBrief(info);
 if(!checked&&!brief&&!(localFresh&&!shared?.candidates.length)){
  let sitelinks={};checked=true;
  try{const j=await api(WD,{action:'wbgetentities',ids:info.qid,props:'sitelinks'},signal);const e=j.entities?.[info.qid];if(e?.id===info.qid)sitelinks=e.sitelinks||{};else checked=false;}catch(err){if(signal.aborted)throw err;checked=false;}
  const pages=biographyPages(sitelinks,records,info.wiki||[]).filter(p=>!served.has(p.lang)&&(!published||p.lang!==published.lang&&['sv','en'].includes(p.lang)));
  const direct=await Promise.all(pages.map(async p=>{
   try{
    const j=await api('https://'+p.lang+'.wikipedia.org/w/api.php',{action:'query',titles:p.title,prop:'extracts|pageprops|info',inprop:'url',explaintext:1,exsectionformat:'wiki',formatversion:2,meta:'siteinfo',siprop:'rightsinfo'},signal);
    return verifiedBiography(j.query?.pages?.[0],j.query?.rightsinfo,p.lang,info.qid);
   }catch(err){if(signal.aborted)throw err;checked=false;return null;}
  }));
  candidates.push(...direct);
 }
 const article=fromCandidates(published?candidates.filter(a=>a?.lang!==published.lang):candidates,previous,{checked,preservePrimary:!!published});
 if(article){
  article.sharedCheckedAt=shared?.complete?Date.now():previous?.sharedCheckedAt;
  article.sharedAttemptAt=attempted?Date.now():previous?.sharedAttemptAt;
  await saveLocalBiography(info.qid,article);
 }
 return article;
}
async function portrait(file,signal,width=330){if(!file||!/\.(jpe?g|png|webp)$/i.test(file))return null;const j=await api(WC,{action:'query',titles:'File:'+file,prop:'imageinfo',iiprop:'url|extmetadata|mime|size',iiurlwidth:width,formatversion:2},signal);const i=j.query?.pages?.[0]?.imageinfo?.[0];if(!i)return null;const src=safeImage(i.url)&&i.width<=500&&i.size<=1000000?i.url:i.thumburl;if(!safeImage(src))return null;const lic=license(i.extmetadata);if(!lic)return null;return {...lic,src,file,source:i.descriptionurl||'Wikimedia Commons, File:'+file};}
// Only use a lead image from an identity-verified article, or a filename
// inside the person's own Commons category that begins with their full name.
function photoNameMatch(file,name){const n=normal(file.replace(/^File:/i,''));return variants(name).some(v=>{const x=normal(v);return tokens(v).length>=2&&(n===x||n.startsWith(x+' '))})&&!/\b(?:team|group|podium|with|and|und|avec|och)\b/i.test(file.split(' - ')[0]);}
const checkedPhotoFiles={'Franjo von Allmen':'Franjo von Allmen (SUI) - Bormio - Alpine skiing at the 2026 Winter Olympics – Men\'s downhill - 13 (cropped).jpg'};
async function photoCandidates(e,info,name,signal){
 const files=[];
 if(files.length===0)for(const page of info.wiki||[]){try{
  const j=await api('https://'+page.lang+'.wikipedia.org/w/api.php',{action:'query',titles:page.title,prop:'pageimages|pageprops',piprop:'name',pilicense:'free',formatversion:2},signal);
  const a=j.query?.pages?.[0];if(a?.pageprops?.wikibase_item===info.qid&&a.pageimage&&photoNameMatch(a.pageimage,name))files.push(a.pageimage);
  if(files.length)break;
 }catch(err){if(signal.aborted)throw err;}}
 if(files.length===0){
  const cat=vals(e,'P373')[0]||e.sitelinks?.commonswiki?.title;
  if(typeof cat==='string'&&cat){
   try{const j=await api(WC,{action:'query',list:'categorymembers',cmtitle:cat.startsWith('Category:')?cat:'Category:'+cat,cmtype:'file',cmlimit:50},signal);
   files.push(...(j.query?.categorymembers||[]).map(x=>x.title.replace(/^File:/,'')).filter(x=>photoNameMatch(x,name)&&/\.(jpe?g|png|webp)$/i.test(x)).sort((a,b)=>Number(/crop|portrait|headshot/i.test(b))-Number(/crop|portrait|headshot/i.test(a))));
   }catch(err){if(signal.aborted)throw err;}
  }
 }
 return uniq(files).slice(0,4);
}
async function resolvePortrait(e,info,name,signal){
 const primary=uniq([checkedPhotoFiles[name],...vals(e,'P18')].filter(Boolean));for(const file of primary.slice(0,4)){try{const result=await portrait(file,signal);if(result)return result;}catch(err){if(signal.aborted)throw err;}}
 for(const file of await photoCandidates(e,info,name,signal)){if(primary.includes(file))continue;try{const result=await portrait(file,signal);if(result)return result;}catch(err){if(signal.aborted)throw err;}}
 return null;
}
function label(e){return getLocale()==='en'?(e?.labels?.en?.value||e?.labels?.sv?.value||''):(e?.labels?.sv?.value||e?.labels?.en?.value||'');}
function readCache(key){try{const c=JSON.parse(localStorage.getItem(CACHE)||'{}');const item=c[key];return item&&Date.now()-item.at<(item.data?.photo?TTL:60000)?item.data:null;}catch{return null;}}
// The old profile/article cache is keyed by the first raw row and display name.
// A distinct photo cache keys only the canonical archive ID and exact row scope.
// The resolver must already have verified the entity before writing this cache.
const PORTRAIT_CACHE='os.profile.portraits.v1',portraitSubscribers=new Set();
// The currently viewed licensed portrait still reaches lists if mobile storage is full or unavailable.
const portraitSession=new Map();
function announcePortrait(person){const scope=portraitScope(person?.records);if(!scope)return;for(const listener of portraitSubscribers)try{listener('id:'+scope.id)}catch{}}
export function subscribePortrait(listener){portraitSubscribers.add(listener);return ()=>portraitSubscribers.delete(listener);}
function portraitScope(records){
 const first=records?.[0],id=String(first?.canonicalAthleteId||first?.id||'');
 const valid=/^(?:\d+|local-[a-z]+-\d+)$/;
 if(!valid.test(id)||!Array.isArray(records)||!records.every(r=>valid.test(String(r.id||''))&&String(r.canonicalAthleteId||r.id)===id&&typeof r.sport==='string'&&r.sport&&typeof r.noc==='string'))return null;
 const scope=[...new Set(records.map(r=>JSON.stringify([String(r.id),r.sport,r.noc])))].sort();
 return {id,scope};
}
function verifiedCachedPhoto(photo){
 if(!photo?.src||photo.illustration||!photo.author||!photo.file||!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(photo.source||'')||!(/^(?:CC BY(?:-SA)? [234]\.0(?: AT)?|CC BY(?:-SA)? 2\.5|CC0(?: 1\.0)?|Public domain|PDM 1\.0)$/i.test(photo.short||'')))return false;
 if(!safeImage(photo.src)&&!/^\.\/athlete-portraits\/Q\d+\.webp$/.test(photo.src))return false;
 return /^(?:Public domain|PDM 1\.0)$/i.test(photo.short)||/^https:\/\/creativecommons\.org\//i.test(photo.url||'');
}
function readPortraitCache(){let disk={};try{disk=JSON.parse(localStorage.getItem(PORTRAIT_CACHE)||'{}')||{};}catch{}for(const [id,item] of portraitSession){if(Date.now()-item.at>=TTL){portraitSession.delete(id);continue;}if(!disk[id]||disk[id].at<=item.at)disk[id]=item;}return disk;}
export function cachedCanonicalPortrait(person,expectedQid){
 const scope=portraitScope(person?.records);if(!scope)return null;const item=readPortraitCache()[scope.id];
 if(!item||Date.now()-item.at>=TTL||!/^Q\d+$/.test(item.qid||'')||expectedQid&&item.qid!==expectedQid||!Array.isArray(item.scope)||!scope.scope.every(k=>item.scope.includes(k))||!verifiedCachedPhoto(item.photo))return null;
 return item.photo;
}
export function rememberVerifiedPortrait(person,info){
 const scope=portraitScope(person?.records);if(!scope||!/^Q\d+$/.test(info?.qid||'')||!verifiedCachedPhoto(info.photo))return false;
 const cache=readPortraitCache(),prior=cache[scope.id];if(prior&&prior.qid!==info.qid&&Date.now()-prior.at<TTL)return false;
 cache[scope.id]={at:Date.now(),qid:info.qid,scope:scope.scope,photo:info.photo};
 // Do not infer the identity of a different raw ID or a new sport/NOC from a partial scope.
 // Merge old and new exact scopes only when both were verified for the same entity.
 if(prior?.qid===info.qid&&Date.now()-prior.at<TTL&&Array.isArray(prior.scope))cache[scope.id].scope=[...new Set([...prior.scope,...scope.scope])].sort();
 portraitSession.delete(scope.id);portraitSession.set(scope.id,cache[scope.id]);while(portraitSession.size>MAX)portraitSession.delete(portraitSession.keys().next().value);
 try{localStorage.setItem(PORTRAIT_CACHE,JSON.stringify(Object.fromEntries(Object.entries(cache).filter(([,v])=>Date.now()-v.at<TTL).sort((a,b)=>b[1].at-a[1].at).slice(0,MAX))));}catch{}
 announcePortrait(person);
 return true;
}
function invalidateCanonicalPortrait(person,photo){
 const scope=portraitScope(person?.records);if(!scope)return;
 const cache=readPortraitCache(),item=cache[scope.id];if(item?.photo?.src!==photo?.src||!scope.scope.every(k=>item.scope?.includes(k)))return;
 delete cache[scope.id];portraitSession.delete(scope.id);try{localStorage.setItem(PORTRAIT_CACHE,JSON.stringify(cache));}catch{}
}
function invalidatePhoto(key){try{const c=JSON.parse(localStorage.getItem(CACHE)||'{}');delete c[key];localStorage.setItem(CACHE,JSON.stringify(c));}catch{}}
function writeCache(key,data){try{const c=JSON.parse(localStorage.getItem(CACHE)||'{}');c[key]={at:Date.now(),data};const entries=Object.entries(c).filter(([,v])=>Date.now()-v.at<TTL).sort((a,b)=>b[1].at-a[1].at).slice(0,MAX);localStorage.setItem(CACHE,JSON.stringify(Object.fromEntries(entries)));}catch{}}
function formatDate(d){if(!d)return '';const [y,m,day]=d.iso.split('-').map(Number);if(d.precision===9)return String(y);if(getLocale()==='en'&&m>=1&&m<=12){const date=new Date(Date.UTC(y,m-1,d.precision>=11&&day?day:1));return new Intl.DateTimeFormat(getFormatLocale(),{year:'numeric',month:'long',...(d.precision>=11&&day?{day:'numeric'}:{}),timeZone:'UTC'}).format(date);}const month=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'][m-1];if(!month)return String(y);return d.precision>=11&&day?day+' '+month+' '+y:month+' '+y;}
function addLine(root,label,text){if(!text)return;const p=document.createElement('p');const b=document.createElement('strong');b.textContent=label+': ';p.append(b,document.createTextNode(text));root.append(p);}
function uniqueHeight(records){
 const heights=uniq(records.map(r=>Number(r.height)).filter(n=>n>=100&&n<=250))
 return heights.length===1?heights[0]+' cm':''
}
let active;
export function mount(root,context){active?.abort();const controller=new AbortController();active=controller;const signal=controller.signal;const {name,records}=context;const birth=root.querySelector('[data-bio-dates]'),img=root.querySelector('[data-bio-image]'),placeholder=root.querySelector('[data-bio-placeholder]'),body=root.querySelector('[data-bio-body]'),details=root.querySelector('[data-bio-details]'),credits=root.querySelector('[data-bio-credits]');const alive=()=>root.isConnected&&!signal.aborted;const key=records[0]?.id+'|'+name;const profileId=String(records[0]?.canonicalAthleteId||records[0]?.id||'');const height=uniqueHeight(records);let info=null;let request=null;
 function render(){if(!alive())return;birth.textContent=info?.birth?(t('Född','Born')+' '+formatDate(info.birth)+(info.death?' · '+t('Död','Died')+' '+formatDate(info.death):'')):'';if(info?.photo&&!img.getAttribute('src')){const p=info.photo;const frame=img.closest('.athletePortrait');img.alt=photoCreditText(p.caption)||name;if(p.illustration&&!frame.querySelector('.os-profile-photo-note')){const note=document.createElement('span');note.className='os-profile-photo-note';note.textContent=t('Sportbild','Sport illustration');note.title=photoCreditText(p.caption);frame.append(note);}const showPhoto=()=>{if(alive()&&img.naturalWidth>0){placeholder.setAttribute('hidden','');img.hidden=false;frame.classList.add('has-photo');if(verifiedCachedPhoto(p))announcePortrait({name,records});}};img.onload=showPhoto;img.onerror=()=>{img.hidden=true;placeholder.removeAttribute('hidden');frame.classList.remove('has-photo');invalidatePhoto(key);invalidateCanonicalPortrait({name,records},p);credits.hidden=true;console.warn('OS-arkivet portrait request failed',p.src);if(!img.dataset.retried){img.dataset.retried='1';portrait(p.file,signal,250).then(other=>{if(alive()&&other&&other.src!==p.src){info.photo=other;img.removeAttribute('src');render();}}).catch(()=>{});}};img.referrerPolicy='no-referrer';img.src=p.src;if(img.complete&&img.naturalWidth>0)showPhoto();const heading=document.createElement('summary');heading.textContent=t('Bildkälla och licens','Image source and licence')+' · '+p.short;credits.replaceChildren(heading);addLine(credits,t('Bild','Image'),p.file);addLine(credits,t('Fotograf','Photographer'),p.attribution||p.author||t('Ej angiven (public domain)','Not specified (public domain)'));addLine(credits,t('Kreditering','Credit') ,photoCreditText(p.credit));addLine(credits,t('Licens','Licence'),p.short);addLine(credits,t('Licensadress','Licence URL'),p.url);addLine(credits,t('Källa','Source'),p.source);addLine(credits,'Copyright',p.notice);addLine(credits,t('Villkor','Terms'),p.terms);addLine(credits,t('Bearbetning','Modifications') ,photoCreditText(p.edit));addLine(credits,t('Bildtyp','Image type') ,photoCreditText(p.caption));credits.hidden=false;}if(details.open)renderFacts();}
let articleLoading=false,articleAttempted=false,translationState='',translationChecked=null,selectedLanguage=getLocale(),publishedChecked=false,editorialSettled=getLocale()!=='en';
 function showEditorial(section,editorial){if(editorial.language!==getLocale()){const note=document.createElement('p');note.className='note';if(!editorialSettled){note.textContent='Loading biography…';section.append(note);return;}note.textContent=editorialLanguageNote(editorial.language);section.append(note);}for(const text of editorial.paragraphs){const paragraph=document.createElement('p');paragraph.textContent=text;section.append(paragraph);}}
 async function translateCurrent(a,allowDownload=false){
  if(translationState==='translating'||!alive())return;
  translationState='translating';translationChecked=a;
  if(allowDownload){
   // Call the browser immediately from the click, preserving user activation.
   const translated=await translateNative(a,{signal,allowDownload:true});
   if(!alive()||info.article!==a)return;
   if(translated){a.translation=translated;void saveLocalBiography(info.qid,a);writeCache(key,{...info,placeRequested:false});translationState='done';}else translationState='failed';
  }else{
   const availability=await nativeAvailability(a);
   if(!alive()||info.article!==a)return;
   if(availability==='available'){
    const translated=await translateNative(a,{signal});
    if(!alive()||info.article!==a)return;
    if(translated){a.translation=translated;void saveLocalBiography(info.qid,a);writeCache(key,{...info,placeRequested:false});translationState='done';}else translationState='failed';
   }else translationState=availability==='downloadable'||availability==='downloading'?'download':'unavailable';
  }
  if(details.open)renderFacts();
 }
 function renderArticle(){if(!details.open||!info||!alive())return;
 const section=document.createElement('section');section.className='bioArticle';const title=document.createElement('h3');title.textContent=t('Biografi och karriär','Biography and career');section.append(title);if(root.classList.contains('os-athlete-intro'))body.append(section);else body.prepend(section);
 const brief=verifiedBrief(info),prependBrief=brief?.beforeArticle===true;
 function renderVerifiedBrief(){
  showEditorial(section,editorialBrief(info.qid,brief.paragraphs,getLocale(),profileId));
  const sources=document.createElement('details');sources.className='bioArticleSource';const sum=document.createElement('summary');sum.textContent=t('Källor till kortbiografin','Sources for this biography');sources.append(sum);
  for(const source of brief.sources)addLine(sources,sourceLabel(source.label),source.url);
  section.append(sources);
 }
 // Editorial context that is missing from the source article may be explicitly
 // reviewed as an introduction. Retain the full Wikipedia article below it.
 if(prependBrief){
  const h=document.createElement('h4');h.textContent=brief.leadHeading?.[getLocale()]||t('Källgranskad kortbiografi','Source-verified short biography');section.append(h);
  renderVerifiedBrief();
  if(info.article){const h=document.createElement('h4');h.textContent='Wikipedia';section.append(h);}
 }
 if(info.article&&!publishedChecked){
  publishedChecked=true;const qid=info.qid;
  biography(info,records,signal).then(article=>{
   if(!alive()||!article||info.qid!==qid)return;
   const previous=info.article;
   // A concurrent local translation must not be discarded by alternate-language fetching.
   if(previous?.lang===article.lang&&previous.revision===article.revision&&validTranslation(previous)&&!validTranslation(article))article.translation=previous.translation;
   if(previous&&JSON.stringify(previous)===JSON.stringify(article))return;
   info.article=article;translationState='';translationChecked=null;writeCache(key,{...info,placeRequested:false});if(details.open)renderFacts();
  }).catch(()=>{});
 }
 if(info.article){const a=info.article,translated=validTranslation(a),views=biographyViews(a),view=selectView(a,selectedLanguage);
 if(views.length){
  const toolbar=document.createElement('div');toolbar.className='bioLanguages';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label',t('Biografins språk','Biography language'));
  for(const item of views){
   const b=document.createElement('button');b.type='button';b.className='bioLanguage';b.setAttribute('aria-pressed',String(item.id===view?.id));
   b.textContent=(item.lang==='sv'?'🇸🇪 ':item.lang==='en'?'🇬🇧 ':'')+(item.lang==='sv'?'Svenska':item.lang==='en'?'English':languageLabel(item.lang,getLocale())+' · original');
   b.dataset.bioLanguage=item.id;b.addEventListener('click',()=>{selectedLanguage=item.id;renderFacts();body.querySelector('[data-bio-language="'+item.id+'"]')?.focus({preventScroll:true});});toolbar.append(b);
  }
  section.append(toolbar);
 }
 if(view){
  const note=document.createElement('p');note.className='note';
  const machine=view.method&&/maskinöversättning/i.test(view.method);
  note.textContent=machine?t('Maskinöversatt · inte redaktionellt granskad','Machine-translated · not editorially reviewed'):view.method?t('Översatt till svenska från ','Translated into Swedish from ')+languageLabel(view.source.lang,getLocale()):view.lang!==getLocale()?t('Originalspråk: ','Original language: ')+languageLabel(view.lang,getLocale()):'';
  if(!views.some(v=>v.lang===getLocale()))note.textContent+=(note.textContent?' · ':'')+(getLocale()==='sv'?(translationState==='translating'?'Översätter…':'Svensk version saknas ännu'):'English article not available; showing the verified available version');
  if(note.textContent)section.append(note);
 }
 if(getLocale()==='sv'&&a.lang!=='sv'&&!translated&&(translationState==='download'||translationState==='failed')){const button=document.createElement('button');button.type='button';button.className='os-profile-copy';button.textContent='Översätt till svenska';button.addEventListener('click',()=>{translateCurrent(a,true);button.disabled=true;button.textContent='Översätter…';});section.append(button);}
 if(getLocale()==='sv'&&a.lang!=='sv'&&!translated&&validSource(a)&&translationChecked!==a&&translationState!=='translating')translateCurrent(a).catch(()=>{translationState='failed';if(alive()&&details.open)renderFacts();});
 const displayedSections=view?.sections||a.sections;
 if(Array.isArray(displayedSections)){
  let previousPath=[],first=true;
  for(const entry of displayedSections){
   const path=entry.path||[];let common=0;
   while(common<path.length&&common<previousPath.length&&path[common].title===previousPath[common].title&&path[common].level===previousPath[common].level)common++;
   for(const heading of path.slice(common)){const h=document.createElement('h4');h.textContent=heading.title;section.append(h);}
   for(const paragraph of entry.paragraphs||[]){const p=document.createElement('p');p.textContent=first?omitDuplicateBirth(paragraph,info.birth,view?.lang||a.lang):paragraph;first=false;section.append(p);}
   previousPath=path;
  }
 }else{
  // Preserve an older cached biography during refresh or offline use.
  for(const paragraph of String(a.text||'').split(/\n+/).filter(Boolean)){const heading=paragraph.match(/^\s*={2,6}\s*(.*?)\s*={2,6}\s*$/);const p=document.createElement(heading?'h4':'p');p.textContent=heading?heading[1]:paragraph;section.append(p);}
 }
 const source=view?.source||a;const src=document.createElement('details');src.className='bioArticleSource';const sum=document.createElement('summary');sum.textContent=t('Källa och textlicens','Source and text licence');src.append(sum);addLine(src,t('Källa','Source'),'Wikipedia: '+source.title+' · '+source.url);addLine(src,t('Licens','Licence'),source.license+' · '+source.licenseUrl);addLine(src,t('Artikelversion','Article revision'),String(source.revision||''));addLine(src,t('Bearbetning','Modifications'),source.sourceVersion===BIOGRAPHY_SOURCE_VERSION?t('Urval av originalartikelns biografiska avsnitt; tabeller, listor och källförteckningar utelämnade.','Selected biographical sections of the original article; tables, lists and references omitted.')+(source.truncated?t(' Texten har kortats vid meningsgränser.',' Text truncated at sentence boundaries.'):''):t('Artikelutdrag, återgivet som ren text och vid behov förkortat.','Article extract in plain text, shortened where necessary.'));if(view?.method)addLine(src,t('Översättning','Translation'),translationMethodText(view.method)+t(' · svenska · CC BY-SA enligt originalets licens.',' · Swedish · CC BY-SA under the original licence.'));section.append(src);if(a.sourceVersion===BIOGRAPHY_SOURCE_VERSION)return;}
 if(!info.article&&brief){
  if(!prependBrief){
   title.textContent=t('Källgranskad kortbiografi','Source-verified short biography');
   renderVerifiedBrief();
  }
  // A verified local-only identity has no reviewed remote article ID. Do not query by name.
  if(!/^Q\d+$/.test(info.qid||''))return;
 }else if(!info.article&&info.curated?.story&&typeof info.curated.story.heading==='string'&&Array.isArray(info.curated.story.paragraphs)){
   const {heading,paragraphs}=info.curated.story
   title.textContent=getLocale()==='en'?'Biographical notes':heading
   showEditorial(section,editorialBrief(info.qid,paragraphs,getLocale(),profileId));
   if(info.curated.source)addLine(section,t('Källa','Source'),'Olympedia · '+info.curated.source)
 }
 if(info.qid==='Q19376368'&&!info.article&&!info.curated){for(const txt of editorialBrief(info.qid,[klaeboBiography.intro,klaeboBiography.career]).paragraphs){const p=document.createElement('p');p.textContent=txt;section.append(p);}const src=document.createElement('p');src.className='note';src.textContent=t('Källor: ','Sources: ')+klaeboBiography.source;section.append(src);}
 if(!brief||!articleAttempted||articleLoading){const status=document.createElement('p');status.className='note';status.textContent=brief?t('Hämtar fullständig artikel…','Loading full article…'):articleAttempted&&!articleLoading?t('Ingen ytterligare verifierad biografi tillgänglig.','No additional verified biography available.'):t('Hämtar biografi…','Loading biography…');section.append(status);}
 if(articleLoading||articleAttempted)return;articleLoading=true;articleAttempted=true;publishedChecked=true;
 biography(info,records,signal).then(a=>{if(!alive())return;if(a){info.article=a;writeCache(key,{...info,placeRequested:false});}}).catch(()=>{}).finally(()=>{articleLoading=false;if(alive()&&details.open)renderFacts();});}
 function renderFacts(){if(!alive())return;body.replaceChildren();const premium=root.classList.contains('os-athlete-intro');const factsRoot=premium?document.createElement('div'):body;if(premium){factsRoot.className='os-bio-facts';body.append(factsRoot);}addLine(factsRoot,t('Födelseort','Place of birth'),info?.place);addLine(factsRoot,t('Längd','Height'),height);if(info){if(info.birthSourceNote)addLine(factsRoot,t('Födelsedatum – källa','Date of birth – source'),birthSourceText(info.birthSourceNote)+' · '+info.birthSource);renderArticle();}else{const p=document.createElement('p');p.className='note';p.textContent=request?t('Fler personuppgifter hämtas om identiteten kan bekräftas.','More personal details will be retrieved if the identity can be verified.'):t('Inga ytterligare verifierade personuppgifter tillgängliga.','No additional verified personal details available.');body.append(p);}if(info?.placeId&&!info.place&&!info.placeRequested){info.placeRequested=true;entities([info.placeId],signal,'labels').then(([e])=>{if(!alive())return;info.place=label(e);writeCache(key,{...info,placeRequested:false});renderFacts();}).catch(()=>{});}}
 details.addEventListener('toggle',()=>{if(details.open)renderFacts();});root.closest('dialog')?.addEventListener('close',()=>controller.abort(),{once:true});
 if(getLocale()==='en')loadEnglishEditorial().then(()=>{editorialSettled=true;if(alive()&&details.open)renderFacts();});
 const seed=verifiedListSeed(records);
 info=verifiedTopProfile(records);if(info){
  if(!info.photo&&seed?.photo)info.photo=seed.photo;
  if(!info.photo&&/^Q\d+$/.test(info.qid||''))info.photo=cachedCanonicalPortrait({name,records},info.qid);
  const cached=readCache(key);if(!info.photo&&cached?.qid===info.qid&&verifiedCachedPhoto(cached.photo))info.photo=cached.photo;if(/^Q\d+$/.test(info.qid||'')&&cached?.qid===info.qid&&cached.article)info.article=cached.article;
  if(/^Q\d+$/.test(info.qid||''))mountProfileInterview(details,info.qid,signal);
  render();
  if(!info.photo&&info.deferPortrait!==true&&/^Q\d+$/.test(info.qid||'')){
   const curated=info;
   homePortrait({name,records},signal).then(photo=>{if(alive()&&photo){curated.photo=photo;render();}}).catch(()=>{});
  }
  return;
 }
 if(seed){const cached=readCache(key);info={...(cached?.qid===seed.qid?cached:{}),qid:seed.qid,photo:seed.photo,birth:seed.birth||(cached?.qid===seed.qid?cached.birth:null),wiki:seed.wiki||(cached?.qid===seed.qid?cached.wiki:[])||[],placeRequested:false};render();mountProfileInterview(details,info.qid,signal);if(!info.birth||!info.wiki.length||!info.placeId)entities([seed.qid],signal).then(([e])=>{if(!alive()||e?.id!==seed.qid)return;info.birth=info.birth||dateValue(e,'P569');info.death=dateValue(e,'P570');info.placeId=vals(e,'P19').length===1?vals(e,'P19')[0].id:'';if(!info.wiki.length)info.wiki=wikiPages(e);writeCache(key,{...info,placeRequested:false});render();if(details.open)renderFacts()}).catch(()=>{});return;}
 info=readCache(key);if(info){
 const shared=cachedCanonicalPortrait({name,records},info.qid);if(!info.photo&&shared)info.photo=shared;
 info.placeRequested=false;render();
 if(!info.photo&&info.qid){
  const cached=info;
  entities([cached.qid],signal).then(async ([e])=>{
   if(!alive()||!e||e.id!==cached.qid||!verifiedCandidate(e,records,name))return;
   const photo=await resolvePortrait(e,cached,name,signal);
   if(alive()&&photo){cached.photo=photo;writeCache(key,cached);rememberVerifiedPortrait({name,records},cached);render();}
  }).catch(()=>{});
 }
 return;
}
 if(records[0]?.id==='136452'&&name==='Johannes Høsflot Klæbo'){info={...klaeboFallback,photo:knownPhoto('Q19376368')};render();writeCache(key,info);return;}
 request=(async()=>{try{const e=await resolve(name,records,signal);if(!e||!alive())return;info={qid:e.id,birth:dateValue(e,'P569'),death:dateValue(e,'P570'),placeId:vals(e,'P19').length===1?vals(e,'P19')[0].id:'',place:'',photo:cachedCanonicalPortrait({name,records},e.id)||knownPhoto(e.id),wiki:wikiPages(e),article:null};render();try{if(!info.photo)info.photo=await resolvePortrait(e,info,name,signal);}catch{}if(alive()){writeCache(key,{...info,placeRequested:false});rememberVerifiedPortrait({name,records},info);render();}}catch{}finally{request=null;if(alive()&&details.open)renderFacts();}})();}

// Synchronous exact archive-scoped lookup for already verified local/profile-cache photos.
export function peekPortrait(person){const {name,records}=person,local=verifiedTopProfile(records);if(local?.photo)return local.photo;const seed=verifiedListSeed(records);if(seed?.photo)return seed.photo;if(local&&!/^Q\d+$/.test(local.qid||''))return null;const shared=cachedCanonicalPortrait(person,local?.qid);if(shared)return shared;const cached=readCache(records[0]?.id+'|'+name);if(verifiedCachedPhoto(cached?.photo)&&(!local?.qid||cached.qid===local.qid))return cached.photo;if(local?.deferPortrait===true)return null;if(local?.qid)return knownPhoto(local.qid);if(records[0]?.id==='136452'&&name==='Johannes Høsflot Klæbo')return knownPhoto('Q19376368');return null;}
// Home rail: reuse the same identity and license checks without opening a biography.
export async function homePortrait(person,signal=new AbortController().signal,{list=false}={}){
 if(list){const existing=peekPortrait(person);if(existing)return existing;portraitListBudget.set(signal,{remaining:5});}
 const {name,records}=person,local=verifiedTopProfile(records);if(local?.photo)return local.photo;const seed=verifiedListSeed(records);if(seed?.photo)return seed.photo;if(local&&!/^Q\d+$/.test(local.qid||''))return null;
 const key=records[0]?.id+'|'+name,cached=readCache(key),shared=cachedCanonicalPortrait(person,local?.qid);
 if(shared)return shared;
 if(verifiedCachedPhoto(cached?.photo)&&(!local?.qid||cached.qid===local.qid)){if(local?.qid===cached.qid)rememberVerifiedPortrait(person,cached);return cached.photo;}
 if(local?.deferPortrait===true)return null;
 if(records[0]?.id==='136452'&&name==='Johannes Høsflot Klæbo')return knownPhoto('Q19376368');
 // The reviewed QID may be used only for one canonical identity and its exact sport/NOC scope.
 let portraitSignal=signal,releasePortrait=()=>{};
 if(local?.qid){const id=String(records[0]?.canonicalAthleteId||records[0]?.id||'');if(!id||!records.every(r=>String(r.canonicalAthleteId||r.id)===id&&(local.sports||[local.sport]).includes(r.sport)&&(r.noc===''||local.nocs.includes(r.noc))))return null;
  if(!list){const controller=new AbortController(),cancel=()=>controller.abort();portraitSignal=controller.signal;if(signal.aborted)cancel();else signal.addEventListener('abort',cancel,{once:true});portraitListBudget.set(portraitSignal,{remaining:5});releasePortrait=()=>{signal.removeEventListener('abort',cancel);portraitListBudget.delete(portraitSignal);};}
 }
 try{const entity=local?.qid?(await entities([local.qid],portraitSignal)).find(e=>e.id===local.qid&&vals(e,'P31').some(v=>v.id==='Q5')):await resolve(name,records,portraitSignal);if(!entity)return null;
  const info={qid:entity.id,birth:dateValue(entity,'P569'),death:dateValue(entity,'P570'),placeId:vals(entity,'P19').length===1?vals(entity,'P19')[0].id:'',place:'',wiki:wikiPages(entity),article:null};
  info.photo=knownPhoto(entity.id)||await resolvePortrait(entity,info,name,portraitSignal);if(info.photo){writeCache(key,{...info,article:cached?.qid===info.qid?cached.article:null,placeRequested:false});rememberVerifiedPortrait(person,info);}return info.photo;
 }finally{releasePortrait();}
}
