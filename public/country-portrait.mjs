import {getLocale,t as lt,getFormatLocale} from './i18n.mjs';
// Country portrait: exact archive aggregates; no remote request until a country is opened.
const fmt=n=>Number(n).toLocaleString(getFormatLocale())
const special=new Set('AHO AIN ANZ BOH COR CRT EOR EUA EUN FRG GDR IOA IOP MAL MIX NBO NFL OAR RHO ROC RU1 SAA SCG TCH UAR UNK URS VNM WIF YAR YMD YUG'.split(' '))
export function isSpecialDelegation(code){return special.has(code)}
const keyOf=r=>String(r.year)+'|'+r.season
const blank=()=>({g:0,s:0,b:0,total:0})
let memo=null
export function countryOverview({athletes,medals,editions,code,canonical,key,match,extra,cancelled}){
 if(!memo||memo.athletes!==athletes||memo.medals!==medals){
  const groups=new Map(),table=new Map()
  const get=c=>{if(!groups.has(c))groups.set(c,{athletes:new Set(),sports:new Set(),games:new Set(),rows:0,equine1956:false,other1956:false});return groups.get(c)}
  for(const r of athletes){
   if(!r.noc||!r.year||!r.season||(!r.id&&!r.name))continue
   const c=canonical(r.noc)
   for(const n of new Set([c,...(r.mixedTeamMembership?['MIX']:[])])){
    const o=get(n);o.athletes.add(key(r));o.games.add(keyOf(r));if(r.sport)o.sports.add(r.sport);o.rows++;if(String(r.year)==='1956'&&r.season==='Summer'){if(/Equestrian/i.test(r.sport||''))o.equine1956=true;else o.other1956=true}
   }
  }
  for(const r of medals){
   if(!r.noc)continue
   const c=canonical(r.noc),v=table.get(c)||blank()
   for(const [k,field] of [['g','gold'],['s','silver'],['b','bronze'],['total','total']])v[k]+=Number(r[field])||0
   table.set(c,v)
  }
  const ranked=[...table].filter(([,v])=>v.total>0).sort((a,b)=>b[1].g-a[1].g||b[1].s-a[1].s||b[1].b-a[1].b)
  const ranks=new Map();let prev='',rank=0
  ranked.forEach(([c,v],i)=>{const sign=[v.g,v.s,v.b].join('/');if(sign!==prev)rank=i+1;prev=sign;ranks.set(c,rank)})
  memo={athletes,medals,groups,table,ranks,rankCount:ranked.length}
 }
 const o=memo.groups.get(code)||{athletes:new Set(),sports:new Set(),games:new Set(),rows:0}
 // 1956 Stockholm equestrian competitions are a separate game link but the same ordinary summer edition.
 const list=editions.filter(e=>o.games.has(keyOf(e))&&!cancelled(e)).filter(e=>String(e.year)!=='1956'||e.season!=='Summer'||(extra(e)?o.equine1956:o.other1956))
 const ordinary=list.filter(e=>String(e.year)!=='1906')
 const games=new Set(ordinary.map(keyOf)),years=[...ordinary].map(e=>Number(e.year)).sort((a,b)=>a-b)
 const medalsTotal=memo.table.get(code)||blank()
 return {athleteCount:o.athletes.size,sports:[...o.sports],participationRows:o.rows,games:[...list].sort((a,b)=>Number(b.year)-Number(a.year)||a.season.localeCompare(b.season)),gameCount:games.size,debut:years[0]||null,last:years.at(-1)||null,medals:medalsTotal,rank:memo.ranks.get(code)||null,rankCount:memo.rankCount}
}
const el=(tag,cls,label)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(label!==undefined)e.textContent=label;return e}
function button(label,fn,cls='portrait-button'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b}
function select(label,values,current,fn){
 const wrap=el('label','portrait-select',label),s=el('select');s.setAttribute('aria-label',label)
 s.append(...values.map(([value,name])=>new Option(name,value)))
 s.value=current;s.onchange=()=>fn(s.value);wrap.append(s);return wrap
}
let factsPromise,historyPromise,historyEnPromise
const requestFile=path=>fetch(path,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null)
function medalsLine(api,data){
 const line=el('div','portrait-medals')
 for(const [k,m,label] of [['g','Gold','Guld'],['s','Silver','Silver'],['b','Bronze','Brons']]){
  const item=el('span','portrait-medal');item.setAttribute('aria-label',data[k]+' '+lt(label,m).toLowerCase());item.title=lt(label,m)
  const glyph=el('span');glyph.innerHTML=api.medal(m);item.append(glyph,el('b','',fmt(data[k])));line.append(item)
 }
 return line
}
function factItem(title,value,sub=''){
 const e=el('div','portrait-fact');e.append(el('span','',title),el('strong','',value),el('small','',sub));return e
}
function historyText(o,name){
 if(!o.debut)return name+lt(' har ingen registrerad medverkan i ordinarie olympiska spel i arkivet.',' has no recorded participation in regular Olympic Games in the archive.')
 if(getLocale()==='en')return name+' first competed in the archive in '+o.debut+'. The archive covers '+fmt(o.gameCount)+' regular Olympic Games'+(o.last&&o.last!==o.debut?', from '+o.debut+' to '+o.last:'')+' and '+fmt(o.sports.length)+' sports.'
 return name+' gjorde sitt första registrerade deltagande '+o.debut+'. Arkivet omfattar '+fmt(o.gameCount)+' ordinarie olympiska spel'+(o.last&&o.last!==o.debut?', från '+o.debut+' till '+o.last:'')+' och '+fmt(o.sports.length)+' idrotter.'
}
function addSource(list,url,name){
 if(!url&&!name)return
 const li=el('li','',[name,url].filter(Boolean).join(' · '));list.append(li)
}
function renderFacts(hero,api,o,record,source){
 const grid=hero.querySelector('.portrait-facts')
 const modern=!isSpecialDelegation(api.country)
 const period=x=>x?.period||String(x?.year||'')
 const pop=record?.population,gdp=record?.gdpPerCapitaUSD
 grid.replaceChildren()
 if(modern){
  grid.append(factItem(lt('Befolkning','Population'),pop?.value!=null?fmt(pop.value):'–',period(pop)),factItem(lt('BNP per capita','GDP per capita'),gdp?.value!=null?fmt(Math.round(gdp.value))+' USD':'–',period(gdp)))
 }
 grid.append(factItem(lt("OS-debut","Olympic debut"),o.debut||'–',lt("Ordinarie OS","Regular Games")),factItem(lt("Olympiska spel","Olympic Games"),fmt(o.gameCount),lt("Ordinarie OS","Regular Games")),factItem(lt("Idrottare","Athletes"),fmt(o.athleteCount),lt("Unika i arkivet","Unique in the archive")),factItem(lt("Medaljligan","Medal table"),o.rank?'#'+fmt(o.rank):'–',o.rank?lt('Av ','Of ')+fmt(o.rankCount)+lt(' medaljvinnande delegationer',' medal-winning delegations'):lt("Ingen registrerad medalj","No recorded medal")))
 if(record?.capital)hero.querySelector('.portrait-capital').textContent=record.capital
 const sourceDetails=hero.querySelector('.portrait-sources'),list=sourceDetails.querySelector('ul')
 for(const [title,field] of [['Befolkning',pop],['BNP per capita',gdp]]){
  if(field?.value==null)continue
  const s=field.source||source
  const indicator=field.source?s?.url:title==='Befolkning'?s?.populationIndicator:s?.gdpIndicator
  addSource(list,indicator||s?.url,lt(title,title==='Befolkning'?'Population':'GDP per capita')+(s?.name?' · '+s.name:'')+(field.definition?' · '+field.definition:'')+(s?.license?' · '+s.license:'')+(s?.attribution?' · '+s.attribution:''))
  if(s?.licenseUrl)addSource(list,s.licenseUrl,lt("Villkor","Terms"))
 }
}
export function renderCountryPortrait(host,api){
 const o=api.overview(),name=api.name(api.country)
 const hero=el('section','os-nation country-portrait-hero')
 const top=el('div','portrait-top'),identity=el('div','portrait-identity'),flag=el('div','portrait-flag')
 flag.innerHTML=api.flag(api.country,true);identity.append(flag)
 const title=el('div','portrait-title'),tag=el('div','portrait-eyebrow',isSpecialDelegation(api.country)?lt("OLYMPISK DELEGATION","OLYMPIC DELEGATION"):lt("LANDSPORTRÄTT","COUNTRY PROFILE"))
 const h=el('h3','',name),capital=el('p','portrait-capital')
 title.append(tag,h,capital);identity.append(title)
 top.append(identity,select(lt("Välj land","Select country"),api.countries(),api.country,api.choose))
 hero.append(top,el('p','portrait-intro',historyText(o,name)))
 const grid=el('div','portrait-facts');hero.append(grid)
 const sources=el('details','portrait-sources');sources.append(el('summary','',lt("Källor och definitioner","Sources and definitions")),el('ul'))
 const note=el('p','portrait-rank-note',lt("Medaljligan rangordnas efter guld, sedan silver och brons. Samma medaljfördelning delar placering.","Medal table is ranked by gold, then silver and bronze. Equal totals by medal type share a rank."))
 sources.append(note);if(api.note)sources.append(el('p','',api.note))
 addSource(sources.querySelector('ul'),'',lt("OS-kollens deltagar- och medaljarkiv","OS-kollen participant and medal archive"))
 hero.append(sources)
 renderFacts(hero,api,o,null,null)
 host.append(hero)
 const award=el('section','portrait-awards')
 const head=el('div','portrait-award-head')
 head.append(el('div','portrait-eyebrow',lt("DEN OLYMPISKA MERITLISTAN","OLYMPIC RECORD")),el('h3','',lt("Medaljer","Medals")))
 const filters=el('div','portrait-filters')
 filters.append(select(lt("Säsong","Season"),[['',lt("Alla OS","All Games")],...['Summer','Winter'].filter(season=>o.games.some(g=>g.season===season)).map(season=>[season,api.translate(season)])],api.season,v=>api.filter('season',v)))
 const years=[...new Set([...o.games.filter(g=>!api.season||g.season===api.season).map(g=>String(g.year)),...(api.year?[api.year]:[])])].sort((a,b)=>Number(b)-Number(a))
 filters.append(select(lt("OS-år","Olympic year"),[['',lt("Alla år","All years")],...years.map(y=>[y,y])],api.year,v=>api.filter('year',v)))
 filters.append(select(lt("Idrott","Sport"),[['',lt("Alla idrotter","All sports")],...o.sports.sort((a,b)=>api.translate(a).localeCompare(api.translate(b),getFormatLocale())).map(s=>[s,api.translate(s)])],api.sport,v=>api.filter('sport',v)))
 filters.append(button(lt("Rensa filter","Clear filters"),()=>api.filter('reset',''),'portrait-reset'))
 const data=api.history().sort((a,b)=>Number(a.year)-Number(b.year)||a.season.localeCompare(b.season)),totals=data.reduce((a,x)=>({g:a.g+x.g,s:a.s+x.s,b:a.b+x.b,total:a.total+x.total}),blank())
 head.append(el('strong','portrait-total',fmt(totals.total)+lt(' medaljer',' medals')),medalsLine(api,totals))
 award.append(head,filters)
 const links=el('div','portrait-actions')
 links.append(button(lt("Medaljörer →","Medallists →"),()=>api.switchView('winners')),button(lt("Deltagare →","Participants →"),()=>api.switchView('people')),button(lt("Tävlingsresultat →","Competition results →"),api.results),button(lt("Hela medaljligan →","Full medal table →"),()=>api.choose(''),'portrait-button secondary'))
 award.append(links)
 host.append(award)
 const games=el('section','portrait-games'),grid2=el('div','portrait-game-grid')
 games.append(el('h3','',lt("Olympiska spel","Olympic Games")),el('p','portrait-subtitle',lt("Öppna ett spel för fakta, resultat och media.","Open a Games edition for facts, results and media.")))
 for(const g of o.games){
  const b=button('',()=>api.openGame(g),'portrait-game')
  b.append(el('strong','',api.gameLabel(g)),el('small','',api.translate(g.season)));grid2.append(b)
 }
 if(!grid2.children.length)grid2.append(el('p','',lt("Inga registrerade deltaganden.","No recorded appearances.")))
 games.append(grid2)
 if(!isSpecialDelegation(api.country)){
  factsPromise??=requestFile('./country-facts.json')
  factsPromise.then(facts=>{if(host.contains(hero))renderFacts(hero,api,o,facts?.countries?.[api.country],facts?.source)})
 }
 historyPromise??=requestFile('./country-history.json')
 const englishHistory=getLocale()==='en'?(historyEnPromise??=requestFile('./country-history-en.json')):Promise.resolve(null);
 Promise.all([historyPromise,englishHistory]).then(([history,english])=>{
  if(!host.contains(hero))return
  const rec=history?.countries?.[api.country]
  if(rec?.text){hero.querySelector('.portrait-intro').textContent=getLocale()==='en'?(english?.countries?.[api.country]?.text||'Swedish source text: '+rec.text):rec.text;for(const url of rec.sources||[])addSource(sources.querySelector('ul'),url,lt("OS-historia","Olympic history"))}
 })
 return {award,games,data}
}
