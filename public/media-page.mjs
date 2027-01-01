import {readDefaultYear,yearScope,scopedYear} from './preferences.mjs'
import {getLocale,t,getFormatLocale} from './i18n.mjs'
import {mediaLanguage,mediaDuration,mediaTitle,mediaDescription,mediaEdition} from './media-editorial-i18n.mjs'
import {listRaceReplays} from './result-page.mjs'
import {listProfileInterviews,validAudioEmbed,validPodbeanEmbed,validLibsynEmbed,validModernLibsynEmbed,validPowerpressEmbed,validRssEmbed,validAppleEmbed} from './profile-interviews.mjs'
import {topProfiles} from './top-profiles.mjs'
import {listEditionFilms} from './edition-films.mjs'
const labels=()=>({clip:t('OS-klipp','Olympic clip'),interview:t('Intervju','Interview'),podcast:t('Podd','Podcast'),documentary:t('Dokumentär','Documentary')})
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
export function mediaYears(item){
 const ids=item.editionIds?.length?item.editionIds:[item.editionId];
 const years=ids.filter(id=>typeof id==='string'&&/^\d{4}-(Summer|Winter|Equestrian)$/.test(id)).map(id=>id.slice(0,4));
 if(item.year&&/^\d{4}$/.test(String(item.year)))years.push(String(item.year));
 return [...new Set(years)];
}
export function filterMedia(items,{kind='',year='',edition='',sport='',athlete='',query=''}={}){
 const q=normalized(query).trim().split(/\s+/).filter(Boolean)
 return items.filter(item=>(!kind||item.kind===kind)&&(!year||mediaYears(item).includes(year))&&(!edition||item.edition===edition||item.editionLabels?.includes(edition))&&(!sport||item.sport===sport)&&(!athlete||item.athleteId===athlete)&&q.every(word=>normalized([item.title,item.description,item.edition,item.athlete,item.sportLabel,item.source,item.language,mediaTitle(item),mediaDescription(item),mediaEdition(item.edition),mediaLanguage(item.language)].join(' ')).includes(word)))
}
const el=(tag,cls='',value='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=value;return node}
// The same approved silent animation used on the home Media card. Keep its
// source unassigned until the hero is visible; never play behind a clip/dialog.
export const MEDIA_BANNER_MOTION='./os-kollen-media-rewind.mp4';
export function mountMediaBannerMotion({hero,host,dialog,doc=globalThis.document,win=globalThis.window}){
 if(!hero||!host||!dialog||!win?.IntersectionObserver||!win?.MutationObserver||!win?.matchMedia||!doc?.addEventListener)return {sync(){},dispose(){}};
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 const saveData=()=>Boolean(win.navigator?.connection?.saveData);
 let visible=false,failed=false,disposed=false,video=null,pending=false,token=0;
 const active=()=>!disposed&&!failed&&visible&&!host.hidden&&!dialog.open&&!doc.hidden&&!reduced.matches&&!saveData();
 function pause(){
  token++;pending=false;
  if(video){video.pause();video.style.opacity='0'}
 }
 function remove(){
  pause();
  if(video){const old=video;video=null;old.removeAttribute('src');old.load();old.remove()}
 }
 function fail(){failed=true;remove()}
 function sync(){
  if(!active()){
   if(host.hidden||disposed||reduced.matches||saveData())remove();
   else if(video)pause();
   return;
  }
  if(pending)return;
  if(!video){
   video=doc.createElement('video');video.className='media-hero-motion';video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;video.preload='none';
   video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');
   video.tabIndex=-1;video.disablePictureInPicture=true;video.poster='./media-banner.webp';video.style.opacity='0';
   const mounted=video;video.addEventListener('error',()=>{if(video===mounted)fail()});hero.prepend(video);video.src=MEDIA_BANNER_MOTION;
  }
  if(!video.paused&&!video.ended){video.style.opacity='1';return}
  const current=++token;pending=true;
  let playing;try{playing=video.play()}catch{if(current===token)fail();return}
  Promise.resolve(playing).then(()=>{
   if(current!==token)return;
   pending=false;if(active()&&video)video.style.opacity='1';else pause();
  },()=>{if(current===token){pending=false;fail()}});
 }
 const observer=new win.IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.12);sync()},{threshold:[0,.12]});
 observer.observe(hero);
 const mutation=new win.MutationObserver(sync);mutation.observe(host,{attributes:true,attributeFilter:['hidden']});mutation.observe(dialog,{attributes:true,attributeFilter:['open']});
 doc.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);if(!reduced.addEventListener)reduced.addListener?.(sync);
 win.navigator?.connection?.addEventListener?.('change',sync);
 return {sync,dispose(){disposed=true;observer.disconnect();mutation.disconnect();doc.removeEventListener('visibilitychange',sync);reduced.removeEventListener?.('change',sync);if(!reduced.removeEventListener)reduced.removeListener?.(sync);win.navigator?.connection?.removeEventListener?.('change',sync);remove()}};
}

export function mountMedia(host,{home,sportLabel,profile,event,game,onNavigation=()=>{}}){
 if(!document.getElementById('os-media-css')){
  const css=document.createElement('link');css.id='os-media-css';css.rel='stylesheet';css.href='./media-page.css';document.head.append(css)
 }
 const items=mediaEntries().map(item=>({...item,sportLabel:item.sport?sportLabel(item.sport):''}))
 const hero=el('header','media-hero'),heading=el('h1','','Media'),subtitle=el('p','',t("Olympiska ögonblick, dokumentärer, intervjuer och poddar","Olympic moments, documentaries, interviews and podcasts"))
 const heroCopy=el('div','media-hero-copy');heroCopy.append(heading,subtitle);hero.append(heroCopy,el('small','media-ai',t("AI-illustration","AI illustration")))
 const content=el('section','media-content')
 const header=el('div','media-toolbar'),tabs=el('div','media-tabs');header.append(tabs)
 let kind=''
 const types=[['',t("Allt","All")],['clip',t("OS-klipp","Olympic clips")],['documentary',t("Dokumentärer","Documentaries")],['interview',t("Intervjuer","Interviews")],['podcast',t("Poddar","Podcasts")]]
 for(const [key,name] of types){const b=el('button','',name);b.type='button';b.dataset.kind=key;b.setAttribute('aria-pressed',String(!key));b.onclick=()=>{kind=key;for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab===b));render()};tabs.append(b)}
 const filters=el('div','media-filters')
 const search=el('input');search.type='search';search.placeholder=t("Sök filmer, klipp, idrottare eller värdstad","Search films, clips, athletes or host city");search.setAttribute('aria-label',t("Sök i media","Search media"))
 function makeSelect(label,placeholder,values){
  const wrapper=el('label','media-select'),select=el('select');wrapper.append(el('span','',label),select)
  for(const [value,name] of [['',placeholder],...values]){let option=el('option','',name);option.value=value;select.append(option)}
  select.onchange=render;filters.append(wrapper);return select
 }
 filters.append(search)
 const editionLabels=[...new Map(items.filter(i=>i.year&&i.edition).sort((a,b)=>b.year-a.year).flatMap(i=>(i.editionLabels||[i.edition]).map(label=>[label,mediaEdition(label)]))).entries()];
 const combinedYears=[...new Set(items.flatMap(mediaYears))].sort((a,b)=>Number(b)-Number(a));
 // Keep exact edition choices; group by year only where multiple editions exist.
 const yearOptions=[];for(const y of combinedYears){const matches=editionLabels.filter(([label])=>label.endsWith(' '+y));if(matches.length!==1)yearOptions.push([yearScope(y),y+' · '+t('Alla spel','All Games')]);yearOptions.push(...matches)}
 for(const entry of editionLabels)if(!yearOptions.some(x=>x[0]===entry[0]))yearOptions.push(entry);
 const year=makeSelect(t('OS','Games'),t("Alla spel","All Games"),yearOptions);
 function applyDefaultYear(){const y=readDefaultYear(),matches=yearOptions.filter(([value])=>value.endsWith(' '+y));year.value=yearOptions.some(([value])=>value===yearScope(y))?yearScope(y):y&&matches.length===1?matches[0][0]:'';render()}
 const sortNames=(a,b)=>a[1].localeCompare(b[1],getFormatLocale())
 const sport=makeSelect('Sport',t("Alla sporter","All sports"),[...new Map(items.filter(i=>i.sport).map(i=>[i.sport,i.sportLabel])).entries()].sort(sortNames))
 const athlete=makeSelect(t("Idrottare","Athlete"),t("Alla idrottare","All athletes"),[...new Map(items.filter(i=>i.athleteId).map(i=>[i.athleteId,i.athlete])).entries()].sort(sortNames))
 search.oninput=render
 const reset=el('button','media-reset',t("Rensa filter","Clear filters"));reset.type='button';reset.onclick=()=>{search.value=year.value=sport.value=athlete.value='';tabs.firstElementChild.click()};filters.append(reset)
 const count=el('p','media-count');count.setAttribute('aria-live','polite')
 const grid=el('div','media-grid')
 const dialog=el('dialog','media-dialog');dialog.setAttribute('aria-labelledby','media-dialog-title')
 const close=el('button','media-close',t("Stäng ×","Close ×"));close.type='button';close.onclick=()=>dialog.close()
 const dialogHeader=el('div','media-dialog-header'),title=el('h2');title.id='media-dialog-title';dialogHeader.append(title,close)
 const player=el('div','media-player'),credit=el('p','media-credit'),related=el('div','media-related-links')
 dialog.append(dialogHeader,player,credit,related)
 let opener=null,activeItem=null,relatedNavigation=false
 dialog.addEventListener('close',()=>{if(dialog.open)return;player.replaceChildren();if(opener?.isConnected&&!host.hidden)opener.focus();opener=null;activeItem=null;const related=relatedNavigation;relatedNavigation=false;onNavigation({closed:true,related})})
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 content.append(header,filters,count,grid);host.replaceChildren(hero,content,dialog)
 const bannerMotion=mountMediaBannerMotion({hero,host,dialog});
 function play(item,button){
  opener=button;activeItem=items.indexOf(item);relatedNavigation=false;title.textContent=mediaTitle(item);credit.textContent=[item.source,mediaLanguage(item.language),mediaDuration(item.duration),mediaEdition(item.edition)].filter(Boolean).join(' · ')
  const frame=el('iframe');frame.title=mediaTitle(item);frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true
  if(item.type==='audio'&&validAudioEmbed(item.embed)){frame.src=item.embed;frame.className=validPodbeanEmbed(item.embed)?'media-audio media-podbean':validModernLibsynEmbed(item.embed)?'media-audio media-modern-libsyn':validLibsynEmbed(item.embed)?'media-audio media-libsyn':validPowerpressEmbed(item.embed)?'media-audio media-powerpress':validRssEmbed(item.embed)?'media-audio media-rss':validAppleEmbed(item.embed)?'media-audio media-apple':'media-audio'}
  else if(/^[A-Za-z0-9_-]{11}$/.test(item.id)){
   const params=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',hl:getLocale()})
   if(item.start>0)params.set('start',String(item.start))
   if(item.end>0)params.set('end',String(item.end))
   frame.src='https://www.youtube-nocookie.com/embed/'+item.id+'?'+params
  }
  player.replaceChildren();if(frame.hasAttribute('src'))player.append(frame);else player.append(el('p','',t("Inslaget kan inte spelas just nu.","This item cannot be played right now.")))
  related.replaceChildren()
  function relatedButton(label,action){
   const b=el('button','media-related',label);b.type='button';b.onclick=()=>{relatedNavigation=true;dialog.close();action()};related.append(b)
  }
  if(item.key)relatedButton(t("Visa tävlingsresultat","View results"),()=>event(item.key))
  else if(item.editionId&&game){
   const ids=item.editionIds||[item.editionId]
   ids.forEach((id,i)=>relatedButton(ids.length>1?t('Visa ','View ')+mediaEdition(item.editionLabels[i]):t("Visa OS-sidan","View Games page"),()=>game(id)))
  }else if(item.athleteId)relatedButton(t("Visa idrottarprofil","View athlete profile"),()=>profile(item.athleteId))
  if(!dialog.open)dialog.showModal();bannerMotion.sync();close.focus();onNavigation()
 }
 function render(){
  const visible=filterMedia(items,{kind,edition:scopedYear(year.value)?'':year.value,year:scopedYear(year.value),sport:sport.value,athlete:athlete.value,query:search.value})
  count.textContent=visible.length+t(' inslag',visible.length===1?' item':' items')
  const frag=document.createDocumentFragment()
  for(const item of visible){
   const card=el('article','media-card'),button=el('button','media-play');button.type='button';button.dataset.mediaIndex=String(items.indexOf(item));button.setAttribute('aria-label',t('Öppna: ','Open: ')+mediaTitle(item))
   const image=el('div','media-image'),icon=el('span','media-play-icon',item.type==='audio'?'♫':'▶');icon.setAttribute('aria-hidden','true')
   if(item.type!=='audio'&&/^[A-Za-z0-9_-]{11}$/.test(item.id)){const img=el('img');img.src='https://i.ytimg.com/vi/'+item.id+'/hqdefault.jpg';img.loading='lazy';img.alt='';img.onerror=()=>img.remove();image.append(img)}
   image.append(icon);const info=el('div','media-info');info.append(el('small','media-kind',labels()[item.kind]),el('h3','',mediaTitle(item)),el('p','',[item.athlete,mediaEdition(item.edition),item.sportLabel,mediaDuration(item.duration)].filter(Boolean).join(' · ')))
   button.append(image,info);button.onclick=()=>play(item,button);card.append(button);frag.append(card)
  }
  if(!visible.length)frag.append(el('p','media-empty',t("Inga inslag matchar dina filter.","No items match your filters.")))
  grid.replaceChildren(frag);onNavigation()
 }
 applyDefaultYear()
 return {applyDefaultYear,navigationState(){return {kind,year:year.value,sport:sport.value,athlete:athlete.value,query:search.value,item:dialog.open?activeItem:null}},restoreNavigation(state){
  if(dialog.open)dialog.close();activeItem=null;player.replaceChildren();
  kind=types.some(([key])=>key===state.kind)?state.kind:'';for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.kind===kind));
  year.value=state.year||'';sport.value=state.sport||'';athlete.value=state.athlete||'';search.value=state.query||'';render();
  if(Number.isSafeInteger(state.item)&&items[state.item]){const button=grid.querySelector('[data-media-index="'+state.item+'"]');if(button)play(items[state.item],button)}
 },close(){if(dialog.open)dialog.close();activeItem=null;player.replaceChildren();bannerMotion.sync()}}
}
