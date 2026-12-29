#!/usr/bin/env node
// Guarded source-only transform. It does NOT translate/rewrite archive payloads,
// canonical labels, event identifiers, ranking keys or record data. Run only on a
// separate localization checkout; --write is explicit.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
const path=process.argv[2]||'public/index.html'
const write=process.argv.includes('--write')
const before=fs.readFileSync(path,'utf8')
const replacements=[
 {
  "a": "function options(id,values,format=t){for(let v of values.filter(Boolean))$(id).add(new Option(format(v),v))}",
  "b": "function options(id,values,format=t){for(let v of values.filter(Boolean)){const label=format(v);$(id).add(new Option(osLocaleEnglish()?(['country','favorite','rankCountry'].includes(id)?osDisplayCountry(v):id==='sport'?osDisplaySport(v):label):label,v))}}",
  "n": 1
 },
 {
  "a": "function unique(a){return [...new Set(a)]}function table(headers",
  "b": "function unique(a){return [...new Set(a)]}\n// Presentation-only locale bridge, populated by the premium module. Classic bridge stays Swedish.\nfunction osLocaleEnglish(){return window.osLocaleUi?.getLocale()==='en'}\nfunction osUi(sv,en){return window.osLocaleUi?.t(sv,en)??sv}\nfunction osDisplayCountry(code,year){return window.osLocaleUi?.country(code,year)??countryName(code,year)}\nfunction osDisplaySport(raw){return window.osLocaleUi?.sport(raw)??t(raw)}\nfunction osDisplaySeason(raw){return window.osLocaleUi?.season(raw)??t(raw)}\nfunction osDisplayEvent(r){return window.osLocaleUi?.eventLabel(r.event,eventName(r),r.sport)??eventName(r)}\nfunction osDisplayCity(value){return window.osLocaleUi?.editionCity(value)??value}\nfunction osTableHeader(value){return osLocaleEnglish()?({År:'Year',Säsong:'Season',Värdstad:'Host city',Deltagare:'Participants',Idrottare:'Athletes',Nation:'Nation',Gren:'Event',Medalj:'Medal',Guld:'Gold',Silver:'Silver',Brons:'Bronze',Totalt:'Total','OS-år':'Olympic year',Sport:'Sport'}[value]||value):value}\nfunction osTableValue(h,value){if(!osLocaleEnglish())return value;if(h==='Nation'){const code=countryCodes.get(value);return code?osDisplayCountry(code):value}if(h==='Säsong')return value==='Vinter'?'Winter':value==='Sommar'?'Summer':value;if(h==='Värdstad')return osDisplayCity(value);if(h==='OS-år')return String(value).replace(/^(\\d{4}) Vinter(?= |$)/,'$1 Winter').replace(/^(\\d{4}) Sommar(?= |$)/,'$1 Summer');if(h==='Medalj')return osTableHeader(value);return value}\nfunction table(headers",
  "n": 1
 },
 {
  "a": "esc(({Guld:'🥇 Guld',Silver:'🥈 Silver',Brons:'🥉 Brons'})[x]||x)",
  "b": "esc(({Guld:'🥇 '+osUi('Guld','Gold'),Silver:'🥈 Silver',Brons:'🥉 '+osUi('Brons','Bronze')})[x]||osTableHeader(x))",
  "n": 1
 },
 {
  "a": "gloryMedalHTML(medal,true)+' ':'')+esc(x)+'</td>'",
  "b": "gloryMedalHTML(medal,true)+' ':'')+esc(osTableValue(h,x))+'</td>'",
  "n": 1
 },
 {
  "a": "new Option('Alla år','')",
  "b": "new Option(osUi('Alla år','All years'),'')",
  "n": 1
 },
 {
  "a": "new Option('Alla nationer','')",
  "b": "new Option(osUi('Alla nationer','All nations'),'')",
  "n": 1
 },
 {
  "a": "norm(o.label+' '+osDelegations.alias(o.value))",
  "b": "norm(o.label+' '+osDelegations.alias(o.value)+' '+countryName(o.value)+' '+osDisplayCountry(o.value))",
  "n": 1
 },
 {
  "a": "norm(countryName(o.value))===q||norm(o.value)===q",
  "b": "norm(countryName(o.value))===q||norm(osDisplayCountry(o.value))===q||norm(o.value)===q",
  "n": 1
 },
 {
  "a": "const name=t(sport),key=archiveSportDrawingMap",
  "b": "const name=osDisplaySport(sport),key=archiveSportDrawingMap",
  "n": 1
 },
 {
  "a": "const shortName=archiveSportShortNames[sport]||name;",
  "b": "const shortName=osLocaleEnglish()?name:archiveSportShortNames[sport]||name;",
  "n": 1
 },
 {
  "a": "esc(countryName(",
  "b": "esc(osDisplayCountry(",
  "n": 11
 },
 {
  "a": "esc(t(",
  "b": "esc(osDisplaySport(",
  "n": 12
 },
 {
  "a": "p.sports.map(t).join(', ')",
  "b": "p.sports.map(osDisplaySport).join(', ')",
  "n": 1
 },
 {
  "a": "const sportText=unique(a.map(r=>t(r.sport))).join(' · ')",
  "b": "const sportText=unique(a.map(r=>osDisplaySport(r.sport))).join(' · ')",
  "n": 1
 },
 {
  "a": "esc(eventName(",
  "b": "esc(osDisplayEvent(",
  "n": 2
 },
 {
  "a": "esc(osDisplaySport(r.sport)+' – '+eventName(r))",
  "b": "esc(osDisplaySport(r.sport)+' – '+osDisplayEvent(r))",
  "n": 1
 },
 {
  "a": "'<h2>'+esc(city+' '+r.year)",
  "b": "'<h2>'+esc(osDisplayCity(city)+' '+r.year)",
  "n": 1
 },
 {
  "a": "esc(gameCity(r))",
  "b": "esc(osDisplayCity(gameCity(r)))",
  "n": 1
 },
 {
  "a": "esc(osDisplaySport(r.season)+'-OS · '+(r.country||''))",
  "b": "esc(osLocaleEnglish()?osDisplaySeason(r.season)+' Olympics · '+(r.country||''):t(r.season)+'-OS · '+(r.country||''))",
  "n": 1
 },
 {
  "a": "esc(osDisplaySport(r.season)+'-OS · '+r.country)",
  "b": "esc(osLocaleEnglish()?osDisplaySeason(r.season)+' Olympics · '+r.country:t(r.season)+'-OS · '+r.country)",
  "n": 1
 },
 {
  "a": "(sport?' · '+t(sport):'')",
  "b": "(sport?' · '+osDisplaySport(sport):'')",
  "n": 1
 },
 {
  "a": "'Mest framgångsrika olympier'+",
  "b": "osUi('Mest framgångsrika olympier','Most successful Olympians')+",
  "n": 1
 },
 {
  "a": "esc(modes[mode])",
  "b": "esc(osLocaleEnglish()?({games:'Olympic Games',people:'Athletes',winners:'Medallists',nations:'Medal tables',sports:'Sports',sweden:'My Olympic nation',stats:'Statistics',rankings:'Rankings'}[mode]||modes[mode]):modes[mode])",
  "n": 1
 },
 {
  "a": "if(row.finalDns)return 'Startade inte i finalen'",
  "b": "if(row.finalDns)return osUi('Startade inte i finalen','Did not start the final')",
  "n": 1
 },
 {
  "a": "(resultStatus[row.status]||row.status||'–')",
  "b": "(osLocaleEnglish()?({AC:'Participated',OK:'Finished',DNF:'Did not finish',DNS:'Did not start',DSQ:'Disqualified',LAP:'Lapped',NQ:'Not qualified'}[row.status]||row.status||'–'):(resultStatus[row.status]||row.status||'–'))",
  "n": 1
 },
 {
  "a": "if(row.status==='LAP')return resultStatus.LAP",
  "b": "if(row.status==='LAP')return osUi(resultStatus.LAP,'Lapped')",
  "n": 1
 },
 {
  "a": "return 'Kval: '+String(row.teamQualification.time).replace('.',',')",
  "b": "return osUi('Kval: ','Qualification: ')+String(row.teamQualification.time).replace('.',osUi(',','.'))",
  "n": 1
 },
 {
  "a": "String(row.score).replace('.',','):row.time?String(row.time).replace('.',',')",
  "b": "String(row.score).replace('.',osUi(',','.')):row.time?String(row.time).replace('.',osUi(',','.'))",
  "n": 1
 },
 {
  "a": "e.title+' – Kval'",
  "b": "e.title+osUi(' – Kval',' – Qualification')",
  "n": 1
 },
 {
  "a": "retry.textContent='MedalScope kunde inte laddas. Försök igen'",
  "b": "retry.textContent=osUi('MedalScope kunde inte laddas. Försök igen','MedalScope could not load. Try again')",
  "n": 1
 },

  {
    "a": "function historyNum(n){return Number(n).toLocaleString('sv-SE')}",
    "b": "function historyNum(n){return Number(n).toLocaleString(osUi('sv-SE','en-GB'))}",
    "n": 1
  },
  {
    "a": "function historyYear(e){return e.year+' '+t(e.season)}",
    "b": "function historyYear(e){return e.year+' '+osDisplaySeason(e.season)}",
    "n": 1
  },
  {
    "a": "function sportHistoryCard(sport,year='',season='',compact=false){\n const d=sportData(sport);if(!d)return '';\n const key=historyKey(sport),info=sportHistory[key],ed=sportEditorial[key],stats=historyStats(d);\n const first=stats.list[0],last=stats.list.at(-1),selected=stats.editions.get(year+'|'+season);\n const local=info&&season==='Summer'?info.editions[year]:null;\n const milestones=info?info.milestones:ed?ed.slice(1).map(s=>{const i=s.indexOf('|');return [s.slice(0,i),s.slice(i+1)]}):[];\n const intro=info?.intro||ed?.[0]||(t(sport)+' förekommer i OS-arkivets historiska deltagardata. Grenarnas namn och program kan ha ändrats över tid.');\n const facts=selected?'<div class=\"historyFacts\">'+[[selected.people.size,'registrerade deltagare'],[selected.nations.size,'nationer / NOC'],[selected.medalEvents.size,'grenar med registrerade medaljer']].map(([n,l])=>'<div><strong>'+historyNum(n)+'</strong><span>'+esc(l)+'</span></div>').join('')+'</div>':'';\n const editionNote=local?'<div class=\"historyEdition\"><strong>'+esc(year+' · '+local[0])+'</strong><p>'+esc(local[1])+'</p><small>Källa: Olympedia</small></div>':'';\n const match=milestones.filter(([y])=>y===year);\n const special=!local&&match.length?'<div class=\"historyEdition\"><strong>'+esc(year+' · Historisk milstolpe')+'</strong><p>'+match.map(([,v])=>esc(v)).join(' ')+'</p></div>':'';\n const overview=first?'<div class=\"historyFacts\">'+[[first.year,'första registrerade OS'],[stats.list.length,'OS i arkivet'],[stats.eventCount,'unika grennamn']].map(([n,l])=>'<div><strong>'+esc(n)+'</strong><span>'+esc(l)+'</span></div>').join('')+'</div>':'';\n const women=stats.list.find(e=>e.women);\n const dataTimeline=[first&&[first.year,'Första registrerade upplagan i arkivet: '+historyYear(first)+'.'],women&&[women.year,'Kvinnliga deltagare finns registrerade från '+historyYear(women)+'.'],last&&last!==first&&[last.year,'Senaste registrerade upplagan: '+historyYear(last)+'.']].filter(Boolean);\n const timeline=milestones.length?milestones:dataTimeline;\n const archive=sportArchivePhotos[key]||[];\n const media=archive.length?'<div class=\"historyMedia\" data-history-photos hidden></div>':'';\n const body=(compact?'':'<p>'+esc(intro)+'</p>'+overview)+editionNote+special+facts+media+(compact?'':'<h4>Historiska milstolpar</h4><ol class=\"historyTimeline\">'+timeline.map(([y,copy])=>'<li><strong>'+esc(y)+'</strong><span>'+esc(copy)+'</span></li>').join('')+'</ol>');\n return '<details class=\"sportHistory\" data-history-sport=\"'+esc(key)+'\" data-history-year=\"'+esc(year)+'\"><summary><span class=\"historyOpen\">ⓘ '+(compact?'Fakta och kuriosa om '+esc(osDisplaySport(sport)):'Fakta och historisk kuriosa')+'</span><span class=\"historyClose\">Stäng fakta ×</span></summary><div class=\"historyContent\">'+body+'<small>Arkivfakta: olympicAthletes. Historiska uppgifter: '+(info?'Olympedia':ed?'Olympisk sporthistorik (Olympedia, IOK:s historiska program)':'OS-arkivets deltagardata')+'. Antal avser registrerade poster och kan vara ofullständiga.</small></div></details>';\n}\nconst historyPhotoCache=new Map();\nfunction plainHistoryCredit(s){const doc=new DOMParser().parseFromString(String(s||''),'text/html');return (doc.body.textContent||'').trim().replace(/\\s+/g,' ').slice(0,240)}\nasync function historyPhoto(file){\n if(historyPhotoCache.has(file))return historyPhotoCache.get(file);\n const p=(async()=>{\n  const params=new URLSearchParams({action:'query',titles:'File:'+file,prop:'imageinfo',iiprop:'url|extmetadata|mime',iiurlwidth:'720',format:'json',formatversion:'2',origin:'*'});\n  const response=await fetch('https://commons.wikimedia.org/w/api.php?'+params);if(!response.ok)return null;\n  const data=await response.json(),i=data.query?.pages?.[0]?.imageinfo?.[0],meta=i?.extmetadata||{};\n  const license=plainHistoryCredit(meta.LicenseShortName?.value),artist=plainHistoryCredit(meta.Artist?.value),credit=plainHistoryCredit(meta.Credit?.value);\n  if(!i||!/^https:\\/\\/upload\\.wikimedia\\.org\\//.test(i.thumburl||i.url||'')||!/^image\\/(jpeg|png|webp)$/.test(i.mime||'')||!(/public domain|^PDM(?:\\s+1\\.0)?$|^cc0(?:\\s+1\\.0)?$/i.test(license)))return null;\n  return {url:i.thumburl||i.url,license,artist:artist||'Okänd fotograf',credit};\n })().catch(()=>null);\n historyPhotoCache.set(file,p);return p;\n}\nfunction bindSportHistory(root){\n for(const panel of root.querySelectorAll('.sportHistory')){\n  if(panel.dataset.bound)continue;panel.dataset.bound='1';\n  const host=panel.querySelector('[data-history-photos]');if(!host)continue;\n  const load=async()=>{if(!panel.open||host.dataset.loaded)return;host.dataset.loaded='1';\n   const files=(sportArchivePhotos[panel.dataset.historySport]||[]).slice().sort((a,b)=>Number(b[2]===panel.dataset.historyYear)-Number(a[2]===panel.dataset.historyYear));\n   for(const [file,caption] of files.slice(0,2)){\n    const info=await historyPhoto(file);if(!host.isConnected)return;if(!info)continue;\n    const figure=document.createElement('figure'),img=document.createElement('img'),label=document.createElement('figcaption');\n    img.alt=caption;img.loading='eager';img.decoding='async';img.referrerPolicy='no-referrer';\n    label.textContent=caption+' Fotograf: '+info.artist+'. '+info.license+' · Wikimedia Commons, '+file+'.';\n    figure.append(img,label);\n    img.addEventListener('load',()=>{if(!host.isConnected)return;host.hidden=false;host.append(figure)},{once:true});\n    img.addEventListener('error',()=>figure.remove(),{once:true});img.src=info.url;\n   }\n  };\n  panel.addEventListener('toggle',load);if(panel.open)load();\n }\n}\n",
    "b": "let localeSportHistory=null,localeSportHistoryPromise=null;\nfunction sportHistoryCard(sport,year='',season='',compact=false){\n const d=sportData(sport);if(!d)return '';\n const key=historyKey(sport),en=osLocaleEnglish()?localeSportHistory:null,info=en?.sportHistoryEn?.[key]||sportHistory[key],ed=en?.sportEditorialEn?.[key]||sportEditorial[key],stats=historyStats(d),translated=!!(en&&(en.sportHistoryEn?.[key]||en.sportEditorialEn?.[key]||(!sportHistory[key]&&!sportEditorial[key])));\n const first=stats.list[0],last=stats.list.at(-1),selected=stats.editions.get(year+'|'+season);\n const local=info&&season==='Summer'?info.editions[year]:null;\n const milestones=info?info.milestones:ed?ed.slice(1).map(s=>{const i=s.indexOf('|');return [s.slice(0,i),s.slice(i+1)]}):[];\n const intro=info?.intro||ed?.[0]||(osDisplaySport(sport)+osUi(' förekommer i OS-arkivets historiska deltagardata. Grenarnas namn och program kan ha ändrats över tid.',\" appears in the archive's historical participation data. Event names and the programme may have changed over time.\"));\n const facts=selected?'<div class=\"historyFacts\">'+[[selected.people.size,osUi('registrerade deltagare',\"registered participants\")],[selected.nations.size,osUi('nationer / NOC',\"nations / NOCs\")],[selected.medalEvents.size,osUi('grenar med registrerade medaljer',\"events with recorded medals\")]].map(([n,l])=>'<div><strong>'+historyNum(n)+'</strong><span>'+esc(l)+'</span></div>').join('')+'</div>':'';\n const editionNote=local?'<div class=\"historyEdition\"><strong>'+esc(year+' · '+local[0])+'</strong><p>'+esc(local[1])+'</p><small>'+osUi('Källa: Olympedia','Source: Olympedia')+'</small></div>':'';\n const match=milestones.filter(([y])=>y===year);\n const special=!local&&match.length?'<div class=\"historyEdition\"><strong>'+esc(year+osUi(' · Historisk milstolpe',\" · Historical milestone\"))+'</strong><p>'+match.map(([,v])=>esc(v)).join(' ')+'</p></div>':'';\n const overview=first?'<div class=\"historyFacts\">'+[[first.year,osUi('första registrerade OS',\"first recorded Olympics\")],[stats.list.length,osUi('OS i arkivet',\"Games in the archive\")],[stats.eventCount,osUi('unika grennamn',\"unique event names\")]].map(([n,l])=>'<div><strong>'+esc(n)+'</strong><span>'+esc(l)+'</span></div>').join('')+'</div>':'';\n const women=stats.list.find(e=>e.women);\n const dataTimeline=[first&&[first.year,osUi('Första registrerade upplagan i arkivet: ',\"First recorded edition in the archive: \")+historyYear(first)+'.'],women&&[women.year,osUi('Kvinnliga deltagare finns registrerade från ',\"Female participants are recorded from \")+historyYear(women)+'.'],last&&last!==first&&[last.year,osUi('Senaste registrerade upplagan: ',\"Most recent recorded edition: \")+historyYear(last)+'.']].filter(Boolean);\n const timeline=milestones.length?milestones:dataTimeline;\n const archive=en?.sportArchivePhotosEn?.[key]||sportArchivePhotos[key]||[];\n const media=archive.length?'<div class=\"historyMedia\" data-history-photos hidden></div>':'';\n const body=(compact?'':'<p>'+esc(intro)+'</p>'+overview)+editionNote+special+facts+media+(compact?'':'<h4>'+osUi('Historiska milstolpar','Historical milestones')+'</h4><ol class=\"historyTimeline\">'+timeline.map(([y,copy])=>'<li><strong>'+esc(y)+'</strong><span>'+esc(copy)+'</span></li>').join('')+'</ol>');\n return '<details class=\"sportHistory\" data-history-sport=\"'+esc(key)+'\" data-history-year=\"'+esc(year)+'\" data-history-input-sport=\"'+esc(sport)+'\" data-history-season=\"'+esc(season)+'\" data-history-compact=\"'+(compact?'1':'0')+'\" data-history-translated=\"'+(translated?'1':'0')+'\" data-history-i18n-ready=\"'+(en?'1':'0')+'\"><summary><span class=\"historyOpen\">ⓘ '+(compact?osUi('Fakta och kuriosa om ',\"Facts and history of \")+esc(osDisplaySport(sport)):osUi('Fakta och historisk kuriosa',\"Facts and history\"))+'</span><span class=\"historyClose\">'+osUi('Stäng fakta ×','Close facts ×')+'</span></summary><div class=\"historyContent\">'+body+'<small>'+osUi('Arkivfakta: olympicAthletes. Historiska uppgifter: ','Archive facts: olympicAthletes. Historical information: ')+(info?'Olympedia':ed?osUi('Olympisk sporthistorik (Olympedia, IOK:s historiska program)',\"Olympic sport history (Olympedia, IOC historical programmes)\"):osUi('OS-arkivets deltagardata',\"Olympic archive participation data\"))+osUi('. Antal avser registrerade poster och kan vara ofullständiga.','. Counts refer to recorded entries and may be incomplete.')+'</small></div></details>';\n}\nconst historyPhotoCache=new Map();\nfunction plainHistoryCredit(s){const doc=new DOMParser().parseFromString(String(s||''),'text/html');return (doc.body.textContent||'').trim().replace(/\\s+/g,' ').slice(0,240)}\nasync function historyPhoto(file){\n if(historyPhotoCache.has(file))return historyPhotoCache.get(file);\n const p=(async()=>{\n  const params=new URLSearchParams({action:'query',titles:'File:'+file,prop:'imageinfo',iiprop:'url|extmetadata|mime',iiurlwidth:'720',format:'json',formatversion:'2',origin:'*'});\n  const response=await fetch('https://commons.wikimedia.org/w/api.php?'+params);if(!response.ok)return null;\n  const data=await response.json(),i=data.query?.pages?.[0]?.imageinfo?.[0],meta=i?.extmetadata||{};\n  const license=plainHistoryCredit(meta.LicenseShortName?.value),artist=plainHistoryCredit(meta.Artist?.value),credit=plainHistoryCredit(meta.Credit?.value);\n  if(!i||!/^https:\\/\\/upload\\.wikimedia\\.org\\//.test(i.thumburl||i.url||'')||!/^image\\/(jpeg|png|webp)$/.test(i.mime||'')||!(/public domain|^PDM(?:\\s+1\\.0)?$|^cc0(?:\\s+1\\.0)?$/i.test(license)))return null;\n  return {url:i.thumburl||i.url,license,artist:artist||osUi('Okänd fotograf',\"Unknown photographer\"),credit};\n })().catch(()=>null);\n historyPhotoCache.set(file,p);return p;\n}\nfunction bindSportHistory(root){\n for(const panel of root.querySelectorAll('.sportHistory')){\n  if(panel.dataset.bound)continue;panel.dataset.bound='1';\n  const host=panel.querySelector('[data-history-photos]');\n  const load=async()=>{\n   if(!panel.open)return;\n   if(osLocaleEnglish()&&panel.dataset.historyI18nReady!=='1'&&panel.dataset.localePending!=='done'){\n    if(panel.dataset.localePending==='1')return;\n    panel.dataset.localePending='1';\n    if(!localeSportHistoryPromise)localeSportHistoryPromise=import('./sport-history-en.mjs').then(m=>localeSportHistory=m).catch(()=>null);\n    const ready=await localeSportHistoryPromise;\n    delete panel.dataset.localePending;\n    if(!panel.isConnected||!panel.open)return;\n    panel.dataset.localePending='done';\n    if(ready){const template=document.createElement('template');template.innerHTML=sportHistoryCard(panel.dataset.historyInputSport,panel.dataset.historyYear,panel.dataset.historySeason,panel.dataset.historyCompact==='1');const replacement=template.content.firstElementChild;if(replacement){replacement.open=true;panel.replaceWith(replacement);bindSportHistory(root);return}}\n   }\n   if(!host||host.dataset.loaded)return;host.dataset.loaded='1';\n   const files=((osLocaleEnglish()?localeSportHistory?.sportArchivePhotosEn?.[panel.dataset.historySport]:null)||sportArchivePhotos[panel.dataset.historySport]||[]).slice().sort((a,b)=>Number(b[2]===panel.dataset.historyYear)-Number(a[2]===panel.dataset.historyYear));\n   for(const [file,caption] of files.slice(0,2)){\n    const info=await historyPhoto(file);if(!host.isConnected)return;if(!info)continue;\n    const figure=document.createElement('figure'),img=document.createElement('img'),label=document.createElement('figcaption');\n    img.alt=caption;img.loading='eager';img.decoding='async';img.referrerPolicy='no-referrer';\n    label.textContent=caption+osUi(' Fotograf: ',\" Photographer: \")+info.artist+'. '+info.license+' · Wikimedia Commons, '+file+'.';\n    figure.append(img,label);\n    img.addEventListener('load',()=>{if(!host.isConnected)return;host.hidden=false;host.append(figure)},{once:true});\n    img.addEventListener('error',()=>figure.remove(),{once:true});img.src=info.url;\n   }\n  };\n  panel.addEventListener('toggle',load);if(panel.open)load();\n }\n}\n",
    "n": 1
  }

]
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex')
function protectedPayloads(source){
 const payloads=new Map()
 const pattern=/\bconst\s+(verified\w+|resultFiles|preparedArchive|sportHistory|sportEditorial|gameHistory|gameArchivePhotos|sportArchivePhotos)\s*=\s*([\[{])/g
 for(const m of source.matchAll(pattern)){
  const start=m.index+m[0].length-1,open=m[2],stack=[open];let quote='',escape=false,i=start+1
  for(;i<source.length&&stack.length;i++){
   const ch=source[i];if(quote){if(escape){escape=false;continue}if(ch==='\\'){escape=true;continue}if(ch===quote)quote='';continue}
   if(ch==='"'||ch==="'"||ch==='\x60'){quote=ch;continue}
   if(ch==='['||ch==='{')stack.push(ch)
   if(ch===']'||ch==='}'){if(stack.pop()!==(ch===']'?'[':'{'))throw Error('Unbalanced protected payload '+m[1])}
  }
  if(stack.length)throw Error('Unterminated protected payload '+m[1])
  payloads.set(m[1],sha(source.slice(start,i)))
 }
 if(!payloads.has('verifiedResultNames')||!payloads.has('resultFiles'))throw Error('Missing required archive payload guards')
 return payloads
}
const originalPayloads=protectedPayloads(before)
let after=before
for(const {a,b,n} of replacements){
 const count=after.split(a).length-1
 if(count!==n)throw Error('Legacy localization source drift: '+a.slice(0,100)+' expected '+n+' got '+count)
 after=after.replaceAll(a,b)
}
const finalPayloads=protectedPayloads(after)
if(JSON.stringify([...originalPayloads])!==JSON.stringify([...finalPayloads]))throw Error('Archive payload changes detected; refusing to write')
for(const match of after.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim())new vm.Script(match[1])
const output={before:sha(before),after:sha(after),protectedPayloads:Object.fromEntries(finalPayloads),edits:replacements.length,write}
if(write)fs.writeFileSync(path,after,'utf8')
console.log(JSON.stringify(output,null,2))
