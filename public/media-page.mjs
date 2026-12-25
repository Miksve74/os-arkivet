import {listRaceReplays} from './result-page.mjs'
import {listProfileInterviews,validAcastEmbed} from './profile-interviews.mjs'
import {topProfiles} from './top-profiles.mjs'
import {listEditionFilms} from './edition-films.mjs'
const labels={clip:'OS-klipp',interview:'Intervju',podcast:'Podd',documentary:'Dokumentär'}
const normalized=value=>String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'o')
// Prefer the most recent explicitly associated Olympic edition, not the upload date.
export function documentaryYear(item){
 const ids=item.editionIds?.length?item.editionIds:[item.editionId]
 const years=ids.map(id=>typeof id==='string'?id.match(/^(\d{4})-(?:Summer|Winter|Equestrian)$/)?.[1]:null).filter(Boolean).map(Number)
 const fallback=Number(item.year)
 if(!years.length&&Number.isInteger(fallback)&&fallback>0&&fallback<10000)years.push(fallback)
 return Math.max(0,...years)
}
export function sortDocumentaries(items){
 // ECMAScript stable sort preserves catalogue order for films of the same year.
 return [...items].sort((a,b)=>documentaryYear(b)-documentaryYear(a))
}
export function mediaEntries(){
 const profiles=new Map(Object.entries(topProfiles).map(([id,p])=>[p.qid,{athleteId:id,athlete:p.curated?.title||p.name,sport:p.sport}]))
 return [...listRaceReplays().sort((a,b)=>b.year-a.year),...sortDocumentaries(listEditionFilms()),...listProfileInterviews().map(item=>({...item,...profiles.get(item.qid)}))]
}
export function filterMedia(items,{kind='',year='',edition='',sport='',athlete='',query=''}={}){
 const q=normalized(query).trim().split(/\s+/).filter(Boolean)
 return items.filter(item=>(!kind||item.kind===kind)&&(!year||String(item.year)===year)&&(!edition||item.edition===edition||item.editionLabels?.includes(edition))&&(!sport||item.sport===sport)&&(!athlete||item.athleteId===athlete)&&q.every(word=>normalized([item.title,item.description,item.edition,item.athlete,item.sportLabel,item.source,item.language].join(' ')).includes(word)))
}
const el=(tag,cls='',value='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=value;return node}
export function mountMedia(host,{home,sportLabel,profile,event,game}){
 if(!document.getElementById('os-media-css')){
  const css=document.createElement('link');css.id='os-media-css';css.rel='stylesheet';css.href='./media-page.css';document.head.append(css)
 }
 const items=mediaEntries().map(item=>({...item,sportLabel:item.sport?sportLabel(item.sport):''}))
 const hero=el('header','media-hero'),heading=el('h1','','Media'),subtitle=el('p','','Olympiska ögonblick, dokumentärer, intervjuer och poddar')
 const heroCopy=el('div','media-hero-copy');heroCopy.append(heading,subtitle);hero.append(heroCopy,el('small','media-ai','AI-illustration'))
 const content=el('section','media-content')
 const header=el('div','media-toolbar'),tabs=el('div','media-tabs'),homeButton=el('button','media-back','← Startsidan')
 homeButton.type='button';homeButton.onclick=home;header.append(tabs,homeButton)
 let kind=''
 const types=[['','Allt'],['clip','OS-klipp'],['documentary','Dokumentärer'],['interview','Intervjuer'],['podcast','Poddar']]
 for(const [key,name] of types){const b=el('button','',name);b.type='button';b.dataset.kind=key;b.setAttribute('aria-pressed',String(!key));b.onclick=()=>{kind=key;for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab===b));render()};tabs.append(b)}
 const filters=el('div','media-filters')
 const search=el('input');search.type='search';search.placeholder='Sök filmer, klipp, idrottare eller värdstad';search.setAttribute('aria-label','Sök i media')
 function makeSelect(label,placeholder,values){
  const wrapper=el('label','media-select'),select=el('select');wrapper.append(el('span','',label),select)
  for(const [value,name] of [['',placeholder],...values]){let option=el('option','',name);option.value=value;select.append(option)}
  select.onchange=render;filters.append(wrapper);return select
 }
 filters.append(search)
 const year=makeSelect('OS','Alla spel',[...new Map(items.filter(i=>i.year&&i.edition).sort((a,b)=>b.year-a.year).flatMap(i=>(i.editionLabels||[i.edition]).map(label=>[label,label]))).entries()])
 const sortNames=(a,b)=>a[1].localeCompare(b[1],'sv')
 const sport=makeSelect('Sport','Alla sporter',[...new Map(items.filter(i=>i.sport).map(i=>[i.sport,i.sportLabel])).entries()].sort(sortNames))
 const athlete=makeSelect('Idrottare','Alla idrottare',[...new Map(items.filter(i=>i.athleteId).map(i=>[i.athleteId,i.athlete])).entries()].sort(sortNames))
 search.oninput=render
 const reset=el('button','media-reset','Rensa filter');reset.type='button';reset.onclick=()=>{search.value=year.value=sport.value=athlete.value='';tabs.firstElementChild.click()};filters.append(reset)
 const count=el('p','media-count');count.setAttribute('aria-live','polite')
 const grid=el('div','media-grid')
 const dialog=el('dialog','media-dialog');dialog.setAttribute('aria-labelledby','media-dialog-title')
 const close=el('button','media-close','Stäng ×');close.type='button';close.onclick=()=>dialog.close()
 const dialogHeader=el('div','media-dialog-header'),title=el('h2');title.id='media-dialog-title';dialogHeader.append(title,close)
 const player=el('div','media-player'),credit=el('p','media-credit'),related=el('div','media-related-links')
 dialog.append(dialogHeader,player,credit,related)
 let opener=null
 dialog.addEventListener('close',()=>{player.replaceChildren();if(opener?.isConnected&&!host.hidden)opener.focus();opener=null})
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 content.append(header,filters,count,grid);host.replaceChildren(hero,content,dialog)
 function play(item,button){
  opener=button;title.textContent=item.title;credit.textContent=[item.source,item.language,item.duration,item.edition].filter(Boolean).join(' · ')
  const frame=el('iframe');frame.title=item.title;frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true
  if(item.type==='audio'&&validAcastEmbed(item.embed)){frame.src=item.embed;frame.className='media-audio'}
  else if(/^[A-Za-z0-9_-]{11}$/.test(item.id)){
   const params=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',hl:'sv'})
   if(item.start>0)params.set('start',String(item.start))
   if(item.end>0)params.set('end',String(item.end))
   frame.src='https://www.youtube-nocookie.com/embed/'+item.id+'?'+params
  }
  player.replaceChildren();if(frame.hasAttribute('src'))player.append(frame);else player.append(el('p','','Inslaget kan inte spelas just nu.'))
  related.replaceChildren()
  function relatedButton(label,action){
   const b=el('button','media-related',label);b.type='button';b.onclick=()=>{dialog.close();action()};related.append(b)
  }
  if(item.key)relatedButton('Visa tävlingsresultat',()=>event(item.key))
  else if(item.editionId&&game){
   const ids=item.editionIds||[item.editionId]
   ids.forEach((id,i)=>relatedButton(ids.length>1?'Visa '+item.editionLabels[i]:'Visa OS-sidan',()=>game(id)))
  }else if(item.athleteId)relatedButton('Visa idrottarprofil',()=>profile(item.athleteId))
  dialog.showModal();close.focus()
 }
 function render(){
  const visible=filterMedia(items,{kind,edition:year.value,sport:sport.value,athlete:athlete.value,query:search.value})
  count.textContent=visible.length+' inslag'
  const frag=document.createDocumentFragment()
  for(const item of visible){
   const card=el('article','media-card'),button=el('button','media-play');button.type='button';button.setAttribute('aria-label','Öppna: '+item.title)
   const image=el('div','media-image'),icon=el('span','media-play-icon',item.type==='audio'?'♫':'▶');icon.setAttribute('aria-hidden','true')
   if(item.type!=='audio'&&/^[A-Za-z0-9_-]{11}$/.test(item.id)){const img=el('img');img.src='https://i.ytimg.com/vi/'+item.id+'/hqdefault.jpg';img.loading='lazy';img.alt='';img.onerror=()=>img.remove();image.append(img)}
   image.append(icon);const info=el('div','media-info');info.append(el('small','media-kind',labels[item.kind]),el('h3','',item.title),el('p','',[item.athlete,item.edition,item.sportLabel,item.duration].filter(Boolean).join(' · ')))
   button.append(image,info);button.onclick=()=>play(item,button);card.append(button);frag.append(card)
  }
  if(!visible.length)frag.append(el('p','media-empty','Inga inslag matchar dina filter.'))
  grid.replaceChildren(frag)
 }
 render()
 return {close(){if(dialog.open)dialog.close();player.replaceChildren()}}
}
