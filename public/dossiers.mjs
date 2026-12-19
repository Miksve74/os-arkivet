import {verifiedTopProfile} from './top-profiles.mjs'
import {heroGames} from './hero-games.mjs'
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
  const metrics=body.querySelector('.profileMetrics'),facts=body.querySelector('.profileFacts')
  const tables=body.querySelectorAll(':scope > table')
  if(!intro||!metrics||tables.length!==2)return
  const [history,events]=tables
  const rows=Array.from(events.tBodies[0].rows)
  if(rows.length!==records.length)return
  const historyTitle=history.previousElementSibling,eventsTitle=events.previousElementSibling
  const full=body.querySelector(':scope > .gamePanel')
  const bio=intro.querySelector('[data-bio-details]'),credits=intro.querySelector('[data-bio-credits]')
  // Keep the original bio root intact: the asynchronous enrichment uses its descendants.
  if(facts)intro.querySelector('.athleteBioHead').append(facts)
  const controls=element('div','os-profile-actions')
  intro.append(metrics,controls,bio,credits)
  intro.classList.add('os-athlete-intro')
  const timeline=element('section','os-timeline')
  const title=element('h3','','OS-karriär')
  const rail=element('div','os-rail')
  rail.setAttribute('aria-label','Välj olympiska spel')
  const info=element('p','os-selection')
  info.setAttribute('role','status')
  const cards=[]
  const groups=editionsFor(records,games).map(g=>({...g,result:summarize({id:records[0]?.id||'',name},g.indices.map(i=>records[i]))}))
  const maxMedals=Math.max(1,...groups.map(g=>g.result.total))
  let selected=null,medalsOnly=false
  const resultTools=element('div','os-result-tools')
  const resultFilters=element('div','os-result-filters')
  const all=element('button','','Alla starter'),medals=element('button','','Endast medaljer')
  all.type=medals.type='button'
  const resultCount=element('span','os-result-count')
  resultCount.setAttribute('role','status')
  resultFilters.append(all,medals);resultTools.append(resultFilters,resultCount)
  eventsTitle.textContent='Tävlingsresultat'
  eventsTitle.after(resultTools)
  events.classList.add('os-athlete-results')
  const headings=[...events.tHead.rows[0].cells].map(cell=>cell.textContent)
  const medalIndex=headings.indexOf('Medalj'),eventIndex=headings.indexOf('Gren')
  rows.forEach((row,i)=>{
    const r=records[i],cell=row.cells[eventIndex]
    row.classList.toggle('os-edition-start',i===0||r.year!==records[i-1].year||r.season!==records[i-1].season)
    if(cell){
      const label=element('span','os-event-label',cell.textContent)
      const metadata=element('span','os-event-meta',[row.cells[0].textContent,row.cells[1].textContent,row.cells[2].textContent].join(' · '))
      cell.replaceChildren(label,metadata)
    }
    const award=row.cells[medalIndex],type={Gold:'gold',Silver:'silver',Bronze:'bronze'}[r.medal]
    if(award&&type){const chip=element('span','os-award-chip '+type,{Gold:'Guld',Silver:'Silver',Bronze:'Brons'}[r.medal]);award.replaceChildren(chip)}
    if(award&&!award.textContent.trim())award.textContent='–'
  })
  function updateResults(){
    const keep=selected?new Set(selected.indices):null
    let count=0
    rows.forEach((row,i)=>{
      row.hidden=!!(keep&&!keep.has(i)||medalsOnly&&!['Gold','Silver','Bronze'].includes(records[i].medal))
      if(!row.hidden)count++
    })
    all.setAttribute('aria-pressed',String(!medalsOnly));medals.setAttribute('aria-pressed',String(medalsOnly))
    resultCount.textContent=count===1?'1 start':count+' starter'
    eventsTitle.textContent=selected?'Tävlingsresultat · '+selected.label:'Tävlingsresultat'
    empty.hidden=count!==0
  }
  all.onclick=()=>{medalsOnly=false;updateResults()}
  medals.onclick=()=>{medalsOnly=true;updateResults()}
  const empty=element('p','os-empty-results','Inga medaljer i det här urvalet.')
  empty.hidden=true;events.after(empty)
  function add(label,group){
    const button=element('button','os-edition')
    button.type='button'
    const result=group?group.result:summarize({id:records[0]?.id||'',name},records)
    if(group){
      group.label=label
      const graphic=heroGames.find(g=>g.id===group.year+'-'+group.season)
      if(graphic){
        const picture=element('span','os-edition-picture')
        const image=element('img','','');image.src='./'+graphic.image;image.alt='';image.loading='lazy';image.decoding='async'
        image.onerror=()=>picture.classList.add('missing')
        picture.append(image,element('span','os-edition-ai','AI-illustration'))
        button.append(picture)
      }
    }else button.classList.add('os-edition-all')
    const content=element('span','os-edition-content')
    content.append(element('strong','os-edition-name',label))
    const count=element('span','os-edition-total',String(result.total))
    count.append(element('span','os-edition-unit',result.total===1?'medalj':'medaljer'))
    content.append(count)
    if(group){
      const track=element('span','os-edition-track')
      for(const [color,value] of [['g',result.g],['s',result.s],['b',result.b]]){
        if(!value)continue
        const part=element('span','os-'+color);part.style.width=(100*value/maxMedals)+'%';track.append(part)
      }
      track.setAttribute('aria-hidden','true');content.append(track)
      const breakdown=element('span','os-edition-breakdown')
      for(const [color,value,word] of [['g',result.g,'guld'],['s',result.s,'silver'],['b',result.b,'brons']]){
        const token=element('span','os-medal-token '+color,String(value));token.title=word;token.setAttribute('aria-label',value+' '+word);breakdown.append(token)
      }
      content.append(breakdown)
    }
    button.append(content)
    button.setAttribute('aria-label',label+' · '+result.total+' medaljer · '+result.g+' guld · '+result.s+' silver · '+result.b+' brons')
    button.onclick=()=>{
      cards.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
      selected=group||null
      prev.disabled=!selected
      next.disabled=selected===last||!groups.length
      for(const m of milestones.children)m.setAttribute('aria-pressed',String(m.dataset.index===String(groups.indexOf(selected))))
      info.textContent=label+' · '+result.g+' guld · '+result.s+' silver · '+result.b+' brons'
      updateResults()
    }
    cards.push(button)
    rail.append(button)
  }
  add('Alla spel')
  for(const g of groups){
    const host=heroGames.find(x=>x.id===g.year+'-'+g.season)?.city||g.game&&city(g.game)
    add((host||seasonName(g.season)+'-OS')+' '+g.year,g)
  }
  const local=verifiedTopProfile(records)
  const first=groups[0],last=groups.at(-1),medal=groups.find(g=>g.result.total)
  const peak=groups.filter(g=>g.result.total).sort((a,b)=>b.result.total-a.result.total||b.result.g-a.result.g||b.result.s-a.result.s)[0]
  const lead=element('p','career-lead')
  if(local?.curated?.text){
    lead.textContent=local.curated.text
    lead.classList.add('curated-lead')
  }else if(first){
    const period=groups.length===1?'Ett OS i arkivet, '+first.label:groups.length+' OS från '+first.label+' till '+last.label
    lead.textContent=period+'. '+(peak?'Flest medaljer i '+peak.label+', '+peak.result.total+' varav '+peak.result.g+' guld.':'Inga registrerade OS-medaljer.')
  }
  bio.before(lead)
  const milestones=element('div','career-milestones')
  const steps=element('div','career-steps')
  const prev=element('button','','‹'),next=element('button','','›')
  prev.type=next.type='button'
  prev.setAttribute('aria-label','Föregående OS i karriären')
  next.setAttribute('aria-label','Nästa OS i karriären')
  steps.append(prev,next)
  const heading=element('div','career-heading')
  heading.append(title,steps)
  function navigate(i){
    const button=cards[i]
    if(!button)return
    button.click()
    const box=button.getBoundingClientRect(),frame=rail.getBoundingClientRect()
    rail.scrollLeft+=box.left-frame.left-(frame.width-box.width)/2
  }
  prev.onclick=()=>navigate(groups.indexOf(selected))
  next.onclick=()=>navigate(groups.indexOf(selected)+2)
  if(groups.length>1){
    const items=new Map()
    for(const [text,g] of [['OS-debut',first],['Första medalj',medal],['Flest medaljer',peak],['Senaste OS',last]]){
      if(!g)continue
      if(!items.has(g))items.set(g,[])
      items.get(g).push(text)
    }
    for(const g of groups){
      if(!items.has(g))continue
      const btn=element('button','career-stop')
      btn.type='button';btn.dataset.index=String(groups.indexOf(g))
      btn.append(element('span','',items.get(g).join(' · ')),element('strong','',g.label),
        element('small','',g.result.total+' '+(g.result.total===1?'medalj':'medaljer')+(g.result.g?' · '+g.result.g+' guld':'')))
      btn.onclick=()=>navigate(groups.indexOf(g)+1)
      milestones.append(btn)
    }
  }
  timeline.append(heading,milestones,rail,info)
  // The graph and game selector replace the duplicate default table; accessible
  // exact figures are still available in the expandable medal table.
  const historyDetails=element('details','os-medal-history')
  historyDetails.append(element('summary','','Medaljhistorik i tabell'))
  historyTitle.before(timeline,historyDetails)
  historyTitle.remove()
  wrapTable(history);history.parentElement.setAttribute('aria-label','Medaljhistorik per OS');historyDetails.append(history.parentElement)
  wrapTable(events);events.parentElement.setAttribute('aria-label','Tävlingsresultat')
  if(full)empty.after(full)
  cards[0].click()
  function jump(label,target,open=false){
    const b=element('button','',label);b.type='button'
    b.onclick=()=>{if(open)target.open=true;target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'})}
    controls.append(b)
  }
  jump('OS-karriär',timeline)
  jump('Resultat',eventsTitle)
  jump(local?.curated?'Biografi':'Fakta',bio,true)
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
  const cover=heroGames.find(g=>g.id===game.year+'-'+game.season)
  const venue=body.querySelector(':scope > h3:last-of-type')
  if(cover&&!game.future){
    const img=element('img','edition-cover')
    img.alt=''
    img.fetchPriority='high'
    img.onerror=()=>{img.remove();credit.remove()}
    const credit=element('span','edition-credit','AI-illustration')
    hero.prepend(img)
    hero.append(credit)
    img.src=cover.image
    heading.textContent=cover.city+' '+game.year
  }
  const actions=body.querySelector('.gameActions')
  const history=body.querySelector('.gameHistoryIntro')
  const medals=body.querySelector('.editionMedalScroll')?.closest('section')
  const sweden=body.querySelector('.gameSweden')
  const people=body.querySelector('.gameProfileList')?.closest('section')
  const sports=body.querySelector('.gameSportList')
  if(actions){
    const note=actions.nextElementSibling
    if(note?.classList.contains('note'))note.remove()
    for(const button of actions.querySelectorAll('button'))button.textContent=button.textContent.replace(/^[^\p{L}]+/u,'')
  }
  if(history&&venue)venue.before(history)
  if(medals){
    medals.querySelector('h3').textContent='Medaljligan'
    const headers=medals.querySelectorAll('th')
    ;['Guld','Silver','Brons'].forEach((label,i)=>{
      const th=headers[i+2]
      th.textContent=''
      th.append(element('span','edition-metal m'+i,label))
      th.setAttribute('aria-label',label)
    })
    medals.querySelector('.editionMedalScroll').setAttribute('tabindex','0')
    if(sweden){
      sweden.querySelector('h3').textContent='Sverige vid spelen'
      const pair=element('div','edition-pair')
      medals.before(pair)
      pair.append(medals,sweden)
    }
  }
  if(people){
    people.querySelector('h3').textContent='Främsta medaljörerna'
    for(const row of people.querySelectorAll('.gameProfileMedals')){
      const values=row.textContent.match(/\d+/g)
      if(values?.length!==3)continue
      row.replaceChildren(...values.map((n,i)=>{
        const value=element('span','edition-metal m'+i,n)
        value.setAttribute('aria-label',n+' '+['guld','silver','brons'][i])
        return value
      }))
    }
  }
  const nav=element('nav','edition-nav')
  nav.setAttribute('aria-label','Innehåll för '+heading.textContent)
  if(actions){nav.append(...actions.children);actions.remove()}
  for(const [label,target] of [['Sporter',sports],['Historik',history],['Värdplats',venue]]){
    if(!target)continue
    const btn=element('button','',label)
    btn.type='button'
    btn.onclick=()=>{
      if(target===sports)target.open=true
      const focus=target===sports?target.querySelector('summary'):target
      focus.tabIndex=target===sports?0:-1
      focus.focus({preventScroll:true})
      target.scrollIntoView({block:'start'})
    }
    nav.append(btn)
  }
  if(nav.childElementCount)hero.after(nav)
  if(venue)import('./world-map.mjs').then(m=>m.hostFigure(city(game),coordinates)).then(figure=>{
    if(figure&&hero.isConnected){figure.classList.add('edition-city');venue.after(figure)}
  }).catch(()=>{})
}
export function attachDossiers(body){
  body.addEventListener('os-profile',event=>profile(body,event.detail))
  body.addEventListener('os-edition',event=>edition(body,event.detail))
}
