import assert from 'node:assert/strict';
import {editionRegionalMapModel as model} from '../public/edition-regional-map.mjs';
const m=(city,coordinates,localities=[],venueText='')=>model({game:{year:'2026',season:'Winter'},city,coordinates,localities,venueText});
const mil=m("Milano-Cortina d'Ampezzo",{"Milano-Cortina d'Ampezzo":[45.46,9.19],"Cortina d'Ampezzo":[46.54,12.14]},[],"Milano; Cortina d'Ampezzo; Bormio; Livigno.");
assert.equal(mil.known.length,2);
assert.deepEqual(mil.venues,['Bormio','Livigno']);
assert.equal(mil.frames.length,1);assert(!mil.complete);
const beijing=m("Peking",{Beijing:[39.9,116.4]},[{name:'Yanqing',coord:[40.46,115.97]},{name:'Zhangjiakou',coord:[40.82,114.87]}], 'National Stadium; Yanqing; Zhangjiakou.');
assert.equal(beijing.known.length,3); assert.deepEqual(beijing.venues,['National Stadium']);
const anti=m('A',{A:[0,179]},[{name:'B',coord:[1,-179]}]);
assert.equal(anti.frames.length,1);assert(anti.frames[0].width<100);
const far=m('Paris',{Paris:[48.86,2.35]},[{name:'Teahupo’o',coord:[-17.85,-149.26]}]);
assert.equal(far.frames.length,2);
assert(far.frames.every(f=>f.width<=40));
for(const a of [mil,beijing,anti,far])for(const f of a.frames){
  for(const {x,y} of f.points){assert(x>=f.x&&x<=f.x+f.width);assert(y>=f.y&&y<=f.y+f.height);}
}
const none=m('Unknown',{},[{name:'No coordinate',coord:[999,0]}],'Arena');
assert.equal(none.known.length,0);assert.equal(none.unlocated.length,1);assert.equal(none.frames.length,0);assert(!none.complete);
const reviewed=model({game:{year:'2022',season:'Winter'},city:'Beijing',coordinates:{Beijing:[39.9,116.4]},localities:[{name:'Beijing',coord:[39.9,116.4]}],complete:true});
assert(reviewed.complete);
console.log('EDITION REGIONAL MAP MODEL: fallback hosts, partial venue list, exact localities, antimeridian, distant regions, no coordinates PASS');
