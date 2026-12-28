import {getLocale} from './i18n.mjs'
const labels=Object.freeze({
 "DET OLYMPISKA UPPSLAGSVERKET": "THE OLYMPIC ENCYCLOPAEDIA",
 "OS-arkivet": "Olympic archive",
 "Hämtar historiska data…": "Loading historical data…",
 "Resultatarkivets täckning": "Results archive coverage",
 "Hämtar statistik…": "Loading statistics…",
 "Säsong": "Season",
 "Alla OS": "All Games",
 "Vinter": "Winter",
 "Sommar": "Summer",
 "Visa per": "Show by",
 "Sport": "Sport",
 "OS-år": "Olympic year",
 "Uppdatera ↻": "Refresh ↻",
 "Mitt favoritland": "My favourite country",
 "Välj land…": "Choose country…",
 "Olympiska världskartan": "Olympic world map",
 "Sök namn, sport, land eller år": "Search name, sport, country or year",
 "Sök": "Search",
 "Alla år": "All years",
 "Sommar och vinter": "Summer and winter",
 "Nation – deltagare vid valt OS": "Nation – participants at the selected Games",
 "Alla nationer": "All nations",
 "Alla sporter": "All sports",
 "Rensa filter": "Clear filters",
 "Kommande olympiska spel (4)": "Upcoming Olympic Games (4)",
 "Tilldelade värdar enligt IOC · 5 december 2026.": "Hosts awarded by the IOC · 5 December 2026.",
 "Deltagare genom tiderna": "Participants over time",
 "Editionsdata; säsongsvalet gäller, inte år. Inställda spel saknar värde. 1906 och Stockholm 1956 visas separat.": "Edition data; season selection applies, not year. Cancelled Games have no value. 1906 and Stockholm 1956 are shown separately.",
 "Tryck på ett OS för karta, fakta och resultat.": "Select a Games for maps, facts and results.",
 "Medaljhistorik": "Medal history",
 "Medaljörer": "Medallists",
 "Deltagare": "Participants",
 "Nation": "Nation",
 "Sök land, t.ex. Sverige": "Search country, e.g. Sweden",
 "Sök nation": "Search nation",
 "Välj nation": "Choose nation",
 "Välj en sport för att upptäcka dess olympiska historia.": "Choose a sport to explore its Olympic history.",
 "Sök sport, t.ex. längdskidor": "Search sport, e.g. cross-country skiing",
 "Sök sport": "Search sport",
 "← Alla sporter": "← All sports",
 "Olympiska spel": "Olympic Games",
 "Gren": "Event",
 "Alla grenar": "All events",
 "🏆 Medaljliga": "🏆 Medal table",
 "▥ Historisk statistik": "▥ Historical statistics",
 "★ Mest framgångsrika": "★ Most successful",
 "Medaljresultat": "Medal results",
 "OS-säsong": "Olympic season",
 "Sommar-OS": "Summer Olympics",
 "Vinter-OS": "Winter Olympics",
 "Sök land, t.ex. Norge": "Search country, e.g. Norway",
 "Rankning": "Ranking",
 "Flest guld": "Most gold medals",
 "Flest medaljer": "Most medals",
 "Historisk medaljgraf": "Historical medal chart",
 "Medaljer genom tiderna": "Medals over time",
 "Per OS": "Per Games",
 "Ackumulerat": "Cumulative",
 "Välj stapel med tryck eller tangentbord. Grafen kan rullas i sidled.": "Select a bar by touch or keyboard. Scroll horizontally to view the chart.",
 "Visa fler": "Show more",
 "Oberoende historiskt arkiv utan officiell koppling till IOK eller SOK.": "Independent historical archive, not officially affiliated with the IOC or Swedish Olympic Committee.",
 "Flaggkällor och historik": "Flag sources and history",
 "Stäng ×": "Close ×",
 "Data: olympicAthletes (github.com/moderndive/olympicAthletes) (CC BY 4.0), R. Griffin (github.com/rgriff23/Olympic_history) och Olympedia (www.olympedia.org/). Deltagardata innehåller inte fullständiga placeringar eller tider. Originalets grenbenämningar kan vara på engelska. Individuella medaljuppgifter kan vara ofullständiga, särskilt i laggrenar. Kompletteringar från jämförelser av flera medaljlistor; historiken är ännu inte fullständigt granskad. Verifierat exempel: Olympedia – Klæbo (www.olympedia.org/athletes/137724). Nutida flaggor används för dagens nationer; vissa historiska flaggor är förenklade och neutrala lag har sin officiella symbol när en sådan finns.": "Data: olympicAthletes (github.com/moderndive/olympicAthletes) (CC BY 4.0), R. Griffin (github.com/rgriff23/Olympic_history) and Olympedia (www.olympedia.org/). Participation records do not contain complete placings or times. Original event names may be in English. Individual medal records may be incomplete, especially in team events. Supplements draw on comparisons of several medal lists; the archive has not yet been fully reviewed. Verified example: Olympedia – Klæbo (www.olympedia.org/athletes/137724). Present-day flags are used for present-day nations; some historical flags are simplified and neutral teams use their official symbol where available."
})
// These are the fixed legacy archive controls, not user data or generated result tables.
const selectors=['.archiveHero','#status','#coveragePanel','#favbox','#worldMapPanel','#searchwrap','#filters','#gameTools','#favtools','#contextFilters','#sportTools','#rankingTools','#chartbox','#more','main footer','#closeDetails']
export function localizeArchiveControls(doc=globalThis.document){
 if(getLocale()!=='en'||!doc)return
 const replace=text=>{const key=text.trim();return Object.hasOwn(labels,key)?text.replace(key,labels[key]):text}
 for(const selector of selectors){
  const element=doc.querySelector(selector);if(!element)continue
  for(const node of [element,...element.querySelectorAll('label,button,option,summary,p,span,small,h1,h2,h3,input,select,a,strong')]){
   // Dynamic options with actual sport/country names are handled by locale-labels, not here.
   if(node.closest('#results,#detailBody,#futureGames,#participationChart,#summary,#chartlegend,#chartreadout,#chartscroll,#chartaxis,#coverageBody,#suggestions'))continue
   for(const text of node.childNodes)if(text.nodeType===3){const value=replace(text.nodeValue);if(value!==text.nodeValue)text.nodeValue=value}
   for(const attr of ['aria-label','placeholder','title'])if(node.hasAttribute(attr)){const original=node.getAttribute(attr);const translated=replace(original);if(original!==translated)node.setAttribute(attr,translated)}
  }
 }
}

const dynamicLabels=Object.freeze({
 "År": "Year",
 "Värdstad": "Host city",
 "Idrottare": "Athletes",
 "Guld": "Gold",
 "Brons": "Bronze",
 "Totalt": "Total",
 "OS": "Games",
 "OS-år": "Olympic year",
 "Medalj": "Medal",
 "Medaljer": "Medals",
 "Medaljligor": "Medal tables",
 "Statistik": "Statistics",
 "Topplistor": "Rankings",
 "Mest framgångsrika olympier": "Most successful Olympians",
 "Inga träffar.": "No matches.",
 "Ingen sport matchar sökningen.": "No sport matches the search.",
 "Välj ditt favoritland ovan för att se landets OS-historia.": "Choose your favourite country above to explore its Olympic history.",
 "Medaljhistoria per OS": "Medal history by Games",
 "Medaljhistorik per OS": "Medal history by Games",
 "Tävlingsdeltaganden": "Competition appearances",
 "olympiska spel": "Olympic Games",
 "tävlingsposter": "competition records",
 "Medaljliga": "Medal table",
 "🏆 Medaljliga": "🏆 Medal table",
 "▥ Historisk statistik": "▥ Historical statistics",
 "★ Mest framgångsrika": "★ Most successful",
 "Om spelen": "About the Games",
 "Historik": "History",
 "Fakta": "Facts",
 "Olympisk historia": "Olympic history",
 "Stäng fakta ×": "Close facts ×",
 "Sortera efter": "Sort by",
 "Senaste OS först": "Latest Games first",
 "Gren – guld, silver, brons": "Event – gold, silver, bronze",
 "Guld, silver, brons": "Gold, silver, bronze",
 "Sport A–Ö": "Sport A–Z",
 "Alla OS-år": "All Olympic years",
 "Deltog": "Participated",
 "Fullföljde": "Finished",
 "Bröt": "Did not finish",
 "Startade inte": "Did not start",
 "Diskvalificerad": "Disqualified",
 "Varvad": "Lapped",
 "Ej kvalificerad": "Not qualified",
 "Startade inte i finalen": "Did not start the final",
 "Placering": "Place",
 "Resultat": "Result",
 "Tid": "Time",
 "Poäng": "Points",
 "Lag": "Team",
 "Herr": "Men",
 "Dam": "Women",
 "Herrar": "Men",
 "Damer": "Women",
 "Kval": "Qualification",
 "Final": "Final",
 "Bildkällor": "Image sources",
 "Källor": "Sources",
 "Olympiska profiler": "Olympic profiles",
 "Tävlingsresultat": "Competition results",
 "← Tillbaka": "← Back",
 "Inga medaljörer hittades i deltagardatabasen för detta urval.": "No medallists found in participation records for this selection.",
 "Lagkamrater och medaljörer i samma gren och valör visas tillsammans.": "Team-mates and medallists in the same event and medal category are shown together.",
 "Tryck på nationen eller en medaljsiffra för att se medaljörerna. Hela sporten, alla grenar. Historiska uppgifter kan vara ofullständiga.": "Select the nation or a medal count to see the medallists. Entire sport, all events. Historical records may be incomplete.",
 "Välj sport för att se medaljresultaten vid detta OS.": "Choose a sport to see medal results at these Games.",
 "Kvalificering": "Qualification",
 "Nationer": "Nations",
 "Sporter": "Sports",
 "Grenar": "Events",
 "gren": "event",
 "grenar": "events",
 "Namn": "Name",
 "Kön": "Sex",
 "Född": "Born",
 "Död": "Died",
 "Längd": "Height",
 "Vikt": "Weight",
 "Kopiera länk": "Copy link",
 "Världskarta": "World map",
 "Uppgifter saknas": "Data unavailable",
 "Saknas": "Unavailable"
})
const dynamicSelectors=['#heading','#count','#rankNote','#sportPeriod','#sportResultsTitle','#charttitle','#summary .metric span','#results thead th','#detailBody thead th','#result-page thead th','#detailBody .profileMetric span','#detailBody .profileFacts span','#detailBody h3','#detailBody h4','#detailBody .gameFacts span','#detailBody .gameActions button','#detailBody .awardControls label','#detailBody .awardControls option','#detailBody .awardResultsTitle','#detailBody .note','#detailBody .historyOpen','#detailBody .historyClose','#detailBody .gamePanel summary strong','#detailBody .edition-nav button','#results .gamePanel summary strong','#sportTools label','#sportResultMode button','#result-page label']
const textLabel=raw=>{
 const key=raw.trim()
 const translated=dynamicLabels[key]??labels[key]
 if(translated!==undefined)return raw.replace(key,translated)
 // These known count labels are presentation only, never archive record keys.
 let m=key.match(/^([\d\s.,]+) (unika idrottare|unika medaljörer|poster|sporter|medaljörer · visar|grenar med medaljer)$/u)
 if(m)return raw.replace(key,m[1]+' '+({'unika idrottare':'unique athletes','unika medaljörer':'unique medallists','poster':'records','sporter':'sports','medaljörer · visar':'medallists · showing','grenar med medaljer':'medal events'})[m[2]])
 return raw
}
function localizeDynamic(doc){
 // Original long sport-history narratives have not been independently translated yet.
 for(const body of doc.querySelectorAll('.sportHistory .historyContent'))if(body.closest('.sportHistory')?.dataset.historyTranslated!=='1'&&!body.querySelector(':scope > [data-locale-source-note]')){const note=doc.createElement('p');note.dataset.localeSourceNote='sv';note.className='note';note.textContent='Historical narrative below is currently available in Swedish.';body.prepend(note)}
 // Only explicit control/heading nodes. No athlete names, rows, links, event keys or original article paragraphs.
 for(const selector of dynamicSelectors)for(const el of doc.querySelectorAll(selector)){
  for(const node of [el,...el.querySelectorAll('button,span,strong')]){
   if(node.closest('.medal-heading-original,[data-portrait-name],.bioArticle,.athleteHero'))continue
   for(const child of node.childNodes)if(child.nodeType===3){const value=textLabel(child.nodeValue);if(value!==child.nodeValue)child.nodeValue=value}
   for(const attr of ['aria-label','title'])if(node.hasAttribute(attr)){const original=node.getAttribute(attr);const translated=textLabel(original);if(original!==translated)node.setAttribute(attr,translated)}
  }
 }
}
export function observeArchivePresentation(doc=globalThis.document){
 if(getLocale()!=='en'||!doc?.body)return null
 let scheduled=false
 const flush=()=>{scheduled=false;localizeArchiveControls(doc);localizeDynamic(doc)}
 const schedule=()=>{if(!scheduled){scheduled=true;queueMicrotask(flush)}}
 // Only EN uses this observer, and it performs idempotent text/attribute changes.
 const observer=new MutationObserver(records=>{if(records.some(r=>r.target.nodeType===1&&r.target.closest?.('main,#details,#result-page')||r.target.parentElement?.closest?.('main,#details,#result-page')))schedule()})
 observer.observe(doc.body,{childList:true,subtree:true,characterData:true})
 schedule()
 return observer
}
