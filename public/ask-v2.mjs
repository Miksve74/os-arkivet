import {editionCity,eventLabel} from './locale-labels.mjs'
import {t as tr,getFormatLocale,getLocale} from './i18n.mjs'
// Local typed archive queries. No model output is used as a factual source.
import {fold,parseQuestion,validateIntent,answerArchive,answerWinner} from './ask-core.mjs'
import {heroGames} from './hero-games.mjs'
const reply=(status,message,links=[])=>({status,message,links})
const missing=()=>reply('missing',tr('Jag hittar ingen verifierad uppgift för det urvalet.',"I cannot find verified information for that selection."))
const clarify=message=>reply('clarify',message)
const link=(label,params)=>({label,href:'?'+new URLSearchParams(params)})
const clean=s=>typeof s==='string'&&s.length<=220&&!/[<>\u0000-\u001f]/u.test(s)
const seasonOf=s=>({sommar:'Summer',summer:'Summer',vinter:'Winter',winter:'Winter'})[s]
const sexOf=s=>/^(herr(?:ar|arna|arnas)?|men|mens|male|manliga)$/.test(s)?'M':/^(dam(?:er|erna|ernas)?|women|womens|female|kvinnliga)$/.test(s)?'F':null
const aliases=Object.freeze({
  SWE:['sverige','sweden','svenska','swe'],NOR:['norge','norway','norska','nor'],FIN:['finland','finska','fin'],DEN:['danmark','denmark','den'],USA:['usa','united states','amerikanska'],GBR:['storbritannien','great britain','brittiska','gbr'],GER:['tyskland','germany','ger'],GDR:['osttyskland','east germany','gdr'],FRG:['vasttyskland','west germany','frg'],URS:['sovjetunionen','sovjet','soviet union','urs'],RUS:['ryssland','russia','rus'],ROC:['roc'],OAR:['oar'],FRA:['frankrike','france','fra'],CHN:['kina','china','chn'],JPN:['japan','jpn'],CAN:['kanada','canada','can'],AUS:['australien','australia','aus'],ITA:['italien','italy','ita'],NED:['nederlanderna','netherlands','ned'],AUT:['osterrike','austria','aut'],SUI:['schweiz','switzerland','sui'],NZL:['nya zeeland','new zealand','nzl'],KOR:['sydkorea','south korea','kor'],ESP:['spanien','spain','esp'],BRA:['brasilien','brazil','bra'],ETH:['etiopien','ethiopia','eth'],KEN:['kenya','ken'],JAM:['jamaica','jam'],HUN:['ungern','hungary','hun'],POL:['polen','poland','pol'],CZE:['tjeckien','czechia','cze'],UKR:['ukraina','ukraine','ukr'],IRL:['irland','ireland','irl'],BEL:['belgien','belgium','bel'],GRE:['grekland','greece','gre'],ROU:['rumanien','romania','rou'],SVK:['slovakien','slovakia','svk'],TPE:['taiwan','chinese taipei','tpe']
})
const nation=s=>Object.keys(aliases).find(k=>aliases[k].includes(s))
const sports=Object.freeze({
 'Athletics':['friidrott','athletics'],'Swimming':['simning','swimming'],'Cross Country Skiing':['langdskidor','langdakning','cross country skiing'],'Alpine Skiing':['alpint','alpine skiing'],'Biathlon':['skidskytte','biathlon'],'Ski Jumping':['backhoppning','ski jumping'],'Speed Skating':['skridsko','skridskor','speed skating'],'Short Track Speed Skating':['short track'],'Figure Skating':['konstakning','figure skating'],'Ice Hockey':['ishockey','ice hockey'],'Football':['fotboll','soccer','football'],'Basketball':['basket','basketball'],'Handball':['handboll','handball'],'Volleyball':['volleyboll','volleyball'],'Hockey':['landhockey','field hockey'],'Gymnastics':['gymnastik','gymnastics'],'Cycling':['cykel','cycling'],'Rowing':['rodd','rowing'],'Canoeing':['kanot','canoeing'],'Tennis':['tennis'],'Golf':['golf'],'Wrestling':['brottning','wrestling'],'Boxing':['boxning','boxing'],'Judo':['judo'],'Fencing':['faktning','fencing'],'Sailing':['segling','sailing'],'Archery':['bagskytte','archery'],'Shooting':['skytte','shooting'],'Bobsleigh':['bob','bobsleigh'],'Luge':['rodel','luge'],'Curling':['curling'],'Skeleton':['skeleton'],'Snowboarding':['snowboard','snowboarding'],'Freestyle Skiing':['freestyle skiing'],'Weightlifting':['tyngdlyftning','weightlifting'],'Diving':['simhopp','diving'],'Table Tennis':['bordtennis','table tennis'],'Badminton':['badminton'],'Taekwondo':['taekwondo'],'Triathlon':['triathlon','triathlon'],'Equestrianism':['ridsport','equestrian'],'Modern Pentathlon':['modern femkamp','modern pentathlon'],'Water Polo':['vattenpolo','water polo'],'Rugby Sevens':['rugby sevens','sjumannarugby'],'Artistic Swimming':['konstsim','artistic swimming']
})
const sportFrom=s=>Object.keys(sports).find(k=>sports[k].includes(s))
const genericEvent=(sport,event)=>Object.hasOwn(sports,sport)&&(event==='@all'||typeof event==='string'&&/^label:[a-z0-9 ]{1,100}$/.test(event))
const eventSpecs=[
 ['Athletics','100 m',['100 meter','100 m','100 metres','100 meters'],/^(?:athletics )?100 (?:metres|meters|meter|m)$/],
 ['Athletics','200 m',['200 meter','200 m','200 metres','200 meters'],/^200 (?:metres|meters|meter|m)$/],
 ['Athletics','400 m',['400 meter','400 m','400 metres','400 meters'],/^400 (?:metres|meters|meter|m)$/],
 ['Athletics','marathon',['maraton','marathon'],/^marathon$/],
 ['Athletics','high jump',['hojdhopp','high jump'],/^high jump$/],
 ['Athletics','long jump',['langdhopp','long jump'],/^long jump$/],
 ['Athletics','pole vault',['stavhopp','pole vault'],/^pole vault$/],
 ['Athletics','discus',['diskus','discus','discus throw'],/^discus throw$/],
 ['Athletics','shot put',['kula','kulstotning','shot put'],/^shot put$/],
 ['Athletics','javelin',['spjut','spjutkastning','javelin','javelin throw'],/^javelin throw$/],
 ['Athletics','triple jump',['tresteg','triple jump'],/^triple jump$/],
 ['Athletics','decathlon',['tiokamp','decathlon'],/^decathlon$/],
 ['Athletics','heptathlon',['sjukamp','heptathlon'],/^heptathlon$/],
 ['Golf','individual',['golf','golfen','individuellt slagspel','individual golf'],/^individual$/],
 ...[['freestyle','frisim'],['backstroke','ryggsim'],['breaststroke','brostsim'],['butterfly','fjarilsim'],['individual medley','medley']].flatMap(([en,sv])=>[50,100,200,400,800,1500].map(n=>['Swimming',n+' '+en,[n+' m '+sv,n+' meter '+sv,n+'m '+sv,n+' m '+en,n+' metres '+en,n+'m '+en],new RegExp('^'+n+' (?:metres|meters) '+en+'$')]))
]
const specFor=(s)=>eventSpecs.find(e=>e[2].includes(s))
const specById=(sport,event)=>eventSpecs.find(e=>e[0]===sport&&e[1]===event)
const extendedFields={eventResult:['kind','year','season','sport','event','sex','metric'],nationMedals:['kind','country','year','season','metric'],nationRank:['kind','year','season','metric'],athleteInfo:['kind','person','year','season','metric'] }
export function validateArchiveIntent(q){
 const old=validateIntent(q);if(old)return old
 if(!q||Object.getPrototypeOf(q)!==Object.prototype||!Object.hasOwn(extendedFields,q.kind)||Object.keys(q).some(k=>!extendedFields[q.kind].includes(k)))return null
 if(Object.values(q).some(v=>typeof v!=='string')||q.year&&(!/^\d{4}$/.test(q.year)||+q.year<1896||+q.year>2100)||q.season&&!['Summer','Winter'].includes(q.season)||q.sex&&!['M','F'].includes(q.sex))return null
 if(q.kind==='eventResult'&&(!q.year||!(specById(q.sport,q.event)||genericEvent(q.sport,q.event))||!['winner','podium'].includes(q.metric)))return null
 if(q.kind==='nationMedals'&&(!Object.hasOwn(aliases,q.country)||!['total','gold','silver','bronze'].includes(q.metric)))return null
 if(q.kind==='nationRank'&&!['total','gold'].includes(q.metric))return null
 if(q.kind==='athleteInfo'&&(!clean(q.person)||!q.person.trim()||q.person.length>100||!['total','gold','silver','bronze','games','first','last'].includes(q.metric)))return null
 return Object.freeze({...q})
}
const intent=(kind,fields)=>validateArchiveIntent({kind,...Object.fromEntries(Object.entries(fields).filter(([,v])=>v))})
const scoped=s=>{
 // Accept an exact suffix, never discard an unparsed qualification.
 const m=s.match(/^(.*?)\s*(?:(?:i|in|at|under)\s+)?(?:(sommar|vinter|summer|winter)\s+)?(?:(?:os|olympics|olympic games)\s+)?(\d{4})$/)
 if(!m){const a=s.match(/^(.*?)\s*(?:(?:i|in|at|under)\s+)?(sommar|vinter|summer|winter)(?:\s+(?:os|olympics))?$/);return a?{body:a[1].trim(),season:seasonOf(a[2])}:{body:s}}
 return {body:m[1].trim(),year:m[3],season:seasonOf(m[2])}
}
const metal=s=>/guld|gold/.test(s)?'gold':/silver/.test(s)?'silver':/brons|bronze/.test(s)?'bronze':'total'
function parseExtended(text){
 const x=fold(text).replace(/(\d)(m|km)\b/g,'$1 $2').replace(/\bmen s\b/g,'mens').replace(/\bwomen s\b/g,'womens').replace(/\b(?:at|in) the (\d{4}) olympics$/,'in $1').replace(/\b(\d{4}) olympics$/,'$1').replace(/\b(?:medaljerna|medalj) i /,'medaljerna ')
 // Country questions distinguish team medal table from athlete awards.
 let t=x.match(/^(?:hur manga|how many) (guld(?:medaljer)?|silver(?:medaljer)?|brons(?:medaljer)?|(?:os )?medaljer|(?:olympic )?medals|gold medals|silver medals|bronze medals) (?:har|tog|vann|fick|did|has) (.+)$/)
 if(t){
  const sc=scoped(t[2].replace(/ (?:tagit|vunnit|won|win)$/,'').trim()), c=nation(sc.body)
  if(c)return intent('nationMedals',{country:c,year:sc.year,season:sc.season,metric:metal(t[1])})
  // Personal names retain qualification only if it is an exact supported suffix.
  const body=sc.body.replace(/ (?:tagit|vunnit|won|win)$/,'').trim()
  if(body&&!/\b(?:efter|fore|before|after|utan|excluding|except|och|and)\b/.test(body))return intent('athleteInfo',{person:body,year:sc.year,season:sc.season,metric:metal(t[1])})
 }
 t=x.match(/^(?:vilket land|vilken nation|which country|which nation) (?:har tagit|har vunnit|har|tog|vann|won|has) (?:allra )?(?:flest|most) (guld(?:medaljer)?|(?:os )?medaljer|gold(?: medals)?|medals)(?: (.*))?$/)
 if(t){const sc=scoped(t[2]||'');if(!sc.body||/^(?:genom tiderna|all time|ever)$/.test(sc.body))return intent('nationRank',{year:sc.year,season:sc.season,metric:metal(t[1])})}
 t=x.match(/^(?:hur manga os har|hur manga olympiska spel har|how many olympics has) (.+?) (?:deltagit i|varit med i|tavlat i|competed in)$/)
 if(t)return intent('athleteInfo',{person:t[1],metric:'games'})
 t=x.match(/^(?:nar gjorde|when did) (.+?) (?:os debut|olympic debut|debut)$/)
 if(t)return intent('athleteInfo',{person:t[1],metric:'first'})
 t=x.match(/^(?:vilka os har|which olympics has) (.+?) (?:deltagit i|varit med i|tavlat i|competed in)$/)
 if(t)return intent('athleteInfo',{person:t[1],metric:'games'})
 t=x.match(/^(?:vilket (forsta|sista|senaste) os deltog|nar gjorde|when did) (.+?)(?: (?:os debut|debut|sista os|first olympics|last olympics))?$/)
 if(t&&t[1]&&!/\b(?:och|and)\b/.test(t[2]))return intent('athleteInfo',{person:t[2],metric:t[1]==='forsta'?'first':'last'})
 t=x.match(/^(vem vann|vem tog guld|who won|vilka tog medalj(?:erna)?|vilka vann medalj(?:erna)?|who medalled|who won the medals) (.+)$/)
 if(t){
  const sc=scoped(t[2]);if(!sc.year)return null
  let body=sc.body,sex
  const sexMatch=body.match(/^(herrarnas|herrar|damernas|damer|mens|womens|men|women) (.+)$/)||body.match(/^(.+) (herrar|damer|men|women)$/)?.slice(0,3).map((v,i,a)=>i===1?a[2]:i===2?a[1]:v)
  if(sexMatch){sex=sexOf(sexMatch[1]);body=sexMatch[2]}
  body=body.replace(/^(?:the )/,'').replace(/^(?:friidrott|athletics) /,'').replace(/ (?:i friidrott|athletics)$/,'')
  const s=specFor(body)
  if(s)return intent('eventResult',{year:sc.year,season:sc.season,sport:s[0],event:s[1],sex,metric:/vilka|medalled|the medals/.test(t[1])?'podium':'winner'})
  let sport=sportFrom(body),event='@all'
  if(!sport){const parts=body.match(/^(.+) (?:i|in) (.+)$/);if(parts){sport=sportFrom(parts[2]);event='label:'+parts[1]}}
  if(!sport){for(const [k,aa] of Object.entries(sports)){const a=aa.find(a=>body.startsWith(a+' '));if(a){sport=k;event='label:'+body.slice(a.length+1);break}}}
  if(sport)return intent('eventResult',{year:sc.year,season:sc.season,sport,event,sex,metric:/vilka|medalled|the medals/.test(t[1])?'podium':'winner'})
 }
 return null
}
const hostAliases={peking:['beijing'],aten:['athens'],sotji:['sochi'],munchen:['munich'],moskva:['moscow'],rom:['rome'],helsingfors:['helsinki'],antwerpen:['antwerp'],'st moritz':['saint moritz'],'cortina d ampezzo':['cortina'],'milano cortina':['milan cortina']}
export function resolveHostQuestion(text){
 if(!clean(text))return {text,conflict:false}
 const x=fold(text);if(!/^(?:vem vann|vem tog guld|who won|vilka tog medalj|hur manga|how many|vilket land|which country)\b/.test(x))return {text,conflict:false}
 for(const city of [...new Set(heroGames.map(g=>fold(g.city)))].sort((a,b)=>b.length-a.length)){
  for(const name of [city,...(hostAliases[city]||[])]){
   const match=x.match(new RegExp('^(.*) (?:i|in|at) '+name+'(?: (sommar|vinter|summer|winter)(?: os| olympics)?)?(?: (\\d{4}))?$'))
   if(!match)continue
   const [,body,season,year]=match
   const hits=heroGames.filter(g=>fold(g.city)===city&&(!year||g.year===year)&&(!season||g.season===seasonOf(season)))
   if(hits.length!==1)return {text,conflict:true,message:tr('Vilket OS menar du? ', 'Which Olympic Games do you mean? ')+heroGames.filter(g=>fold(g.city)===city).map(g=>editionCity(g.city)+' '+g.year).join(', ')+'.'}
   const g=hits[0];return {text:body+' '+(g.season==='Winter'?'vinter':'sommar')+' os '+g.year,conflict:false}
  }
 }
 return {text,conflict:false}
}
export function questionIntent(text,previous=null){
 if(!clean(text))return null
 const host=resolveHostQuestion(text);if(host.conflict)return null;text=host.text
 const x=fold(text)
 // Explicit follow-up only; a standalone question never inherits filters.
 const follow=x.match(/^(?:och|and|what about|hur ar det med) (.+)$/)
 if(follow){
  const old=validateArchiveIntent(previous);if(!old)return null
  const term=follow[1],s=sexOf(term),c=nation(term),year=/^\d{4}$/.test(term)?term:null,season=seasonOf(term)
  const kind=old.kind
  if(kind==='athleteInfo'&&/^(forsta|sista|senaste|first|last)$/.test(term))return intent(kind,{...old,metric:/forsta|first/.test(term)?'first':'last'})
  if(/^(guld|gold|medaljer|medals)$/.test(term)&&['rank','nationMedals','nationRank','athleteInfo'].includes(kind))return intent(kind,{...old,metric:metal(term)})
  if(s&&['rank','winner','eventResult'].includes(kind))return intent(kind,{...old,sex:s})
  if(c&&['rank','nationMedals','bothSeasons'].includes(kind))return intent(kind,{...old,country:c})
  if(year&&['rank','winner','eventResult','edition','nationMedals','nationRank','athleteInfo'].includes(kind)&&!(kind==='athleteInfo'&&['first','last'].includes(old.metric)))return intent(kind,{...old,year})
  if(season&&['rank','winner','eventResult','edition','nationMedals','nationRank','athleteInfo'].includes(kind))return intent(kind,{...old,season})
  return null
 }
 // Specific event must precede distance-only v1 so 100 m doesn't accidentally match hurdles/relays.
 return parseExtended(text)||parseQuestion(text)
}
function eventStem(d,e){
 return fold(e.event).replace(new RegExp('^'+fold(d.sport)+' '),'').replace(/\b(?:men s|women s|men|women)\b/g,'').trim().replace(/ +/g,' ')
}
function eventGender(e){const x=fold(e.event+' '+e.title);return /\b(?:women|damer)\b/.test(x)?'F':/\b(?:men|herrar)\b/.test(x)?'M':null}
export function answerEvent(q,datasets,preferredName=r=>r.name){
 if(q.kind==='winner')return answerWinner(q,datasets,preferredName)
 if(!validateArchiveIntent(q)||q.kind!=='eventResult'||!Array.isArray(datasets)||!datasets.length)return missing()
 const spec=specById(q.sport,q.event), hits=[]
 for(const d of datasets){
  if(d?.schema!==1||String(d.year)!==q.year||d.sport!==q.sport||!['Summer','Winter'].includes(d.season)||q.season&&q.season!==d.season||!Array.isArray(d.events))return missing()
  for(const e of d.events){
   const title=fold(e.title).replace(/\b(herrar|damer|men|women)\b/g,'').trim().replace(/ +/g,' ')
   const stem=eventStem(d,e)
   if(typeof e.event==='string'&&(spec?spec[3].test(stem):q.event==='@all'||q.event.slice(6)===title||q.event.slice(6)===stem)&&(!q.sex||q.sex===eventGender(e)))hits.push({d,e})
  }
 }
 if(hits.length!==1)return hits.length?clarify(tr('Vilken gren menar du? ',"Which event do you mean? ")+hits.slice(0,6).map(x=>eventLabel(x.e.event,x.e.title,x.d.sport)).join('; ')):missing()
 const {d,e}=hits[0]
 if(!Array.isArray(e.rows)||!e.rows.length)return missing()
 const ranks=q.metric==='podium'?[1,2,3]:[1], lines=[]
 // Explicit medal rows only; no estimates or implied medal when a rank is missing.
 const awards=q.metric==='podium'?['Gold','Silver','Bronze']:['Gold']
 for(let i=0;i<awards.length;i++){
  const rows=e.rows.filter(r=>r?.medal===awards[i]&&r.status==='OK')
  if(!rows.length){if(i===0)return missing();continue}
  if(rows.some(r=>r.rank!==i+1)||e.rows.some(r=>r?.medal===awards[i]&&r.status!=='OK'))return missing()
  const names=[...new Set(rows.map(r=>(r.historicalTeam?.name?.replace(/\s+After \d+ matches$/i,'').trim())||(r.teamSize?r.noc:preferredName(r,d))))];if(names.some(n=>typeof n!=='string'||!n.trim()))return missing()
  const marks=[...new Set(rows.map(r=>r.time).filter(t=>typeof t==='string'&&t.trim()))]
  lines.push((q.metric==='podium'?[tr('Guld: ',"Gold: "),tr('Silver: ',"Silver: "),tr('Brons: ',"Bronze: ")][i]:'')+names.join(tr(' och '," and "))+(marks.length===1?' · '+marks[0]:''))
 }
 return reply('ok',eventLabel(e.event,e.title,d.sport)+' '+q.year+'\n'+lines.join('\n'),[link(tr('Visa tävlingsresultatet',"View competition result"),{view:'results',edition:d.year+'-'+d.season,sport:d.sport,event:e.event})])
}
const int=x=>x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isSafeInteger(Number(x))&&Number(x)>=0
function nationAnswer(q,data){
 const {medals,editions,groupCountry=c=>c,countryLabel=c=>c}=data
 if(!Array.isArray(medals)||!medals.length||!Array.isArray(editions))return missing()
 if(q.year){const es=editions.filter(e=>String(e.year)===q.year&&(!q.season||e.season===q.season));if(es.length!==1)return es.length?clarify(tr('Menar du sommar-OS eller vinter-OS ',"Do you mean the Summer or Winter Olympics in ")+q.year+'?'):missing()}
 const scores=new Map()
 for(const r of medals){
  if(q.year&&String(r.year)!==q.year||q.season&&r.season!==q.season)continue
  if(!r.noc||!['gold','silver','bronze','total'].every(k=>int(r[k]))||Number(r.total)!==Number(r.gold)+Number(r.silver)+Number(r.bronze))return missing()
  // Keep the 2018 historic delegation distinction consistent with v1 exact fix.
  let noc=r.noc
  if(noc==='ROC'&&String(r.year)==='2018'&&r.season==='Winter'&&+r.gold===2&&+r.silver===6&&+r.bronze===9&&+r.total===17&&!medals.some(x=>x.noc==='OAR'&&String(x.year)==='2018'&&x.season==='Winter'))noc='OAR'
  const code=groupCountry(noc);if(!code||code==='UNK')continue
  const row=scores.get(code)||{code,gold:0,silver:0,bronze:0,total:0}
  for(const k of ['gold','silver','bronze','total'])row[k]+=Number(r[k])
  scores.set(code,row)
 }
 let rows=q.kind==='nationMedals'?[scores.get(q.country)].filter(Boolean):[...scores.values()].sort((a,b)=>b[q.metric]-a[q.metric]).filter((a,i,all)=>a[q.metric]===all[0][q.metric])
 if(!rows.length)return missing()
 const scope=[q.year,q.season==='Summer'?tr('sommar-OS',"Summer Olympics"):q.season==='Winter'?tr('vinter-OS',"Winter Olympics"):null].filter(Boolean).join(' ')
 return reply('ok',rows.map(r=>countryLabel(r.code)+(scope?' ('+scope+')':'')+': '+r.total+tr(' medaljer ('," medals (")+r.gold+tr(' guld, '," gold, ")+r.silver+tr(' silver, '," silver, ")+r.bronze+tr(' brons)'," bronze)")).join('\n'),rows.map(r=>link(tr('Visa ',"View ")+countryLabel(r.code),{country:r.code})))
}
export function answerArchiveV2(q,data){
 if(!validateArchiveIntent(q)||!data?.complete)return missing()
 if(q.kind==='nationRank'||q.kind==='nationMedals')return nationAnswer(q,data)
 if(q.kind!=='athleteInfo')return answerArchive(q,data)
 if(!Array.isArray(data.people)||!data.people.length)return missing()
 const key=fold(q.person),forms=data.forms||(()=>[]),hits=data.people.filter(p=>[p.name,...forms(p)].some(n=>fold(n)===key))
 if(hits.length!==1)return clarify(hits.length?tr('Flera idrottare matchar namnet. Ange ett mer specifikt namn.',"Several athletes match that name. Enter a more specific name."):tr('Jag hittar inte en exakt personmatchning. Skriv hela namnet.',"I cannot find an exact identity match. Enter the full name."))
 const p=hits[0],records=p.records.filter(r=>(!q.year||String(r.year)===q.year)&&(!q.season||r.season===q.season))
 if(!records.length)return missing()
 const games=[...new Set(records.map(r=>r.year+' '+r.season))].sort()
 const scope=[q.year,q.season==='Summer'?tr('sommar-OS',"Summer Olympics"):q.season==='Winter'?tr('vinter-OS',"Winter Olympics"):null].filter(Boolean).join(' ')
 let answer
 if(q.metric==='games')answer=games.length+tr(' OS: '," Olympic Games: ")+games.map(g=>g.replace('Summer',tr('sommar',"summer")).replace('Winter',tr('vinter',"winter"))).join(', ')
 else if(q.metric==='first'||q.metric==='last'){const game=games[q.metric==='first'?0:games.length-1];const [year,season]=game.split(' '),e=data.editions.find(e=>String(e.year)===year&&e.season===season);answer=(editionCity(e?.city)||tr('OS',"Olympics"))+' '+year+' ('+(season==='Summer'?tr('sommar',"summer"):tr('vinter',"winter"))+')'}
 else {const awards=new Set(records.filter(r=>['Gold','Silver','Bronze'].includes(r.medal)).map(r=>[r.year,r.season,r.sport,r.event,r.medal].join('|')));const totals={gold:0,silver:0,bronze:0,total:awards.size};for(const a of awards)totals[a.split('|').at(-1).toLowerCase()]++;answer=totals.total+tr(' medaljer ('," medals (")+totals.gold+tr(' guld, '," gold, ")+totals.silver+tr(' silver, '," silver, ")+totals.bronze+tr(' brons)'," bronze)")}
 return reply('ok',p.name+(scope?' ('+scope+')':'')+': '+answer,[link(tr('Visa ',"View ")+p.name,{person:p.id})])
}
// Named subject selection is exact and local. The user's freeform text is
// used solely to select the relevant excerpt inside the external module.
export function externalSubject(question,registry={}){
 if(!clean(question))return null
 const x=fold(question),language=/^(?:who|what|when|where|why|tell me|describe)\b/.test(x)?'en':'sv'
 if(!/^(?:vem ar|vem var|who is|who was|beratta om|tell me about|nar foddes|when was|nar dog|nar avled|dodsdatum for|when did|hur lang ar|hur lang var|langden pa|how tall is|how tall was|fodelsedatum for|fodelsedatum pa|vad ar|what is|forklara|describe|vad betyder|what does|varfor|why|nar infor|when did)\b/.test(x))return null
 const entity=x.match(/^(?:vem ar|vem var|who is|who was|beratta om|tell me about|nar foddes|when was|nar dog|nar avled|dodsdatum for|when did|hur lang ar|hur lang var|langden pa|how tall is|how tall was|fodelsedatum for|fodelsedatum pa) (.+?)(?: born| die)?$/)
 if(entity){
  const hits=Object.values(registry).filter(r=>r&&/^Q[1-9]\d+$/.test(r.qid||'')&&[r.name,...(Array.isArray(r.aliases)?r.aliases:[])].some(n=>fold(n)===entity[1])&&/^https:\/\/www\.olympedia\.org\/athletes\/\d+$/.test(r.identitySource||''))
  const qids=[...new Set(hits.map(r=>r.qid))]
  if(qids.length===1){const refs=new Set(hits.map(r=>r.identitySource)),births=new Set(hits.filter(r=>r.birth?.iso).map(r=>r.birth.iso+'|'+r.birth.precision));if(refs.size!==1||births.size>1)return null;const r=hits.find(x=>x.birth)||hits[0];return {question,language,entity:{name:r.name,qid:r.qid,wiki:(r.wiki||[]).filter(w=>['sv','en'].includes(w.lang)),identitySource:r.identitySource,...(r.birth?{birth:r.birth}:{}),...(Array.isArray(r.officialSources)?{officialSources:r.officialSources}:{})}}}
 }
 const edition=x.match(/^(?:beratta om|tell me about|describe|forklara) (?:de )?(?:olympiska )?(sommarspelen|vinterspelen|sommar os|vinter os|summer olympics|winter olympics) (\d{4})$/)
 if(edition&&+edition[2]>=1896&&+edition[2]<=2100)return {question,language,edition:{year:+edition[2],season:/sommar|summer/.test(edition[1])?'Summer':'Winter'}}
 const topics=[
  ['olympic-games',/^(?:vad ar|what is|beratta om|tell me about) (?:de olympiska spelen|olympiska spelen|the olympic games|olympic games)$/],
  ['ancient-games',/^(?:vad ar|vad var|beratta om|tell me about|what were) (?:de )?(?:antika olympiska spelen|antika os|ancient olympic games)$/],
  ['olympic-flag',/^(?:vad ar|vad betyder|what is|what does|beratta om|tell me about) (?:den olympiska flaggan|os flaggan|the olympic flag|olympic flag)(?: mean)?$/],
  ['olympic-flame',/^(?:vad ar|vad betyder|beratta om|tell me about|what is) (?:den olympiska elden|os elden|the olympic flame|olympic flame)$/],
  ['olympic-motto',/^(?:vad ar|vad betyder|beratta om|tell me about|what is|what does) (?:det olympiska valspraket|os valsprak|the olympic motto|olympic motto)(?: mean)?$/],
  ['ioc',/^(?:vad ar|what is|beratta om|tell me about) (?:iok|ioc|internationella olympiska kommitten|the international olympic committee|international olympic committee)$/],
  ['winter-games',/^(?:vad ar|what is|beratta om|tell me about) (?:vinter os|olympiska vinterspelen|winter olympics)$/],
  ['olympic-truce',/^(?:vad ar|what is|beratta om|tell me about) (?:den olympiska freden|olympiska freden|olympic truce|the olympic truce)$/],
  ['olympic-medals',/^(?:vad ar|what is|beratta om|tell me about) (?:olympiska medaljer|os medaljer|olympic medals|olympic medal)$/]
 ]
 const hit=topics.find(([,re])=>re.test(x));return hit?{question,language,topic:hit[0]}:null
}

// Shared exact vocabulary for the compound-query extension.
export {nation,sportFrom,sexOf,seasonOf}
