import {editionCity,eventLabel} from './locale-labels.mjs'
import {t as tr,getFormatLocale,getLocale} from './i18n.mjs'
// Closed query vocabulary; no source code, SQL, external links, or generated factual answers.
export const fold=s=>String(s??'').toLowerCase().replaceAll('æ','ae').replaceAll('ø','o').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const bounded=s=>typeof s==='string'&&s.trim().length>0&&s.length<=100&&!/[<>\u0000-\u001f]/u.test(s)
const validYear=y=>typeof y==='string'&&/^\d{4}$/.test(y)&&+y>=1896&&+y<=2100
const genders=['M','F'],seasons=['Summer','Winter']
const schema={
 winner:['kind','year','season','sport','event','sex'],rank:['kind','year','season','country','sport','sex','metric'],
 career:['kind','person'],compare:['kind','person','other'],edition:['kind','year','season','metric'],bothSeasons:['kind','country'],noGold:['kind']}
export function validateIntent(q){
 if(!q||Object.getPrototypeOf(q)!==Object.prototype||!Object.hasOwn(schema,q.kind)||Object.keys(q).some(k=>!schema[q.kind].includes(k)))return null
 for(const [k,v] of Object.entries(q)){if(k==='kind')continue;if(k==='year'?!validYear(v):k==='season'?!seasons.includes(v):k==='sex'?!genders.includes(v):k==='metric'?!['gold','total','participants','nocs','medal_events','disciplines'].includes(v):!bounded(v))return null}
 if(q.kind==='winner'&&(!q.year||!q.sport||!q.event||!(/^(?:[1-9]\d{0,4} (?:km|m)|marathon)$/.test(q.event))))return null
 if(q.country&&!/^[A-Z]{3}$/.test(q.country))return null
 if(q.kind==='rank'&&!['gold','total'].includes(q.metric))return null
 if(q.kind==='career'&&!q.person||q.kind==='compare'&&(!q.person||!q.other)||q.kind==='edition'&&(!q.year||!['participants','nocs','medal_events','disciplines'].includes(q.metric)))return null
 return Object.freeze({...q})
}
const has=(x,y)=>(' '+x+' ').includes(' '+y+' ')
const sportAliases={
 'Cross Country Skiing':['langdskidor','langdakning','langdskidakning','cross country skiing','cross country','femmil','tremil'],
 'Alpine Skiing':['alpint','alpine skiing','slalom','stortlopp'],
 'Speed Skating':['hastighetsakning','speed skating'],
 'Short Track Speed Skating':['short track'],'Ski Jumping':['backhoppning','ski jumping'],
 'Nordic Combined':['nordisk kombination'],'Biathlon':['skidskytte','biathlon'],'Swimming':['simning','simmare','swimming','swimmer'],
 'Athletics':['friidrott','athletics','maraton','marathon'],'Gymnastics':['gymnastik','gymnaster','gymnast','gymnastics'],
 'Artistic Gymnastics':['artistisk gymnastik'],'Cycling':['cykel','cycling'],'Ice Hockey':['ishockey','ice hockey'],
 'Figure Skating':['konstakning','figure skating'],'Hockey':['landhockey','field hockey'],'Football':['fotboll','football','soccer'],
 'Rowing':['rodd','rowing'],'Canoeing':['kanot','canoeing'],'Tennis':['tennis'],'Golf':['golf'],'Wrestling':['brottning','wrestling'],
 'Boxing':['boxning','boxing'],'Basketball':['basket','basketball'],'Handball':['handboll','handball'],'Volleyball':['volleyboll','volleyball'],
 'Judo':['judo'],'Fencing':['faktning','fencing'],'Sailing':['segling','sailing'],'Archery':['bagskytte','archery'],
 'Shooting':['skytte','shooting'],'Bobsleigh':['bob','bobsleigh'],'Luge':['rodel','luge'],'Curling':['curling'],'Skeleton':['skeleton'],
 'Snowboarding':['snowboard','snowboarding'],'Freestyle Skiing':['freestyle'],'Weightlifting':['tyngdlyftning','weightlifting']}
const countryAliases={NOR:['norge','norsk','norska','norway','norwegian'],SWE:['sverige','svensk','svenska','sweden','swedish'],FIN:['finland','finsk','finska','finnish'],DEN:['danmark','dansk','danska','denmark','danish'],USA:['usa','amerikansk','amerikanska','american','united states'],GBR:['storbritannien','brittisk','brittiska','great britain','british'],GER:['tyskland','tysk','tyska','germany','german'],FRA:['frankrike','fransk','franska','france','french'],CHN:['kina','kinesisk','kinesiska','china','chinese'],JPN:['japan','japansk','japanska','japanese'],CAN:['kanada','kanadensisk','kanadensiska','canada','canadian'],AUS:['australien','australisk','australiska','australia','australian'],ITA:['italien','italiensk','italienska','italy','italian'],NED:['nederlanderna','holland','hollandsk','hollandska','netherlands','dutch'],AUT:['osterrike','osterrikisk','osterrikiska','austria','austrian'],SUI:['schweiz','schweizisk','schweiziska','switzerland','swiss'],RUS:['ryssland','rysk','ryska','russia','russian'],URS:['sovjet','sovjetunionen','soviet union'],NZL:['nya zeeland','new zealand'],KOR:['sydkorea','south korea']}
const one=(dict,x)=>Object.keys(dict).filter(k=>dict[k].some(a=>has(x,a))).sort((a,b)=>Math.max(...dict[b].map(y=>y.length))-Math.max(...dict[a].map(y=>y.length)))
const out=(kind,fields)=>validateIntent({kind,...Object.fromEntries(Object.entries(fields).filter(([,v])=>v))})
// Only independently reviewed exact host/edition aliases are accepted locally.
const reviewedHostAliases=Object.freeze({calgary:{year:'1988',season:'Winter'},seoul:{year:'1988',season:'Summer'}})
function reviewedHost(text){const x=fold(text),words=Object.keys(reviewedHostAliases).filter(city=>has(x,city));if(!words.length)return {city:null,conflict:false};const year=(x.match(/\b(?:18|19|20|21)\d\d\b/g)||[]),city=words[0],host=reviewedHostAliases[city];const summer=/\bsommar\b|\bsummer\b/.test(x),winter=/\bvinter\b|\bwinter\b/.test(x);return {city,host,conflict:words.length!==1||year.length!==1||year[0]!==host.year||summer&&host.season!=='Summer'||winter&&host.season!=='Winter'}}
export function hostClarification(text){if(typeof text!=='string'||text.length>220||! /^(vem vann|who won|vem tog guld|who won gold)\b/.test(fold(text)))return null;const host=reviewedHost(text);return host.conflict?tr('Vilket OS menar du? Kontrollera värdstad, år och sommar/vinter.',"Which Olympic Games do you mean? Check host city, year and summer/winter."):null}
export function parseQuestion(text){
 if(typeof text!=='string'||text.length>220||/[<>\u0000-\u001f]/u.test(text))return null
 const x=fold(text),ys=x.match(/\b(?:18|19|20|21)\d\d\b/g)||[]
 if(ys.length>1)return null
 const year=ys[0], sportMatches=one(sportAliases,x),countries=one(countryAliases,x)
 // Narrow natural-language paraphrase; an exact whole question and one
 // recognized country are required. No extra constraints are discarded.
 const totalParaphrase=x.match(/^vilken (kvinnlig|manlig) idrottare fran (.+) star overst nar man raknar ihop alla olympiska medaljer$/)
 if(totalParaphrase){
  const c=countries.length===1&&countryAliases[countries[0]].includes(totalParaphrase[2])?countries[0]:null
  return c?out('rank',{country:c,sex:totalParaphrase[1]==='kvinnlig'?'F':'M',metric:'total'}):null
 }
 const both=x.match(/^(?:vilka|who) (?:svenskar|svenska idrottare|norrman|norska idrottare|finnar|finska idrottare|idrottare|olympier|athletes) har (?:tagit|vunnit) medalj(?:er)? i bade sommar och vinter os$/)
 if(both){const c=/svensk/.test(x)?'SWE':/norrman|norsk/.test(x)?'NOR':/finn|finsk/.test(x)?'FIN':undefined;return out('bothSeasons',{country:c})}
 if(/^(?:vilka lander|vilka nationer|which countries|which nations) (?:har aldrig tagit|har aldrig vunnit|har aldrig fatt|have never won) (?:os guld|olympiskt guld|olympic gold|guld i os)$/.test(x))return out('noGold',{})
 const m=/(\bherr\w*|\bman\b|\bmanliga\b|\bmen\b|\bmale\b)/.test(x),f=/(\bdam\w*|\bkvinna\w*|\bkvinnliga\b|\bwomen\b|\bfemale\b)/.test(x)
 if(m&&f||countries.length>1)return null
 const sex=m?'M':f?'F':undefined
 const winter=/\bvinter\b|\bwinter\b/.test(x),summer=/\bsommar\b|\bsummer\b/.test(x)
 if(winter&&summer)return null
 const season=winter?'Winter':summer?'Summer':undefined
 const sport=/\bfemmil(?:en)?\b|\btremil(?:en)?\b/.test(x)?'Cross Country Skiing':sportMatches[0]
 if(/^(vem vann|who won|vem tog guld|who won gold)\b/.test(x)){
  const h=reviewedHost(text);if(h.conflict)return null
  if(/\b(relay|stafett|mixed|mixad|lag|team|heat|kval|qualification|final|semifinal|klassisk|classic|freestyle|fristil)\b/.test(x))return null
  let event
  if(/\bfemmil(?:en)?\b/.test(x))event='50 km'
  else if(/\btremil(?:en)?\b/.test(x))event='30 km'
  else if(/\bmaraton\b|\bmarathon\b/.test(x))event='marathon'
  else {const distance=x.match(/\b(\d{1,5})\s*(km|kilometer|m|meter|metre|meters|metres)\b/);if(distance)event=distance[1]+' '+(/^k/.test(distance[2])?'km':'m')}
  if(/\b50\s*km\b/.test(x)&&!sport) return null
  let rest=x.replace(/\b(vem|vann|tog|guld|who|won|gold|os|olympics|olympic|i|in|at|under|pa|the|of|herrar|herrarnas|herr|dam|damernas|damer|man|men|women|mens|womens|s|male|female|vinter|sommar|winter|summer|femmil|femmilen|tremil|tremilen|maraton|marathon|langdskidor|langdakning|langdskidakning|cross|country|skiing)\b/g,' ')
  for(const a of (sportAliases[sport]||[]).slice().sort((a,b)=>b.length-a.length))rest=(' '+rest+' ').replaceAll(' '+a+' ',' ')
  rest=rest.replace(/\b\d{1,5}\s*(km|kilometer|m|meter|metre|meters|metres)\b/g,' ');if(year)rest=rest.replace(year,'')
  if(h.city)rest=(' '+rest+' ').replaceAll(' '+h.city+' ',' ');
  if(rest.trim())return null
  return out('winner',{year,season:season||h.host?.season,sport,event,sex})
 }
 if(/^(vilken|vilka|vem|which|who)\b/.test(x)&&/\b(flest|most)\b/.test(x)&&/medal|guld|gold/.test(x)){
  // Do not silently drop qualifiers: only the supported vocabulary plus ordinary question words.
  let rem=x.replace(/\b(vilken|vilka|vem|which|who|har|had|has|won|vunnit|flest|most|os|olympiska|olympic|olympics|medaljer|medals|guld|guldmedaljer|gold|totalt|total|allra|genom|tiderna|all|time|of|the|i|in|under|pa|fran|from|for|av|at|idrottare|olympier|athlete|athletes|olympian|olympians|kvinna|kvinnor|dam|damer|man|herr|herrar|male|female|men|women|manliga|kvinnliga|vinter|sommar|winter|summer)\b/g,' ')
  for(const a of [...(sportAliases[sport]||[]),...(countryAliases[countries[0]]||[])].sort((a,b)=>b.length-a.length))rem=(' '+rem+' ').replaceAll(' '+a+' ',' ')
  if(year)rem=rem.replace(year,'')
  if(rem.trim())return null
  return out('rank',{year,season,country:countries[0],sport,sex,metric:/guld|gold/.test(x)?'gold':'total'})
 }
 const ed=x.match(/^(?:hur manga|how many) (deltagare|idrottare|athletes|participants|lander|nationer|countries|nations|medaljgrenar|medal events|discipliner|disciplines) (?:var med|deltog|fanns|were there|competed|participated)?\s*(?:i|in|at|under)?\s*(?:os|olympics|sommar os|vinter os|summer olympics|winter olympics)?\s*(\d{4})$/)
 if(ed)return out('edition',{year:ed[2],season,metric:/deltagare|idrottare|athletes|participants/.test(ed[1])?'participants':/lander|nationer|countries|nations/.test(ed[1])?'nocs':/disciplin/.test(ed[1])?'disciplines':'medal_events'})
 const career=text.match(/^(?:hur många (?:os-?)?medaljer har|how many (?:olympic )?medals (?:has|does))\s+(.+?)(?:\s+won|\s+have|\s+vunnit)?\??$/i)
 if(career)return out('career',{person:career[1].trim()})
 const cmp=text.match(/^(?:jämför|compare)\s+(.+?)\s+(?:och|and|med|with)\s+(.+?)\??$/i)
 if(cmp)return out('compare',{person:cmp[1].trim(),other:cmp[2].trim()})
 return null
}
const reply=(status,message,links=[])=>({status,message,links})
const clarification=x=>reply('clarify',x)
const no=()=>reply('missing',tr('Jag hittar ingen verifierad uppgift för den frågan.',"I cannot find a verified answer to that question."))
const link=(label,params)=>({label,href:'?'+new URLSearchParams(params)})
const count=(v)=>Number.isSafeInteger(v)&&v>=0
function eventSex(s){const x=fold(s);return /\b(women|woman|female|damer|dam|kvinnor|kvinnlig)\b/.test(x)?'F':/\b(men|man|male|herrar|herr|manlig)\b/.test(x)?'M':''}
function exactSport(s,want){return fold(s)===fold(want)||(['Gymnastics','Artistic Gymnastics'].includes(s)&&['Gymnastics','Artistic Gymnastics'].includes(want))}
function eventDistance(s){const x=fold(s);const k=x.match(/\b(\d[\d ]*)\s*(kilometres?|kilometers?|km|metres?|meters?|m)\b/);if(!k)return '';return k[1].replace(/ /g,'')+' '+(/^k/.test(k[2])?'km':'m')}
function eventFits(r,event){const x=fold(r.event+' '+r.title);if(event==='marathon')return /\bmaraton\b|\bmarathon\b/.test(x)&&!/swim|simning/.test(x)
 return eventDistance(r.event)===event||eventDistance(r.title)===event}
export function answerWinner(q,datasets,preferredName=(row)=>row.name){
 if(!Array.isArray(datasets)||!datasets.length)return no()
 const matches=[]
 for(const d of datasets){
  if(!d||d.schema!==1||String(d.year)!==q.year||!seasons.includes(d.season)||q.season&&d.season!==q.season||!exactSport(d.sport,q.sport)||!Array.isArray(d.events)||!d.events.length)return no()
  for(const e of d.events){
   if(!e||typeof e.event!=='string'||!Array.isArray(e.rows)||!e.rows.length)return no()
   const r={...e,title:e.title||e.event}
   if(eventFits(r,q.event)&&(!q.sex||(eventSex(r.event)||eventSex(r.title))===q.sex))matches.push({d,r})
  }
 }
 if(!matches.length)return no()
 if(matches.length>1)return clarification(tr('Vilken gren menar du? ',"Which event do you mean? ")+matches.slice(0,5).map(({d,r})=>eventLabel(r.event,r.title,d.sport)+' ('+d.year+' '+(d.season==='Winter'?tr('vinter',"winter"):tr('sommar',"summer"))+')').join('; '))
 const {d,r}=matches[0]
 if(!q.sex&&!eventSex(r.event)&&!eventSex(r.title))return clarification(tr('Menar du herrar, damer eller en mixad gren?',"Do you mean the men's, women's or mixed event?"))
 if(r.rows.some(row=>!row||typeof row.status!=='string'||row.rank!==null&&row.rank!==undefined&&!Number.isSafeInteger(row.rank)))return no()
 const first=r.rows.filter(row=>row.rank===1&&row.status==='OK')
 if(!first.length||first.some(row=>!bounded(row.historicalTeam?.name||(row.teamSize?row.noc:preferredName(row,d)))))return no()
 const names=[...new Set(first.map(row=>row.historicalTeam?.name||(row.teamSize?row.noc:preferredName(row,d))))]
 // The certified event rows can contain joint winners and repeated team members.
 const marks=[...new Set(first.map(row=>row.time).filter(bounded))]
 return reply('ok',names.join(tr(' och '," and "))+tr(' vann '," won ")+eventLabel(r.event,r.title,d.sport)+' '+q.year+(marks.length===1?' · '+marks[0]:''),[link(tr('Visa tävlingsresultatet',"View competition result"),{view:'results',edition:d.year+'-'+d.season,sport:d.sport,event:r.event})])
}
// Canonical display-name lookup accepts only the release's exact reviewed athlete scope.
// The raw certified name remains valid when evidence is unavailable or ambiguous.
export function reviewedWinnerName(row,edition,patches,fallback=(r)=>r.name){
 if(!Array.isArray(patches)||patches.length>30000||!row?.id)return fallback(row,edition);
 const hit=patches.filter(p=>p&&String(p.id)===String(row.id)&&p.original===row.name&&p.noc===row.noc&&p.sport===edition.sport&&p.season===edition.season&&bounded(p.name)&&(!p.verifiedScopes||Array.isArray(p.verifiedScopes)&&p.verifiedScopes.some(scope=>Array.isArray(scope)&&scope[0]===edition.year&&scope[1]===edition.season&&scope[2]===row.noc&&scope[3]===edition.sport)));
 return hit.length===1?hit[0].name:fallback(row,edition);
}
function resolvePerson(name,people,forms){
 const key=fold(name),matches=people.filter(p=>[p.name,...forms(p)].some(n=>fold(n)===key))
 return matches
}
function medalText(x){return x.total+tr(' medaljer ('," medals (")+x.g+tr(' guld, '," gold, ")+x.s+tr(' silver, '," silver, ")+x.b+tr(' brons)'," bronze)")}
function summary(p,records){const awards=new Set(),games=new Set();let g=0,s=0,b=0
 for(const r of records){games.add(r.year+'|'+r.season);if(!['Gold','Silver','Bronze'].includes(r.medal))continue;const key=[r.year,r.season,r.sport,r.event,r.medal].join('|');if(awards.has(key))continue;awards.add(key);if(r.medal==='Gold')g++;else if(r.medal==='Silver')s++;else b++}
 return {name:p.name,id:p.id,g,s,b,total:g+s+b,games:games.size}
}
const personLink=p=>link(tr('Visa ',"View ")+p.name,{person:p.id})
export function answerArchive(q,{people,editions,medals,forms=()=>[],matchesCountry=(r,c)=>r.noc===c,groupCountry=c=>c,countryLabel=c=>c,complete=false}){
 if(!complete||!Array.isArray(people)||!people.length||!Array.isArray(editions)||!editions.length)return no()
 if(q.kind==='bothSeasons'){
  const winners=[]
  for(const p of people){
   if(!p||!Array.isArray(p.records)||typeof p.id!=='string')return no()
   const scoped=p.records.filter(r=>(!q.country||matchesCountry(r,q.country))&&['Gold','Silver','Bronze'].includes(r.medal))
   const summer=scoped.filter(r=>r.season==='Summer'),winter=scoped.filter(r=>r.season==='Winter')
   if(summer.length&&winter.length)winners.push({p,summer:summary(p,summer),winter:summary(p,winter)})
  }
  if(!winners.length)return reply('ok',tr('I det verifierade arkivet finns ingen ',"The verified archive contains no ")+(q.country?tr('idrottare för ',"athlete representing ")+countryLabel(q.country):tr('idrottare',"athlete"))+tr(' med medalj i båda årstiderna.'," with a medal in both seasons."))
  winners.sort((a,b)=>a.p.name.localeCompare(b.p.name,'sv'))
  return reply('ok',winners.map(({p,summer,winter})=>p.name+': '+summer.total+tr(' sommar, '," summer, ")+winter.total+tr(' vinter'," winter")).join('\n'),winners.map(({p})=>personLink(p)))
 }
 if(q.kind==='noGold'){
  if(!Array.isArray(medals)||!medals.length)return no()
  const participants=new Set(),athleteGold=new Set(),goldCountries=new Set()
  for(const p of people){if(!p||!Array.isArray(p.records))return no();for(const r of p.records){const c=groupCountry(r.noc);if(!c||c==='UNK')continue;participants.add(c);if(r.medal!=='Gold')continue;
   // Query-only award attribution: exact certified 1900 French club team, not Haitian NOC gold.
   // public/results/1900-summer-rugby-v1.json, ID 47724, historicalTeam.noc FRA.
   if(r.id==='47724'&&r.name==='Constantin Henriquez'&&r.sex==='M'&&r.noc==='HAI'&&r.year==='1900'&&r.season==='Summer'&&r.sport==='Rugby'&&r.event==="Rugby Men's Rugby"&&r.team==='Union des Socits Franais de Sports Athletiques'){athleteGold.add(groupCountry('FRA'));continue}
   // 1924 expedition honorary award, listed for MIX, not ordinary Nepalese competitive gold.
   // https://www.olympedia.org/results/900027 ; https://www.olympedia.org/countries/NEP/
   if(r.id==='16457'&&r.name==='Tejbir Bura'&&r.sex==='M'&&r.noc==='NEP'&&r.year==='1924'&&r.season==='Winter'&&r.sport==='Alpinism'&&r.event==='Alpinism Mixed Alpinism'&&r.team==='Nepal')continue
   athleteGold.add(c)
  }}
  // The immutable medal summary retroactively calls the 2018 OAR delegation ROC.
  // Its exact 2/6/9 official row belongs to OAR, not to the subsequent ROC delegation.
  const retro=medals.filter(r=>r?.noc==='ROC'&&r.year==='2018'&&r.season==='Winter');
  const current=medals.filter(r=>r?.noc==='OAR'&&r.year==='2018'&&r.season==='Winter');
  const exactRetro=retro.length===1&&!current.length&&Number(retro[0].gold)===2&&Number(retro[0].silver)===6&&Number(retro[0].bronze)===9&&Number(retro[0].total)===17;
  for(const r of medals){if(!r||!r.noc||r.gold==null||String(r.gold).trim()===''||!count(Number(r.gold)))return no();const c=groupCountry(exactRetro&&r===retro[0]?'OAR':r.noc);if(c&&c!=='UNK'&&Number(r.gold)>0)goldCountries.add(c)}
  // Any disagreement that could put a gold-winning delegation on a zero-gold list makes the result incomplete.
  for(const c of athleteGold)if(!goldCountries.has(c))return clarification(tr('Arkivets medaljtabell och individuella medaljposter skiljer sig. Jag vill inte ge en osäker lista.',"The archive's medal table and individual medal records disagree. I cannot provide an unreliable list."))
  const names=[...participants].filter(c=>!goldCountries.has(c)).sort((a,b)=>countryLabel(a).localeCompare(countryLabel(b),'sv'))
  return reply('ok',names.length+tr(' deltagande länder/delegationer har aldrig tagit OS-guld i ordinarie medaljgrenar enligt arkivets medaljtabell. Historiska delegationer redovisas separat.'," participating countries/delegations have never won Olympic gold in regular medal events according to the archive's medal table. Historical delegations are listed separately."),names.map(c=>link(countryLabel(c),{country:c})))
 }
 if(q.kind==='rank'){
  const result=[]
  for(const p of people){
   if(!p||!Array.isArray(p.records)||typeof p.name!=='string'||!p.name||typeof p.id!=='string')return no()
   const rs=p.records.filter(r=>(!q.country||matchesCountry(r,q.country))&&(!q.sex||r.sex===q.sex)&&(!q.sport||exactSport(r.sport,q.sport))&&(!q.season||r.season===q.season)&&(!q.year||r.year===q.year))
   if(rs.length){const v=summary(p,rs);if(v[q.metric==='gold'?'g':'total']>0)result.push(v)}
  }
  if(!result.length)return no()
  const key=q.metric==='gold'?'g':'total';result.sort((a,b)=>b[key]-a[key]||a.name.localeCompare(b.name,'sv'))
  const winners=result.filter(x=>x[key]===result[0][key])
  if(winners.length>10)return clarification(tr('Många idrottare delar förstaplatsen. Välj gärna ett land, en sport eller en annan period.',"Many athletes share first place. Choose a country, sport or another period."))
  return reply('ok',winners.map(x=>x.name+': '+medalText(x)).join('\n'),winners.map(personLink))
 }
 if(q.kind==='career'||q.kind==='compare'){
  const names=[q.person,...(q.kind==='compare'?[q.other]:[])]
  const selected=[]
  for(const name of names){const hits=resolvePerson(name,people,forms);if(!hits.length)return clarification(tr('Jag hittar inte en exakt personmatchning för ',"I cannot find an exact identity match for ")+name+tr('. Skriv hela namnet.',". Enter the full name."));if(hits.length!==1)return clarification(tr('Flera idrottare heter ',"Several athletes are named ")+name+tr('. Ange ett mer specifikt namn.',". Enter a more specific name."));selected.push(hits[0])}
  if(selected.length===2&&selected[0].id===selected[1].id)return clarification(tr('Det är samma idrottare. Välj två olika personer.',"Those are the same athlete. Choose two different people."))
  const vs=selected.map(p=>summary(p,p.records))
  return reply('ok',vs.map(x=>x.name+': '+medalText(x)+' · '+x.games+tr(' OS'," Olympic Games")).join('\n'),vs.map(personLink))
 }
 if(q.kind==='edition'){
  const games=editions.filter(r=>String(r.year)===q.year&&(!q.season||r.season===q.season)&&seasons.includes(r.season))
  if(games.length!==1)return games.length?clarification(tr('Menar du sommar-OS eller vinter-OS ',"Do you mean the Summer or Winter Olympics in ")+q.year+'?'):no()
  const a=games[0],raw=a[q.metric];if(raw==null||String(raw).trim()===''||!count(Number(raw)))return no()
  const labels={participants:tr('deltagare',"participants"),nocs:tr('nationer / NOC',"nations / NOCs"),medal_events:tr('medaljgrenar',"medal events"),disciplines:tr('discipliner',"disciplines")}
  return reply('ok',(editionCity(a.city)||tr('OS',"Olympics"))+' '+q.year+': '+Number(raw).toLocaleString(getFormatLocale())+' '+labels[q.metric],[link(tr('Visa spelen',"View the Games"),{edition:q.year+'-'+a.season})])
 }
 return no()
}
