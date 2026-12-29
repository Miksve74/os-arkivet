import {getLocale,t as lt,getFormatLocale} from './i18n.mjs';
import {renderCountryPortrait} from './country-portrait.mjs'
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
const fmt=n=>n.toLocaleString(getFormatLocale())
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
 return list.sort((a,b)=>b.total-a.total||b.g-a.g||b.s-a.s||a.name.localeCompare(b.name,getFormatLocale())).slice(0,5)
}
function champions(host,api){
 const stars=api.stars()
 if(!stars.length)return
 const panel=node('section','country-stars')
 panel.append(node('h3','',lt("Främsta olympier","Leading Olympians")),node('p','portrait-subtitle',lt("Flest medaljer i urvalet, inklusive lagmedaljer.","Most medals in the selection, including team medals.")))
 const head=node('div','star-line star-head')
 for(const text of ['Idrottare','Guld','Silver','Brons','Totalt']){const label=lt(text,({Idrottare:'Athlete',Guld:'Gold',Silver:'Silver',Brons:'Bronze',Totalt:'Total'})[text]||text);const c=node('span','',label);const medal={Guld:'Gold',Silver:'Silver',Brons:'Bronze'}[text];if(medal){c.innerHTML=api.medal(medal);c.setAttribute('aria-label',label)}else if(text==='Totalt'){c.innerHTML='<span class="portrait-medal-total" aria-hidden="true">'+['Silver','Bronze','Gold'].map(api.medal).join('')+'</span>';c.setAttribute('aria-label',label);c.title=label}head.append(c)}
 panel.append(head)
 for(const p of stars){
  const btn=action('',()=>api.open(p.id))
  btn.className='star-line'
  const who=node('span','star-name')
  const thumb=node('span','portrait-star-thumb');thumb.dataset.portraitId=p.id;thumb.dataset.portraitName=p.name;thumb.setAttribute('aria-hidden','true');who.append(thumb)
  const text=node('span','portrait-star-text');text.append(node('strong','',p.name),node('small','',p.sports.map(api.translate).join(' · ')));who.append(text)
  btn.append(who)
  for(const key of ['g','s','b','total'])btn.append(node('span','',p[key]))
  btn.setAttribute('aria-label',p.name+', '+p.g+lt(' guld, ',' gold, ')+p.s+' silver, '+p.b+lt(' brons, totalt ',' bronze, total ')+p.total)
  panel.append(btn)
 }
 host.append(panel);api.mountRankPortraits?.(panel);
}
function nation(host,api){
 const {award,games,data}=renderCountryPortrait(host,api)
 const content=node('div','country-content')
 host.append(content)
 champions(content,api)
 if(!data.some(x=>x.total>0)){
  award.append(node('p','portrait-empty',lt("Inga medaljer i det valda urvalet.","No medals in the selected results.")))
  host.append(games);return
 }
 const max=Math.max(1,...data.map(x=>x.total))
 const chart=node('div','os-history')
 const rail=node('div','os-columns')
 const info=node('p','os-tip')
 info.setAttribute('aria-live','polite')
 chart.append(node('h3','',lt("Medaljer per OS","Medals by Games")),rail,info)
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
 prev.setAttribute('aria-label',lt("Föregående spel med medalj","Previous Games with a medal"))
 next.setAttribute('aria-label',lt("Nästa spel med medalj","Next Games with a medal"))
 controls.append(action(lt("Flest medaljer","Most medals"),()=>go(list.indexOf(best))),action(lt("Senaste","Latest"),()=>go(list.length-1)),prev,next)
 if(list.length>1)rail.before(controls)
 const drill=action(lt("Visa medaljörer för valt OS →","Show medallists for selected Games →"),()=>{})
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
  const description=label+' · '+x.g+lt(' guld · ',' gold · ')+x.s+' silver · '+x.b+lt(' brons',' bronze')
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
 if(rail.children.length){chart.append(drill);content.prepend(chart);go(list.length-1)}
 host.append(games)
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
  card.append(node('span','os-rank',entry.rank),flag(code,api),node('strong','',entry.name),node('span','os-breakdown',entry.g+lt(' guld · ',' gold · ')+entry.s+' silver · '+entry.b+lt(' brons',' bronze')))
  leaders.append(card)
 }
 if(leaders.children.length&&!api.filtered){
  host.append(node('h3','os-kicker',lt("Högst i medaljligan","Leading medal table")),leaders)
 }
}
export function attachCountries(body){
 const host=node('div','os-country-view')
 const main=document.querySelector('main')
 document.getElementById('summary').before(host)
 body.addEventListener('os-reset',()=>{host.replaceChildren();main.classList.remove('country-portrait-active')})
 body.addEventListener('os-nations',e=>{
  host.replaceChildren()
  if(e.detail.country){main.classList.add('country-portrait-active');nation(host,e.detail)}
  else league(host,e.detail)
 })
}
