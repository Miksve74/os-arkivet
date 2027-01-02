import {t} from './i18n.mjs';
import {isHistoricalSport} from './sport-cards.mjs';
import {sportMotionFormats} from './sport-motion-formats.mjs';

// A sport must have its own owner-approved, silent film. Nothing is prefetched
// on the home page or directory. The detail hero uses the exact film first frame.
export const sportMotion=Object.freeze({
  'Alpinism':'./sport-motion/alpinism.mp4',
  'Alpine Skiing':'./sport-motion/alpine-skiing.mp4',
  'Ski Jumping':'./sport-motion/ski-jumping.mp4',
  'Badminton':'./sport-motion/badminton.mp4',
  'Baseball':'./sport-motion/baseball.mp4',
  'Basketball':'./sport-motion/basketball.mp4',
  'Basque Pelota':'./sport-motion/basque-pelota.mp4',
  'Table Tennis':'./sport-motion/table-tennis.mp4',
  'Boxing':'./sport-motion/boxing.mp4',
  'Golf':'./sport-motion/golf.mp4',
  'Synchronized Swimming':'./sport-motion/artistic-swimming.mp4',
  'Synchronised Swimming':'./sport-motion/artistic-swimming.mp4',
  'Artistic Swimming':'./sport-motion/artistic-swimming.mp4',
  'Equestrianism':'./sport-motion/equestrianism.mp4',
  'Equestrian':'./sport-motion/equestrianism.mp4',
  'Cross Country Skiing':'./sport-motion/cross-country-skiing.mp4',
  'Cross-Country Skiing':'./sport-motion/cross-country-skiing.mp4',
  'Roque':'./sport-motion/roque.mp4',
  'Athletics':'./os-kollen-results-loop.mp4',
  'Curling':'./sport-motion/curling.mp4',
  'Gymnastics':'./sport-motion/gymnastics.mp4',
  'Artistic Gymnastics':'./sport-motion/gymnastics.mp4',
  'Freestyle Skiing':'./sport-motion/freestyle-skiing.mp4',
  'Wrestling':'./sport-motion/wrestling.mp4',
  'Speed Skating':'./sport-motion/speed-skating.mp4',
  'Nordic Combined':'./sport-motion/nordic-combined.mp4',
  'Bobsleigh':'./sport-motion/bobsleigh.mp4',
  'Bobsled':'./sport-motion/bobsleigh.mp4',
  'Figure Skating':'./sport-motion/figure-skating.mp4',
  'Ice Hockey':'./sport-motion/ice-hockey.mp4',
  'Luge':'./sport-motion/luge.mp4',
  'Short Track Speed Skating':'./sport-motion/short-track.mp4',
  'Ski Mountaineering':'./sport-motion/ski-mountaineering.mp4',
  'Skeleton':'./sport-motion/skeleton.mp4',
  'Snowboarding':'./sport-motion/snowboarding.mp4',
  'Biathlon':'./sport-motion/biathlon.mp4',
  'Cricket':'./sport-motion/cricket.mp4',
  'Archery':'./sport-motion/archery.mp4',
  'Handball':'./sport-motion/handball.mp4',
  'Tug-Of-War':'./sport-motion/tug-of-war.mp4',
  'Tug of War':'./sport-motion/tug-of-war.mp4',
  'Aeronautics':'./sport-motion/aeronautics.mp4',
  'Breaking':'./sport-motion/breaking.mp4',
  'Sport Climbing':'./sport-motion/sport-climbing.mp4',
  'Art Competitions':'./sport-motion/art-competitions.mp4',
  'Jeu De Paume':'./sport-motion/jeu-de-paume.mp4',
  'Diving':'./sport-motion/diving.mp4',
  'Jeu de Paume':'./sport-motion/jeu-de-paume.mp4',
  'Fencing':'./sport-motion/fencing.mp4',
  'Football':'./sport-motion/football.mp4',
  'Hockey':'./sport-motion/field-hockey.mp4',
  'Field Hockey':'./sport-motion/field-hockey.mp4',
  'Weightlifting':'./sport-motion/weightlifting.mp4',
  'Swimming':'./sport-motion/swimming.mp4',
  'Sailing':'./sport-motion/sailing.mp4',
  'Water Polo':'./sport-motion/water-polo.mp4',
  'Lacrosse':'./sport-motion/lacrosse.mp4',
  'Modern Pentathlon':'./sport-motion/modern-pentathlon.mp4'
});
// Use known display metadata, not loadedmetadata: no format jump at playback.
export function sportMotionPresentation(sport){
 const originalSrc=sportMotion[sport],format=sportMotionFormats[originalSrc];
 if(!format)return null;
 const {src,width,height,poster}=format;
 return {src,ratio:'16 / 9',width,height,poster,originalSrc};
}
export function mountSportMotion(hero,sport){
 const presentation=sportMotionPresentation(sport),still=hero?.querySelector('img');
 if(!presentation||!still)return ()=>{};
 const {src,ratio,poster}=presentation;
 // Reserve the same display frame before the first paint, even if motion is disabled.
 hero.classList.add('sp-hero-motion');hero.style.setProperty('--sp-film-ratio',ratio);
 if(still.getAttribute('src')!==poster)still.setAttribute('src',poster);
 const video=document.createElement('video');video.className='sp-hero-video';
 video.muted=true;video.defaultMuted=true;video.playsInline=true;video.setAttribute('muted','');video.setAttribute('playsinline','');
 video.preload='none';video.poster=still.getAttribute('src');video.disablePictureInPicture=true;video.controls=false;video.loop=false;video.setAttribute('aria-hidden','true');
 const control=document.createElement('button');control.type='button';control.className='sp-motion-control';
 const credit=hero.querySelector('.sp-hero-credit'),stillCredit=credit?.textContent,stillTitle=credit?.title;
 let visible=false,sourceLoaded=false,disposed=false,userPaused=false,finished=false,wantsPlay=false;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),saveData=Boolean(navigator.connection?.saveData);
 function setControl(){
  const playing=!video.paused&&!finished&&sourceLoaded;
  const label=finished?t('Spela filmen igen','Replay film'):playing?t('Pausa filmen','Pause film'):t('Spela filmen','Play film');
  control.textContent=finished?'↻':playing?'Ⅱ':'▶';control.setAttribute('aria-label',label);control.title=label;
 }
 function stillMode(){video.classList.remove('is-visible');if(credit){credit.textContent=stillCredit;credit.title=stillTitle;}}
 function filmMode(){video.classList.add('is-visible');if(credit){credit.textContent=isHistoricalSport(sport)?t('Historisk AI-film','Historical AI film'):t('AI-film','AI film');credit.title=isHistoricalSport(sport)?t('AI-genererad tidstypisk film, inte autentiskt arkivmaterial.','AI-generated period film, not authentic archive footage.'):t('AI-genererad illustration av sporten.','AI-generated illustration of the sport.');}}
 function start(manual=false){
  if(disposed||document.hidden||(!manual&&(!visible||reduce.matches||saveData||userPaused||finished)))return;
  wantsPlay=true;if(!sourceLoaded){sourceLoaded=true;video.src=src;}
  if(finished){video.currentTime=0;finished=false;}
  video.play().catch(()=>{if(!disposed){wantsPlay=false;setControl();}});setControl();
 }
 function stop(){wantsPlay=false;video.pause();setControl();}
 control.onclick=()=>{if(!video.paused||wantsPlay&&!finished){userPaused=true;stop();}else{userPaused=false;start(true);}};
 video.addEventListener('playing',()=>{if(disposed)return;wantsPlay=true;filmMode();setControl();});
 video.addEventListener('pause',()=>{wantsPlay=false;setControl();});
 video.addEventListener('ended',()=>{finished=true;wantsPlay=false;setControl();});
 video.addEventListener('error',()=>{wantsPlay=false;stillMode();sourceLoaded=false;setControl();});
 hero.append(video,control);setControl();
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.25);
  if(visible)start();else stop();
 },{threshold:[0,.25]}):null;
 if(observer)observer.observe(hero);else{visible=true;start();}
 const onVisibility=()=>document.hidden?stop():start();
 const onMotion=()=>reduce.matches?stop():start();
 document.addEventListener('visibilitychange',onVisibility);reduce.addEventListener?.('change',onMotion);
 return ()=>{disposed=true;observer?.disconnect();document.removeEventListener('visibilitychange',onVisibility);reduce.removeEventListener?.('change',onMotion);video.pause();video.removeAttribute('src');video.load();video.remove();control.remove();hero.classList.remove('sp-hero-motion');hero.style.removeProperty('--sp-film-ratio');if(credit){credit.textContent=stillCredit;credit.title=stillTitle;}};
}
