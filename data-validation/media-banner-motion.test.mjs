import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mountMediaBannerMotion,MEDIA_BANNER_MOTION} from '../public/media-page.mjs';
assert.equal(MEDIA_BANNER_MOTION,'./os-kollen-media-rewind.mp4');
const bytes=readFileSync(new URL('../public/os-kollen-media-rewind.mp4',import.meta.url));
assert.equal(createHash('sha256').update(bytes).digest('hex'),'7686de9af32693d57dacdbf7a668ad12405b8551779b4036d4c85dab8982454b');
const flush=()=>Promise.resolve().then(()=>Promise.resolve());
function fixture({reduced=false,saveData=false,hidden=true}={}){
 const videos=[],hero={children:[],prepend(v){this.children.unshift(v)}},host={hidden},dialog={open:false};
 const doc={hidden:false,listeners:{},addEventListener(n,f){this.listeners[n]=f},removeEventListener(n){delete this.listeners[n]},createElement(tag){assert.equal(tag,'video');const v={paused:true,ended:false,style:{},attrs:{},events:{},playCalls:0,pauseCalls:0,loadCalls:0,setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this[k]},addEventListener(n,f){this.events[n]=f},play(){this.playCalls++;this.paused=false;return this.blocked?Promise.reject(Error('blocked')):Promise.resolve()},pause(){this.pauseCalls++;this.paused=true},load(){this.loadCalls++},remove(){hero.children=hero.children.filter(x=>x!==this)}};videos.push(v);return v}};
 let inter,mut;const reducedQuery={matches:reduced,addEventListener(n,f){this.change=f},removeEventListener(){this.change=null}},cn={saveData,addEventListener(n,f){this.change=f},removeEventListener(){this.change=null}};
 const win={navigator:{connection:cn},matchMedia:()=>reducedQuery,IntersectionObserver:class{constructor(cb){this.cb=cb;inter=this}observe(){}disconnect(){this.off=true}},MutationObserver:class{constructor(cb){this.cb=cb;mut=this}observe(){}disconnect(){this.off=true}}};
 const controller=mountMediaBannerMotion({hero,host,dialog,doc,win});
 return {hero,host,dialog,doc,cn,reducedQuery,videos,controller,inter,mut,see(r=.9){inter.cb([{isIntersecting:r>0,intersectionRatio:r}])},change(){mut.cb()}};
}
const f=fixture();
f.see();await flush();assert.equal(f.videos.length,0,'hidden Media route must not fetch film');
f.host.hidden=false;f.change();await flush();assert.equal(f.videos.length,1);
let v=f.videos[0];assert.equal(v.src,MEDIA_BANNER_MOTION);assert.equal(v.preload,'none');assert(v.muted&&v.defaultMuted&&v.loop&&v.playsInline);assert.equal(v.attrs['aria-hidden'],'true');assert.equal(v.style.opacity,'1');
f.dialog.open=true;f.change();assert(v.paused);assert.equal(v.style.opacity,'0');assert.equal(f.hero.children.length,1);
f.dialog.open=false;f.change();await flush();assert(!v.paused);assert.equal(v.style.opacity,'1');
f.see(0);assert(v.paused);f.see(.95);await flush();assert(!v.paused);
f.doc.hidden=true;f.doc.listeners.visibilitychange();assert(v.paused);f.doc.hidden=false;f.doc.listeners.visibilitychange();await flush();assert(!v.paused);
f.host.hidden=true;f.change();assert(v.paused&&v.loadCalls===1);assert.equal(f.hero.children.length,0);assert.equal(v.src,undefined);
f.host.hidden=false;f.change();await flush();assert.equal(f.videos.length,2);v=f.videos[1];
f.reducedQuery.matches=true;f.reducedQuery.change();assert(v.paused);assert.equal(f.hero.children.length,0);
f.reducedQuery.matches=false;f.reducedQuery.change();await flush();assert.equal(f.videos.length,3);v=f.videos[2];
f.cn.saveData=true;f.cn.change();assert(v.paused);assert.equal(f.hero.children.length,0);f.cn.saveData=false;f.cn.change();await flush();
f.videos[3].events.error();assert.equal(f.hero.children.length,0);f.change();assert.equal(f.videos.length,4,'failed playback stays static, no retry loop');
f.controller.dispose();assert(f.inter.off&&f.mut.off);assert(!f.doc.listeners.visibilitychange);
for(const p of [{reduced:true,hidden:false},{saveData:true,hidden:false}]){
 const x=fixture(p);x.see();await flush();assert.equal(x.videos.length,0);x.controller.dispose();
}
const css=readFileSync(new URL('../public/media-page.css',import.meta.url),'utf8');
assert(css.includes("url('./media-banner.webp')"));assert.match(css,/media-hero-motion\{position:absolute;inset:0;[^}]*object-fit:cover/);assert(css.includes('prefers-reduced-motion:reduce'));
console.log('PASS existing silent home film exact bytes, visible-only Media banner, pause behind dialog/offscreen, no reduced-motion/data-saver download, static fallback and lifecycle.');
