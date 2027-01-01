import {t,getLocale} from './i18n.mjs';
import {exactSportEventAliases} from './sport-event-aliases.mjs';
import {isHistoricalSport} from './sport-cards.mjs';
import {mountSportMotion,sportMotionPresentation} from './sport-motion.mjs';

// The certified archive stays unchanged. The original renderer remains an explicit fallback.
export const premiumSportEnabled=sport=>typeof sport==='string'&&sport.trim().length>0;
const tabs=['overview','results','medals','athletes','history'];
const tabLabel=key=>({overview:t('Översikt','Overview'),results:t('Resultat','Results'),medals:t('Medaljliga','Medal table'),athletes:t('Olympier','Olympians'),history:t('Historik','History')})[key];
const MEDALS=[['g','Gold',()=>t('Guld','Gold')],['s','Silver',()=>t('Silver','Silver')],['b','Bronze',()=>t('Brons','Bronze')],['total','',()=>t('Totalt','Total')]];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=e=>e.year+'|'+e.season;
const cmp=(a,b)=>b.g-a.g||b.s-a.s||b.b-a.b;
const empty=message=>'<p class="sp-empty">'+esc(message)+'</p>';
// The 1936–2014 and 2018+ datasets use two spellings for the same individual
// alpine events. Only the view filter key is normalized; raw records stay immutable.
export const canonicalSportEvent=raw=>exactSportEventAliases[raw]||String(raw??'').replace(/^Alpine Skiing (Men|Women)'s (Combined|Downhill|Giant Slalom|Slalom|Super G)$/,'Alpine Skiing $2, $1');
export const sameSportEvent=(a,b)=>canonicalSportEvent(a)===canonicalSportEvent(b);
// Editorial grouping only. Different archive spellings of the same event
// (Men's Team / Team, Men) should appear once, but the result keys, athlete
// IDs, rankings, medals, filters and link targets must remain untouched.
export function editorialSportEventKey(sport,event){
 const canonical=canonicalSportEvent(event),prefix=sport+' ';
 if(!canonical.startsWith(prefix))return canonical;
 const label=canonical.slice(prefix.length);
 if(/, (Men|Women|Mixed)$/.test(label))return canonical;
 const m=label.match(/^(Men's|Women's|Mixed) (.+)$/);
 if(!m)return canonical;
 const gender={"Men's":'Men',"Women's":'Women',Mixed:'Mixed'}[m[1]];
 return prefix+m[2]+', '+gender;
}
export function editorialMedalDisciplineGroups(sport,records){
 const groups=new Map();
 for(const r of records){
  if(!['Gold','Silver','Bronze'].includes(r.medal)||!r.event)continue;
  const event=editorialSportEventKey(sport,r.event);
  if(!groups.has(event))groups.set(event,{event,rawEvent:r.event});
  else if(r.event===event)groups.get(event).rawEvent=r.event;
 }
 return [...groups.values()];
}

export const scopedSportRows=(rows,{year='',season='',country='',event=''},matches)=>
 rows.filter(r=>(!year||r.year===year)&&(!season||r.season===season)&&(!country||matches(r,country))&&(!event||sameSportEvent(r.event,event)));
export const sortSportEvents=(events,label,locale)=>[...new Set(events.filter(Boolean))].sort((a,b)=>label(a).localeCompare(label(b),locale)||a.localeCompare(b));
export function orderSportMedals(rows,sort='g',direction='descending'){
 const mult=direction==='ascending'?-1:1;
 return [...rows].sort((a,b)=>mult*((Number(b[sort])||0)-(Number(a[sort])||0)||cmp(a,b))||String(a.noc||a.name).localeCompare(String(b.noc||b.name)));
}
export function rankSportPeople(rows,identity,summarize){
 const groups=new Map();
 for(const r of rows){if(!r.name)continue;const id=identity(r);if(!id)continue;let p=groups.get(id);if(!p){p={id,name:r.name,records:[]};groups.set(id,p)}p.records.push(r)}
 return [...groups.values()].map(p=>({...summarize(p,p.records),records:p.records}));
}
// Original editorial text; facts checked against IOC Alpine Skiing history and programme,
// https://www.olympedia.org/sports/ALP and FIS Olympic results/reports (1988–2026).
// IOC: https://stillmed.olympics.com/media/Documents/Olympic-Games/Factsheets/The-programme-of-the-Olympic-Winter-Games.pdf
// FIS: https://www.fis-ski.com/alpine-skiing/news/2025-26/swiss-delight-as-von-allmen-and-nef-win-team-combined-olympic-title
// FIS: https://www.fis-ski.com/alpine-skiing/news/2021-22/beijing-2022-johannes-strolz-wins-alpine-combined-and-creates-olympic-history
// Reviewed Olympic honorary prizes, not competitive climbing events.
// The requested original Wikipedia article is linked only on this history tab.
export const alpinismHistory=Object.freeze({
 reference:"https://en.wikipedia.org/wiki/Alpinism_at_the_Olympic_Games",
 milestones:[
  ["1924","Deltagarna i 1922 års Everestexpedition hedrades med olympiskt guld vid avslutningen i Chamonix.","Members of the 1922 Everest expedition were honoured with Olympic gold at the closing ceremony in Chamonix."],
  ["1928","Inget alpinismpris delades ut.","No alpinism prize was awarded."],
  ["1932","Franz och Toni Schmid fick guld för den första bestigningen av Matterhorns nordvägg 1931. Toni tilldelades sitt pris postumt.","Franz and Toni Schmid received gold for the first ascent of the Matterhorn's north face in 1931. Toni's award was posthumous."],
  ["1936","Günter och Hettie Dyhrenfurth från Schweiz fick det sista alpinismguldet för sina Himalayaexpeditioner. Hettie hade nått 7 442 meter 1934.","Günter and Hettie Dyhrenfurth of Switzerland received the last alpinism gold for their Himalayan expeditions. Hettie had reached 7,442 metres in 1934."],
  ["1946","IOK tog bort alpinismpriset från OS-programmet.","The IOC removed the alpinism prize from the Olympic programme."]
 ],
 sources:["https://www.olympedia.org/results/900027","https://www.olympedia.org/editions/10/sports/APN","https://www.olympedia.org/results/900056","https://www.olympedia.org/results/900062","https://www.olympedia.org/editions/11/sports/APN"]
});
// Basque pelota's only official medal event and the later non-medal
// demonstrations are distinct. Do not count demonstration years in archive totals.
export const pelotaHistory=Object.freeze({
 paragraphs:[
  ["Baskisk pelota har sina rötter i äldre europeiska bollspel och har utvecklats till en stark idrottstradition i Baskien på båda sidor om gränsen mellan Spanien och Frankrike. Pelota är ett samlingsnamn för flera olika spel. Bollen slås vanligen mot en vägg på en bana, en frontón, med handen, racket eller annat redskap. I den spektakulära varianten cesta punta används en lång, böjd flätad korg för att fånga och kasta iväg bollen.","Basque pelota has its roots in older European ball games and developed into a distinctive sporting tradition in the Basque Country on both sides of the border between Spain and France. Pelota encompasses several different games, usually played against a wall on a court known as a frontón, using the hand, a racket or another implement. In the spectacular cesta punta discipline, players use a long, curved wicker basket to catch and propel the ball."],
  ["Sportens enda officiella olympiska medaljgren hölls i samband med Paris 1900, i Neuilly-sur-Seine. Ett spanskt par, Francisco Villota och José de Amézola, skulle möta ett franskt par i spel med cesta. Fransmännen drog sig dock ur innan matchen, och spanjorerna fick förstapriset utan att en boll spelades. I den olympiska medaljhistoriken räknas det som Spaniens enda guld i baskisk pelota.","The sport's sole official Olympic medal event was scheduled at Neuilly-sur-Seine during Paris 1900. Spain's Francisco Villota and José de Amézola were due to face a French pair in a cesta event. The French team withdrew before the match, so the Spaniards received first prize without a point being played. The Olympic medal record counts it as Spain's only gold in Basque pelota."],
  ["Pelota återkom som uppvisningssport vid OS i Paris 1924, Mexico City 1968 och Barcelona 1992. De tre upplagorna innehöll verkligt spel i flera varianter, men resultaten räknas inte som officiella olympiska medaljer. I Barcelona deltog även kvinnor, i dubbel i frontenis. Det internationella förbundet FIPV bildades 1929 i Buenos Aires, och sporten har fortsatt en internationell tävlingsverksamhet utanför OS.","Pelota returned as a demonstration sport at Paris 1924, Mexico City 1968 and Barcelona 1992. Actual matches took place in several disciplines at those Games, but the results do not count as official Olympic medals. Barcelona also featured women competing in frontenis doubles. The international federation, FIPV, was founded in Buenos Aires in 1929, and international competition has continued outside the Games."]
 ],
 milestones:[
  ["1900","Villota och Amézola fick guld efter det franska parets återbud. Matchen spelades aldrig.","Villota and Amézola received gold after the French pair withdrew. The match was never played."],
  ["1924","Pelota visades upp vid OS i Paris utan officiella medaljer.","Pelota was demonstrated at the Paris Games without official medals."],
  ["1929","Det internationella pelotaförbundet FIPV bildades i Buenos Aires.","The international pelota federation, FIPV, was founded in Buenos Aires."],
  ["1968","Pelota återkom som uppvisningssport i Mexico City.","Pelota returned as a demonstration sport in Mexico City."],
  ["1992","Barcelona arrangerade den tredje olympiska uppvisningen; kvinnor deltog i frontenis.","Barcelona hosted the third Olympic demonstration; women competed in frontenis."]
 ],
 sources:["https://en.wikipedia.org/wiki/Basque_pelota_at_the_Summer_Olympics","https://www.olympedia.org/sports/PEL","https://www.olympedia.org/results/28505","https://www.olympedia.org/editions/8/sports/PEL","https://www.olympedia.org/editions/17/sports/PEL","https://www.olympedia.org/editions/23/sports/PEL","https://www.olympedia.org/organizations/45","https://www.fipv.net/torneos"]
});
export const alpineHistory=Object.freeze({
 paragraphs:[
 ['Alpin skidåkning växte fram i Alperna under det tidiga 1900-talet, när skidåkning utför utvecklades från färdsätt till tävlingssport. Den brittiske pionjären Arnold Lunn bidrog till att forma slalomen och driva frågan om en plats på det olympiska programmet. De första alpina världsmästerskapen hölls i Mürren 1931. Fem år senare gjorde sporten OS-debut i Garmisch-Partenkirchen, där både kvinnor och män tävlade i kombination av störtlopp och slalom.','Alpine skiing emerged in the Alps in the early twentieth century as downhill skiing developed from a means of travel into a competitive sport. British pioneer Arnold Lunn helped shape slalom racing and campaigned for Olympic inclusion. The first Alpine World Championships were held in Mürren in 1931. Five years later the sport made its Olympic debut at Garmisch-Partenkirchen, where men and women competed in a combination of downhill and slalom.'],
 ['Från de tidiga spelen har programmet utvecklats till två huvudsakliga typer av grenar: fart och teknik. Störtloppet är den snabbaste grenen, där linjeval och mod är avgörande. Super-G kombinerar hög fart med fler riktningsförändringar, medan storslalom och slalom kräver precision genom täta portar. I de tekniska grenarna avgör den sammanlagda tiden från två åk. Kombinationen har under olika perioder förenat fart och teknik i samma tävling.','The programme has developed into two broad families of events: speed and technical races. Downhill is the fastest, demanding precise line choice and courage. Super-G combines high speed with more changes of direction, while giant slalom and slalom demand accuracy through closely spaced gates. The technical events are decided on the aggregate time of two runs. Across different eras, the combined has brought speed and technique together in a single competition.'],
 ['Sportens historia har präglats av stora generationsskiften och bredden i Europa och Nordamerika. Toni Sailer och Jean-Claude Killy vann vardera alla tre alpina herrgrenar som erbjöds vid deras respektive spel 1956 och 1968. Norge fick senare en framgångsrik generation med Kjetil André Aamodt och Lasse Kjus. Aamodt vann åtta OS-medaljer, fyra guld. På damsidan skrev Kroatiens Janica Kostelić historia med fyra medaljer i Salt Lake City 2002, därav tre guld.','The sport has seen successive generations of outstanding champions and a growing breadth of competition across Europe and North America. Toni Sailer and Jean-Claude Killy each swept all three men’s Alpine events at their respective Games in 1956 and 1968. Norway subsequently produced a remarkable generation led by Kjetil André Aamodt and Lasse Kjus; Aamodt won eight Olympic medals, including four golds. Croatia’s Janica Kostelić made history at Salt Lake City 2002 with four medals, three of them gold.'],
 ['Under senare år har tävlingsformatet fortsatt att förändras. Parallellslalom för mixlag infördes 2018. I Milano Cortina 2026 ersattes den individuella kombinationen och mixlagtävlingen av två lagkombinationer, en för damer och en för herrar. Två åkare från samma nation kör varsin disciplin, störtlopp respektive slalom, och deras tider läggs samman. Det alpina programmet omfattade därmed tio medaljgrenar vid spelen 2026.','The competition format has continued to evolve. The mixed team parallel event was introduced in 2018. At Milano Cortina 2026 the individual combined and mixed team event were replaced by two team combined events, one for women and one for men. Two skiers from the same nation race one discipline each, downhill and slalom, and their times are added together. The 2026 Alpine programme therefore comprised ten medal events.']
 ],
 milestones:[
 ['1931','De första alpina världsmästerskapen arrangerades i Mürren i Schweiz.','The first Alpine World Championships took place in Mürren, Switzerland.'],
 ['1936','Alpin skidåkning debuterade i Garmisch-Partenkirchen. Franz Pfnür och Christl Cranz vann kombinationen.','Alpine skiing debuted at Garmisch-Partenkirchen. Franz Pfnür and Christl Cranz won the combined events.'],
 ['1948','Störtlopp och slalom fick egna medaljtävlingar i Sankt Moritz; kombinationen fanns också kvar.','Downhill and slalom became separate medal events at St Moritz; the combined remained on the programme.'],
 ['1952','Storslalom infördes i Oslo. Kombinationen försvann tillfälligt från programmet.','Giant slalom was introduced in Oslo. The combined temporarily left the programme.'],
 ['1956','Toni Sailer vann störtlopp, storslalom och slalom i Cortina d’Ampezzo.','Toni Sailer won downhill, giant slalom and slalom at Cortina d’Ampezzo.'],
 ['1968','Jean-Claude Killy upprepade trippeln vid hemma-OS i Grenoble.','Jean-Claude Killy repeated the triple at his home Games in Grenoble.'],
 ['1988','Super-G debuterade och kombinationen återkom i Calgary, för både kvinnor och män.','Super-G debuted and the combined returned at Calgary, for both women and men.'],
 ['1992','Kjetil André Aamodt vann super-G i Albertville, inledningen på en karriär med åtta OS-medaljer.','Kjetil André Aamodt won super-G at Albertville, beginning an eight-medal Olympic career.'],
 ['1994','Pernilla Wiberg vann damernas kombination i Lillehammer; Lasse Kjus vann herrarnas.','Pernilla Wiberg won the women’s combined at Lillehammer; Lasse Kjus won the men’s.'],
 ['2002','Janica Kostelić tog tre guld och ett silver i Salt Lake City.','Janica Kostelić took three golds and a silver at Salt Lake City.'],
 ['2014','Dominique Gisin och Tina Maze delade guldet i damernas störtlopp i Sotji.','Dominique Gisin and Tina Maze shared downhill gold at Sochi.'],
 ['2018','Mixlag i parallellslalom debuterade i Pyeongchang med schweiziskt guld.','The mixed parallel team event debuted at PyeongChang with Swiss gold.'],
 ['2022','Johannes Strolz vann kombinationen i Peking, 34 år efter fadern Huberts seger i Calgary.','Johannes Strolz won the combined at Beijing, 34 years after his father Hubert’s victory at Calgary.'],
 ['2026','Lagkombinationen debuterade i Milano Cortina: schweiziskt herrguld och österrikiskt damguld.','Team combined debuted at Milano Cortina: Switzerland won men’s gold and Austria women’s gold.']
 ]
});

// A late thumbnail error can arrive after Back has disposed the sport panel.
export function sportFilmFallback(img,sport,isCurrent,photo){
 if(!isCurrent()||!img.isConnected)return;
 if(img.dataset.fallback){img.remove();return}
 img.dataset.fallback='1';const fallback=photo(sport);if(fallback)img.src=fallback;else img.remove();
}
export function createSportPremium(host,api){
 let state=null,activeSport='',revision=0,mediaPromise=null,labelPromise=null,labels=null,stopMotion=()=>{};
 host.className='sport-premium-pilot';host.hidden=true;
 const select=(id,label,options,value)=>'<label for="'+id+'">'+esc(label)+'<select id="'+id+'">'+options.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
 const scope=()=>{const [year='',season='']=state.edition==='all'?[]:state.edition.split('|');return {year,season,country:state.country,event:state.event,sport:state.sport}};
 const displayEvent=(event,title)=>{if(title||getLocale()==='en'||state.sport==='Alpine Skiing')return api.event(state.sport,event,title);const raw=state.rawAliases?.get(event);const v=labels?.[state.sport]?.[event]||labels?.[state.sport]?.[raw];return (Array.isArray(v)?v[1][state.edition]||v[0]:v)||api.event(state.sport,event);};
 const scopeText=()=>{const s=scope();return [s.year?api.editionLabel({year:s.year,season:s.season}):t('Alla OS','All Games'),s.country?api.country(s.country):'',s.event?displayEvent(s.event):''].filter(Boolean).join(' · ')};
 const title=(name,action='')=>'<div class="sp-section-heading"><h2>'+esc(name)+'</h2>'+action+'</div>';
 const more=(target,label)=>'<button type="button" class="sp-text-button" data-sp-target="'+target+'">'+esc(label)+' <span aria-hidden="true">›</span></button>';
 const medalHeaders=(sort,direction)=>MEDALS.map(([k,,label])=>'<th scope="col"'+(sort===k?' aria-sort="'+direction+'"':'')+'><button type="button" data-sort="'+k+'" title="'+esc(t('Sortera efter ','Sort by ')+label())+'" aria-label="'+esc(t('Sortera efter ','Sort by ')+label())+'">'+esc(label())+'</button></th>').join('');
 const getRows=()=>scopedSportRows(state.data.rows,scope(),api.matches);
 function awards(){const s=scope();return api.aggregate(state.data.awards.filter(a=>!s.event||sameSportEvent(a.event,s.event)),{...s,byNation:true})}
 function toggleSort(kind,k){
  const cur=state[kind];state[kind]={key:k,direction:cur.key===k&&cur.direction==='descending'?'ascending':'descending'};renderPanel();host.querySelector((kind==='peopleSort'?'.sp-athletes-table':'.sp-medals-table')+' button[data-sort='+k+']')?.focus({preventScroll:true});
 }
 function rankTable(rows,{people=false,preview=false}={}){
  const ord=people?state.peopleSort:state.medalSort,sorted=orderSportMedals(rows,ord.key,ord.direction);
  const limited=preview?sorted.slice(0,3):people?sorted.slice(0,state.peopleLimit):sorted;
  if(!limited.length)return empty(people?t('Inga olympier matchar urvalet.','No Olympians match the selection.'):t('Inga medaljer i urvalet.','No medals in the selection.'));
  let previous=null,rank=0;
  const body=limited.map((r,i)=>{
   const sig=ord.key+'|'+r[ord.key]+'|'+r.g+'|'+r.s+'|'+r.b;
   if(sig!==previous)rank=i+1;previous=sig;
   const cell=people?'<button class="sp-person" type="button" data-sp-person="'+esc(r.id)+'"><span class="portrait-star-thumb sp-portrait" data-portrait-id="'+esc(r.id)+'" data-portrait-name="'+esc(r.name)+'" aria-hidden="true"></span><span class="sp-person-copy"><strong>'+esc(r.name)+'</strong><span class="sp-person-meta">'+r.nocs.map(n=>api.flag(n,false,scope().year)).join('')+esc(r.nocs.map(n=>api.country(n,scope().year)).join(' · '))+' · '+r.games+' '+t('OS','Games')+'</span></span></button>':'<button type="button" class="sp-medal-drill sp-nation" data-sp-country="'+esc(r.noc)+'" data-sp-medal="">'+api.flag(r.noc,false,scope().year)+'<strong>'+esc(api.country(r.noc,scope().year))+'</strong></button>';
   return '<tr><td class="sp-rank">'+rank+'</td><td class="sp-name-cell">'+cell+'</td>'+MEDALS.map(([k,m,label])=>'<td class="sp-value'+(k==='total'?' sp-total':'')+'">'+(!people&&r[k]>0?'<button type="button" class="sp-medal-drill" data-sp-country="'+esc(r.noc)+'" data-sp-medal="'+m+'" aria-label="'+esc(api.country(r.noc)+' '+r[k]+' '+label())+'">'+r[k]+'</button>':r[k])+'</td>').join('')+'</tr>';
  }).join('');
  return '<div class="sp-table-wrap"><table class="sp-table '+(people?'sp-athletes-table':'sp-medals-table')+'"><colgroup><col class="sp-rank-col"><col class="sp-name-col"><col class="sp-medal-col"><col class="sp-medal-col"><col class="sp-medal-col"><col class="sp-medal-col"></colgroup><thead><tr><th scope="col">#</th><th scope="col">'+(people?t('Idrottare','Athlete'):t('Land','Country'))+'</th>'+medalHeaders(ord.key,ord.direction)+'</tr></thead><tbody>'+body+'</tbody></table></div>'+(people&&!preview&&sorted.length>limited.length?'<button type="button" class="sp-text-button sp-more" data-sp-more>'+t('Visa fler','Show more')+' ›</button>':'');
 }
 function peopleRows(){
  const p=rankSportPeople(getRows(),api.identity,api.summarize);
  return state.peopleKind==='all'?p:p.filter(x=>x.total>0);
 }
 function shell(){
  stopMotion();
  const d=state.data,first=state.options.at(-1),seasons=new Set(state.options.map(e=>e.season));
  const season=seasons.size>1?t('SOMMAR- OCH VINTER-OS','SUMMER AND WINTER OLYMPICS'):seasons.has('Winter')?t('VINTER-OS','WINTER OLYMPICS'):t('SOMMAR-OS','SUMMER OLYMPICS');
  const motion=sportMotionPresentation(state.sport),img=motion?.poster||api.photo(state.sport);
  const heroClass=motion?'sp-hero sp-hero-motion':'sp-hero',heroStyle=motion?' style="--sp-film-ratio:'+esc(motion.ratio)+'"':'';
  const imageWidth=motion?.width||768,imageHeight=motion?.height||480;
  host.innerHTML='<div class="sp-breadcrumb"><button type="button" data-sp-back>'+t('Sporter','Sports')+'</button><span aria-hidden="true">/</span><span>'+esc(api.sport(state.sport))+'</span></div><header class="'+heroClass+'"'+heroStyle+'>'+(img?'<img src="'+esc(img)+'" alt="" width="'+imageWidth+'" height="'+imageHeight+'" fetchpriority="high">':'')+'<div class="sp-hero-copy"><span class="sp-kicker">'+season+'</span><h1>'+esc(api.sport(state.sport))+'</h1><p>'+t('Sedan ','Since ')+esc(first.year)+' · '+state.options.length+' '+t('OS','Games')+'</p></div>'+(img?'<span class="sp-hero-credit" title="'+esc(isHistoricalSport(state.sport)?t('AI-genererad tidstypisk illustration, inte ett autentiskt historiskt fotografi.','AI-generated period illustration, not an authentic historical photograph.'):t('AI-genererad illustration av sporten.','AI-generated illustration of the sport.'))+'">'+esc(isHistoricalSport(state.sport)?t('Historisk AI-bild','Historical AI image'):t('AI-illustration','AI illustration'))+'</span>':'')+'</header><nav class="sp-tabs" role="tablist" aria-label="'+t('Sportens innehåll','Sport sections')+'">'+tabs.map(k=>'<button type="button" role="tab" id="sp-tab-'+k+'" aria-controls="sp-panel" data-sp-tab="'+k+'" aria-selected="false" tabindex="-1">'+esc(tabLabel(k))+'</button>').join('')+'</nav><div class="sp-filters" id="sp-filters"></div><section id="sp-panel" class="sp-panel" role="tabpanel" aria-labelledby="sp-tab-overview" tabindex="-1"></section>';
  stopMotion=mountSportMotion(host.querySelector('.sp-hero'),state.sport);
  host.querySelector('[data-sp-back]').onclick=()=>api.back();
  const nav=host.querySelector('.sp-tabs');
  nav.addEventListener('keydown',e=>{const b=e.target.closest('[data-sp-tab]');if(!b)return;const i=tabs.indexOf(b.dataset.spTab);let n=e.key==='Home'?0:e.key==='End'?tabs.length-1:e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:-1;if(n<0)return;e.preventDefault();host.querySelector('#sp-tab-'+tabs[n]).focus();setTab(tabs[n]);});
  for(const b of nav.querySelectorAll('button'))b.onclick=()=>setTab(b.dataset.spTab);
  buildFilters();renderPanel();
 }
 function buildFilters(){
  const s=scope(),base=state.data.rows.filter(r=>(!s.year||r.year===s.year)&&(!s.season||r.season===s.season));
  state.rawAliases=new Map();for(const r of base){const canonical=canonicalSportEvent(r.event);if(canonical!==r.event)state.rawAliases.set(canonical,r.event)}
  const events=sortSportEvents(base.map(r=>canonicalSportEvent(r.event)),e=>displayEvent(e),getLocale());
  if(!events.includes(state.event))state.event='';
  const scoped=state.event?base.filter(r=>sameSportEvent(r.event,state.event)):base;
  const nocs=[...new Set(scoped.map(r=>api.group(r.noc)).filter(Boolean))].sort((a,b)=>api.country(a,s.year).localeCompare(api.country(b,s.year),getLocale()));
  if(!nocs.includes(state.country))state.country='';
  const editions=[['all',t('Alla OS','All Games')]].concat(state.options.map(e=>[key(e),state.options.filter(x=>x.year===e.year).length>1?api.editionLabel(e):e.year]));
  const filters=host.querySelector('#sp-filters');
  filters.innerHTML=select('sp-year',t('OS-år','Games'),editions,state.edition)+select('sp-country',t('Land','Country'),[['',t('Alla nationer','All nations')],...nocs.map(n=>[n,api.country(n,s.year)])],state.country)+select('sp-event',t('Gren','Event'),[['',t('Alla grenar','All events')],...events.map(e=>[e,displayEvent(e)])],state.event);
  filters.querySelector('#sp-year').onchange=e=>{state.edition=e.target.value;state.event='';state.peopleLimit=60;buildFilters();renderPanel()};
  filters.querySelector('#sp-country').onchange=e=>{state.country=e.target.value;state.peopleLimit=60;sync();renderPanel()};
  filters.querySelector('#sp-event').onchange=e=>{state.event=e.target.value;state.peopleLimit=60;buildFilters();renderPanel()};
  sync();
 }
 function sync(){api.scope(scope(),state.tab)}
 function setTab(tab){
  if(!tabs.includes(tab)||state.tab===tab)return;
  state.tab=tab;state.peopleLimit=60;
  buildFilters();renderPanel();
 }
 function bindPanel(panel){
  for(const b of panel.querySelectorAll('[data-sp-target]'))b.onclick=()=>setTab(b.dataset.spTarget);
  for(const b of panel.querySelectorAll('[data-sp-person]'))b.onclick=()=>api.openPerson(b.dataset.spPerson);
  for(const b of panel.querySelectorAll('[data-sp-country]'))b.onclick=()=>api.openMedalists(getRows(),b.dataset.spCountry,b.dataset.spMedal,scope());
  for(const b of panel.querySelectorAll('th button[data-sort]'))b.onclick=()=>toggleSort(b.closest('table').classList.contains('sp-athletes-table')?'peopleSort':'medalSort',b.dataset.sort);
  panel.querySelector('[data-sp-more]')?.addEventListener('click',()=>{state.peopleLimit+=60;renderPanel()});
  if(panel.querySelector('[data-portrait-id]'))api.portraits(panel);
 }
 // A compact alphabetical list, collapsed by default; build a full table only when
 // its event is opened, and keep at most one expanded to avoid excessive scrolling.
 function eventAccordion(panel,events,label,render,selected=''){
  const ordered=sortSportEvents(events,label,getLocale());
  if(!ordered.length){panel.innerHTML=empty(t('Inga grenar i urvalet.','No events in the selection.'));return}
  panel.innerHTML='<div class="sp-event-list">'+ordered.map((e,i)=>'<details class="sp-event-item" data-sp-event-key="'+esc(e)+'"><summary><span>'+esc(label(e))+'</span><span class="sp-event-chevron" aria-hidden="true"></span></summary><div class="sp-event-body" id="sp-event-body-'+i+'"></div></details>').join('')+'</div>';
  const items=[...panel.querySelectorAll('.sp-event-item')];
  function open(item){
   if(!item.open||!item.isConnected)return;
   for(const other of items)if(other!==item&&other.open)other.open=false;
   const body=item.querySelector('.sp-event-body');if(!body.dataset.loaded){render(body,item.dataset.spEventKey);body.dataset.loaded='1'}
  }
  for(const item of items){item.addEventListener('toggle',()=>open(item));if(selected&&sameSportEvent(item.dataset.spEventKey,selected)){item.open=true;open(item)}}
 }
 function medalResults(panel){
  const rows=getRows().filter(r=>['Gold','Silver','Bronze'].includes(r.medal));
  const groups=new Map();
  for(const r of rows){const event=canonicalSportEvent(r.event);let ev=groups.get(event);if(!ev){ev=new Map();groups.set(event,ev)}const k=r.year+'|'+r.season+'|'+r.medal+'|'+r.noc;let g=ev.get(k);if(!g){g={medal:r.medal,noc:r.noc,people:new Map(),year:r.year};ev.set(k,g)}g.people.set(api.identity(r),r.name)}
  const byMedal={Gold:0,Silver:1,Bronze:2};
  if(!groups.size){panel.innerHTML=empty(t('Inga medaljörer i urvalet.','No medallists in the selection.'));return}
  eventAccordion(panel,[...groups.keys()],event=>displayEvent(event),(body,event)=>{
   body.innerHTML='<article class="sp-result-medals">'+[...groups.get(event).values()].sort((a,b)=>Number(b.year)-Number(a.year)||byMedal[a.medal]-byMedal[b.medal]).map(g=>'<div class="sp-result-medallist">'+api.medal(g.medal)+'<span>'+api.flag(g.noc,false,g.year)+esc(api.country(g.noc,g.year))+'</span><div>'+[...g.people].map(([id,name])=>'<button type="button" class="sp-text-button" data-sp-person="'+esc(id)+'">'+esc(name)+'</button>').join('')+'</div></div>').join('')+'</article>';
   bindPanel(body);
  },scope().event);
 }
 async function results(panel,token){
  const s=scope(),available=s.year?api.hasResults(s.year,s.season,state.sport):state.options.some(e=>api.hasResults(e.year,e.season,state.sport));
  if(!available)state.resultKind='medals';
  panel.innerHTML=title(t('Tävlingsresultat','Competition results'))+'<div class="sp-subtabs" role="group" aria-label="'+t('Resultattyp','Result type')+'"><button type="button" data-sp-result-kind="all" aria-pressed="'+(state.resultKind==='all')+'"'+(available?'':' disabled')+'>'+t('Alla resultat','All results')+'</button><button type="button" data-sp-result-kind="medals" aria-pressed="'+(state.resultKind==='medals')+'">'+t('Medaljörer','Medallists')+'</button></div><div class="sp-result-content"></div>';
  for(const b of panel.querySelectorAll('[data-sp-result-kind]'))b.onclick=()=>{state.resultKind=b.dataset.spResultKind;renderPanel()};
  const out=panel.querySelector('.sp-result-content');
  if(state.resultKind==='medals'){medalResults(out);if(!available)out.prepend(Object.assign(document.createElement('p'),{className:'sp-empty',textContent:t('Fullständiga resultat saknas för det här urvalet.','Complete results are unavailable for this selection.')}));return}
  if(!s.year){
   const grouped=new Map();
   for(const r of getRows()){
    if(!api.hasResults(r.year,r.season,state.sport))continue;
    const event=canonicalSportEvent(r.event),edition=key(r);
    if(!grouped.has(event))grouped.set(event,new Set());
    grouped.get(event).add(edition);
   }
   if(!grouped.size){out.innerHTML=empty(t('Inga tävlingsresultat i urvalet.','No competition results in the selection.'));return}
   eventAccordion(out,[...grouped.keys()],event=>displayEvent(event),(body,event)=>{
    const editions=state.options.filter(e=>grouped.get(event).has(key(e)));
    const list=document.createElement('div');list.className='sp-result-editions';
    for(const edition of editions){const button=document.createElement('button');button.type='button';button.className='sp-text-button';button.textContent=api.editionLabel(edition);button.onclick=()=>{state.edition=key(edition);state.event=event;buildFilters();renderPanel()};list.append(button)}
    body.replaceChildren(list);
   },s.event);
   return;
  }
  out.innerHTML=empty(t('Hämtar tävlingsresultat…','Loading competition results…'));
  try{const [d]=await Promise.all([api.loadResults(s.year,s.season,state.sport),api.prepareNotes()]);if(token!==revision||!out.isConnected)return;
   const matched=d.events.filter(e=>!s.event||sameSportEvent(e.event,s.event));
   const labels=new Map(matched.map(e=>[e.event,api.event(state.sport,e.event,e.title)]));
   eventAccordion(out,[...labels.keys()],event=>labels.get(event),(body,event)=>{
    body.innerHTML=api.resultHTML(d,s.country,event);const articles=body.querySelectorAll('.fullResultEvent');
    if(articles.length===1){const heading=articles[0].querySelector('h3');if(heading?.textContent===labels.get(event))heading.remove()}
    api.bindResults(body);
   },s.event);
  }
  catch{if(token===revision&&out.isConnected)out.innerHTML=empty(t('Resultaten kunde inte läsas in. Försök igen.','Results could not be loaded. Please try again.'))}
 }
 // The overview is an editorial entry point, not a second statistics page.
 const editorialDiscipline=({event,rawEvent})=>{
  if(state.sport==='Table Tennis'){
   // Compact labels in this sport's overview, without repeating the sport.
   const short={'Singles, Men':t('Herrsingel',"Men's singles"),'Singles, Women':t('Damsingel',"Women's singles"),'Doubles, Men':t('Herrdubbel',"Men's doubles"),'Doubles, Women':t('Damdubbel',"Women's doubles"),'Doubles, Mixed':t('Mixeddubbel','Mixed doubles'),'Team, Men':t('Herrlag',"Men's team"),'Team, Women':t('Damlag',"Women's team")};
   return short[event.replace(/^Table Tennis /,'')]||displayEvent(rawEvent);
  }
  if(state.sport!=='Alpine Skiing'){
   if(getLocale()==='en'&&event.startsWith(state.sport+' ')){
    const label=event.slice(state.sport.length+1),m=label.match(/^(.+), (Men|Women|Mixed)$/);
    if(m)return ({Men:"Men's",Women:"Women's",Mixed:'Mixed'}[m[2]])+' '+m[1];
   }
   return displayEvent(rawEvent);
  }
  const label=String(event).replace(/^Alpine Skiing /,'').replace(/^(Men's|Women's) /,'').replace(/, (Men|Women)$/,'');
  const short={'Combined':t('Kombination','Combined'),'Combined, Team':t('Lagkombination','Team combined'),'Downhill':t('Störtlopp','Downhill'),'Giant Slalom':t('Storslalom','Giant slalom'),'Slalom':'Slalom','Super G':'Super-G','Team, Mixed':t('Mixat lag','Mixed team'),'ski cross':t('Skicross','Ski cross')};
  return short[label]||api.event(state.sport,rawEvent);
 };
 function overviewPeople(rows){
  const ranked=orderSportMedals(rows,'total','descending').slice(0,3);
  if(!ranked.length)return empty(t('Inga medaljörer i urvalet.','No medallists in the selection.'));
  return '<div class="sp-profile-list">'+ranked.map(r=>{
   const years=[...new Set(r.records.map(x=>x.year))].sort((a,b)=>Number(a)-Number(b));
   const medals=[[r.g,t('guld','gold')],[r.s,'silver'],[r.b,t('brons','bronze')]].filter(([n])=>n).map(([n,l])=>n+' '+l).join(', ');
   const disciplines=editorialMedalDisciplineGroups(state.sport,r.records).map(editorialDiscipline).sort((a,b)=>a.localeCompare(b,getLocale()));
   return '<button class="sp-editorial-person" type="button" data-sp-person="'+esc(r.id)+'"><span class="portrait-star-thumb sp-editorial-portrait" data-portrait-id="'+esc(r.id)+'" data-portrait-name="'+esc(r.name)+'" aria-hidden="true"></span><span class="sp-editorial-copy"><strong>'+esc(r.name)+'</strong><span class="sp-editorial-meta">'+esc(r.nocs.map(n=>api.country(n,scope().year)).join(' · ')+' · '+years.join(', '))+'</span><span class="sp-editorial-medals">'+esc(medals)+(disciplines.length?' · '+esc(disciplines.join(', ')):'')+'</span></span></button>';
  }).join('')+'</div>';
 }
 async function overviewHistoryFor(panel,token){
  await api.prepareHistoryLocale();
  if(token!==revision||!panel.isConnected)return;
  const template=document.createElement('template');template.innerHTML=api.historyHTML(state.sport,scope().year,scope().season);
  const items=[...template.content.querySelectorAll('.historyTimeline li')].slice(0,3);
  if(!items.length){panel.hidden=true;return}
  const ol=document.createElement('ol');ol.className='sp-editorial-timeline';ol.append(...items);panel.replaceChildren(ol);
 }
 function overviewHistory(){
  if(state.sport!=='Alpine Skiing')return '<div data-sp-history-preview></div>';
  // Exact reviewed milestones already used by the full Alpine Skiing history.
  const milestones=[
   ['1936',t('Alpin kombination debuterade i Garmisch-Partenkirchen.','Alpine combined debuted at Garmisch-Partenkirchen.')],
   ['1948',t('Störtlopp och slalom blev egna medaljgrenar.','Downhill and slalom became separate medal events.')],
   ['1952',t('Storslalom tillkom i Oslo.','Giant slalom was added in Oslo.')]
  ];
  return '<ol class="sp-editorial-timeline">'+milestones.map(([y,copy])=>'<li><strong>'+y+'</strong><span>'+esc(copy)+'</span></li>').join('')+'</ol>';
 }
 async function featured(panel,token){
  const sport=state.sport;
  if(!mediaPromise)mediaPromise=Promise.all([import('./media-page.mjs'),import('./media-editorial-i18n.mjs')]).then(([m,labels])=>({items:m.mediaEntries(),...labels})).catch(()=>null);
  const loaded=await mediaPromise;if(!loaded)return;const {items:media,mediaTitle,mediaDescription,mediaDuration,mediaEdition}=loaded;if(token!==revision||!panel.isConnected)return;
  const s=scope();const matches=media.filter(x=>x.sport===state.sport&&x.kind==='clip'&&/^[A-Za-z0-9_-]{11}$/.test(x.id));
  const list=[...matches].sort((a,b)=>Number(String(b.year)===s.year)-Number(String(a.year)===s.year)).slice(0,2);if(!list.length){panel.remove();return}
  const x=list[0], description=mediaDescription(x);
  panel.innerHTML=title(t('Utvalda filmer','Featured films'))+'<button type="button" class="sp-film sp-film-hero" data-sp-film="0"><span class="sp-film-image"><img src="https://i.ytimg.com/vi/'+x.id+'/hqdefault.jpg" alt="" loading="lazy"><span aria-hidden="true" class="sp-play-triangle"></span></span><span class="sp-film-copy"><span class="sp-film-kicker">'+t('FILM','FILM')+'</span><strong>'+esc(mediaTitle(x))+'</strong>'+(description?'<span class="sp-film-description">'+esc(description)+'</span>':'')+'<small>'+esc([mediaDuration(x.duration),mediaEdition(x.edition),x.source].filter(Boolean).join(' · '))+'</small></span></button>'+(list.length>1?'<button type="button" class="sp-text-button sp-film-related" data-sp-film="1">'+esc(mediaTitle(list[1]))+' <span aria-hidden="true">›</span></button>':'');
  for(const img of panel.querySelectorAll('.sp-film-image img')){img.addEventListener('error',()=>sportFilmFallback(img,sport,()=>token===revision,api.photo),{once:false});if(img.complete&&!img.naturalWidth)img.dispatchEvent(new Event('error'));}
  for(const b of panel.querySelectorAll('[data-sp-film]'))b.onclick=()=>api.play(list[Number(b.dataset.spFilm)]);
 }
 async function history(panel,token){
  const s=scope();panel.innerHTML=title(t('Olympisk historia','Olympic history'))+'<div class="sp-history"></div><div class="sp-history-stat"></div>';
  const content=panel.querySelector('.sp-history'),stats=panel.querySelector('.sp-history-stat');
  content.innerHTML=api.historyHTML(state.sport,s.year,s.season);const details=content.querySelector('details');if(details)details.open=true;
  const simplifyHistory=()=>{
   if(token!==revision||!content.isConnected||!state)return;
   if(state.sport==='Basque Pelota'){
    const editorial=content.querySelector('.historyContent');if(!editorial||editorial.dataset.pelotaEditorial)return;
    editorial.dataset.pelotaEditorial='1';
    const intro=editorial.querySelector(':scope > p');
    if(intro){const fragment=document.createDocumentFragment();for(const [sv,en] of pelotaHistory.paragraphs){const p=document.createElement('p');p.dataset.noTranslate='';p.textContent=t(sv,en);fragment.append(p)}intro.replaceWith(fragment);}
    const timeline=editorial.querySelector('.historyTimeline');if(timeline)timeline.innerHTML=pelotaHistory.milestones.map(([year,sv,en])=>'<li><strong>'+esc(year)+'</strong><span data-no-translate>'+esc(t(sv,en))+'</span></li>').join('');
    // The old blue 1900 callout repeated the same result in the new introduction and timeline.
    editorial.querySelector('.historyEdition')?.remove();
    const source=editorial.querySelector(':scope > small');if(source){source.dataset.noTranslate='';source.textContent=t('Källor: Olympedia, FIPV och Wikipedia. Uppvisningar ingår inte i medaljstatistiken.','Sources: Olympedia, FIPV and Wikipedia. Demonstrations are excluded from medal statistics.');}
    return;
   }
   if(state.sport==='Alpinism'){
    const editorial=content.querySelector('.historyContent');
    if(!editorial||editorial.dataset.alpinismEditorial)return;
    editorial.dataset.alpinismEditorial='1';
    const intro=editorial.querySelector(':scope > p');
    if(intro){
     const link=document.createElement('a');link.className='sp-history-reference';link.href=alpinismHistory.reference;link.target='_blank';link.rel='noopener noreferrer';link.dataset.noTranslate='';
     link.innerHTML='<span>'+esc(t('Läs mer: Alpinism vid OS','Read more: Alpinism at the Olympic Games'))+'</span><span class="sp-history-reference-source">'+esc(t('Wikipedia · engelska','Wikipedia'))+' <span aria-hidden="true">↗</span></span>';
     intro.after(link);
    }
    const timeline=editorial.querySelector('.historyTimeline');if(timeline)timeline.innerHTML=alpinismHistory.milestones.map(([year,sv,en])=>'<li><strong>'+esc(year)+'</strong><span data-no-translate>'+esc(t(sv,en))+'</span></li>').join('');
    return;
   }
   if(state.sport!=='Alpine Skiing')return;const editorial=content.querySelector('.historyContent');if(!editorial||editorial.dataset.alpineEditorial)return;editorial.dataset.alpineEditorial='1';
   const intro=editorial.querySelector(':scope > p');if(intro){const fragment=document.createDocumentFragment();for(const [sv,en] of alpineHistory.paragraphs){const p=document.createElement('p');p.textContent=t(sv,en);fragment.append(p)}intro.replaceWith(fragment)}
   const timeline=editorial.querySelector('.historyTimeline');if(timeline)timeline.innerHTML=alpineHistory.milestones.map(([year,sv,en])=>'<li><strong>'+esc(year)+'</strong><span>'+esc(t(sv,en))+'</span></li>').join('');
   const source=editorial.querySelector(':scope > small');if(source)source.textContent=t('Källor: IOK:s historiska OS-program, Olympedia och FIS.','Sources: IOC historical Olympic programmes, Olympedia and FIS.');
  };
  simplifyHistory();const observer=new MutationObserver(simplifyHistory);observer.observe(content,{childList:true});api.bindHistory(content);
  const per=api.aggregate(state.data.awards.filter(a=>!s.event||sameSportEvent(a.event,s.event)),{country:s.country,season:'',year:'',editions:state.options});
  const chronological=per.slice().reverse();let sum={g:0,s:0,b:0,total:0};
  const rows=chronological.map(r=>{sum={g:sum.g+r.g,s:sum.s+r.s,b:sum.b+r.b,total:sum.total+r.total};return state.historyKind==='cumulative'?{...r,...sum}:r});
  const max=Math.max(1,...rows.map(r=>r.total));
  stats.innerHTML=title(t('Medaljer genom tiderna','Medals through the Games'))+'<div class="sp-subtabs"><button type="button" data-sp-history="edition" aria-pressed="'+(state.historyKind==='edition')+'">'+t('Per OS','By Games')+'</button><button type="button" data-sp-history="cumulative" aria-pressed="'+(state.historyKind==='cumulative')+'">'+t('Ackumulerat','Cumulative')+'</button></div><div class="sp-history-chart">'+rows.map(r=>'<button type="button" class="sp-history-row" data-sp-edition="'+key(r)+'" title="'+esc(r.year+' · '+r.g+' '+t('guld','gold')+', '+r.s+' silver, '+r.b+' '+t('brons','bronze'))+'"><strong>'+r.year+'</strong><span class="sp-bar"><i class="sp-g" style="width:'+100*r.g/max+'%"></i><i class="sp-s" style="width:'+100*r.s/max+'%"></i><i class="sp-b" style="width:'+100*r.b/max+'%"></i></span><span>'+r.total+'</span></button>').join('')+'</div><p class="sp-source">'+t('Lagmedaljer räknas en gång per land och gren.','Team medals count once per country and event.')+'</p>';
  for(const b of stats.querySelectorAll('[data-sp-history]'))b.onclick=()=>{state.historyKind=b.dataset.spHistory;renderPanel()};
  for(const b of stats.querySelectorAll('[data-sp-edition]'))b.onclick=()=>{state.edition=b.dataset.spEdition;state.event='';setTab('medals')};
 }
 function renderPanel(){
  const token=++revision,panel=host.querySelector('#sp-panel');if(!panel)return;
  for(const b of host.querySelectorAll('[data-sp-tab]')){const active=b.dataset.spTab===state.tab;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1}
  panel.setAttribute('aria-labelledby','sp-tab-'+state.tab);panel.dataset.view=state.tab;api.navigation?.();
  if(state.tab==='results'){results(panel,token);return}
  if(state.tab==='medals'){
   panel.innerHTML=title(t('Medaljliga','Medal table'))+'<p class="sp-scope">'+esc(scopeText())+'</p>'+rankTable(awards())+'<p class="sp-source">'+t('Lagmedaljer räknas en gång per land och gren.','Team medals count once per country and event.')+'</p>';
  }else if(state.tab==='athletes'){
   panel.innerHTML=title(t('Olympier','Olympians'))+'<p class="sp-scope">'+esc(scopeText())+'</p><div class="sp-subtabs"><button type="button" data-sp-people="medals" aria-pressed="'+(state.peopleKind==='medals')+'">'+t('Medaljörer','Medallists')+'</button><button type="button" data-sp-people="all" aria-pressed="'+(state.peopleKind==='all')+'">'+t('Alla deltagare','All athletes')+'</button></div>'+rankTable(peopleRows(),{people:true});
   for(const b of panel.querySelectorAll('[data-sp-people]'))b.onclick=()=>{state.peopleKind=b.dataset.spPeople;state.peopleLimit=60;renderPanel()};
  }else if(state.tab==='history'){history(panel,token);return}
  else{
   const people=rankSportPeople(getRows(),api.identity,api.summarize).filter(p=>p.total>0);
   panel.innerHTML='<section class="sp-overview-medals">'+title(t('Medaljliga','Medal table'),more('medals',t('Hela medaljligan','Full medal table')))+rankTable(awards(),{preview:true})+'</section><section class="sp-overview-editorial"><div class="sp-editorial-profiles">'+title(t('Främsta olympier','Leading Olympians'))+overviewPeople(people)+more('athletes',t('Alla olympier','All Olympians'))+'</div><div class="sp-editorial-history">'+title(t('Olympisk historia','Olympic history'))+overviewHistory()+more('history',t('Hela historien','Full history'))+'</div></section><section class="sp-featured"></section>';
   featured(panel.querySelector('.sp-featured'),token);
   const preview=panel.querySelector('[data-sp-history-preview]');if(preview)overviewHistoryFor(preview,token);
  }
  bindPanel(panel);
 }
 return {
  mount(sport,initial={}){
   if(!premiumSportEnabled(sport))return false;
   const data=api.data(sport);if(!data?.editions?.size)return false;
   if(activeSport!==sport||!state){
    const options=[...data.editions.values()].sort((a,b)=>Number(b.year)-Number(a.year)||a.season.localeCompare(b.season));
    const requested=options.find(e=>e.year===initial.year&&(!initial.season||e.season===initial.season));
    state={sport,data,options,edition:requested?key(requested):'all',country:initial.country||'',event:canonicalSportEvent(initial.event),tab:initial.event?'results':'overview',resultKind:'all',peopleKind:'medals',peopleLimit:60,medalSort:{key:'g',direction:'descending'},peopleSort:{key:'total',direction:'descending'},historyKind:'edition'};
   }
   activeSport=sport;host.hidden=false;api.active(true);shell();
   if(getLocale()==='sv'&&sport!=='Alpine Skiing'&&!labels){
    labelPromise??=import('./sport-event-labels-sv.mjs').then(m=>labels=m.sportEventSwedish).catch(()=>null);
    labelPromise.then(ready=>{if(ready&&activeSport===sport&&state&&getLocale()==='sv'){buildFilters();renderPanel()}});
   }
   return true;
  },
  navigationState(){if(!state)return null;return {sport:state.sport,edition:state.edition,country:state.country,event:state.event,tab:state.tab,resultKind:state.resultKind,peopleKind:state.peopleKind,peopleLimit:state.peopleLimit,medalSort:{...state.medalSort},peopleSort:{...state.peopleSort},historyKind:state.historyKind}},
  restoreNavigation(saved){
   if(!state||saved?.sport!==state.sport)return;
   state.edition=saved.edition==='all'||state.options.some(e=>key(e)===saved.edition)?saved.edition:'all';
   state.country=typeof saved.country==='string'?saved.country:'';state.event=typeof saved.event==='string'?saved.event:'';state.tab=tabs.includes(saved.tab)?saved.tab:'overview';
   state.resultKind=['all','medals'].includes(saved.resultKind)?saved.resultKind:'all';state.peopleKind=['all','medals'].includes(saved.peopleKind)?saved.peopleKind:'medals';state.peopleLimit=Number.isSafeInteger(saved.peopleLimit)&&saved.peopleLimit>=60?Math.min(saved.peopleLimit,100000):60;
   for(const name of ['medalSort','peopleSort']){const ord=saved[name];if(ord&&['g','s','b','total'].includes(ord.key)&&['ascending','descending'].includes(ord.direction))state[name]={key:ord.key,direction:ord.direction}}
   state.historyKind=saved.historyKind==='cumulative'?'cumulative':'edition';buildFilters();renderPanel();
  },
  leave(){if(!activeSport)return;stopMotion();stopMotion=()=>{};revision++;activeSport='';state=null;host.hidden=true;host.replaceChildren();api.active(false)}
 };
}
