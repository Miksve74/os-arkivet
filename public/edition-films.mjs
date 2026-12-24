import {heroGames} from './hero-games.mjs'

// Verified, rights-holder-hosted documentaries. One catalog for the edition
// dossier and Media. Never substitute a different upload or assume its scope.
const verifiedFilms=[
 ['2004-Summer','gapat6kMlBU','Aten 2004 – den officiella OS-filmen','Hela den officiella filmen om sommarspelen i Aten.'],
 ['1994-Winter','O7KofJh_bp4','Lillehammer 1994 – den officiella OS-filmen','Hela den officiella filmen om vinterspelen i Lillehammer.'],
 ['1992-Summer','ck2jpaLoOMA','Barcelona 1992 – den officiella OS-filmen','En längre återblick på sommarspelen, med flera av de stora olympiska profilerna.'],
 ['1988-Winter','Ddaw1TeQOfw','Calgary 1988 – den officiella OS-filmen','Den kompletta filmen med berättelser från idrottare och tränare vid vinterspelen.'],
 ['1956-Summer','EDA5BvvtDsM','Melbourne 1956 – den officiella OS-filmen','Den restaurerade officiella filmen om spelen i Melbourne.']
]
const editions=new Map(heroGames.map(g=>[g.id,g]))
editions.set('1956-Equestrian',{id:'1956-Equestrian',city:'Stockholm',year:'1956',season:'Summer'})
export function listEditionFilms(){
 return verifiedFilms.map(([editionId,id,title,description])=>{
  const game=editions.get(editionId)
  if(!game||!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Invalid edition film: '+editionId)
  return {kind:'documentary',type:'video',editionId,year:Number(game.year),season:game.season,edition:game.city+' '+game.year,id,title,description,source:'Olympic Games · YouTube',start:0}
 })
}
export function filmsForEdition(id){return listEditionFilms().filter(f=>f.editionId===id)}
const el=(tag,cls='',value='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=value;return n}
export function mountEditionFilms(root,editionId){
 const items=filmsForEdition(editionId)
 if(!items.length)return null
 if(!document.getElementById('os-edition-films-css')){
  const css=document.createElement('link');css.id='os-edition-films-css';css.rel='stylesheet';css.href='./edition-films.css';document.head.append(css)
 }
 root.querySelector('.edition-films')?.remove()
 const section=el('section','gamePanel edition-films')
 section.setAttribute('aria-label','Dokumentärer och OS-filmer')
 const heading=el('h3','','Dokumentärer & OS-filmer')
 const grid=el('div','edition-film-grid'),player=el('div','edition-film-player')
 let active=null
 player.hidden=true
 function close(focus=false){
  const button=active;active=null;player.replaceChildren();player.hidden=true
  if(button){button.setAttribute('aria-expanded','false');if(focus)button.focus()}
 }
 for(const item of items){
  const button=el('button','edition-film-card');button.type='button';button.setAttribute('aria-expanded','false')
  button.setAttribute('aria-label','Spela: '+item.title)
  const visual=el('span','edition-film-visual'),img=el('img');img.src='https://i.ytimg.com/vi/'+item.id+'/hqdefault.jpg';img.alt='';img.loading='lazy';img.onerror=()=>img.remove()
  const icon=el('span','edition-film-icon','▶');icon.setAttribute('aria-hidden','true');visual.append(img,icon)
  const copy=el('span','edition-film-copy');copy.append(el('span','edition-film-label','Officiell OS-film'),el('strong','',item.title),el('span','edition-film-description',item.description));button.append(visual,copy)
  button.onclick=()=>{
   if(active===button){close(true);return}
   close();active=button;button.setAttribute('aria-expanded','true')
   const header=el('div','edition-film-player-header'),title=el('strong','',item.title),stop=el('button','','Stäng ×');stop.type='button';stop.onclick=()=>close(true);header.append(title,stop)
   const frame=el('iframe');frame.title=item.title;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin'
   frame.src='https://www.youtube-nocookie.com/embed/'+item.id+'?autoplay=1&playsinline=1&rel=0&hl=sv'
   player.append(header,frame,el('p','edition-film-credit',item.source));player.hidden=false
   stop.focus({preventScroll:true});player.scrollIntoView({block:'nearest'})
  }
  grid.append(button)
 }
 section.append(heading,grid,player)
 const history=root.querySelector('.gameHistoryIntro')
 if(history)history.before(section)
 else root.querySelector('.os-host')?.after(section)
 if(!section.isConnected)root.append(section)
 const nav=root.querySelector('.edition-nav')
 if(nav){
  const jump=el('button','','Dokumentärer');jump.type='button';jump.onclick=()=>{section.tabIndex=-1;section.focus({preventScroll:true});section.scrollIntoView({block:'start'})};nav.append(jump)
 }
 return {close}
}
