// Narrow, exact Wikidata statement evidence; no request is initiated here.
// Structured facts are CC0. Official URLs are links only, never fetched.
const WD='https://www.wikidata.org'
const CC0='https://creativecommons.org/publicdomain/zero/1.0/'
const qidOk=q=>typeof q==='string'&&/^Q[1-9]\d{0,14}$/.test(q)
const fold=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim()
const identityPattern=/^https:\/\/www\.olympedia\.org\/athletes\/[1-9]\d{0,9}$/
const paths=[
 [/^(?:www\.)?olympics\.com$/, /^\/(?:[a-z]{2}\/)?(?:athletes|olympic-games)\/[\p{L}\p{N}-]+(?:\/)?$/u],
 [/^(?:www\.)?olympic\.org$/, /^\/athletes?\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?sok\.se$/, /^\/idrottare\/[\p{L}\p{N}._-]+(?:\/[\p{L}\p{N}._-]+)*\.html$/u],
 [/^(?:www\.)?teamusa\.com$/, /^\/profiles\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?olympics\.com\.au$/, /^\/olympians\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?olympic\.ca$/, /^\/team-canada\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?teamgb\.com$/, /^\/athlete\/[\p{L}\p{N}-]+(?:\/[\p{L}\p{N}-]+)?\/?$/u],
 [/^(?:www\.)?teamdeutschland\.de$/, /^\/team\/details\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?olympic\.sk$/, /^\/sportovec\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?olimpijski\.pl$/, /^\/(?:en\/)?olimpijczycy\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?teamnor\.no$/, /^\/profiler\/[\p{L}\p{N}-]+\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?olympic\.org\.nz$/, /^\/athletes\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?ismf-ski\.com$/, /^\/athlete\/[\p{L}\p{N}-]+\/?$/u],
 [/^(?:www\.)?worldathletics\.org$/, /^\/athletes\/[\p{L}\p{N}-]+\/[\p{L}\p{N}-]+-\d+\/?$/u],
 [/^(?:www\.)?worldaquatics\.com$/, /^\/athletes\/\d+\/[\p{L}\p{N}-]+\/?$/u],
 [/^milanocortina2026\.coni\.it$/, /^\/(?:en\/)?italia-team\/team\/scheda_atleta\/\d+:[\p{L}\p{N}_-]+\.html$/u],
 [/^stillmed\.olympics\.com$/, /^\/media\/Documents\/[\p{L}\p{N} ._/-]+\.pdf$/u]
]
export function safeOfficialLink(value){
 if(typeof value!=='string'||value.length>500||!/^https:\/\//.test(value)||/[\s\\<>\u0000-\u001f]|%2f|%5c/iu.test(value))return null
 let u,path
 try{u=new URL(value);path=decodeURIComponent(u.pathname)}catch{return null}
 if(u.protocol!=='https:'||u.port||u.username||u.password||/[\u0000-\u001f<>\\]/u.test(path)||path.includes('//')||path.split('/').some(s=>s==='.'||s==='..'))return null
 // FIS only a documented public *link*, not an API or a scraper.
 if(/^(?:www\.)?fis-ski\.com$/.test(u.hostname)&&path==='/DB/general/athlete-biography.html'){
  const keys=[...u.searchParams.keys()]
  if(u.hash||new Set(keys).size!==keys.length||keys.some(k=>!['competitorid','sectorcode'].includes(k))||!/^[1-9]\d{0,9}$/.test(u.searchParams.get('competitorid')||'')||(u.searchParams.has('sectorcode')&&!/^(?:AL|CC|JP|NK|FS|SB|FK|SS|GS|TM|SP)$/.test(u.searchParams.get('sectorcode'))))return null
  return u.href
 }
 if(u.search||u.hash&&!/^#page=[1-9]\d{0,3}$/.test(u.hash))return null
 return paths.some(([host,re])=>host.test(u.hostname)&&re.test(path))?u.href:null
}
export function relatedSourceLinks(entity,claimRefs=[]){
 const rows=[]
 if(identityPattern.test(entity?.identitySource||''))rows.push({kind:'identity-reference',title:'Olympedia – granskad personidentitet',url:entity.identitySource,attribution:'Relaterad identitetskälla; inte hämtad i denna sökning'})
 for(const x of [...(Array.isArray(entity?.officialSources)?entity.officialSources.slice(0,8):[]),...claimRefs.slice(0,8)]){
  const url=safeOfficialLink(typeof x==='string'?x:x?.url)
  if(!url||rows.some(r=>r.url===url))continue
  rows.push({kind:'official-reference',title:'Officiell idrottskälla – '+new URL(url).hostname,url,attribution:'Källhänvisning; inte hämtad i denna sökning'})
  if(rows.length>=4)break
 }
 return rows
}
export function structuredProperty(input){
 if(!qidOk(input?.entity?.qid)||!identityPattern.test(input.entity.identitySource||''))return null
 const q=fold(input.question)
 if(/^(?:nar foddes|fodelsedatum for|fodelsedatum pa)\b/u.test(q)||/^when was .+ born[? ]*$/u.test(q))return 'P569'
 if(/^(?:nar dog|nar avled|dodsdatum for)\b/u.test(q)||/^when did .+ die[? ]*$/u.test(q))return 'P570'
 if(/^(?:hur lang ar|hur lang var|langden pa)\b/u.test(q)||/^how tall (?:is|was)\b/u.test(q))return 'P2048'
 return null
}
export function structuredURL(qid,property){
 if(!qidOk(qid)||!['P569','P570','P2048'].includes(property))return null
 const u=new URL('/w/api.php',WD)
 u.search=new URLSearchParams({action:'wbgetclaims',entity:qid,property,format:'json',formatversion:'2',origin:'*',maxlag:'5'})
 return u.href
}
const gregorian='http://www.wikidata.org/entity/Q1985727'
const numeric=/^[+]?\d+(?:\.\d+)?$/
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
function decodeValue(property,snak,language='sv'){
 if(snak?.property!==property||snak.snaktype!=='value')return null
 if(property==='P569'||property==='P570'){
  if(snak.datavalue?.type!=='time')return null
  const v=snak.datavalue.value,m=/^\+(\d{4})-(\d\d)-(\d\d)T00:00:00Z$/.exec(v?.time||'')
  if(!m||v.calendarmodel!==gregorian||v.before!==0||v.after!==0||![9,10,11].includes(v.precision)||v.timezone!==0)return null
  const year=+m[1],month=+m[2],day=+m[3]
  if(year<1800||year>new Date().getUTCFullYear())return null
  if(v.precision>=10&&(month<1||month>12))return null
  if(v.precision===11&&(day<1||new Date(Date.UTC(year,month-1,day)).getUTCMonth()!==month-1))return null
  const iso=m[1]+(v.precision>=10?'-'+m[2]:'')+(v.precision===11?'-'+m[3]:'')
  if(v.precision===11&&iso>new Date().toISOString().slice(0,10))return null
  return {type:'date',iso,precision:v.precision,display:new Intl.DateTimeFormat(language==='en'?'en-GB':'sv-SE',{year:'numeric',...(v.precision>=10?{month:'long'}:{}),...(v.precision===11?{day:'numeric'}:{}),timeZone:'UTC'}).format(new Date(Date.UTC(year,v.precision>=10?month-1:0,v.precision===11?day:1)))}
 }
 if(property==='P2048'){
  if(snak.datavalue?.type!=='quantity')return null
  const v=snak.datavalue.value,unit=v?.unit
  const scale=unit==='http://www.wikidata.org/entity/Q11573'?100:unit==='http://www.wikidata.org/entity/Q174728'?1:null
  if(scale===null||typeof v.amount!=='string'||!numeric.test(v.amount))return null
  if(v.lowerBound!=null&&(typeof v.lowerBound!=='string'||Number(v.lowerBound)!==Number(v.amount)))return null
  if(v.upperBound!=null&&(typeof v.upperBound!=='string'||Number(v.upperBound)!==Number(v.amount)))return null
  const cm=Number(v.amount)*scale
  if(!Number.isFinite(cm)||cm<50||cm>250||Math.abs(cm*10-Math.round(cm*10))>1e-7)return null
  return {type:'height',cm:Math.round(cm*10)/10,display:new Intl.NumberFormat(language==='en'?'en-GB':'sv-SE',{maximumFractionDigits:1}).format(cm)+' cm'}
 }
 return null
}
function claimReferences(c,entity){
 const urls=[]
 for(const ref of Array.isArray(c.references)?c.references.slice(0,20):[]){
  for(const s of Array.isArray(ref?.snaks?.P854)?ref.snaks.P854.slice(0,5):[]){
   if(s?.snaktype!=='value'||s?.datavalue?.type!=='string')continue
   const value=s.datavalue.value
   const url=safeOfficialLink(value)||(identityPattern.test(entity?.identitySource||'')&&value===entity.identitySource?value:null)
   if(url&&!urls.includes(url))urls.push(url)
  }
 }
 return urls.slice(0,4)
}
function registryBirth(entity,value){
 const b=entity?.birth
 if(!identityPattern.test(entity?.identitySource||'')||!b||typeof b.iso!=='string'||![9,10,11].includes(b.precision)||!/^\d{4}(?:-\d\d(?:-\d\d)?)?$/.test(b.iso))return null
 const n=Math.min(value.precision,b.precision)===11?10:Math.min(value.precision,b.precision)===10?7:4
 return value.iso.slice(0,n)===b.iso.slice(0,n)?'match':'conflict'
}
export function parseStructuredClaim(payload,entity,property,language='sv'){
 if(!qidOk(entity?.qid)||!['P569','P570','P2048'].includes(property)||!Array.isArray(payload?.claims?.[property])||payload.claims[property].length>20)return null
 const active=payload.claims[property].filter(c=>c?.rank!=='deprecated')
 if(!active.length)return null
 const reviewed=[]
 for(const c of active){
  if(!['normal','preferred'].includes(c.rank)||c.type!=='statement'||typeof c.id!=='string'||!c.id.startsWith(entity.qid+'$')||!uuid.test(c.id.slice(entity.qid.length+1)))return null
  // A qualified value is not a timeless value; never flatten it.
  if(c.qualifiers&&Object.keys(c.qualifiers).length)return null
  const value=decodeValue(property,c.mainsnak,language)
  if(!value)return null
  reviewed.push({value,refs:claimReferences(c,entity)})
 }
 const values=[...new Set(reviewed.map(x=>JSON.stringify(x.value)))]
 if(values.length!==1)return {status:'conflict'}
 const {value}=reviewed[0],refs=[...new Set(reviewed.flatMap(x=>x.refs))].slice(0,4)
 const birthCheck=property==='P569'?registryBirth(entity,value):null
 if(birthCheck==='conflict')return {status:'conflict'}
 // Claim-level recognized citation or matching previously verified date;
 // unrelated registry sources are only related links, never evidence for this field.
 if(!refs.length&&(birthCheck!=='match'||entity.birth.precision<value.precision))return null
 const label=language==='en'?(property==='P569'?'born':property==='P570'?'died':'recorded height'):(property==='P569'?'född':property==='P570'?'avliden':'registrerad längd')
 const source={kind:'wikidata',title:'Wikidata – '+entity.name,url:WD+'/wiki/'+entity.qid+'#'+property,license:'CC0',licenseUrl:CC0,attribution:'Wikidata – strukturerad uppgift',language:null,referenceUrls:refs}
 return {status:'ok',kind:'structured',language:language==='en'?'en':'sv',summary:entity.name+': '+label+' '+value.display+'.',sources:[source],relatedSources:relatedSourceLinks(entity,refs),verifiedAgainstArchive:birthCheck==='match'&&entity.birth.precision>=value.precision}
}
