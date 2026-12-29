import {t as tr,getFormatLocale,getLocale} from './i18n.mjs'
// Ask 2.2: bounded name clarification. Fuzzy matches never answer a question.
import {englishSyntax} from './ask-en.mjs'
import {fold} from './ask-core.mjs'
import {questionIntent21,answerArchive21,validate21} from './ask-v21.mjs?v=1'
const plain=s=>typeof s==='string'&&s.length>0&&s.length<=220&&!/[<>\u0000-\u001f]/u.test(s)
const ageIntent=q=>!!q&&Object.getPrototypeOf(q)===Object.prototype&&Object.keys(q).length===2&&q.kind==='ageRecords'&&['oldest','youngest','both'].includes(q.metric)
const birthIntent=q=>!!q&&Object.getPrototypeOf(q)===Object.prototype&&Object.keys(q).length===2&&q.kind==='birth'&&plain(q.person)&&q.person.length<=100
export function questionIntent22(text,previous=null){
 if(!plain(text))return null
 if(getLocale()==='en')text=englishSyntax(text)
 const x=fold(text)
 const age=x.match(/^(?:vilka ar |vem ar |vem var |vilka var )?(?:de |den )?(aldsta och yngsta|yngsta och aldsta|aldsta|yngsta) (?:os deltagare|os deltagaren|os idrottare|os idrottaren|olympier|olympiern)$/)
 if(age)return Object.freeze({kind:'ageRecords',metric:age[1].includes('och')?'both':age[1]==='aldsta'?'oldest':'youngest'})
 const b=x.match(/^(?:nar (?:ar|var) (.+?) fodd|nar foddes (.+)|fodelsedatum (?:for|pa) (.+)|when was (.+?) born)$/)
 if(b){const q={kind:'birth',person:b.slice(1).find(Boolean)};return birthIntent(q)?Object.freeze(q):null}
 // Single explicit year placed before a supported bounded question. Don't
 // reorder an already-qualified question or turn multiple editions into one.
 const leading=x.match(/^((?:18|19|20|21)\d\d) ((?:hur manga|vem vann|vem tog guld|vilka tog medaljerna|vilken idrottare|vilket land) .+)$/)
 if(leading&&!/\b(?:18|19|20|21)\d\d\b/.test(leading[2]))return questionIntent21(leading[2]+' '+leading[1])
 const prev=validate21(previous)
 if(prev?.kind==='athleteInfo'&&/^(?:och|and) (?:silver|brons|bronze)$/.test(x))return validate21({...prev,metric:x.endsWith('silver')?'silver':'bronze'})
 return questionIntent21(text,previous)
}
const personKinds=new Set(['athleteInfo','athleteScope','career','compare','birth'])
const tokens=s=>fold(s).split(' ').filter(Boolean)
const oneEdit=(a,b)=>{
 if(a===b)return true
 if(Math.abs(a.length-b.length)>1)return false
 if(a.length===b.length){
  const ds=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i]){ds.push(i);if(ds.length>2)return false}
  return ds.length===1||ds.length===2&&ds[1]===ds[0]+1&&a[ds[0]]===b[ds[1]]&&b[ds[0]]===a[ds[1]]
 }
 const [short,long]=a.length<b.length?[a,b]:[b,a]
 let i=0;while(i<short.length&&short[i]===long[i])i++
 return short.slice(i)===long.slice(i+1)
}
const translit=s=>s.replace(/oe/g,'o').replace(/ae/g,'a').replace(/aa/g,'a')
function scoreName(term,name){
 if(term===name)return 4
 const a=tokens(term),b=tokens(name)
 if(!a.length||!b.length||a.length>4)return 0
 if(a.length===1)return a[0].length>=3&&b.includes(a[0])?3:0
 // Known full aliases first. Ordered exact tokens (e.g. omitted middle name)
 // are suggestions only, and need both ends to match.
 if(a[0]===b[0]&&a.at(-1)===b.at(-1)&&a.length<=b.length){let i=0;for(const word of b)if(word===a[i])i++;if(i===a.length)return 3}
 if(a.length===2&&b.length>2&&a.every(w=>w.length>=4)){const ends=[b[0],b.at(-1)],diff=a.map((w,i)=>w===ends[i]?-1:i).filter(i=>i>=0);if(diff.length===1&&ends[diff[0]].length>=4&&oneEdit(a[diff[0]],ends[diff[0]]))return 1}
 if(a.length!==b.length||a.length>3||a.some(w=>w.length<3))return 0
 if(a.every((w,i)=>translit(w)===translit(b[i])))return 2
 const diff=a.map((w,i)=>w!==b[i]?i:-1).filter(i=>i>=0)
 // A single edit/transposition in one sufficiently long name token, all other
 // tokens exact. No broad fuzzy matching or transitive identity merging.
 return diff.length===1&&Math.min(a[diff[0]].length,b[diff[0]].length)>=4&&oneEdit(a[diff[0]],b[diff[0]])?1:0
}
const allowedTerm=x=>/^[\p{L}\p{M} ]{3,100}$/u.test(x)&&!/(?:^| )(?:efter|fore|before|after|coach|tranare|utan|except|excluding|och|and|som|under|sedan|fran|from|inom|medaljer|medals)(?: |$)/.test(x)
function details(p,data){
 const countries=[...new Set(p.records.map(r=>r.noc).filter(Boolean))].map(c=>data.countryLabel?.(c)||c)
 const sports=[...new Set(p.records.map(r=>r.sport).filter(Boolean))]
 const years=[...new Set(p.records.map(r=>String(r.year)))].sort()
 const count=p.records.filter(r=>['Gold','Silver','Bronze'].includes(r.medal)).length
 return {label:[p.name,countries.join('/'),sports.join('/'),years[0]===years.at(-1)?years[0]:years[0]+'–'+years.at(-1)].filter(Boolean).join(' · '),count}
}
function candidates(term,data,q){
 const key=fold(term),full=key.includes(' '),canSuggest=allowedTerm(key);if(!key)return {exact:[],suggested:[],count:0}
 const exact=[],hits=[]
 const valid=p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&Array.isArray(p.records)
 const birthById=new Map();if(q.kind==='birth')for(const f of data.birthProfiles||[]){const group=birthById.get(f.id)||[];group.push(f);birthById.set(f.id,group)}
 const names=p=>[...new Set([p.name,...(data.forms?.(p)||[]),...(birthById.get(p.id)||[]).filter(f=>validBirth(f,p,data)).flatMap(f=>[f.name,...(f.aliases||[])])].filter(n=>typeof n==='string').map(fold))]
 // Fast path: exact full-name lookup, matching the prior archive cost.
 // No giant fuzzy index is created or persisted on mobile devices.
 if(full){
  for(const p of data.people)if(valid(p)&&names(p).includes(key))exact.push({p,score:4})
  if(exact.length===1)return {exact:[exact[0].p],suggested:[],count:1}
 }
 // Single-token names and unresolved full names are only suggestions.
 // Legacy exact mononyms do not override other athletes with that surname.
 if(canSuggest&&exact.length<2){
  for(const p of data.people){
   if(!valid(p))continue
   let score=0;for(const name of names(p)){score=Math.max(score,scoreName(key,name));if(score===4)break}
   if(score)hits.push({p,score})
  }
 }
 const pool=exact.length>1?exact:hits
 const eligible=pool.filter(h=>h.p.records.some(r=>(!q.sport||r.sport===q.sport)&&(!q.year||String(r.year)===q.year)&&(!q.season||r.season===q.season)))
 const ranked=eligible.map(h=>({...h,...details(h.p,data)}))
 // For a single token, show full-name profiles first rather than a legacy
 // single-name stub. Explicitly label the displayed selection as incomplete.
 ranked.sort((a,b)=>(key.includes(' ')?b.score-a.score:Number(b.p.name.includes(' '))-Number(a.p.name.includes(' ')))||b.count-a.count||b.score-a.score||a.p.name.localeCompare(b.p.name,'sv')||a.p.id.localeCompare(b.p.id))
 return {exact:[],suggested:ranked.slice(0,8),count:ranked.length,eligibleIds:pool.map(h=>h.p)}
}
// Exact independent SOK + Olympedia review (Gunde's profile is not yet in
// the existing verified biography registry). No inferred date from ages.
const reviewedBirth=Object.freeze({
 'id:116858':Object.freeze({name:'Gunde Svan',sport:'Cross Country Skiing',nocs:['SWE'],birth:{iso:'1962-01-12',precision:11},identitySource:'https://www.olympedia.org/athletes/98002',officialSource:'https://sok.se/idrottare/idrottare/g/gunde-svan.html'})
})
const identityURL=url=>/^https:\/\/www\.olympedia\.org\/athletes\/[1-9]\d{0,9}$/.test(url||'')
function validBirth(f,p,data){
 return f&&f.birth?.precision===11&&/^\d{4}-\d{2}-\d{2}$/.test(f.birth.iso||'')&&identityURL(f.identitySource)&&typeof f.name==='string'&&[p.name,...(data.forms?.(p)||[])].some(n=>scoreName(fold(f.name),fold(n))>=3&&fold(n).includes(' '))&&Array.isArray(f.nocs)&&p.records.some(r=>r.sport===f.sport&&f.nocs.includes(r.noc))
}
function localBirth(p,data){
 const facts=[...(data.birthProfiles||[]).filter(f=>f.id===p.id),...(reviewedBirth[p.id]?[reviewedBirth[p.id]]:[])]
 const accepted=facts.filter(f=>validBirth(f,p,data))
 // Multiple reviewed records for one archive ID may not disagree.
 if(!accepted.length||new Set(accepted.map(f=>f.birth.iso+'|'+f.identitySource)).size!==1)return {status:'missing',message:tr('Jag har inget entydigt verifierat födelsedatum för ',"I have no unambiguously verified date of birth for ")+p.name+'.',links:[{label:tr('Visa ',"View ")+p.name,href:'?'+new URLSearchParams({person:p.id})}]}
 const chosen=accepted[0],date=new Date(chosen.birth.iso+'T00:00:00Z')
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==chosen.birth.iso)return {status:'missing',message:tr('Jag har inget verifierat födelsedatum för ',"I have no verified date of birth for ")+p.name+'.',links:[]}
 const sources=[{title:tr('Olympedia · verifierad identitet',"Olympedia · verified identity"),url:chosen.identitySource}]
 const official=accepted.find(f=>f.officialSource==='https://sok.se/idrottare/idrottare/g/gunde-svan.html')
 if(official)sources.unshift({title:tr('Sveriges Olympiska Kommitté',"Swedish Olympic Committee"),url:official.officialSource})
 return {status:'ok',message:p.name+tr(' · född '," · born ")+new Intl.DateTimeFormat(getFormatLocale(),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(date)+'.',links:[{label:tr('Visa ',"View ")+p.name,href:'?'+new URLSearchParams({person:p.id})}],birthSources:sources}
}
export function reviewedBirthProfiles(seeds,profiles){
 const checked=[]
 for(const [registry,curated] of [[seeds,false],[profiles,true]])for(const [id,p] of Object.entries(registry||{})){
  if(!p||curated&&!(p.verifiedName===true&&p.curated?.story?.verified===true))continue
  const identitySource=curated?p.curated.source:p.identitySource
  if(!identityURL(identitySource)||p.birth?.precision!==11)continue
  checked.push({id:id.startsWith('id:')?id:'id:'+id,name:p.name,sport:p.sport,nocs:p.nocs,aliases:Array.isArray(p.aliases)?p.aliases:[],birth:p.birth,identitySource})
 }
 return checked
}
function ageRecords(q,data){
 // Published historical records, not a min/max over incomplete raw ages.
 // Coaches, posthumous art entries and imputed event-year ages make that
 // calculation unsuitable. Match exact archive identity and medal rows.
 const refs=[
  {id:'id:117046',name:'Oscar Gomer Swahn',year:'1920',noc:'SWE',sport:'Shooting',event:"Shooting Men's Running Target, Double Shot, Team",medal:'Silver',text:tr('Äldst: Oscar Swahn (Sverige), 72 år, skytte i Antwerpen 1920.',"Oldest: Oscar Swahn (Sweden), age 72, shooting in Antwerp 1920."),title:'IOC · Oscar Swahn',url:'https://www.olympics.com/ioc/news/oscar-swahn-1847-1927-eyes-and-reactions-still-sharp'},
  {id:'id:71691',name:'Dimitrios Loundras',year:'1896',noc:'GRE',sport:'Gymnastics',event:"Gymnastics Men's Parallel Bars, Teams",medal:'Bronze',text:tr('Yngst med dokumenterad identitet och ålder: Dimitrios Loundras (Grekland), 10 år, gymnastik i Aten 1896. En oidentifierad styrman i rodd 1900 kan ha varit yngre; hans ålder är okänd.',"Youngest with documented identity and age: Dimitrios Loundras (Greece), age 10, gymnastics in Athens 1896. An unidentified rowing cox in 1900 may have been younger; his age is unknown."),title:tr('IOC · Åldersrekord (2025)',"IOC · age records (2025)"),url:'https://stillmed.olympics.com/media/Documents/Olympic-Games/Factsheets/Records-of-medals-at-the-Games-of-the-Olympiad.pdf#page=3'}
 ]
 const targets=q.metric==='both'?refs:[refs[q.metric==='oldest'?0:1]]
 const hits=targets.map(f=>data.people.find(p=>p.id===f.id&&[p.name,...(data.forms?.(p)||[])].some(n=>fold(n)===fold(f.name))&&p.records.some(r=>String(r.year)===f.year&&r.noc===f.noc&&r.sport===f.sport&&r.event===f.event&&r.medal===f.medal)))
 if(hits.some(p=>!p))return {status:'missing',message:tr('Jag har inte tillräckligt säker käll- och resultatmatchning för åldersrekorden.',"I cannot match the age records safely to verified sources and results."),links:[]}
 return {status:'ok',message:tr('Ordinarie OS-idrott, publicerade historiska rekord (2025):\n',"Regular Olympic sports, published historical records (2025):\n")+targets.map(f=>f.text).join('\n')+tr('\nHistoriska konsttävlingar är inte med.',"\nHistorical art competitions are excluded."),links:hits.map(p=>({label:tr('Visa ',"View ")+p.name,href:'?'+new URLSearchParams({person:p.id})})),birthSources:[...targets.map(f=>({title:f.title,url:f.url})),{title:tr('Olympedia · Åldersrekord',"Olympedia · age records"),url:'https://www.olympedia.org/statistics/age'}]}
}
export function answerArchive22(q,data,selections={}){
 if(ageIntent(q))return data?.complete&&Array.isArray(data.people)?ageRecords(q,data):{status:'missing',message:tr('Arkivet är inte komplett tillgängligt.',"The complete archive is not available."),links:[]}
 if(!(validate21(q)||birthIntent(q))||!personKinds.has(q.kind)||!data?.complete||!Array.isArray(data.people))return answerArchive21(q,data)
 const keys=q.kind==='compare'?['person','other']:['person'],chosen={},next={...q},selected=[]
 for(const field of keys){
  const term=q[field],hits=candidates(term,data,q),explicit=selections[field]
  const p=hits.exact.length===1?hits.exact[0]:hits.eligibleIds?.find(h=>h.id===explicit)
  if(!p){
   if(!hits.suggested.length)return {status:'clarify',message:tr('Jag hittar inte en säker personmatchning för ',"I cannot find a reliable identity match for ")+term+tr('. Skriv hela namnet.',". Enter the full name."),links:[]}
   return {status:'clarify',message:tr('Vilken idrottare menar du med ”',"Which athlete do you mean by “")+term+tr('”?',"”?")+(hits.count>8?tr(' Visar 8 av '," Showing 8 of ")+hits.count+tr(' namnförslag. Skriv hela namnet för fler träffar.'," name suggestions. Enter the full name for more matches."):''),links:[],choiceField:field,choices:hits.suggested.map(h=>({id:h.p.id,label:h.label})),selections:chosen}
  }
  chosen[field]=p.id;selected.push(p)
  // The chosen exact person ID is used only as a private in-memory alias.
  // Never run a loose name lookup again or change stored archive records.
  next[field]='oskontroll identity '+(field==='person'?'first':'second')
 }
 if(q.kind==='birth')return {...localBirth(selected[0],data),selections:chosen}
 if(selected.length===2&&selected[0].id===selected[1].id)return {status:'clarify',message:tr('Det är samma idrottare. Välj två olika personer.',"Those are the same athlete. Choose two different people."),links:[]}
 const scoped={...data,people:selected,forms:p=>keys.filter(field=>chosen[field]===p.id).map(field=>next[field])}
 const result=answerArchive21(next,scoped)
 return {...result,selections:chosen}
}
