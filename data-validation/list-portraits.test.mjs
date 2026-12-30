import assert from 'node:assert/strict';
import {createListPortraitLoader} from '../public/list-portraits.mjs';
const observers=[];class FakeObserver{constructor(fn){this.fn=fn;this.observed=[];observers.push(this)}observe(f){this.observed.push(f)}disconnect(){this.observed=[]}show(f,visible=true){this.fn([{target:f,isIntersecting:visible}])}}
class FakeImage{set src(s){this.url=s;queueMicrotask(()=>this.onload?.())}}
globalThis.Image=FakeImage;globalThis.document={hidden:false};
const frame=(id)=>({isConnected:true,dataset:{portraitId:id},replaceChildren(img){this.image=img}}),root=(...frames)=>({isConnected:true,querySelectorAll:()=>frames});
const p=id=>({id,records:[{id:id.slice(3)}]});let calls=[],settle=()=>new Promise(r=>setTimeout(r,0)),credits=[],pending=[];
const mount=createListPortraitLoader({lookup:id=>id==='id:9'?{id,records:[{id:'wrong'}]}:p(id),peek:person=>person.id==='id:1'?{src:'local'}:null,resolve:async(person)=>{calls.push(person.id);return new Promise(r=>pending.push(r))},observer:FakeObserver,now:()=>1,maxAttempts:3});
const a=frame('id:1'),b=frame('id:2'),c=frame('id:2'),d=frame('id:3'),bad=frame('id:9'),other=frame('not-id'),r=root(a,b,c,d,bad,other);mount(r,(f,photo)=>credits.push([f.dataset.portraitId,photo.src]));const io=observers.at(-1);assert.equal(calls.length,0);io.show(a);await settle();assert.equal(a.image.url,'local');assert.equal(calls.length,0);io.show(b);io.show(c);io.show(d);io.show(bad);io.show(other);await settle();assert.deepEqual(calls,['id:2','id:3']);pending[0]({src:'licensed'});pending[1]({src:'illustration',illustration:true});await settle();assert.equal(b.image.url,'licensed');assert.equal(c.image.url,'licensed');assert.equal(d.image,undefined);assert.deepEqual(credits.map(x=>x[0]),['id:1','id:2','id:2']);
const e=frame('id:2'),f=frame('id:4'),g=frame('id:5'),r2=root(e,f,g);r.isConnected=false;mount(r2);const io2=observers.at(-1);assert.equal(io.observed.length,0);io2.show(e);io2.show(f);io2.show(g);await settle();assert.equal(e.image.url,'licensed');assert.deepEqual(calls,['id:2','id:3','id:4']);pending[2]({src:'late'});io2.show(f,false);await settle();assert(!f.image);console.log('LIST PORTRAIT: visibility, exact identity, cached/local, deduplication, bounded concurrency/budget, illustration rejection and disconnected cleanup PASS');
import {verifiedListSeed} from '../public/athlete-profile.js';
const seed={name:'Verified Athlete',sport:'Shooting',nocs:['SWE'],qid:'Q99999',photo:{src:'./athlete-portraits/Q99999.webp',file:'Verified.jpg',author:'Verified Photographer',short:'CC BY-SA 4.0',url:'https://creativecommons.org/licenses/by-sa/4.0/',source:'https://commons.wikimedia.org/wiki/File:Verified.jpg'}},registry={'999999999':seed};
const good={id:'999999999',sport:'Shooting',noc:'SWE',name:'Legacy Athlete'};assert.deepEqual(verifiedListSeed([good],registry),seed);assert.equal(verifiedListSeed([{...good,id:'999999998',name:seed.name}],registry),null);assert.equal(verifiedListSeed([{...good,noc:'NOR'}],registry),null);assert.equal(verifiedListSeed([{...good,sport:'Swimming'}],registry),null);assert.equal(verifiedListSeed([good,{...good,id:'other'}],registry),null);assert.equal(verifiedListSeed([good],{'999999999':{...seed,photo:{...seed.photo,src:'https://example.com/false.jpg'}}}),null);console.log('SEED exact archive identity, sport/country, licensed local-file guard, not name-only PASS');
// Exercise the real resolver, not merely the loader mock. Every verified seed
// must bypass the network; one denied search blocks subsequent visible entries.
const {homePortrait,peekPortrait}=await import('../public/athlete-profile.js');const {listPortraitSeeds}=await import('../public/list-portrait-seeds.mjs');let requests=[];globalThis.fetch=async(url)=>{requests.push(String(url));return new Response('{}',{status:503,headers:{'Retry-After':'600'}})};
for(const [id,p] of Object.entries(listPortraitSeeds)){const person={id:'id:'+id,name:p.name,records:[{id,name:p.name,sport:p.sport||p.sports[0],noc:p.nocs[0]}]};assert.equal(peekPortrait(person).src,p.photo.src);assert.equal((await homePortrait(person,new AbortController().signal,{list:true})).src,p.photo.src)}assert.equal(requests.length,0);
const unknown=(id,name)=>({id:'id:'+id,name,records:[{id,name,noc:'SWE',sport:'Shooting',year:'1980',age:'26'}]});await assert.rejects(homePortrait(unknown('999999991','Unseeded Athlete One'),new AbortController().signal,{list:true}),/API 503/);assert(requests.length>0&&requests.length<=2);const before=requests.length;await assert.rejects(homePortrait(unknown('999999992','Unseeded Athlete Two'),new AbortController().signal,{list:true}),/List portrait cooldown/);assert.equal(requests.length,before);console.log('Real resolver: all 16 licensed local photos avoid fetch; denied source halts subsequent searches PASS');

const {cachedCanonicalPortrait,rememberVerifiedPortrait,subscribePortrait}=await import('../public/athlete-profile.js');
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const licensed={src:'https://upload.wikimedia.org/wikipedia/commons/a/a0/Exact.jpg',file:'Exact.jpg',author:'CC photographer',short:'CC BY-SA 3.0',url:'https://creativecommons.org/licenses/by-sa/3.0/',source:'https://commons.wikimedia.org/wiki/File:Exact.jpg'};
const rows=[{id:'10000',canonicalAthleteId:'20000',sport:'Biathlon',noc:'BLR'},{id:'20000',canonicalAthleteId:'20000',sport:'Biathlon',noc:'BLR'}],exact={id:'id:20000',name:'Verified Athlete',records:rows},reverse={...exact,records:rows.slice().reverse()};
let events=[];const off=subscribePortrait(id=>events.push(id));assert(rememberVerifiedPortrait(exact,{qid:'Q99999',photo:licensed}));assert.deepEqual(events,['id:20000']);assert.deepEqual(cachedCanonicalPortrait(reverse,'Q99999'),licensed);assert.deepEqual(cachedCanonicalPortrait({...exact,records:[rows[1]]},'Q99999'),licensed);
for(const wrong of [{...exact,records:[{...rows[0],id:'30000'}]},{...exact,records:[{...rows[0],sport:'Swimming'}]},{...exact,records:[{...rows[0],noc:'NOR'}]},{...exact,records:[rows[0],{...rows[1],canonicalAthleteId:'99999'}]}]) assert.equal(cachedCanonicalPortrait(wrong,'Q99999'),null);
assert.equal(cachedCanonicalPortrait(exact,'Q88888'),null);assert(!rememberVerifiedPortrait(exact,{qid:'Q88888',photo:licensed}));assert(!rememberVerifiedPortrait(exact,{qid:'Q99999',photo:{...licensed,illustration:true}}));off();
// Negative visible list cache then verified profile success: refresh immediately,
// no extra resolver request, no other canonical ID or invisible frame affected.
let listener,live=null,calls2=0;
const mount2=createListPortraitLoader({lookup:id=>id==='id:20000'?exact:p(id),peek:person=>person.id==='id:20000'?live:null,resolve:async()=>{calls2++;return null},subscribe:fn=>{listener=fn},observer:FakeObserver,now:()=>1});
const f1=frame('id:20000'),f2=frame('id:20000'),f3=frame('id:20001');mount2(root(f1,f2,f3));const o3=observers.at(-1);o3.show(f1);await settle();assert.equal(calls2,1);assert(!f1.image);live=licensed;listener('id:20000');await settle();assert.equal(f1.image.url,licensed.src);assert.equal(calls2,1);assert(!f2.image&&!f3.image);
const darya={id:'id:136042',name:'Darya Domracheva',records:[{id:'29305',canonicalAthleteId:'136042',sport:'Biathlon',noc:'BLR'},{id:'136042',canonicalAthleteId:'136042',sport:'Biathlon',noc:'BLR'}]};
assert.equal(peekPortrait(darya).src,'./athlete-portraits/Q209193.webp');assert.equal(peekPortrait({...darya,records:darya.records.slice().reverse()}).src,'./athlete-portraits/Q209193.webp');assert.equal(verifiedListSeed([...darya.records,{id:'123456',canonicalAthleteId:'136042',sport:'Biathlon',noc:'BLR'}]),null);assert.equal(verifiedListSeed([...darya.records,{...darya.records[0],noc:'SWE'}]),null);
console.log('Canonical portrait refresh: old/current raw IDs, exact scoped cache, negative memory refresh, visible-only notification, no extra requests, no cross-person leakage PASS');

// Mobile storage quota must not erase the portrait just shown by a verified profile.
const oldStorage=globalThis.localStorage;
globalThis.localStorage={getItem:k=>oldStorage.getItem(k),setItem(){throw Error('QuotaExceededError')},removeItem:k=>oldStorage.removeItem(k)};
const quota={id:'id:72496',name:'Jacques Lüthy',records:[{id:'72496',sport:'Alpine Skiing',noc:'SUI'}]};
const memoryPhoto={...licensed,src:'https://upload.wikimedia.org/wikipedia/commons/a/a0/ExactSki.jpg',file:'ExactSki.jpg',source:'https://commons.wikimedia.org/wiki/File:ExactSki.jpg'};
let noticed=[];const dispose=subscribePortrait(id=>noticed.push(id));
assert(rememberVerifiedPortrait(quota,{qid:'Q999991',photo:memoryPhoto}));
assert.deepEqual(noticed,['id:72496']);assert.deepEqual(cachedCanonicalPortrait(quota,'Q999991'),memoryPhoto);
assert.equal(cachedCanonicalPortrait({...quota,records:[{...quota.records[0],noc:'AUT'}]},'Q999991'),null);
assert(!rememberVerifiedPortrait(quota,{qid:'Q999992',photo:memoryPhoto}));
assert(!rememberVerifiedPortrait(quota,{qid:'Q999991',photo:{...memoryPhoto,source:'https://example.com/false.jpg'}}));
assert.equal(peekPortrait(quota).src,memoryPhoto.src);const beforeQuotaReq=requests.length;assert.equal((await homePortrait(quota,new AbortController().signal,{list:true})).src,memoryPhoto.src);assert.equal(requests.length,beforeQuotaReq);
const deferred={id:'id:21',name:'Ragnhild Aamodt',records:[{id:'21',sport:'Handball',noc:'NOR'}]};
assert(rememberVerifiedPortrait(deferred,{qid:'Q270489',photo:licensed}));assert.equal(peekPortrait(deferred).src,licensed.src);assert.equal((await homePortrait(deferred,new AbortController().signal,{list:true})).src,licensed.src);assert.equal(requests.length,beforeQuotaReq);
dispose();globalThis.localStorage=oldStorage;

// A profile may load its image while the list is behind a modal or page is hidden.
// Closing/returning cache-refresh paints already visible rows without spending any more requests.
let cachedNow=null,fetches=0,notify2;
const refreshMount=createListPortraitLoader({lookup:id=>id===quota.id?quota:p(id),peek:person=>person.id===quota.id?cachedNow:null,resolve:async()=>{fetches++;return null},subscribe:fn=>{notify2=fn},observer:FakeObserver,now:()=>1});
const visible=frame(quota.id),offscreen=frame(quota.id),unrelated=frame('id:9');refreshMount(root(visible,offscreen,unrelated));const io4=observers.at(-1);io4.show(visible);await settle();assert.equal(fetches,1);assert(!visible.image);
globalThis.document.hidden=true;cachedNow=memoryPhoto;notify2(quota.id);await settle();assert(!visible.image);
globalThis.document.hidden=false;refreshMount.refresh();await settle();assert.equal(visible.image.url,memoryPhoto.src);assert.equal(visible.image.referrerPolicy,'no-referrer');assert.equal(fetches,1);assert(!offscreen.image&&!unrelated.image);
console.log('PASS profile portrait sync on close/return, storage failure, deferred cached portrait, scope/license guards and zero extra requests');

// Both surfaces MUST load the same ES module URL; query suffixes create another
// subscriber/cache singleton and were why an already-loaded profile did not notify the league.
const {readFileSync}=await import('node:fs');const profileModulePattern=/import\(['"](\.\/athlete-profile\.js[^'"]*)['"]\)/g;
const profileImports=['../public/index.html','../public/premium.js'].flatMap(file=>[...readFileSync(new URL(file,import.meta.url),'utf8').matchAll(profileModulePattern)].map(m=>m[1]));
assert(profileImports.length>=3);assert.deepEqual([...new Set(profileImports)],['./athlete-profile.js']);
console.log('PASS profile and league share one module singleton, no stale query-separated subscriber/cache');
