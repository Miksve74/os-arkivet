import assert from'node:assert/strict';
import {readFileSync} from'node:fs';
import {createHash} from'node:crypto';
import {setLocale} from'../public/i18n.mjs';
import {sportPhoto,sportVisual,decorateSport,isHistoricalSport} from'../public/sport-cards.mjs';
import {sportMotion,mountSportMotion,sportMotionPresentation} from'../public/sport-motion.mjs';
const sport='Cricket',poster='./sport-images/cricket-history-1900.webp',film='./sport-motion/cricket.mp4';
const sha=p=>createHash('sha256').update(readFileSync(new URL('../public/'+p.slice(2),import.meta.url))).digest('hex');
assert.equal(sha(poster),'a968f0a326d7425c468e881b0b006806e54c621ba0592f38facdb1b8cd8ef3a3');
assert.equal(sha(film),'65a5fc7aac4c7281b284f881fbe20ecf1863652f5cc002f5280ed4133237eafb');
assert.equal(sportPhoto(sport),poster);assert.equal(sportMotion[sport],film);assert.equal(isHistoricalSport(sport),true);assert.equal(new Set(Object.values(sportMotion)).size,34);
assert.equal(sportPhoto('Basque Pelota'),'./sport-images/basque-pelota-pre-serve.webp');assert.equal(sportMotion['Basque Pelota'],'./sport-motion/basque-pelota.mp4');assert.equal(sportMotion['Tug-Of-War'],'./sport-motion/tug-of-war.mp4');assert.equal(sportMotion['Tug of War'],sportMotion['Tug-Of-War']);assert.equal(readFileSync(new URL('../public/'+film.slice(2),import.meta.url)).length,3670140);const sw=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');assert(!sw.includes('cricket.mp4'));assert(sw.includes("u.pathname.startsWith('/sport-motion/')&&u.pathname.endsWith('.mp4')"));assert.equal(sportPhoto('Roque'),'./sport-images/roque.webp');assert.equal(sportPhoto('Snowboarding'),'./sport-images/snowboard-halfpipe.webp');
const observers=[];
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.listeners={};this.className='';this.paused=true;this.style={setProperty:()=>{},removeProperty:()=>{}};this.classList={add:()=>{},remove:()=>{}}}
 append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
 setAttribute(k,v){this.attributes[k]=v}
 getAttribute(k){return this.attributes[k]??this[k]}
 removeAttribute(k){delete this.attributes[k];delete this[k]}
 addEventListener(k,f){this.listeners[k]=f}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 replaceChildren(...n){this.children=[];this.append(...n)}
 querySelector(k){return this.children.find(x=>k.startsWith('.')?x.className.split(' ').includes(k.slice(1)):x.tagName===k)||null}
 play(){this.paused=false;this.listeners.playing?.();return Promise.resolve()}
 pause(){this.paused=true;this.listeners.pause?.()}
 load(){}
}
globalThis.document={createElement:t=>new Element(t),hidden:false,addEventListener(){},removeEventListener(){}};
Object.defineProperty(globalThis,'navigator',{value:{connection:{saveData:false}},configurable:true});
globalThis.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
globalThis.IntersectionObserver=class{constructor(f){this.f=f;observers.push(this)}observe(){}disconnect(){this.closed=true}};
for(const lang of ['sv','en']){
 setLocale(lang,{reload:false});
 let vis=sportVisual(sport,[{season:'Summer'}],()=>'',{detail:true});assert.equal(vis.querySelector('img').src,poster);assert.equal(vis.querySelector('img').loading,'eager');assert.equal(vis.querySelector('.os-sport-ai').textContent,lang==='sv'?'Historisk AI-bild':'Historical AI image');
 let tile=new Element('button');tile.dataset.sport=sport;decorateSport(tile,[{season:'Summer'}],()=> '');assert.equal(tile.children[0].querySelector('img').src,poster);assert.equal(tile.children[0].querySelector('img').loading,'lazy');
 let credit=new Element('span');credit.className='sp-hero-credit';credit.textContent='still';let hero=new Element('section');hero.append(vis.querySelector('img'),credit);
 const cleanup=mountSportMotion(hero,sport),v=hero.querySelector('video');assert.equal(v.poster,sportMotionPresentation(sport).poster);assert.equal(v.preload,'none');assert.equal(v.src,undefined);assert.equal(v.loop,false);assert.equal(v.muted,true);assert.equal(v.playsInline,true);
 observers.at(-1).f([{isIntersecting:true,intersectionRatio:.5}]);assert.equal(v.src,sportMotionPresentation(sport).src);assert.equal(v.paused,false);assert.equal(credit.textContent,lang==='sv'?'Historisk AI-film':'Historical AI film');
 hero.querySelector('.sp-motion-control').onclick();assert(v.paused);cleanup();assert(!hero.querySelector('video'));assert.equal(credit.textContent,'still');
}
console.log('PASS Cricket exact unchanged poster and new video, Swedish/English sport visuals and actual mapping/lazy mount/pause/cleanup');
