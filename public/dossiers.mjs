export function editionsFor(records, games){
  const groups=new Map()
  records.forEach((r,i)=>{
    const key=r.year+'|'+r.season
    if(!groups.has(key))groups.set(key,{year:r.year,season:r.season,indices:[],
      game:games.find(g=>String(g.year)===String(r.year)&&g.season===r.season)})
    groups.get(key).indices.push(i)
  })
  return [...groups.values()].sort((a,b)=>a.year-b.year||a.season.localeCompare(b.season))
}
function element(tag,cls,text){
  const node=document.createElement(tag)
  node.className=cls
  if(text!==undefined)node.textContent=text
  return node
}
function jumpBar(anchor,targets){
  const bar=element('div','os-jumps')
  for(const [name,target] of targets){
    if(!target)continue
    const button=element('button','',name+' ↓')
    button.onclick=()=>{
      target.tabIndex=-1
      target.focus({preventScroll:true})
      target.scrollIntoView({block:'start'})
    }
    bar.append(button)
  }
  anchor.after(bar)
}
function wrapTable(table){
  const region=element('div','os-scroll')
  region.tabIndex=0
  region.setAttribute('role','region')
  region.setAttribute('aria-label',table.previousElementSibling?.textContent||'Resultat')
  table.before(region)
  region.append(table)
}
function profile(body,{records,games,name,summarize,city,seasonName}){
  const intro=body.querySelector('#athleteEnrichment')
  const metrics=body.querySelector('.profileMetrics')
  const tables=body.querySelectorAll(':scope > table')
  if(!intro||!metrics||tables.length!==2)return
  const [history,events]=tables
  const rows=Array.from(events.tBodies[0].rows)
  if(rows.length!==records.length)return
  const historyTitle=history.previousElementSibling
  const eventsTitle=events.previousElementSibling
  const full=body.querySelector(':scope > .gamePanel')
  if(full)events.after(full)
  const timeline=element('section','os-timeline')
  const title=element('h3','','OS-karriär')
  const rail=element('div','os-rail')
  const info=element('p','os-selection')
  info.setAttribute('role','status')
  const cards=[]
  function add(label,group){
    const button=element('button','os-edition')
    const subset=group?group.indices.map(i=>records[i]):records
    const result=summarize({id:records[0]?.id||'',name},subset)
    button.append(element('strong','',label),element('span','',result.total===1?'1 medalj':result.total+' medaljer'))
    button.onclick=()=>{
      cards.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
      const keep=group?new Set(group.indices):null
      rows.forEach((row,i)=>row.hidden=!!keep&&!keep.has(i))
      info.textContent=label+' · '+result.g+' guld · '+result.s+' silver · '+result.b+' brons'
      eventsTitle.textContent=group?'Tävlingsdeltaganden · '+label:'Tävlingsdeltaganden'
    }
    cards.push(button)
    rail.append(button)
  }
  add('Alla spel')
  for(const g of editionsFor(records,games)){
    const host=g.game&&city(g.game)
    add((host||seasonName(g.season)+'-OS')+' '+g.year,g)
  }
  timeline.append(title,rail,info)
  eventsTitle.before(timeline)
  cards[0].click()
  wrapTable(history)
  wrapTable(events)
  jumpBar(intro,[['Medaljer',historyTitle],['Välj OS',timeline],['Resultat',full||eventsTitle]])
}
function edition(body,{game,city,coordinates}){
  const heading=body.querySelector(':scope > h2')
  if(!heading)return
  const hero=element('section','os-host')
  const text=element('div','os-host-text')
  heading.before(hero)
  text.append(heading)
  while(hero.nextElementSibling?.tagName==='P'&&!hero.nextElementSibling.classList.contains('note'))text.append(hero.nextElementSibling)
  hero.append(text)
  const facts=body.querySelector('.gameFacts')
  const actions=body.querySelector('.gameActions')
  const history=body.querySelector('.gameHistoryIntro')
  const venue=body.querySelector(':scope > h3:last-of-type')
  if(actions){
    const explanation=actions.nextElementSibling
    for(const button of actions.querySelectorAll('button'))button.textContent=button.textContent.replace(/^[^\p{L}]+/u,'')
    ;(facts||hero).after(actions)
    if(explanation?.classList.contains('note'))actions.after(explanation)
  }
  jumpBar(hero,[['Resultat',actions],['Historik',history],['Värdplats',venue]])
  import('./world-map.mjs').then(m=>m.hostFigure(city(game),coordinates)).then(figure=>{
    if(figure&&hero.isConnected)hero.append(figure)
  }).catch(()=>{})
}
export function attachDossiers(body){
  body.addEventListener('os-profile',event=>profile(body,event.detail))
  body.addEventListener('os-edition',event=>edition(body,event.detail))
}
