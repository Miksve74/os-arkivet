import {structuredProperty,structuredURL,parseStructuredClaim,relatedSourceLinks,safeOfficialLink} from './ask-structured.mjs?v=1'
export {safeOfficialLink}
// Read-only, on-demand Wikimedia evidence. No model, account, API key or proxy.
// The caller chooses a subject from the archive or a named public topic;
// the entire user's question never leaves the client.
const ORIGIN={sv:'https://sv.wikipedia.org',en:'https://en.wikipedia.org'}
const TOPICS=Object.freeze({
 'olympic-games':['Olympiska spelen','Olympic Games'],
 'ancient-games':['Antika olympiska spelen','Ancient Olympic Games'],
 'olympic-flag':['Olympiska symboler','Olympic symbols'],
 'olympic-flame':['Olympiska elden','Olympic flame'],
 'olympic-motto':['Olympiska symboler','Olympic symbols'],
 'ioc':['Internationella olympiska kommittén','International Olympic Committee'],
 'winter-games':['Olympiska vinterspelen','Winter Olympic Games'],
 'olympic-truce':['Olympiska freden','Olympic Truce'],
 'olympic-medals':['Olympisk medalj','Olympic medal']
})
const LIMITS=Object.freeze({timeout:4000,bytes:65536,results:3,cacheEntries:40,cacheMs:15*60*1000})
const result=(status,extra={})=>({status,provenance:'external',language:null,summary:'',sources:[],...extra})
const clean=s=>String(s||'').normalize('NFC').replace(/_/g,' ').replace(/\s+/g,' ').trim()
const titleOk=s=>typeof s==='string'&&s.length>0&&s.length<=120&&/^[\p{L}\p{N}\p{M}][\p{L}\p{N}\p{M} .,'’()\-–]+$/u.test(s)&&!/[<>]|https?:|www\.|[\u0000-\u001f]/iu.test(s)
const sameTitle=(a,b)=>clean(a).toLocaleLowerCase('en')===clean(b).toLocaleLowerCase('en')
const qidOk=q=>typeof q==='string'&&/^Q[1-9]\d{0,14}$/.test(q)
const licenseUrl='https://creativecommons.org/licenses/by-sa/4.0/'
const cache=new Map()
let cooldownUntil=0
let inFlight=false
const retryAfter=(s,now)=>{const sec=Number(s);const value=s&&Number.isFinite(sec)?now+Math.max(0,sec)*1000:Date.parse(s||'');return Number.isFinite(value)?value:0}
function resolveSubject(input){
 if(!input||typeof input!=='object'||[input.entity,input.edition,input.topic].filter(Boolean).length!==1)return null
 if(input.entity){
  const {name,qid,wiki=[]}=input.entity
  if(!titleOk(name)||!qidOk(qid)||!Array.isArray(wiki)||wiki.length>8)return null
  const titles={}
  for(const w of wiki){if(!w||!ORIGIN[w.lang]||!titleOk(w.title)||titles[w.lang])return null;titles[w.lang]=clean(w.title)}
  return {kind:'entity',name:clean(name),qid,titles}
 }
 if(input.edition){
  const {year,season,special}=input.edition
  // Stockholm 1956 equestrian special edition must not silently match Melbourne.
  if(special||!Number.isInteger(year)||year<1896||year>2100||!['Summer','Winter'].includes(season))return null
  return {kind:'edition',titles:{sv:'Olympiska '+(season==='Summer'?'sommarspelen':'vinterspelen')+' '+year,en:year+' '+season+' Olympics'}}
 }
 if(typeof input.topic==='string'&&Object.hasOwn(TOPICS,input.topic)){
  const [sv,en]=TOPICS[input.topic];return {kind:'topic',titles:{sv,en}}
 }
 return null
}
function requestUrl(subject,lang){
 const origin=ORIGIN[lang],u=new URL('/w/api.php',origin)
 const params={action:'query',format:'json',formatversion:'2',origin:'*',
   prop:'extracts|info|pageprops|revisions',inprop:'url',ppprop:'wikibase_item|disambiguation',
   rvprop:'ids',rvlimit:'1',explaintext:'1',exintro:'1',exchars:'1200',
   meta:'siteinfo',siprop:'rightsinfo',maxlag:'5'}
 if(subject.titles[lang])params.titles=subject.titles[lang]
 else Object.assign(params,{generator:'search',gsrsearch:subject.name,gsrnamespace:'0',gsrlimit:String(LIMITS.results),gsrwhat:'title'})
 u.search=new URLSearchParams(params)
 return u
}
function validatePage(payload,subject,lang){
 if(payload?.error)return null
 const rights=payload?.query?.rightsinfo
 if(!rights||typeof rights.url!=='string'||!/^https:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0\/(?:deed\.[a-z-]+)?$/i.test(rights.url))return null
 const pages=payload?.query?.pages
 if(!Array.isArray(pages)||pages.length>LIMITS.results)return null
 const matched=pages.filter(p=>{
  if(!p||p.missing!==undefined||p.invalid!==undefined||p.ns!==0||!titleOk(p.title)||!p.pageprops||Object.hasOwn(p.pageprops,'disambiguation'))return false
  if(subject.qid&&p.pageprops.wikibase_item!==subject.qid)return false
  if(subject.titles[lang]&&!sameTitle(p.title,subject.titles[lang]))return false
  if(!subject.qid&&!qidOk(p.pageprops.wikibase_item))return false
  const revision=p.revisions?.[0]?.revid
  if(!Number.isSafeInteger(revision)||revision<1||!Number.isSafeInteger(p.lastrevid)||p.lastrevid!==revision)return false
  if(typeof p.extract!=='string'||p.extract.length>2500||
    /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(p.extract))return false
  return true
 })
 if(matched.length!==1)return null
 const p=matched[0]
 return {title:p.title,revision:p.lastrevid,language:lang,
   url:ORIGIN[lang]+'/w/index.php?oldid='+p.lastrevid,
   license:'CC BY-SA 4.0',licenseUrl,
   attribution:'Wikipedia – artikelförfattare (versionshistorik)',
   historyUrl:ORIGIN[lang]+'/w/index.php?title='+encodeURIComponent(p.title.replace(/ /g,'_'))+'&action=history',
   extract:p.extract}
}
async function boundedJSON(response){
 if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('Content-Type')||''))throw Error('type')
 if(Number(response.headers.get('Content-Length')||0)>LIMITS.bytes)throw Error('size')
 const reader=response.body?.getReader()
 if(!reader)throw Error('body')
 const chunks=[];let total=0
 try{
  while(true){const {done,value}=await reader.read();if(done)break
   total+=value.byteLength;if(total>LIMITS.bytes)throw Error('size');chunks.push(value)}
  const all=new Uint8Array(total);let offset=0
  for(const c of chunks){all.set(c,offset);offset+=c.byteLength}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(all))
 }finally{try{await reader.cancel()}catch{}}
}
// Only one bounded continuous verbatim excerpt, with truncation clearly marked.
// No generated answer or machine translation; a related source isn't a confirmed answer.
const keywords=[
 [/\b(?:when was|birth|born|f[oö]dd|f[oö]delsedat|hur gammal|n[aä]r f[oö]dd)/iu,/\b(?:born|f[oö]dd|f[oö]ddes|birth)\b/iu],
 [/\b(?:death|died|dead|dog|avled|d[oö]d)\b/iu,/\b(?:died|death|dog|avled)\b/iu],
 [/\b(?:president|ordf[oö]rande)\b/iu,/\b(?:president|ordf[oö]rande)\b/iu],
 [/\b(?:motto|valspr[aå]k)\b/iu,/\b(?:motto|valspr[aå]k|citius)\b/iu],
 [/\b(?:flame|torch|eld|fackl\p{L}*)\b/iu,/\b(?:flame|torch|eld\p{L}*|fackl\p{L}*)\b/iu],
 [/\b(?:host|v[aä]rd|arrang\p{L}*)\b/iu,/\b(?:host\p{L}*|v[aä]rd\p{L}*|arrang\p{L}*|h[oö]lls)\b/iu],
 [/\b(?:introduced|debut|inf[oö]rdes|introducerades)\b/iu,/\b(?:introduced|debut|inf[oö]rdes|introducerades|first|f[oö]rsta)\b/iu],
 [/\b(?:height|l[aä]ngd|hur l[aå]ng)\b/iu,/\b(?:height|meters?|centimeters?|cm|meter|l[aä]ngd)\b/iu],
 [/\b(?:nationality|nationalitet|vilket land|country)\b/iu,/\b(?:nationality|nationalitet|represent\p{L}*)\b/iu]
]
function excerpt(extract,question,lang){
 const text=extract.replace(/\s+/g,' ').trim()
 if(!text)return null
 const sentences=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(lang,{granularity:'sentence'}).segment(text)].map(x=>x.segment.trim()):text.split(/(?<=[.!?])\s+/u)
 const specific=keywords.find(([q])=>q.test(question))?.[1]
 const overview=/^(?:vem (?:är|var)|who (?:is|was)|berätta om|tell me about|vad är|what is|förklara|describe)/iu.test(question)
 const generic=/\b(?:varför|why|hur|how|när|when|vilken|vilket|vilka|what|where|history|historia)\b/iu.test(question)
 const stop=new Set(['varför','vilken','vilket','vilka','whats','where','about','olympiska','olympics','olympic','spelen','sommarspelen','vinterspelen','historia','history','hände','berätta','tell','fanns','finns','kallas','kallades','heter','hette','infördes'])
 const terms=[...new Set((question.toLocaleLowerCase(lang).match(/\p{L}{6,}/gu)||[]).filter(w=>!stop.has(w)))].slice(0,8)
 const relevance=s=>terms.reduce((n,w)=>n+Number(s.toLocaleLowerCase(lang).includes(w)),0)
 const ranked=generic&&terms.length?sentences.map((s,i)=>({s,i,score:relevance(s)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.s):[]
 const candidate=specific?sentences.find(s=>specific.test(s)&&s.split(/\s+/).length<=25):overview?sentences.find(s=>s.split(/\s+/).length<=25&&s.length>=25):ranked.find(s=>s.split(/\s+/).length<=25&&(!/\b(?:varför|why)\b/iu.test(question)||/\b(?:eftersom|på grund|som följd|because|due to)\b/iu.test(s)))
 if(candidate&&candidate.length>=20)return {summary:candidate,status:'ok'}
 const related=specific?(sentences.find(s=>specific.test(s))||sentences[0]):(ranked[0]||sentences[0])
 if(!related)return null
 const words=related.split(/\s+/);let selected=words.slice(0,25).join(' ')
 if(words.length>25)selected+=' …'
 return selected.length>=20?{summary:selected,status:'related'}:null
}
function cached(key,now){
 const found=cache.get(key)
 if(!found)return null
 if(found.expires<=now){cache.delete(key);return null}
 return found.value
}
function remember(key,value,now){cache.delete(key);cache.set(key,{value,expires:now+LIMITS.cacheMs});while(cache.size>LIMITS.cacheEntries)cache.delete(cache.keys().next().value)}
async function apiGet(url,ctrl,fetchImpl){
 const response=await fetchImpl(url,{method:'GET',mode:'cors',credentials:'omit',
  referrerPolicy:'no-referrer',redirect:'error',cache:'default',signal:ctrl.signal,
  headers:{Accept:'application/json','Api-User-Agent':'OS-kollen/2.0 (https://os-kollen.pages.dev/)'}})
 if(response.status===403||response.status===429||response.status===503){
  cooldownUntil=Math.max(Date.now()+5*60*1000,retryAfter(response.headers.get('Retry-After'),Date.now()))
  return {status:response.status===503?'unavailable':'rate-limited'}
 }
 if(!response.ok||response.redirected)return {status:'unavailable'}
 const payload=await boundedJSON(response)
 if(payload?.error?.code==='maxlag'||payload?.error?.code==='ratelimited'){
  cooldownUntil=Date.now()+5*60*1000;return {status:'rate-limited'}
 }
 if(payload?.error)return {status:'unavailable'}
 return {status:'ok',payload}
}
export async function lookupExternal(input,{signal,fetchImpl=globalThis.fetch}={}){
 const subject=resolveSubject(input)
 if(!subject||typeof input.question!=='string'||input.question.length>300||
  !input.question.trim()||/[<>\u0000-\u001f]/u.test(input.question)||typeof fetchImpl!=='function')return result('unsupported')
 if(signal?.aborted)return result('cancelled')
 const now=Date.now()
 if(now<cooldownUntil)return result('rate-limited')
 if(inFlight)return result('busy')
 inFlight=true
 const ctrl=new AbortController(),abort=()=>ctrl.abort()
 signal?.addEventListener('abort',abort,{once:true})
 const timeout=setTimeout(abort,LIMITS.timeout)
 let related=null,remaining=2
 const relatedSources=subject.kind==='entity'?relatedSourceLinks(input.entity):[]
 try{
  // Exactly one reviewed, referenced statement for a specific factual question.
  const property=structuredProperty(input)
  if(property){
   const url=structuredURL(subject.qid,property)
   let payload=cached(url,Date.now())
   if(!payload){
    remaining--
    const got=await apiGet(url,ctrl,fetchImpl)
    if(got.status!=='ok')return result(got.status,{relatedSources})
    payload=got.payload;remember(url,payload,Date.now())
   }
   const answer=parseStructuredClaim(payload,input.entity,property,input.language)
   if(answer?.status==='conflict')return result('conflict',{relatedSources})
   if(answer?.status==='ok')return result('ok',answer)
  }
  // With a clean structured no-match, at most one Wikipedia request remains.
  // Prefer a reviewed title over a cross-language search when budget is one.
  let languages=input.language==='en'?['en','sv']:['sv','en']
  if(remaining===1&&subject.titles[languages[1]]&&!subject.titles[languages[0]])languages.reverse()
  for(const lang of languages){
   if(ctrl.signal.aborted)return result(signal?.aborted?'cancelled':'unavailable')
   if(!subject.titles[lang]&&!subject.qid)continue
   const url=requestUrl(subject,lang),key=url.href
   let data=cached(key,Date.now())
   if(!data){
    if(remaining<=0)break
    remaining--
    const got=await apiGet(url.href,ctrl,fetchImpl)
    if(got.status!=='ok')return result(got.status,{relatedSources})
    const payload=got.payload
    data=validatePage(payload,subject,lang)
    if(data)remember(key,data,Date.now())
   }
   if(!data)continue
   const x=excerpt(data.extract,input.question,lang)
   if(!x)continue
   const {extract:ignored,...source}=data
   const answer=result(x.status,{summary:x.summary,language:lang,sources:[source],excerpt:true,relatedSources})
   if(x.status==='ok')return answer
   if(!related)related=answer
  }
  return related||result('not-found',{relatedSources})
 }catch{return result(signal?.aborted?'cancelled':'unavailable',{relatedSources})}
 finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);inFlight=false}
}
export const externalLimits=LIMITS
