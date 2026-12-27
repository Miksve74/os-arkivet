// Run with: node --test tests/edition-reviewed-history.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {editionReviewedHistory as data} from '../public/edition-reviewed-history.mjs';
const summer=[1896,1900,1904,1908,1912,1920,1924,1928,1932,1936,1948,1952,1956,1960,1964,1968,1972,1976,1980,1984,1988,1992,1996,2000,2004,2008,2012,2016,2020,2024];
const winter=[1924,1928,1932,1936,1948,1952,1956,1960,1964,1968,1972,1976,1980,1984,1988,1992,1994,1998,2002,2006,2010,2014,2018,2022,2026];
const keys=[...summer.map(y=>y+'-Summer'),...winter.map(y=>y+'-Winter'),'1956-Equestrian'].sort();
test('55 ordinary editions plus Stockholm 1956 separate equestrian record',()=>{
 assert.deepEqual(Object.keys(data).sort(),keys);
});
test('reviewed history and geographic source coverage',()=>{
 for(const [key,record] of Object.entries(data)){
  assert.ok(record.text.trim().split(/\s+/).length>=100,key+' history');
  assert.ok(record.credit.trim(),key+' credit');
  assert.ok(record.pointNote.trim(),key+' coverage note');
  assert.equal(typeof record.complete,'boolean',key+' coverage flag');
  assert.ok(record.sources.length,key+' sources');
  for(const src of record.sources) assert.equal(new URL(src).protocol,'https:',key+' source URL');
  assert.ok(record.localities.length,key+' locality');
  const names=new Set();
  for(const p of record.localities){
   assert.ok(p.name.trim()&&p.kind.trim(),key+' locality label');
   assert.ok(!names.has(p.name),key+' duplicate locality');
   names.add(p.name);
   assert.equal(new URL(p.source).protocol,'https:',key+' coordinate source');
   assert.equal(p.coord.length,2,key+' coordinate pair');
   const [lat,lon]=p.coord;
   assert.ok(Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180,key+' coordinate bounds');
  }
 }
});
test('special historical scopes are not conflated',()=>{
 assert.ok(data['1956-Equestrian'].localities.some(p=>p.name==='Stockholm'));
 assert.ok(!data['1956-Summer'].localities.some(p=>/Stockholm/i.test(p.name)));
 assert.ok(!data['1912-Summer'].localities.some(p=>/Sandhamn/i.test(p.name)));
 assert.ok(data['1920-Summer'].localities.some(p=>/Amsterdam/i.test(p.name)));
 assert.ok(!data['1900-Summer'].localities.some(p=>/Joinville/i.test(p.name)));
 assert.ok(data['2024-Summer'].localities.some(p=>/Tahiti/i.test(p.name)));
});

import {editionRegionalMapModel} from '../public/edition-regional-map.mjs';
test('all reviewed maps use exclusively the documented points; unreviewed host fallback remains',()=>{
 let known=0,limited=0;
 for(const [id,entry] of Object.entries(data)){
  const model=editionRegionalMapModel({game:{city:'Generic test host'},city:'Generic test host',coordinates:{'Generic test host':[0,0]},localities:entry.localities,complete:entry.complete});
  assert.equal(model.known.length,entry.localities.length,id);
  assert.equal(model.unlocated.length,0,id);
  assert.equal(model.frames.flatMap(frame=>frame.points).length,entry.localities.length,id);
  assert.equal(model.complete,entry.complete,id);
  known+=model.known.length;if(!model.complete)limited++;
 }
 assert.equal(known,429);assert.equal(limited,17);
 assert.equal(editionRegionalMapModel({localities:data['2024-Summer'].localities}).frames.length,2);
 assert.equal(editionRegionalMapModel({localities:data['1984-Summer'].localities}).frames.length,2);
 const fallback=editionRegionalMapModel({game:{city:'Generic test host'},city:'Generic test host',coordinates:{'Generic test host':[0,0]}});
 assert.equal(fallback.known.length,1);assert.equal(fallback.complete,false);
});
