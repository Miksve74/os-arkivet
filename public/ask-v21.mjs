import {sportLabel as localizedSport} from './locale-labels.mjs'
import {t as tr,getFormatLocale,getLocale} from './i18n.mjs'
// Typed compound archive queries. Reviewed aliases only, no fuzzy person IDs.
import {fold} from './ask-core.mjs'
import {questionIntent,validateArchiveIntent,answerArchiveV2,answerEvent,resolveHostQuestion,nation,sportFrom,sexOf,seasonOf} from './ask-v2.mjs?v=2'
const response=(status,message,links=[])=>({status,message,links})
const missing=()=>response('missing',tr('Jag hittar inte en tillräckligt säker uppgift för det urvalet.',"I cannot find sufficiently reliable information for that selection."))
const clarify=message=>response('clarify',message)
const link=(label,params)=>({label,href:'?'+new URLSearchParams(params)})
const safe=s=>typeof s==='string'&&s.length>0&&s.length<=220&&!/[<>\u0000-\u001f]/u.test(s)
const typo=Object.freeze({
  monga:'manga',mnga:'manga',medlajer:'medaljer',medljer:'medaljer',medaljerr:'medaljer',guldmedlajer:'guldmedaljer',flset:'flest',vna:'vann',
  svergie:'sverige',svrige:'sverige',nroge:'norge',langdskiddor:'langdskidor',langdskidorna:'langdskidor',simnig:'simning',friidrot:'friidrott',ishokey:'ishockey',faktning:'faktning',
  vinteros:'vinter os',sommaros:'sommar os',herrana:'herrarna',damena:'damerna',osmedaljer:'os medaljer'
})
const normalized=s=>fold(s).split(' ').map(w=>typo[w]||w).join(' ')
const metric=s=>/guld|gold/.test(s)?'gold':/silver/.test(s)?'silver':/brons|bronze/.test(s)?'bronze':'total'
const metrics=['gold','silver','bronze','total']
const fields={
 sportMedals:['kind','country','sport','year','season','metric'],
 rankList:['kind','country','sport','year','season','sex','metric','limit'],
 participation:['kind','country','sport','year','season','sex'],
 participationCompare:['kind','country','sport','year','otherYear','season','sex'],
 countryCompare:['kind','country','other','year','season','metric'],
 raceCompare:['kind','year','otherYear','sport','event','sex','season'],
 athleteScope:['kind','person','sport','year','season','metric']
}
const sportValid=s=>typeof s==='string'&&[...new Set(['Athletics','Swimming','Cross Country Skiing','Alpine Skiing','Biathlon','Ski Jumping','Speed Skating','Short Track Speed Skating','Figure Skating','Ice Hockey','Football','Basketball','Handball','Volleyball','Hockey','Gymnastics','Cycling','Rowing','Canoeing','Tennis','Golf','Wrestling','Boxing','Judo','Fencing','Sailing','Archery','Shooting','Bobsleigh','Luge','Curling','Skeleton','Snowboarding','Freestyle Skiing','Weightlifting','Diving','Table Tennis','Badminton','Taekwondo','Triathlon','Equestrianism','Modern Pentathlon','Water Polo','Rugby Sevens','Artistic Swimming'])].includes(s)
const nocValid=c=>typeof c==='string'&&nation(c.toLowerCase())===c
const yearValid=y=>/^\d{4}$/.test(y)&&+y>=1896&&+y<=2100
const timedEvents=Object.freeze({'100 m':'Athletics','200 m':'Athletics','400 m':'Athletics','100 freestyle':'Swimming','200 freestyle':'Swimming','400 freestyle':'Swimming','100 butterfly':'Swimming','200 butterfly':'Swimming','100 backstroke':'Swimming','200 backstroke':'Swimming','100 breaststroke':'Swimming','200 breaststroke':'Swimming'})
export function validate21(q){
 const base=validateArchiveIntent(q);if(base)return base
 if(!q||Object.getPrototypeOf(q)!==Object.prototype||!Object.hasOwn(fields,q.kind)||Object.keys(q).some(k=>!fields[q.kind].includes(k))||Object.values(q).some(v=>typeof v!=='string'))return null
 if(q.year&&!yearValid(q.year)||q.otherYear&&!yearValid(q.otherYear)||q.season&&!['Summer','Winter'].includes(q.season)||q.sex&&!['M','F'].includes(q.sex)||q.sport&&!sportValid(q.sport)||q.country&&!nocValid(q.country)||q.other&&!nocValid(q.other)||q.metric&&!metrics.includes(q.metric))return null
 if(q.kind==='sportMedals'&&(!q.country||!q.sport||!q.year||!q.metric))return null
 if(q.kind==='rankList'&&(!q.metric||!/^([1-9]|10)$/.test(q.limit)))return null
 if(q.kind==='participation'&&!q.year)return null
 if(q.kind==='participationCompare'&&(!q.year||!q.otherYear||q.year===q.otherYear))return null
 if(q.kind==='countryCompare'&&(!q.country||!q.other||q.country===q.other||!q.metric))return null
 if(q.kind==='raceCompare'&&(!q.year||!q.otherYear||q.year===q.otherYear||!q.sex||timedEvents[q.event]!==q.sport||q.season&&q.season!=='Summer'))return null
 if(q.kind==='athleteScope'&&(!safe(q.person)||q.person.length>100||!q.sport||!q.metric))return null
 return Object.freeze({...q})
}
const typed=(kind,parts)=>validate21({...Object.fromEntries(Object.entries(parts).filter(([,v])=>v)),kind})
const scope=s=>{
 let x=s.trim(),year,season
 let m=x.match(/(?:^| )(?:i |in |under )?(?:(sommar|vinter|summer|winter) )?(?:(?:os|olympics) )?(\d{4})$/)
 if(m){year=m[2];season=seasonOf(m[1]);x=x.slice(0,m.index).trim()}
 else{m=x.match(/(?:^| )(?:i |in |under )?(sommar|vinter|summer|winter)(?: os| olympics)?$/);if(m){season=seasonOf(m[1]);x=x.slice(0,m.index).trim()}}
 x=x.replace(/ (?:genom tiderna|all time)$/,'').trim()
 return {body:x,year,season}
}
const countrySport=s=>{
 // Exact country or athlete term followed by explicit sport preposition.
 const m=s.match(/^(.+?) (?:i|in|inom) (.+)$/)
 if(!m)return null
 const sport=sportFrom(m[2]);return sport?{subject:m[1],sport}:null
}
function compound(text){
 const x=normalized(text)
 let m=x.match(/^(?:hur manga|how many) (guld(?:medaljer)?|silver(?:medaljer)?|brons(?:medaljer)?|(?:os )?medaljer|gold medals|silver medals|bronze medals|medals) (?:har|tog|vann|fick|did|has) (.+)$/)
 if(m){const sc=scope(m[2].replace(/ (?:tagit|vunnit|win|won)$/,'')),cs=countrySport(sc.body);if(cs){const c=nation(cs.subject);if(c&&sc.year)return typed('sportMedals',{country:c,sport:cs.sport,year:sc.year,season:sc.season,metric:metric(m[1])});if(!c&&!/\b(?:och|and|utan|efter|fore|after|before)\b/.test(cs.subject))return typed('athleteScope',{person:cs.subject,sport:cs.sport,year:sc.year,season:sc.season,metric:metric(m[1])})}}
 m=x.match(/^(?:jamfor|compare) (.+?) (?:och|and|med|with) (.+)$/)
 if(m){const sc=scope(m[2]),other=sc.body.replace(/ (?:i medaljer|medaljer|medals)$/,'');const c=nation(m[1]),d=nation(other);if(c&&d)return typed('countryCompare',{country:c,other:d,year:sc.year,season:sc.season,metric:'total'})}
 m=x.match(/^(?:jamfor antalet|compare the number of) (?:idrottare|deltagare|athletes|participants) (.+?) (\d{4}) (?:och|and|med|with) (\d{4})$/)
 if(m){const q=compound('hur manga idrottare deltog '+m[1]+' '+m[2]);if(q?.kind==='participation')return typed('participationCompare',{...q,otherYear:m[3]})}
 m=x.match(/^(?:hur manga|how many) (?:idrottare|deltagare|athletes|participants) (?:deltog|tavlade|var med|competed|participated) (.+?) (\d{4}) (?:jamfort med|compared with) (\d{4})$/)
 if(m){const q=compound('hur manga idrottare deltog '+m[1]+' '+m[2]);if(q?.kind==='participation')return typed('participationCompare',{...q,otherYear:m[3]})}
 m=x.match(/^(?:hur manga|how many) (svenska|norska|finska|danska|amerikanska|brittiska|tyska|swedish|norwegian|finnish|american|british) (?:idrottare|deltagare|athletes|participants) (?:deltog|tavlade|var med|competed|participated) (.+)$/)
 if(m){const c=({svenska:'sverige',norska:'norge',finska:'finland',danska:'danmark',amerikanska:'usa',brittiska:'storbritannien',tyska:'tyskland',swedish:'sverige',norwegian:'norge',finnish:'finland',american:'usa',british:'storbritannien'})[m[1]];return compound('hur manga idrottare deltog fran '+c+' '+m[2])}
 m=x.match(/^(?:hur manga|how many) (?:idrottare|deltagare|athletes|participants) (?:deltog|tavlade|var med|competed|participated) (.+)$/)
 if(m){const sc=scope(m[1]);let body=sc.body.replace(/^(?:fran|from|for) /,'');let country=nation(body),sport=sportFrom(body),sex
  const gender=body.match(/^(kvinnliga|manliga|herrar|damer|male|female) (.+)$/);if(gender){sex=sexOf(gender[1]);body=gender[2].replace(/^(?:fran|from|for) /,'');country=nation(body);sport=sportFrom(body)}
  const cs=countrySport(body);if(cs){country=nation(cs.subject);sport=cs.sport;if(!country)return null}
  if((country||sport||sex&&body==='')&&sc.year)return typed('participation',{country,sport,sex,year:sc.year,season:sc.season})
 }
 m=x.match(/^(?:vilka ar|lista|visa|topp|top) (?:de )?(\d{1,2}|en|tva|tre|fyra|fem|sex|sju|atta|nio|tio) (?:framsta |mest framgangsrika |basta )?(?:idrottarna|idrottare|olympierna|olympier|athletes|olympians)(?: med)? (?:flest|most) (guld(?:medaljer)?|silver(?:medaljer)?|brons(?:medaljer)?|(?:os )?medaljer|gold|silver|bronze|medals)(?: (.*))?$/)
 if(m){const limit=({en:'1',tva:'2',tre:'3',fyra:'4',fem:'5',sex:'6',sju:'7',atta:'8',nio:'9',tio:'10'})[m[1]]||m[1],sc=scope(m[3]||'');let body=sc.body,country,sport,sex
  const gm=body.match(/^(?:bland )?(herrar|damer|manliga|kvinnliga|men|women|male|female)(?: (.*))?$/);if(gm){sex=sexOf(gm[1]);body=gm[2]||''}
  body=body.replace(/^(?:fran|from|for|i|in) /,'')
  const cs=countrySport(body);if(cs){country=nation(cs.subject);sport=cs.sport;if(!country)return null}else if(body){country=nation(body);sport=sportFrom(body);if(!country&&!sport)return null}
  return typed('rankList',{limit,country,sport,sex,year:sc.year,season:sc.season,metric:metric(m[2])})
 }
 m=x.match(/^(?:vilken|vilka|vem|which|who) (idrottare|olympier|athlete|olympian|kvinna|man) (?:har|tog|vann|has|won) (?:flest|most) (guld(?:medaljer)?|silver(?:medaljer)?|brons(?:medaljer)?|(?:os )?medaljer|gold|silver|bronze|medals)(?: (.*))?$/)
 if(m){const sc=scope(m[3]||'');let body=sc.body.replace(/^(?:fran|from|for|i|in) /,''),country,sport;const cs=countrySport(body);if(cs){country=nation(cs.subject);sport=cs.sport;if(!country)return null}else if(body){country=nation(body);sport=sportFrom(body);if(!country&&!sport)return null}return typed('rankList',{limit:'1',country,sport,year:sc.year,season:sc.season,sex:m[1]==='kvinna'?'F':m[1]==='man'?'M':null,metric:metric(m[2])})}
 m=x.match(/^(?:jamfor vinnartiderna pa|jamfor vinnartiden pa|compare winning times in) (.+?) (\d{4}) (?:och|and|med|with) (\d{4})$/)
 if(m){const q=questionIntent('Vem vann '+m[1]+' '+m[2]+'?');if(q?.kind==='eventResult'&&q.sex&&timedEvents[q.event]===q.sport)return typed('raceCompare',{year:m[2],otherYear:m[3],sport:q.sport,event:q.event,sex:q.sex,season:'Summer'})}
 return null
}
export function questionIntent21(text,previous=null){
 if(!safe(text))return null
 const resolved=resolveHostQuestion(text);if(resolved.conflict)return null
 const x=normalized(resolved.text),follow=x.match(/^(?:och|and|hur ar det med|what about) (.+)$/)
 if(follow&&previous&&Object.hasOwn(fields,previous.kind)){
  const q=validate21(previous);if(!q)return null
  const value=follow[1],c=nation(value),s=sportFrom(value),sex=sexOf(value),season=seasonOf(value)
  if(/^(guld|gold|silver|brons|bronze|medaljer|medals)$/.test(value)&&['sportMedals','rankList','athleteScope'].includes(q.kind))return typed(q.kind,{...q,metric:metric(value)})
  if(c&&['sportMedals','rankList','participation'].includes(q.kind))return typed(q.kind,{...q,country:c})
  if(s&&['sportMedals','rankList','participation','athleteScope'].includes(q.kind))return typed(q.kind,{...q,sport:s})
  if(sex&&['rankList','participation'].includes(q.kind))return typed(q.kind,{...q,sex})
  if(yearValid(value)&&!['raceCompare'].includes(q.kind))return typed(q.kind,{...q,year:value})
  if(season&&q.kind!=='raceCompare')return typed(q.kind,{...q,season})
  return null
 }
 // No approximate entity-name matching. Only reviewed vocabulary rewrites
 // in grammar; do not rewrite arbitrary names or dates.
 const q=compound(resolved.text);if(q)return q
 const original=questionIntent(text,previous);if(original&&original.kind!=='athleteInfo'&&original.kind!=='career')return original
 if(x!==fold(text)&&/^(?:vem vann|vem tog guld|vilken|vilka|hur manga|vilket land|och)\b/.test(x)){const corrected=questionIntent(x,previous);if(corrected&&(corrected.kind!=='athleteInfo'&&corrected.kind!=='career'||!original||fold(corrected.person)===fold(original.person)))return corrected}
 return original
}
const medalMap={Gold:'gold',Silver:'silver',Bronze:'bronze'}
const totals=()=>({gold:0,silver:0,bronze:0,total:0})
const tally=(m)=>m.total+(m.total===1?tr(' medalj ('," medal ("):tr(' medaljer ('," medals ("))+m.gold+tr(' guld, '," gold, ")+m.silver+tr(' silver, '," silver, ")+m.bronze+tr(' brons)'," bronze)")
const labelScope=q=>[q.sport&&localizedSport(q.sport,q.sport),q.year,q.season==='Winter'?tr('vinter-OS',"Winter Olympics"):q.season==='Summer'?tr('sommar-OS',"Summer Olympics"):null,q.sex==='F'?tr('damer',"women"):q.sex==='M'?tr('herrar',"men"):null].filter(Boolean).join(' · ')
const add=(m,r)=>{const k=medalMap[r.medal];if(k){m[k]++;m.total++}}
const athleteTotals=records=>{const out=totals(),seen=new Set();for(const r of records){if(!medalMap[r.medal])continue;const k=[r.year,r.season,r.sport,r.event,r.medal].join('|');if(seen.has(k))continue;seen.add(k);add(out,r)}return out}
const inScope=(r,q,data)=>(!q.country||(data.matchesCountry?data.matchesCountry(r,q.country):r.noc===q.country))&&(!q.sport||r.sport===q.sport)&&(!q.year||String(r.year)===q.year)&&(!q.season||r.season===q.season)&&(!q.sex||r.sex===q.sex)
function singleEdition(q,data){return !q.year||data.editions?.filter(e=>String(e.year)===q.year&&(!q.season||e.season===q.season)).length===1}
export function answerArchive21(q,data){
 if(!validate21(q)||!data?.complete)return missing()
 if(!Object.hasOwn(fields,q.kind))return answerArchiveV2(q,data)
 if(!Array.isArray(data.people)||!Array.isArray(data.editions))return missing()
 if(q.year&&!singleEdition(q,data))return clarify(tr('Vilken upplaga menar du? Ange sommar-OS eller vinter-OS ',"Which edition do you mean? Specify Summer or Winter Olympics in ")+q.year+'.')
 const countryLabel=data.countryLabel||((c)=>c),scope=labelScope(q)
 if(q.kind==='countryCompare'){
  const a=answerArchiveV2(typed('nationMedals',{country:q.country,year:q.year,season:q.season,metric:q.metric}),data)
  const b=answerArchiveV2(typed('nationMedals',{country:q.other,year:q.year,season:q.season,metric:q.metric}),data)
  if(a.status!=='ok'||b.status!=='ok')return missing();return response('ok',a.message+'\n'+b.message,[...a.links,...b.links])
 }
 if(q.kind==='participationCompare'){
  const a=answerArchive21(typed('participation',{...q,otherYear:undefined}),data),b=answerArchive21(typed('participation',{...q,year:q.otherYear,otherYear:undefined}),data)
  if(a.status!=='ok'||b.status!=='ok')return missing();return response('ok',a.message+'\n'+b.message,[...a.links,...b.links])
 }
 if(q.kind==='participation'){
  const selected=data.people.filter(p=>p.records.some(r=>inScope(r,q,data)));if(!selected.length)return missing()
  return response('ok',(q.country?countryLabel(q.country)+' · ':'')+scope+': '+selected.length.toLocaleString(getFormatLocale())+tr(' unika registrerade idrottare i arkivets tävlingsposter.'," unique registered athletes in the archive's competition records."),[link(tr('Visa urvalet',"View selection"),{...(q.country?{country:q.country}:{}),...(q.year&&q.season?{edition:q.year+'-'+q.season}:{})})])
 }
 if(q.kind==='athleteScope'){
  const key=fold(q.person),hits=data.people.filter(p=>[p.name,...(data.forms?.(p)||[])].some(n=>fold(n)===key))
  if(hits.length!==1)return clarify(tr('Jag behöver ett entydigt idrottarnamn. Skriv gärna hela namnet.',"I need an unambiguous athlete name. Enter the full name."))
  const p=hits[0],rs=p.records.filter(r=>inScope(r,q,data));if(!rs.length)return missing()
  return response('ok',p.name+' · '+scope+': '+tally(athleteTotals(rs)),[link(tr('Visa ',"View ")+p.name,{person:p.id})])
 }
 if(q.kind==='rankList'){
  const ranked=[]
  for(const p of data.people){const records=p.records.filter(r=>inScope(r,q,data));if(!records.length)continue;const t=athleteTotals(records);if(t[q.metric])ranked.push({p,t})}
  ranked.sort((a,b)=>b.t[q.metric]-a.t[q.metric]||a.p.name.localeCompare(b.p.name,'sv'))
  if(!ranked.length)return missing()
  const cut=ranked[Math.min(+q.limit,ranked.length)-1].t[q.metric],people=ranked.filter(x=>x.t[q.metric]>=cut)
  if(people.length>30)return clarify(tr('Många idrottare delar placeringen. Begränsa urvalet till ett land, en sport eller en upplaga.',"Many athletes share that rank. Limit selection to a country, sport or edition."))
  let previous=-1,rank=0
  const lines=people.map(({p,t},i)=>{if(t[q.metric]!==previous){previous=t[q.metric];rank=i+1}return rank+'. '+p.name+': '+tally(t)})
  return response('ok',[(q.country?countryLabel(q.country):''),scope,tr('Flest ',"Most ")+({gold:tr('guld',"gold"),silver:'silver',bronze:tr('brons',"bronze"),total:tr('medaljer',"medals")})[q.metric]].filter(Boolean).join(' · ')+'\n'+lines.join('\n'),people.map(({p})=>link(tr('Visa ',"View ")+p.name,{person:p.id})))
 }
 return missing()
}
// Certified event lists: team size/identity must be explicit or rank+NOC
// unique among medal teams. Incomplete/mixed sports results fail closed.
export function answerSportMedals(q,datasets,countryLabel=c=>c){
 if(!validate21(q)||q.kind!=='sportMedals'||!Array.isArray(datasets)||datasets.length!==1)return missing()
 const d=datasets[0]
 if(d.schema!==1||String(d.year)!==q.year||d.sport!==q.sport||q.season&&d.season!==q.season||!Array.isArray(d.events)||!d.events.length)return missing()
 const result=totals(),seen=new Set();let didParticipate=false
 for(const e of d.events){
  if(typeof e.event!=='string'||!Array.isArray(e.rows)||!e.rows.length)return missing()
  const awards=e.rows.filter(r=>medalMap[r.medal]);if(!awards.length||!awards.some(r=>r.medal==='Gold'))return missing()
  const teams=new Map()
  for(const r of awards)if(r.historicalTeam?.key){
   const t=r.historicalTeam,noc=t.noc
   if(typeof noc!=='string'||!noc||typeof t.key!=='string')return missing()
   const prior=teams.get(t.key)
   if(prior&&(prior.noc!==noc||prior.medal!==r.medal||prior.rank!==r.rank))return missing()
   teams.set(t.key,{noc,medal:r.medal,rank:r.rank})
  }
  const isCollective=/\b(team|relay|doubles?|pairs?|crew|eights?|fours?|quads?|quadruple|coxless|coxed|duet|group|madison|tandem|two man|four man|two woman|2 man|4 man|super team|ice dance|k2|k4|c2|c4)\b/.test(fold(e.event))||['Football','Ice Hockey','Basketball','Handball','Volleyball','Hockey','Water Polo','Curling','Rugby Sevens'].includes(d.sport)
  for(const r of e.rows)if((r.historicalTeam?.noc||r.noc)===q.country)didParticipate=true
  for(const r of awards){
   const noc=r.historicalTeam?.noc||r.noc
   if(!noc||!Number.isSafeInteger(r.rank)||r.rank<1)return missing()
   if(r.status!=='OK'&&!r.historicalTeam?.key&&!r.teamSize)return missing()
   if(noc!==q.country)continue
   let id
   if(r.historicalTeam?.key)id='team:'+r.historicalTeam.key
   else if(r.teamSize){if(!Number.isSafeInteger(r.teamSize)||r.teamSize<2||!r.rank)return missing();const teammates=awards.filter(x=>!x.historicalTeam?.key&&x.noc===noc&&x.rank===r.rank&&x.medal===r.medal);if(teammates.length!==r.teamSize||teammates.some(x=>x.teamSize!==r.teamSize))return missing();id='team:'+noc+':'+r.rank}
   else if(isCollective)return missing()
   else{if(!r.id)return missing();id='person:'+r.id}
   const key=[e.event,r.medal,id].join('|');if(seen.has(key))continue;seen.add(key);add(result,r)
  }
 }
 if(!didParticipate)return missing()
 return response('ok',countryLabel(q.country)+' · '+scopeLabel(d)+': '+tally(result)+tr(' i tävlingsresultaten. Lagmedaljer räknas en gång.'," in the competition results. Team medals are counted once."),[link(tr('Visa tävlingsresultaten',"View competition results"),{view:'results',edition:q.year+'-'+d.season,sport:q.sport})])
}
const sportLabel=s=>({'Athletics':'Friidrott','Swimming':'Simning','Cross Country Skiing':'Längdskidor','Alpine Skiing':'Alpint','Ice Hockey':'Ishockey','Football':'Fotboll','Gymnastics':'Gymnastik','Golf':'Golf','Biathlon':'Skidskytte'})[s]||s
const scopeLabel=d=>localizedSport(d.sport,sportLabel(d.sport))+' '+d.year+' '+(d.season==='Winter'?tr('vinter-OS',"Winter Olympics"):tr('sommar-OS',"Summer Olympics"))
function seconds(value){if(typeof value!=='string'||!/^\d{1,3}(?::\d{2})?(?:[.,]\d{1,3})?$/.test(value))return null;const xs=value.replace(',','.').split(':').map(Number);if(xs.some(n=>!Number.isFinite(n)||n<0)||xs.length===2&&xs[1]>=60)return null;const t=xs.length===2?60*xs[0]+xs[1]:xs[0];return t>0?t:null}
export function answerRaceCompare(q,first,second,preferredName=r=>r.name){
 if(!validate21(q)||q.kind!=='raceCompare')return missing()
 const answers=[]
 for(const [year,sets] of [[q.year,first],[q.otherYear,second]]){
  const v=answerEvent({kind:'eventResult',year,season:'Summer',sport:q.sport,event:q.event,sex:q.sex,metric:'winner'},sets,preferredName)
  if(v.status!=='ok'||sets.length!==1)return missing()
  const event=new URLSearchParams(v.links[0].href.slice(1)).get('event'),r=sets[0].events.find(e=>e.event===event)
  const gold=r?.rows.filter(x=>x.medal==='Gold'&&x.status==='OK')
  if(!gold?.length)return missing();const marks=[...new Set(gold.map(x=>x.time))],sec=marks.length===1?seconds(marks[0]):null
  if(sec===null)return missing();answers.push({v,sec,precision:(marks[0].match(/[.,](\d+)$/)?.[1]?.length||0)})
 }
 const delta=Math.abs(answers[0].sec-answers[1].sec)
 const comparison=delta<0.0000001?tr('Samma noterade vinnartid.',"The recorded winning times are identical."):(answers[0].sec<answers[1].sec?q.year:q.otherYear)+tr(' hade '," was ")+delta.toFixed(Math.max(2,...answers.map(a=>a.precision))).replace('.',getLocale()==='en'?'.':',')+tr(' sekunder snabbare vinnartid.'," seconds faster.")
 return response('ok',answers.map(x=>x.v.message).join('\n')+'\n'+comparison+tr(' Tävlingsförhållanden kan skilja sig.'," Competition conditions may differ."),answers.flatMap(x=>x.v.links))
}
