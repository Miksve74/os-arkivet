import {editionCity} from './locale-labels.mjs';
import {getLocale,t as lt,getFormatLocale} from './i18n.mjs';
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
 filters.setAttribute('aria-label',lt("Filtrera olympiska spel efter säsong","Filter Olympic Games by season"))
 searchWrap.before(filters)
 const originalPlaceholder=lt('Sök namn, sport, land eller år','Search name, sport, country or year')
 const gamePlaceholder=lt('Sök värdstad eller år','Search host city or year')
 for(const [value,title] of [['',lt("Alla spel","All Games")],['Summer',lt("Sommar-OS","Summer Olympics")],['Winter',lt("Vinter-OS","Winter Olympics")]]){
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
   credit.textContent=futureGame?lt("AI-vision","AI vision"):cancelled?lt("AI-illustration","AI illustration"):Number(game.year)<1960?lt("Historisk AI-bild","Historical AI image"):lt("AI-illustration","AI illustration")
   visual.append(credit)
  }
  const tag=document.createElement('span')
  tag.className='os-game-season'
  tag.textContent=game.season==='Winter'?lt("Vinter-OS","Winter Olympics"):lt("Sommar-OS","Summer Olympics")
  visual.append(tag)
  const copy=document.createElement('span')
  copy.className='os-game-copy'
  const name=document.createElement('strong')
  name.textContent=editionCity(host)+' '+game.year
  const details=document.createElement('small')
  const n=Number(game.participants)
  details.textContent=futureGame?lt("Kommande spel","Upcoming Games"):cancelled?lt("Inställt OS","Cancelled Games"):String(game.year)==='1906'?lt("Extraspelen","Intercalated Games"):Number.isFinite(n)&&n>0?n.toLocaleString(getFormatLocale())+lt(' deltagare',' participants'):game.country||lt("Olympiska spel","Olympic Games")
  copy.append(name,details)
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
   filters.hidden=true;if(search.placeholder===gamePlaceholder)search.placeholder=originalPlaceholder
   return
  }
  main.dataset.gameView='directory'
  filters.hidden=false;search.placeholder=gamePlaceholder
  for(const b of filters.children)b.setAttribute('aria-pressed',String(season.value===b.value))
  const games=getGames()
  if(games.length)results.replaceChildren(grid(games))
  else results.textContent=lt("Inga spel matchar urvalet.","No Games match the selection.")
  count.textContent=games.length+lt(' spel',' Games')
  more.hidden=true
  future.replaceChildren(grid(upcoming()))
 }
 document.body.addEventListener('os-reset',()=>queueMicrotask(update))
 Promise.resolve(ready).then(update).catch(console.error)
}
