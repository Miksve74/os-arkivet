export function ranked(rows){
 let previous='',rank=0
 return rows.map(([name,g,s,b,total],i)=>{
  const signature=[g,s,b].join('/')
  if(signature!==previous)rank=i+1
  previous=signature
  return {rank,name,g,s,b,total}
 })
}
export function historyRows(records,code,season,year){
 const grouped=new Map()
 for(const r of records){
  if(!matchesNoc(r,code,true)||(season&&season!==r.season)||(year&&year!==r.year))continue
  const key=r.year+'|'+r.season
  const item=grouped.get(key)||{year:r.year,season:r.season,g:0,s:0,b:0,total:0}
  for(const [to,from] of [['g','gold'],['s','silver'],['b','bronze'],['total','total']])item[to]+=Number(r[from])||0
  grouped.set(key,item)
 }
 return [...grouped.values()].sort((a,b)=>a.year-b.year||a.season.localeCompare(b.season))
}
const node=(tag,cls,label)=>{
 const el=document.createElement(tag)
 el.className=cls
 if(label!==undefined)el.textContent=label
 return el
}
const fmt=n=>n.toLocaleString('sv-SE')
const metals=['Guld','Silver','Brons','Totalt']
function flag(code,api){
 const span=node('span','os-noc')
 span.innerHTML=api.flag(code,true)
 return span
}
function action(text,fn){
 const b=node('button','os-link',text)
 b.type='button'
 b.onclick=fn
 return b
}
export function countryStars(records,{country,season,year,sport},key,lookup,summarize){
 const groups=new Map()
 for(const r of records){
  if(!matchesNoc(r,country,true)||(year&&year!==r.year)||(season&&season!==r.season)||(sport&&sport!==r.sport)||!['Gold','Silver','Bronze'].includes(r.medal))continue
  const id=key(r)
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(r)
 }
 const list=[]
 for(const [id,rows] of groups){
  const person=lookup(id)
  if(!person)continue
  list.push({...summarize(person,rows),sports:[...new Set(rows.map(r=>r.sport))]})
 }
 return list.sort((a,b)=>b.total-a.total||b.g-a.g||b.s-a.s||a.name.localeCompare(b.name,'sv')).slice(0,5)
}
function champions(host,api){
 const stars=api.stars()
 if(!stars.length)return
 const panel=node('section','country-stars')
 panel.append(node('h3','','Främsta olympier'),node('p','note','Flest medaljer i urvalet, inklusive lagmedaljer.'))
 const head=node('div','star-line star-head')
 for(const text of ['Idrottare','Guld','Silver','Brons','Totalt'])head.append(node('span','',text))
 panel.append(head)
 for(const p of stars){
  const btn=action('',()=>api.open(p.id))
  btn.className='star-line'
  const who=node('span','star-name')
  who.append(node('strong','',p.name),node('small','',p.sports.map(api.translate).join(' · ')))
  btn.append(who)
  for(const key of ['g','s','b','total'])btn.append(node('span','',p[key]))
  btn.setAttribute('aria-label',p.name+', '+p.g+' guld, '+p.s+' silver, '+p.b+' brons, totalt '+p.total)
  panel.append(btn)
 }
 host.append(panel)
}
function nation(host,api){
 const {country,season,year,sport}=api
 const box=node('section','os-nation')
 const name=node('h3','',api.name(country))
 name.prepend(flag(country,api))
 const title=node('div','country-title')
 title.append(name,node('p','',[sport&&api.translate(sport),season&&api.translate(season),year].filter(Boolean).join(' · ')||'Alla olympiska spel'))
 const data=api.history().sort((a,b)=>a.year-b.year||a.season.localeCompare(b.season))
 const metrics=node('div','os-totals')
 ;['g','s','b','total'].forEach((key,i)=>{
  const cell=node('div','')
  cell.append(node('strong','',fmt(data.reduce((n,x)=>n+x[key],0))),node('span','',metals[i]))
  metrics.append(cell)
 })
 box.append(title,metrics);if(api.note)box.append(node('p','note',api.note))
 const links=node('div','os-links')
 links.append(action('Medaljörer →',()=>api.switchView('winners')),action('Deltagare →',()=>api.switchView('people')),action('Hela medaljligan →',()=>api.choose('')))
 box.append(links)
 host.append(box)
 const content=node('div','country-content')
 host.append(content)
 champions(content,api)
 if(!data.length)host.append(node('p','note','Inga medaljuppgifter för urvalet.'))
 if(!data.some(x=>x.total>0))return
 const max=Math.max(1,...data.map(x=>x.total))
 const chart=node('div','os-history')
 const rail=node('div','os-columns')
 const info=node('p','os-tip')
 info.setAttribute('aria-live','polite')
 chart.append(node('h3','','Medaljer per OS'),node('p','note','Välj en stapel för att se fördelningen. Endast spel med registrerade medaljer visas.'),rail,info)
 const controls=node('div','country-controls')
 const list=data.filter(x=>x.total>0)
 const best=list.reduce((a,b)=>b.total>a.total||(b.total===a.total&&b.g>a.g)?b:a)
 let index=list.length-1
 function go(i){
  const btn=rail.children[i]
  if(!btn)return
  btn.click()
  rail.scrollLeft=btn.offsetLeft-(rail.clientWidth-btn.offsetWidth)/2
 }
 const prev=action('‹',()=>go(index-1)),next=action('›',()=>go(index+1))
 prev.setAttribute('aria-label','Föregående spel med medalj')
 next.setAttribute('aria-label','Nästa spel med medalj')
 controls.append(action('Flest medaljer',()=>go(list.indexOf(best))),action('Senaste',()=>go(list.length-1)),prev,next)
 if(list.length>1)rail.before(controls)
 const drill=action('Visa medaljörer för valt OS →',()=>{})
 function select(button,description,edition){
  drill.onclick=()=>api.switchView('winners',edition)
  rail.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
  button.setAttribute('aria-pressed','true')
  index=list.indexOf(edition)
  prev.disabled=index===0;next.disabled=index===list.length-1
  info.textContent=description
 }
 for(const x of list){
  const label=api.edition(x)
  const description=label+' · '+x.g+' guld · '+x.s+' silver · '+x.b+' brons'
  const button=action('',()=>select(button,description,x))
  button.setAttribute('aria-label',description)
  button.setAttribute('aria-pressed','false')
  const bar=node('span','os-stack')
  for(const key of ['b','s','g']){
   const part=node('span','os-'+key)
   part.style.height=(100*x[key]/max)+'%'
   bar.append(part)
  }
  button.append(node('b','',x.total),bar,node('span','',x.year),node('span','os-season',api.translate(x.season)))
  rail.append(button)
 }
 if(!rail.children.length)return
 chart.append(drill)
 content.prepend(chart)
 go(list.length-1)
}
function league(host,api){
 const table=document.querySelector('#results table')
 if(!table)return
 const positions=ranked(api.rows)
 const leaders=node('div','os-leaders')
 for(const [i,row] of Array.from(table.tBodies[0].rows).entries()){
  const entry=positions[i]
  if(!entry)continue
  const code=api.code(entry.name)
  if(!code)continue
  const cell=row.cells[1]
  const open=()=>api.choose(code)
  const link=action('',open)
  link.append(...cell.childNodes)
  cell.append(link)
  if(entry.rank>3)continue
  const card=action('',open)
  card.append(node('span','os-rank',entry.rank),flag(code,api),node('strong','',entry.name),node('span','os-breakdown',entry.g+' guld · '+entry.s+' silver · '+entry.b+' brons'))
  leaders.append(card)
 }
 if(leaders.children.length&&!api.filtered){
  host.append(node('h3','os-kicker','Högst i medaljligan'),leaders)
 }
}
export function attachCountries(body){
 const host=node('div','os-country-view')
 document.getElementById('summary').before(host)
 body.addEventListener('os-reset',()=>host.replaceChildren())
 body.addEventListener('os-nations',e=>{
  host.replaceChildren()
  if(e.detail.country)nation(host,e.detail)
  else league(host,e.detail)
 })
}
