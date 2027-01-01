import {t,getFormatLocale} from './i18n.mjs';
import {readDefaultYear} from './preferences.mjs';

// The presentation shares the existing medal, participant and certified-result
// aggregators. It never writes to those data objects or changes athlete IDs.
export const statisticViews=Object.freeze(['medals','rankings','history','comparisons','compare-games']);
export const isStatisticsKey=key=>statisticViews.includes(key)||key==='board'||key==='stats';
export const statisticsKey=key=>key==='board'?'medals':key==='stats'?'history':statisticViews.includes(key)?key:'medals';
const medals=['g','s','b','total'];
const medalNames=()=>[t('Guld','Gold'),'Silver',t('Brons','Bronze'),t('Totalt','Total')];
const sortable=new Set(medals);
const fmt=n=>Number(n||0).toLocaleString(getFormatLocale());
const safeInt=n=>Number.isSafeInteger(n)&&n>=10?Math.min(n,1000000):10;
const validSeason=s=>['Summer','Winter'].includes(s)?s:'';
const textLimit=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const validYear=v=>/^\d{4}$/.test(String(v||''))?String(v):'';
export function normalizeStatisticsState(input={},defaults={}){
 return {
  view:statisticsKey(input.view||defaults.view),
  season:validSeason(input.season??defaults.season),
  year:validYear(input.year??defaults.year),
  sport:textLimit(input.sport??defaults.sport,160),
  nation:textLimit(input.nation??defaults.nation,8),
  query:textLimit(input.query,160),
  order:sortable.has(input.order)?input.order:'g',
  direction:input.direction===1?1:-1,
  limit:safeInt(input.limit),
  countryA:textLimit(input.countryA??defaults.countryA,8),
  countryB:textLimit(input.countryB??defaults.countryB,8),
  gameA:textLimit(input.gameA,40),gameB:textLimit(input.gameB,40),
  chart:input.chart==='cumulative'?'cumulative':'stack',
  selectedGame:textLimit(input.selectedGame,40)
 };
}
export function rankStatistics(rows,order='g',direction=-1){
 const key=sortable.has(order)?order:'g',dir=direction===1?1:-1;
 const orderKeys=[key,...['g','s','b'].filter(k=>k!==key)];
 const cmp=(a,b)=>{for(const k of orderKeys){const d=Number(a[k]||0)-Number(b[k]||0);if(d)return dir*d}return 0};
 const collator=new Intl.Collator(getFormatLocale(),{sensitivity:'base',numeric:true});
 const sorted=rows.filter(r=>Number(r.total)>0).slice().sort((a,b)=>cmp(a,b)||collator.compare(a.name||a.noc||'',b.name||b.noc||'')||String(a.id||a.noc||'').localeCompare(String(b.id||b.noc||'')));
 let rank=0,previous=null;
 return sorted.map((v,i)=>{if(!previous||cmp(previous,v))rank=i+1;previous=v;return {...v,rank}});
}
export function statisticsYears(games,season){
 const map=new Map();
 for(const g of games){const y=String(g.year);if(!validYear(y)||(season&&g.season!==season))continue;if(!map.has(y))map.set(y,[]);map.get(y).push(g)}
 return [...map.entries()].sort((a,b)=>Number(b[0])-Number(a[0])).map(([year,items])=>[year,items.length===1?year+' · '+items[0].city:year]);
}
const sumRows=rows=>rows.reduce((a,r)=>{for(const k of medals)a[k]+=Number(r[k])||0;return a},{g:0,s:0,b:0,total:0});
export function cumulativeHistory(rows){
 let total={g:0,s:0,b:0,total:0};
 return rows.map(row=>{total=sumRows([total,row]);return {...row,...total}});
}
const node=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x};
function button(label,fn,cls=''){const b=node('button',cls,label);b.type='button';b.onclick=fn;return b}
function select(label,values,val,change,cls=''){
 const wrap=node('label','stat-field '+cls),title=node('span','stat-field-label',label),s=node('select','');s.setAttribute('aria-label',label);
 for(const [value,name] of values)s.add(new Option(name,value));
 s.value=values.some(x=>x[0]===val)?val:values[0]?.[0]||'';
 s.onchange=()=>change(s.value);wrap.append(title,s);return wrap;
}
function segmented(labels,active,change,aria){
 const wrap=node('div','stat-segment');wrap.setAttribute('role','group');wrap.setAttribute('aria-label',aria);
 for(const [key,label] of labels){const b=button(label,()=>change(key));b.dataset.statView=key;b.setAttribute('aria-pressed',String(key===active));wrap.append(b)}
 return wrap;
}
function medIcon(key){
 const label=medalNames()[medals.indexOf(key)],span=node('span','stat-medal-icon');span.setAttribute('aria-label',label);span.title=label;
 for(const v of key==='total'?['s','g','b']:[key]){const img=node('img');img.src='./medals/glory-'+({g:'gold',s:'silver',b:'bronze'})[v]+'.webp';img.alt='';img.width=25;img.height=25;span.append(img)}return span;
}
function info(label,body,cls='stat-info'){
 const d=node('details',cls),summary=node('summary','',label),p=node('p','',body);d.append(summary,p);return d;
}
function medalInfo(people){
 return info(t('Medaljräkning','Medal counting'),people?t('Medaljer räknas för varje medaljör, även i laggrenar. Lika resultat delar placering. Källgranskning pågår av historiska uppgifter.','Medals count for each medallist, including team events. Tied results share a rank. Historical records continue to be reviewed.'):t('Lagmedaljer räknas en gång per lag och individuella medaljörer var för sig. Lika resultat delar placering. Historiska uppgifter kan vara ofullständiga.','Team medals count once per team and individual medallists separately. Tied results share a rank. Historical records may be incomplete.'));
}
function infoCredits(host){
 const d=node('details','stat-info stat-portrait-credits'),s=node('summary','',t('Bildkällor och licenser','Image sources and licences')),list=node('ul');d.hidden=true;d.append(s,list);host.append(d);
 return (frame,photo)=>{if(!d.isConnected)return;const value=[frame.dataset.portraitName,photo.author,photo.short,photo.source,photo.url,photo.edit].filter(Boolean).join(' · ');
 if(value&&!Array.from(list.children).some(x=>x.textContent===value)){list.append(node('li','',value));d.hidden=false}};
}
function flag(code,api,year){const s=node('span','stat-flag');s.innerHTML=api.flag(code,year);return s}
function titleWithFlag(name,code,api,year){const span=node('span','stat-country-name');if(code)span.append(flag(code,api,year));span.append(node('strong','',name));return span}
function textInput(label,value,change){
 const wrap=node('div','stat-search'),icon=node('span','stat-search-icon','');icon.setAttribute('aria-hidden','true');
 icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5"/></svg>';
 const input=node('input');input.type='search';input.autocomplete='off';input.placeholder=label;input.setAttribute('aria-label',label);input.value=value;input.oninput=()=>change(input.value);wrap.append(icon,input);return wrap;
}
function guideValues(values,defaultLabel){return [['',defaultLabel],...values]}
function comparisonBars(a,b,labelA,labelB){
 const frame=node('section','stat-comparison-chart');frame.append(node('h2','',t('Medaljfördelning','Medal breakdown')));
 const legend=node('div','stat-compare-legend');for(const [i,name] of [labelA,labelB].entries()){const line=node('span');line.append(node('i','stat-dot stat-series-'+i),document.createTextNode(name));legend.append(line)}frame.append(legend);
 const maximum=Math.max(1,...['g','s','b'].flatMap(k=>[Number(a[k]),Number(b[k])]));
 const step=maximum<=10?2:maximum<=30?10:maximum<=100?25:maximum<=300?100:Math.ceil(maximum/4/100)*100;
 const max=Math.ceil(maximum/step)*step;
 for(const [i,k] of ['g','s','b'].entries()){
  const row=node('div','stat-bar-row'),label=node('strong','',medalNames()[i]),pair=node('div','stat-bar-pair');
  for(const [j,obj] of [a,b].entries()){
   const track=node('div','stat-bar-track'),bar=node('div','stat-bar stat-series-'+j),n=Number(obj[k]||0);
   bar.style.width=100*n/max+'%';const value=node('span','stat-bar-number',fmt(n));if(n/max<.14){track.append(bar,value);track.classList.add('stat-small-bar')}else {bar.append(value);track.append(bar)}
   track.setAttribute('role','img');track.setAttribute('aria-label',[j?labelB:labelA,medalNames()[i],fmt(n)].join(' · '));pair.append(track)
  }
  row.append(label,pair);frame.append(row)
 }
 const axis=node('div','stat-compare-axis');for(let n=0;n<=max;n+=step)axis.append(node('span','',fmt(n)));frame.append(axis);
 return frame;
}
function trendPlot(rows,state,api,change){
 const frame=node('section','stat-trend'),head=node('div','stat-chart-head');
 head.append(node('h2','',state.chart==='cumulative'?t('Ackumulerade medaljer','Cumulative medals'):t('Medaljer per OS','Medals by Games')),segmented([['stack',t('Per OS','By Games')],['cumulative',t('Ackumulerat','Cumulative')]],state.chart,v=>change({chart:v}),t('Diagram','Chart')));
 frame.append(head);
 const legend=node('div','stat-chart-legend');for(const [i,k] of ['g','s','b'].entries()){const part=node('span');part.append(node('i','stat-trend-color stat-color-'+k),document.createTextNode(medalNames()[i]));legend.append(part)}frame.append(legend);
 const chartRows=state.chart==='cumulative'?cumulativeHistory(rows):rows;
 const max=Math.max(1,...chartRows.map(v=>Number(v.total)||0));
 const rail=node('div','stat-trend-rail');rail.setAttribute('aria-label',t('Medaljer per olympiskt spel','Medals by Olympic Games'));
 const selected=chartRows.find(x=>x.key===state.selectedGame)||chartRows.at(-1);
 const readout=node('div','stat-chart-readout');
 for(const v of chartRows){
  const b=button('',()=>change({selectedGame:v.key},false),'stat-column');b.setAttribute('aria-pressed',String(v.key===selected?.key));b.setAttribute('aria-label',[v.label,...medals.map((k,i)=>medalNames()[i]+' '+fmt(v[k]))].join(' · '));
  const box=node('div','stat-stack');for(const k of ['b','s','g']){const part=node('span','stat-color-'+k);part.style.height=(100*Number(v[k]||0)/max)+'%';box.append(part)}
  b.append(node('strong','',fmt(v.total)),box,node('span','',v.year),node('small','',api.season(v.season)));rail.append(b)
 }
 if(selected)readout.append(node('strong','',selected.label),node('span','',medals.map((k,i)=>medalNames()[i]+' '+fmt(selected[k])).join(' · ')));
 frame.append(rail,readout);return frame;
}
export function mountStatistics(host,api,onNavigation=()=>{}){
 let state=normalizeStatisticsState({}, {year:readDefaultYear(),countryA:api.favorite(),countryB:api.favorite()==='NOR'?'SWE':'NOR'}),cache=new Map();
 let listBody=null,more=null,credit=null,searchTimer=null,scopeKey='';
 const title=node('div','stat-title'),controls=node('div','stat-controls-new'),content=node('div','stat-content'),aux=node('div','stat-aux');
 const style=node('link');style.rel='stylesheet';style.href='./statistics-premium.css';document.head.append(style);
 const h=node('h1','');title.append(h);
 host.replaceChildren(title,controls,content,aux);
 function current(){return {...state}}
 function change(patch,full=true){
  state=normalizeStatisticsState({...state,...patch});
  if(!('limit' in patch)&&['view','season','year','sport','nation','query','order','direction'].some(k=>k in patch))state.limit=10;
  if(full)render();else if(state.view==='history')renderContent();else drawLeague();
  onNavigation(current());
 }
 function getData(key,filters,compute){
  const id=key+'|'+JSON.stringify(filters);if(!cache.has(id)){if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(id,compute(filters))}return cache.get(id);
 }
 const common=(includeYear=true)=>({season:state.season,year:includeYear?state.year:'',sport:state.sport});
 function validate(){
  const years=statisticsYears(api.games(),state.season);if(state.year&&!years.some(([v])=>v===state.year))state.year='';
  const sportList=api.sports();if(state.sport&&!sportList.some(([v])=>v===state.sport))state.sport='';
  const options=api.countries();for(const k of ['nation','countryA','countryB'])if(state[k]&&!options.some(([v])=>v===state[k]))state[k]='';
  if(!state.countryA)state.countryA=options.some(([v])=>v===api.favorite())?api.favorite():options[0]?.[0]||'';
  if(!state.countryB||state.countryA===state.countryB){const other=state.countryA==='NOR'?'SWE':'NOR';state.countryB=options.some(([v])=>v===other&&v!==state.countryA)?other:options.find(([v])=>v!==state.countryA)?.[0]||''}
  if(!isStatisticsKey(state.view))state.view='medals';
 }
 function navigate(view){
  const next=statisticsKey(view);const old=state.view;if(next===old)return;
  state.query='';state.order='g';state.direction=-1;state.limit=10;
  change({view:next})
 }
 function render(){
  validate();host.dataset.statView=state.view;
  const leagues=['medals','rankings'].includes(state.view);
  h.textContent=leagues?t('Medaljligor','Medal tables'):t('Historik & jämförelser','History & comparisons');
  title.querySelector('.stat-segment')?.remove();
  if(leagues)title.append(segmented([['medals',t('Nationer','Countries')],['rankings',t('Idrottare','Athletes')]],state.view,navigate,t('Medaljligor','Medal tables')));
  controls.replaceChildren();
  if(!leagues)controls.append(segmented([['history',t('Utveckling över tid','Trends over time')],['comparisons',t('Jämför länder','Compare countries')],['compare-games',t('Jämför spel','Compare Games')]],state.view,navigate,t('Historik och jämförelser','History and comparisons')));
  const filters=node('div','stat-filter-grid');
  const keys=['season','sport',...(state.view==='compare-games'?[]:['year']),...(['rankings','history','compare-games'].includes(state.view)?['nation']:[])];
  filters.dataset.columns=String(keys.length);
  const years=statisticsYears(api.games(),state.season);
  filters.append(select(t('Säsong','Season'),[['',t('Alla OS','All Games')],['Summer',t('Sommar-OS','Summer Olympics')],['Winter',t('Vinter-OS','Winter Olympics')]],state.season,v=>change({season:v})));
  if(state.view!=='compare-games')filters.append(select(t('Olympiska spel','Olympic Games'),guideValues(years,t('Alla år','All years')),state.year,v=>change({year:v})));
  filters.append(select(t('Sport','Sport'),guideValues(api.sports(),t('Alla sporter','All sports')),state.sport,v=>change({sport:v})));
  if(['rankings','history','compare-games'].includes(state.view))filters.append(select(t('Nation','Country'),guideValues(api.countries(),t('Alla nationer','All countries')),state.nation,v=>change({nation:v})));
  controls.append(filters);
  const inline=node('div','stat-inline');
  const hasFilters=()=>!!(state.season||state.year||state.sport||(['rankings','history','compare-games'].includes(state.view)&&state.nation)||state.query);
  const reset=button(t('Rensa filter','Clear filters'),()=>change({season:'',year:'',sport:'',nation:'',query:'',limit:10}),'stat-link');reset.hidden=!hasFilters();
  if(leagues)inline.append(textInput(state.view==='rankings'?t('Sök idrottare','Search athletes'):t('Sök nation','Search countries'),state.query,v=>{
   state.query=v.slice(0,160);state.limit=10;reset.hidden=!hasFilters();clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if(host.hidden)return;drawLeague();onNavigation(current())},80);
  }));
  if(leagues||hasFilters()){inline.append(reset);controls.append(inline)}
  renderContent()
 }
 function leagueRows(){
  const people=state.view==='rankings',f={...common(),...(people?{country:state.nation}:{})};
  const source=getData(people?'athletes':'countries',f,people?api.athletes:api.countriesMedals);
  const ranked=getData(people?'athlete-rank':'country-rank',{...f,order:state.order,direction:state.direction},()=>rankStatistics(source,state.order,state.direction));
  if(!state.query.trim())return ranked;
  return ranked.filter(r=>people?api.matchesPerson(r,state.query):api.matchesCountry(r,state.query));
 }
 function drawLeague(){
  if(!['medals','rankings'].includes(state.view)||!listBody?.isConnected)return;
  const people=state.view==='rankings',rows=leagueRows(),visible=rows.slice(0,state.limit);
  listBody.replaceChildren();
  if(!visible.length){const tr=node('tr'),td=node('td','stat-empty',t('Inga medaljörer i urvalet.','No medallists in this selection.'));td.colSpan=people?7:6;tr.append(td);listBody.append(tr)}
  for(const r of visible){
   const tr=node('tr'),rank=node('td','stat-rank',fmt(r.rank)),nameCell=node('td','stat-name-cell');tr.append(rank,nameCell);
   if(people){
    const who=button('',()=>api.openAthlete(r.id),'stat-person'),photo=node('span','stat-photo portrait-star-thumb');photo.dataset.portraitId=r.id;photo.dataset.portraitName=r.name;photo.setAttribute('aria-hidden','true');
    const copy=node('span','stat-person-copy'),lower=node('span','stat-person-meta');for(const code of r.nocs||[])lower.append(flag(code,api,state.year));lower.append(node('span','',api.sportLabels(r.sports||[])));
    copy.append(node('strong','',r.name),lower);who.append(photo,copy);nameCell.append(who);tr.append(node('td','stat-number',fmt(r.games)))
   }else{
    const who=button('',()=>api.openCountry(r.noc,common()),'stat-country');who.append(titleWithFlag(r.name,r.noc,api,state.year));nameCell.append(who)
   }
   for(const k of medals){const td=node('td','stat-number'+(k==='total'?' stat-total':''));if(people||!Number(r[k]))td.textContent=fmt(r[k]);else{const b=button(fmt(r[k]),()=>api.openAwards(r.noc,k,common()),'stat-medal-value');b.setAttribute('aria-label',[r.name,medalNames()[medals.indexOf(k)],fmt(r[k]),t('Visa medaljörer','Show medallists')].join(' · '));td.append(b)}tr.append(td)}
   listBody.append(tr)
  }
  more.hidden=rows.length<=state.limit;
  if(people)api.mountPortraits(listBody,credit);
  for(const th of content.querySelectorAll('th[data-stat-order]')){const active=th.dataset.statOrder===state.order;
   th.setAttribute('aria-sort',active?(state.direction===-1?'descending':'ascending'):'none');const arrow=th.querySelector('.stat-sort-arrow');if(arrow)arrow.textContent=active?(state.direction===-1?'▾':'▴'):'';
  }
 }
 function renderLeague(){
  const people=state.view==='rankings',wrap=node('div','stat-table-wrap'),table=node('table','stat-table '+(people?'stat-athletes':'stat-nations'));
  table.dataset.medalHeadingOwner='statistics';table.setAttribute('aria-label',people?t('Idrottarnas medaljliga','Athlete medal table'):t('Nationernas medaljliga','Country medal table'));
  const thead=node('thead'),row=node('tr');
  row.append(node('th','stat-rank','#'),node('th','stat-label',people?t('Idrottare','Athletes'):t('Nation','Country')));
  if(people)row.append(node('th','stat-number',t('OS','Games')));
  for(const [i,k] of medals.entries()){
   const th=node('th','stat-number'+(k==='total'?' stat-total':''));th.dataset.statOrder=k;th.scope='col';
   const b=button('',()=>{state.direction=state.order===k?-state.direction:-1;state.order=k;state.limit=10;drawLeague();onNavigation(current())},'stat-sort');
   b.setAttribute('aria-label',t('Sortera efter ','Sort by ')+medalNames()[i]);b.append(medIcon(k),node('span','stat-sort-arrow',''));th.append(b);row.append(th);
  }
  thead.append(row);listBody=node('tbody');table.append(thead,listBody);wrap.append(table);
  const footer=node('div','stat-table-footer');footer.append(medalInfo(people));
  more=button(people?t('Visa fler idrottare','Show more athletes'):t('Visa fler nationer','Show more countries'),()=>{state.limit+=30;drawLeague();onNavigation(current())},'stat-more');footer.append(more);
  content.replaceChildren(wrap,footer);
  credit=people?infoCredits(content):null;drawLeague()
 }
 function historyRows(includeYear=true){
  const f={...common(includeYear),country:state.nation};
  return getData('history',f,api.history).map(r=>({...r,year:String(r.year),key:r.year+'-'+r.season,label:api.gameLabel(r)}));
 }
 function historyTable(rows){
  const wrap=node('div','stat-table-wrap'),table=node('table','stat-table'),head=node('thead'),hr=node('tr');table.dataset.medalHeadingOwner='statistics';
  hr.append(node('th','',t('Olympiska spel','Olympic Games')));for(const k of medals){const th=node('th','stat-number'+(k==='total'?' stat-total':''));th.append(medIcon(k));hr.append(th)}
  head.append(hr);const body=node('tbody');
  for(const r of rows.slice().reverse()){const row=node('tr');const name=node('td','stat-heading-cell');name.append(button(r.label,()=>api.openAwards(state.nation,'total',{season:r.season,year:r.year,sport:state.sport}),'stat-country'));row.append(name);
   for(const k of medals){const td=node('td','stat-number'+(k==='total'?' stat-total':''));
    if(r[k]){const b=button(fmt(r[k]),()=>api.openAwards(state.nation,k,{season:r.season,year:r.year,sport:state.sport}),'stat-medal-value');b.setAttribute('aria-label',[r.label,medalNames()[medals.indexOf(k)],fmt(r[k]),t('Visa medaljörer','Show medallists')].join(' · '));td.append(b)}else td.textContent='0';row.append(td)
   }body.append(row)
  }table.append(head,body);wrap.append(table);return wrap
 }
 function renderHistory(){
  const rows=historyRows(true);if(!rows.length){content.replaceChildren(node('p','stat-empty',t('Inga registrerade medaljer i urvalet.','No recorded medals in this selection.')));return}
  const total=sumRows(rows),best=rows.reduce((a,b)=>b.total>a.total?b:a),facts=node('div','stat-history-facts');
  for(const [k,label] of [['g',medalNames()[0]],['s',medalNames()[1]],['b',medalNames()[2]],['total',medalNames()[3]]]){const cell=node('div','stat-history-fact');cell.append(medIcon(k),node('strong','',fmt(total[k])),node('span','',label));facts.append(cell)}
  const bestLine=node('p','stat-best');bestLine.append(node('span','',t('Flest medaljer vid','Most medals at')+' '),node('strong','',best.label+' · '+fmt(best.total)));
  const oldRail=content.querySelector('.stat-trend-rail'),oldScroll=oldRail?.scrollLeft;
  const plot=trendPlot(rows,state,api,(p)=>{state=normalizeStatisticsState({...state,...p});renderContent();onNavigation(current())});
  content.replaceChildren(facts,bestLine,plot,historyTable(rows),medalInfo(false));
  const rail=plot.querySelector('.stat-trend-rail');if(oldScroll!=null)rail.scrollLeft=oldScroll;else {const selected=rail.querySelector('[aria-pressed=true]');if(selected)rail.scrollLeft=Math.max(0,selected.offsetLeft-rail.offsetLeft-(rail.clientWidth-selected.clientWidth)/2)}
 }
 function countryPick(index,rows,options){
  const key=index===0?'countryA':'countryB',label=index===0?t('Land 1','Country 1'):t('Land 2','Country 2'),val=state[key],r=rows.find(x=>x.noc===val)||{g:0,s:0,b:0,total:0};
  const card=node('div','stat-compare-pick');card.append(flag(val,api,state.year),select(label,options,val,v=>{
   if(v===state[index===0?'countryB':'countryA']){const other=index===0?'countryB':'countryA';state[other]=state[key]}
   change({[key]:v})
  }));
  const big=node('div','stat-compare-total');big.append(node('strong','',fmt(r.total)),node('span','',t('medaljer','medals')));card.append(big);return {card,row:r,label:options.find(x=>x[0]===val)?.[1]||api.countryName(val)};
 }
 function comparisonSummary(a,b,labelA,labelB){
  const d=Number(a.total)-Number(b.total),section=node('div','stat-comparison-summary');
  section.append(node('span','',t('Skillnad i totalt antal medaljer','Difference in total medals')),node('strong','',d?'+'+fmt(Math.abs(d))+' '+(d>0?labelA:labelB):t('Lika många','Equal totals')));return section
 }
 function renderCountryCompare(){
  const rows=getData('compare-countries',common(),api.countriesMedals),options=api.countries(),picks=node('div','stat-compare-picks');
  if(options.length<2){content.replaceChildren(node('p','stat-empty',t('Färre än två nationer i urvalet.','Fewer than two countries.')));return}
  const a=countryPick(0,rows,options),b=countryPick(1,rows,options);picks.append(a.card,b.card);
  const chart=comparisonBars(a.row,b.row,a.label,b.label);chart.append(comparisonSummary(a.row,b.row,a.label,b.label));
  content.replaceChildren(picks,chart,medalInfo(false))
 }
 function renderGamesCompare(){
  const rows=historyRows(false);if(rows.length<2){content.replaceChildren(node('p','stat-empty',t('Färre än två spel i urvalet.','Fewer than two Games in this selection.')));return}
  const choices=rows.map(r=>[r.key,r.label]),keys=['gameA','gameB'];if(!rows.some(r=>r.key===state.gameA))state.gameA=rows.at(-2).key;
  if(!rows.some(r=>r.key===state.gameB)||state.gameB===state.gameA)state.gameB=rows.findLast(r=>r.key!==state.gameA).key;
  const picks=node('div','stat-compare-picks');const pair=keys.map((key,i)=>{
   const card=node('div','stat-compare-pick'),r=rows.find(r=>r.key===state[key]);
   card.append(select(i?t('Spel 2','Games 2'):t('Spel 1','Games 1'),choices,state[key],v=>{const other=keys[1-i];if(v===state[other])state[other]=state[key];change({[key]:v})}));
   const big=node('div','stat-compare-total');big.append(node('strong','',fmt(r.total)),node('span','',t('medaljer','medals')));card.append(big);picks.append(card);return r
  });
  const [a,b]=pair,chart=comparisonBars(a,b,a.label,b.label);chart.append(comparisonSummary(a,b,a.label,b.label));
  const wrap=node('div','stat-table-wrap'),table=node('table','stat-table'),head=node('thead'),hr=node('tr');for(const label of [t('Valör','Medal'),a.label,b.label,t('Skillnad','Difference')])hr.append(node('th','',''+label));head.append(hr);const body=node('tbody');
  for(const [i,k] of medals.entries()){const tr=node('tr'),d=Number(b[k])-Number(a[k]);tr.append(node('th','',medalNames()[i]),node('td','stat-number',fmt(a[k])),node('td','stat-number',fmt(b[k])),node('td','stat-number',d>0?'+'+fmt(d):fmt(d)));body.append(tr)}table.append(head,body);wrap.append(table);
  content.replaceChildren(picks,chart,wrap,medalInfo(false))
 }
 function renderContent(){listBody=null;more=null;credit=null;aux.replaceChildren();if(state.view==='medals'||state.view==='rankings')renderLeague();else if(state.view==='history')renderHistory();else if(state.view==='comparisons')renderCountryCompare();else renderGamesCompare();const sources=api.sources?.();if(sources){const existing=content.querySelector('.stat-info:not(.stat-portrait-credits)');if(existing){existing.classList.add('stat-sources');existing.querySelector('summary').textContent=t('Källor och medaljräkning','Sources and medal counting');existing.append(sources)}else{const d=node('details','stat-info stat-sources'),summary=node('summary','',t('Källor och förbehåll','Sources and notes'));d.append(summary,sources);aux.append(d)}}}
 function open(view,initial=null,shared=null){
  clearTimeout(searchTimer);
  const defaults={view:statisticsKey(view),year:readDefaultYear(),countryA:api.favorite(),countryB:api.favorite()==='NOR'?'SWE':'NOR'};
  if(initial)state=normalizeStatisticsState({...initial,view:statisticsKey(view)},defaults);
  else if(shared)state=normalizeStatisticsState({...shared,view:statisticsKey(view)},defaults);
  else state=normalizeStatisticsState({view:statisticsKey(view)},defaults);
  render();return current()
 }
 return {open,current,view:()=>state.view,close(){clearTimeout(searchTimer)},restore(input){state=normalizeStatisticsState(input);render();return current()}};
}
