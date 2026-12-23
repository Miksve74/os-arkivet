import {gameImages} from './game-images.mjs'

export function gameImageKey(game,city){
 const year=String(game.year), season=game.season
 if(year==='1956'&&season==='Summer'&&(/stockholm/i.test(city)||String(game.edition_id)==='48'))return '1956-Equestrian'
 if(year==='1940'&&season==='Summer'&&/tokyo/i.test(city))return '1940-Tokyo'
 if(year==='1940'&&season==='Winter'){
  if(/sapporo/i.test(city))return '1940-Sapporo'
  if(/moritz/i.test(city))return '1940-StMoritz'
 }
 return year+'-'+season
}

export function mountGameDirectory({main,search,searchWrap,season,results,future,count,more,getGames,upcoming,city,isCancelled,open,getMode,render,ready}){
 const filters=document.createElement('div')
 filters.className='os-seasons os-game-seasons'
 filters.hidden=true
 filters.setAttribute('role','group')
 filters.setAttribute('aria-label','Filtrera olympiska spel efter säsong')
 searchWrap.before(filters)
 const originalPlaceholder=search.placeholder
 for(const [value,title] of [['','Alla spel'],['Summer','Sommar-OS'],['Winter','Vinter-OS']]){
  const button=document.createElement('button')
  button.type='button';button.value=value;button.textContent=title
  button.onclick=()=>{season.value=value;render()}
  filters.append(button)
 }
 function card(game){
  const host=city(game),cancelled=isCancelled(game),futureGame=!!game.future
  const b=document.createElement('button')
  b.type='button';b.className='os-game-card'
  const visual=document.createElement('span')
  visual.className='os-game-picture'
  const image=gameImages[gameImageKey(game,host)]
  if(image){
   visual.style.backgroundImage='url("./olympic-cities/'+image[0]+'.webp")'
   visual.style.backgroundSize='300% 300%'
   visual.style.backgroundPosition=(image[1]%3)*50+'% '+Math.floor(image[1]/3)*50+'%'
   const credit=document.createElement('span')
   credit.className='os-game-credit'
   credit.textContent=futureGame?'AI-vision':cancelled?'AI-illustration':Number(game.year)<1960?'Historisk AI-bild':'AI-illustration'
   visual.append(credit)
  }
  const tag=document.createElement('span')
  tag.className='os-game-season'
  tag.textContent=game.season==='Winter'?'Vinter-OS':'Sommar-OS'
  visual.append(tag)
  const copy=document.createElement('span')
  copy.className='os-game-copy'
  const name=document.createElement('strong')
  name.textContent=host+' '+game.year
  const details=document.createElement('small')
  const n=Number(game.participants)
  details.textContent=futureGame?'Kommande spel':cancelled?'Inställt OS':String(game.year)==='1906'?'Extraspelen':Number.isFinite(n)&&n>0?n.toLocaleString('sv-SE')+' deltagare':game.country||'Olympiska spel'
  const arrow=document.createElement('span')
  arrow.className='os-game-arrow'
  arrow.textContent='↗';arrow.setAttribute('aria-hidden','true')
  copy.append(name,details,arrow)
  b.append(visual,copy)
  b.onclick=()=>open(game)
  return b
 }
 function grid(games){
  const el=document.createElement('div')
  el.className='os-game-grid'
  for(const game of games)el.append(card(game))
  return el
 }
 function update(){
  if(getMode()!=='games'){
   delete main.dataset.gameView
   filters.hidden=true;search.placeholder=originalPlaceholder
   return
  }
  main.dataset.gameView='directory'
  filters.hidden=false;search.placeholder='Sök värdstad eller år'
  for(const b of filters.children)b.setAttribute('aria-pressed',String(season.value===b.value))
  const games=getGames()
  if(games.length)results.replaceChildren(grid(games))
  else results.textContent='Inga spel matchar urvalet.'
  count.textContent=games.length+' spel'
  more.hidden=true
  future.replaceChildren(grid(upcoming()))
 }
 document.body.addEventListener('os-reset',()=>queueMicrotask(update))
 Promise.resolve(ready).then(update).catch(console.error)
}
