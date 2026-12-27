import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const source=readFileSync(new URL('../public/premium.js',import.meta.url),'utf8')
const sw=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8')
const mp4=readFileSync(new URL('../public/os-kollen-results-loop.mp4',import.meta.url))
assert.equal(mp4.length,610001)
assert.equal(createHash('sha256').update(mp4).digest('hex'),'d16ab263eb1366395dca9038a5448821c5323de2e78f60b64a320fab925ccd3d')
assert.ok(source.includes('mountResultsCardLoop({card:get(\'.features [data-go="results"]\')'))
assert.ok(source.includes('<button data-go="results"><img'))
assert.ok(sw.includes("if(u.pathname==='/os-kollen-results-loop.mp4')return;"))
assert.ok(!sw.slice(0,sw.indexOf("self.addEventListener('install'")).includes('os-kollen-results-loop.mp4'))
const mount=new Function(source.slice(source.indexOf('function mountResultsCardLoop('),source.indexOf('slide(0)\nmountResultsCardLoop('))+'\nreturn mountResultsCardLoop')()
let intersection,mutation,visibility,change,idle,requests=0,plays=0,pauses=0,removed=0,created=0
let video,deny=false
const reduced={matches:false,addEventListener:(e,fn)=>change=fn,removeEventListener(){}}
const doc={hidden:false,addEventListener:(e,fn)=>visibility=fn,removeEventListener(){},createElement(tag){assert.equal(tag,'video');created++;video={paused:true,style:{},setAttribute(){},addEventListener:(e,fn)=>video.error=fn,removeAttribute(){},load(){},remove(){removed++},play(){plays++;if(deny)return Promise.reject(new Error('Autoplay denied'));this.paused=false;return Promise.resolve()},pause(){pauses++;this.paused=true},set src(v){requests++;assert.equal(v,'./os-kollen-results-loop.mp4')}};return video}}
const win={IntersectionObserver:class{constructor(cb){intersection=cb}observe(){}disconnect(){}},MutationObserver:class{constructor(cb){mutation=cb}observe(){}disconnect(){}},matchMedia:()=>reduced,requestIdleCallback(fn){idle=fn;return 1},cancelIdleCallback(){idle=null}}
const home={hidden:true},hero={dataset:{imageReady:'false'}},dialog={open:false},card={append(){}}
const stop=mount({card,home,hero,dialog,doc,win})
const tick=async()=>{const fn=idle;idle=null;fn?.();await Promise.resolve()}
intersection([{isIntersecting:true,intersectionRatio:.5}])
assert.equal(requests,0);assert.equal(idle,undefined)
hero.dataset.imageReady='true';mutation();assert.equal(requests,0);assert.equal(idle,undefined)
home.hidden=false;mutation();assert.ok(idle);assert.equal(requests,0)
await tick();assert.equal(requests,1);assert.equal(plays,1);assert.equal(video.muted,true);assert.equal(video.playsInline,true);assert.equal(video.loop,true);assert.equal(video.preload,'none');assert.equal(video.style.opacity,'1')
doc.hidden=true;visibility();assert.ok(video.paused);assert.equal(video.style.opacity,'0')
doc.hidden=false;visibility();await tick();assert.equal(plays,2)
home.hidden=true;mutation();assert.ok(video.paused)
home.hidden=false;mutation();await tick();assert.equal(requests,1)
dialog.open=true;mutation();assert.ok(video.paused)
dialog.open=false;mutation();intersection([{isIntersecting:false,intersectionRatio:0}]);assert.equal(idle,null)
reduced.matches=true;change();assert.equal(removed,1)
intersection([{isIntersecting:true,intersectionRatio:1}]);await tick();assert.equal(requests,1)
reduced.matches=false;change();await tick();assert.equal(requests,2)
video.error();assert.equal(removed,2);mutation();await tick();assert.equal(requests,2)
stop();assert.ok(pauses>0)
// Safari/browser autoplay denial must leave the image and card label intact.
deny=true;const stopDenied=mount({card,home,hero,dialog,doc,win})
intersection([{isIntersecting:true,intersectionRatio:1}]);await tick();assert.equal(requests,3);assert.equal(removed,3);assert.equal(video.style.opacity,'0');stopDenied()
console.log('Result card loop: exact MP4, readiness/idle/visibility, pause/resume, reduced motion, error fallback')
