import {verifiedTopProfile} from './top-profiles.mjs'
import {heroGames,editionKey} from './hero-games.mjs'
import {gameImages} from './game-images.mjs'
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
// Join only on a verified athlete ID and the exact Olympic edition, sport and event.
export function matchProfileResults(records,datasets){
  const key=(year,season,sport,event,id)=>JSON.stringify([String(year),season,sport,event,String(id)]);
  const matches=new Map();
  for(const d of datasets||[])for(const e of d.events||[])for(const r of e.rows||[]){
    if(!r.id)continue;
    const k=key(d.year,d.season,d.sport,e.event,r.id);
    // Ambiguous source keys are not safe to enrich.
    if(matches.has(k)){matches.set(k,null);continue;}
    matches.set(k,{title:e.title,row:r,phases:!!e.phaseFormat});
  }
  return records.map(r=>r.id?matches.get(key(r.year,r.season,r.sport,r.event,r.id))||null:null);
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
function profile(body,{records,games,name,summarize,city,venue,seasonName,loadDetails,badge,medalBadge,formatResult,openEvent}){
  const intro=body.querySelector('#athleteEnrichment')
  const metrics=body.querySelector('.profileMetrics'),facts=body.querySelector('.profileFacts')
  const tables=body.querySelectorAll(':scope > table')
  if(!intro||!metrics||tables.length!==2)return
  const [history,events]=tables
  const rows=Array.from(events.tBodies[0].rows)
  if(rows.length!==records.length)return
  const historyTitle=history.previousElementSibling,eventsTitle=events.previousElementSibling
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
  const all=element('button','','Alla resultat'),medals=element('button','','Endast medaljer')
  all.type=medals.type='button'
  const resultCount=element('span','os-result-count')
  resultCount.setAttribute('role','status')
  resultFilters.append(all,medals);resultTools.append(resultFilters,resultCount)
  eventsTitle.textContent='Tävlingsresultat'
  eventsTitle.after(resultTools)
  events.classList.add('os-athlete-results','fullResultTable','competition-result-table','profile-result-table');
  const headings=[...events.tHead.rows[0].cells].map(cell=>cell.textContent);
  const eventIndex=headings.indexOf('Gren');
  const originals=rows.map((row,i)=>({label:row.cells[eventIndex]?.textContent||records[i].event,sport:row.cells[2]?.textContent||records[i].sport,season:row.cells[1]?.textContent||seasonName(records[i].season)}));
  const header=events.tHead.rows[0];
  header.replaceChildren(...['OS','Gren','Plats','Resultat'].map(label=>{const th=element('th','',label);th.scope='col';return th;}));
  const missing=element('p','profile-result-note','');
  missing.hidden=true;
  const hasMedal=r=>['Gold','Silver','Bronze'].includes(r.medal);
  let detailed=records.map(()=>null);
  function paintRows(){
    let missingValues=false, inferred=false;
    rows.forEach((row,i)=>{
      const r=records[i],original=originals[i],match=detailed[i],detail=match?.row;
      const main=detail&&(match.phases&&detail.stage!=='final'?{...detail,...detail.qualification,stage:'qualification',medal:''}:detail);
      const isQualifier=!!(match?.phases&&detail?.stage!=='final');
      const place=main?{...main,rank:isQualifier&&hasMedal(r)?null:main.rank,medal:r.medal}:{
        rank:r.rank!=null&&String(r.rank).trim()&&Number(r.rank)>0?r.rank:null,
        medal:r.medal
      };
      // The medal belongs to the archive's verified athlete record; detailed results add rank/time.
      const year=element('td','profile-result-year',String(r.year));
      const site=typeof venue==='function'?venue([r]):'';
      const seasonLabel=site?original.season+' · '+site:original.season;
      year.append(element('span','profile-year-season',seasonLabel));
      const event=element('td','profile-result-event');
      const eventLabel=match?.title||original.label;
      const link=typeof openEvent==='function'?element('button','profile-event-link',eventLabel):element('span','os-event-label',eventLabel);
      if(typeof openEvent==='function'){
        link.type='button';link.setAttribute('aria-haspopup','dialog');link.setAttribute('aria-label','Visa resultatlista: '+eventLabel+', '+r.year+(site?' '+site:''));
        link.onclick=()=>openEvent(r,link,eventLabel);
        row.classList.add('profile-event-clickable');
        row.onclick=e=>{if(!e.target.closest('button,a,input,select,summary'))openEvent(r,link,eventLabel)};
      }
      event.append(link,element('span','profile-event-sport',original.sport),element('span','os-event-meta',r.year+' · '+seasonLabel+' · '+original.sport));
      const position=element('td','fullResultPlace');
      if(place.rank==null&&hasMedal(r)&&typeof medalBadge==='function')position.innerHTML=medalBadge(r.medal);
      else if(typeof badge==='function')position.innerHTML=badge(place);
      else position.textContent=place.rank??(hasMedal(r)?{Gold:'🥇',Silver:'🥈',Bronze:'🥉'}[r.medal]:'–');
      const result=element('td','profile-result-value',main&&formatResult?formatResult(main):'–');
      if(isQualifier)result.append(element('span','profile-phase','Kval'));
      else if(match?.phases&&detail.qualification){
        const q=detail.qualification,qValue=formatResult?formatResult(q):'–';
        if(q.rank!=null||qValue!=='–')result.append(element('span','profile-phase','Kval: '+[q.rank!=null?'plats '+q.rank:'',qValue!=='–'?qValue:''].filter(Boolean).join(' · ')));
      }
      if(!main||result.firstChild?.textContent==='–'||place.rank==null&&!hasMedal(r))missingValues=true;
      if(place.inferredRank)inferred=true;
      row.classList.toggle('os-edition-start',i===0||r.year!==records[i-1].year||r.season!==records[i-1].season);
      row.replaceChildren(year,event,position,result);
    });
    missing.textContent=[missingValues?'– = uppgift saknas i arkivet.':'',inferred?'* Placering beräknad från sluttid.':''].filter(Boolean).join(' ');
    missing.hidden=!missing.textContent;
  }
  paintRows();
  function updateResults(){
    const keep=selected?new Set(selected.indices):null
    let count=0
    rows.forEach((row,i)=>{
      row.hidden=!!(keep&&!keep.has(i)||medalsOnly&&!['Gold','Silver','Bronze'].includes(records[i].medal))
      if(!row.hidden)count++
    })
    all.setAttribute('aria-pressed',String(!medalsOnly));medals.setAttribute('aria-pressed',String(medalsOnly))
    resultCount.textContent=count===1?'1 resultatpost':count+' resultatposter'
    eventsTitle.textContent=selected?'Tävlingsresultat · '+selected.label:'Tävlingsresultat'
    empty.hidden=count!==0
  }
  all.onclick=()=>{medalsOnly=false;updateResults()}
  medals.onclick=()=>{medalsOnly=true;updateResults()}
  const empty=element('p','os-empty-results','Inga medaljer i det här urvalet.')
  empty.hidden=true;events.after(empty,missing)
  function add(label,group){
    const button=element('button','os-edition')
    button.type='button'
    const result=group?group.result:summarize({id:records[0]?.id||'',name},records)
    if(group)group.label=label;
    else button.classList.add('os-edition-all');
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
    const host=(typeof venue==='function'&&venue(g.indices.map(i=>records[i])))||heroGames.find(x=>x.id===g.year+'-'+g.season)?.city||g.game&&city(g.game)
    add((host||seasonName(g.season)+'-OS')+' '+g.year,g)
  }
  const local=verifiedTopProfile(records)
  const first=groups[0],last=groups.at(-1),medal=groups.find(g=>g.result.total)
  const peak=groups.filter(g=>g.result.total).sort((a,b)=>b.result.total-a.result.total||b.result.g-a.result.g||b.result.s-a.result.s)[0]
  if(local?.curated?.text){
    bio.before(element('p','career-lead',local.curated.text))
    bio.querySelector('.bioOpenText').textContent='Läs mer'
    bio.querySelector('.bioCloseText').textContent='Visa mindre'
  }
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
  // Medal totals remain visible without an accordion; all starts share one results table.
  const historySection=element('section','os-medal-history');
  historyTitle.before(timeline,historySection);
  historyTitle.textContent='Medaljhistorik';
  historySection.append(historyTitle);
  wrapTable(history);history.parentElement.setAttribute('aria-label','Medaljhistorik per OS');historySection.append(history.parentElement);
  const historyHeads=history.tHead?.rows[0]?.cells;
  if(historyHeads)for(let i=1;i<=3;i++)historyHeads[i].textContent=['Guld','Silver','Brons'][i-1];
  wrapTable(events);events.parentElement.setAttribute('aria-label','Tävlingsresultat');
  if(typeof loadDetails==='function')Promise.resolve().then(loadDetails).then(datasets=>{
    if(!events.isConnected)return;
    detailed=matchProfileResults(records,datasets);
    events.dataset.enriched='true';
    paintRows();
    updateResults();
  }).catch(()=>{});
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
function edition(body,{game,city,coordinates,venueText}){
  const heading=body.querySelector(':scope > h2')
  if(!heading)return
  const hero=element('section','os-host')
  const text=element('div','os-host-text')
  heading.before(hero)
  text.append(heading)
  while(hero.nextElementSibling?.tagName==='P'&&!hero.nextElementSibling.classList.contains('note'))text.append(hero.nextElementSibling)
  hero.append(text)
  const key=editionKey(game)
  const cover=heroGames.find(g=>g.id===key)
  const venue=body.querySelector('.edition-regional-map-slot')
  if(key==='1956-Equestrian'&&gameImages[key]){
    const [sheet,tile]=gameImages[key]
    const img=element('span','edition-cover')
    img.setAttribute('aria-hidden','true')
    img.style.cssText=`display:block;background-image:url('./olympic-cities/${sheet}.webp');background-size:300% 300%;background-position:${tile%3*50}% ${Math.floor(tile/3)*50}%`
    hero.prepend(img)
    hero.append(element('span','edition-credit','Historisk AI-bild'))
  }else if(cover&&!game.future){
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
      const pair=element('div','edition-pair')
      medals.before(pair)
      pair.append(medals,sweden)
    }
  }
  const nav=element('nav','edition-nav')
  nav.setAttribute('aria-label','Innehåll för '+heading.textContent)
  if(actions){nav.append(...actions.children);actions.remove()}
  for(const [label,target] of [['Sporter',sports],['Om spelen',history],['Tävlingsorter',venue]]){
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
  if(venue)Promise.all([import('./edition-regional-map.mjs'),import('./edition-reviewed-history.mjs'),import('./edition-locality-sports.mjs').catch(()=>null)]).then(([m,h,s])=>{
    if(!hero.isConnected)return
    const reviewed=h.editionReviewedHistory[key]
    if(reviewed&&history){const intro=history.querySelector('p:not(.note)');if(intro)intro.textContent=reviewed.text;const note=history.querySelector('p.note');if(note)note.textContent=reviewed.credit}
    const section=m.renderEditionRegionalMap({game,city:city(game),coordinates,venueText:reviewed?'':venueText,localities:reviewed?.localities||[],complete:reviewed?.complete===true,pointNote:reviewed?.pointNote,geographicSources:reviewed?.sources||[],localityDetails:s?.editionLocalityDetails?.[key]||null})
    if(section&&hero.isConnected){section.style.borderTop='0';section.style.marginTop='0';section.style.paddingTop='0';venue.replaceChildren(section)}
  }).catch(()=>{if(venue.isConnected)venue.append(element('p','','Kartdata kunde inte hämtas.'))})
}
export function attachDossiers(body){
  body.addEventListener('os-profile',event=>profile(body,event.detail))
  body.addEventListener('os-edition',event=>edition(body,event.detail))
}
