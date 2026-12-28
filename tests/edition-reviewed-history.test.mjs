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

import {editionWorldMarkers,localityPopupData} from '../public/edition-regional-map.mjs';
import {editionLocalityDetails as detailData} from '../public/edition-locality-sports.mjs';
test('world overview has one marker per documented regional frame including remote clusters',()=>{
 let frames=0,points=0;
 for(const [id,entry] of Object.entries(data)){
  const model=editionRegionalMapModel({localities:entry.localities,complete:entry.complete}),markers=editionWorldMarkers(model);
  assert.equal(markers.length,model.frames.length,id);
  assert.equal(markers.reduce((sum,m)=>sum+m.count,0),model.known.length,id);
  for(const marker of markers){
   assert.ok(model.known.some(p=>p.name===marker.name&&p.coord[0]===marker.coord[0]&&p.coord[1]===marker.coord[1]),id+' exact anchor');
   assert.ok(marker.x>=0&&marker.x<=720&&marker.y>=0&&marker.y<=360,id+' marker bounds');
  }
  frames+=markers.length;points+=model.known.length;
 }
 assert.equal(frames,59);assert.equal(points,429);
 const paris=editionWorldMarkers(editionRegionalMapModel({localities:data['2024-Summer'].localities}));
 assert.equal(paris.length,2);assert.ok(paris.some(p=>p.name.includes('Tahiti')&&p.count===1));
 assert.equal(editionWorldMarkers(editionRegionalMapModel({localities:data['1984-Summer'].localities})).length,2);
});
test('all locality popup records match exact edition+locality, sourced arenas and sport unions only',()=>{
 let venues=0,complete=0,partial=0,localities=0;
 assert.deepEqual(Object.keys(detailData).sort(),Object.keys(data).sort());
 for(const [id,entry] of Object.entries(data)){
  const details=detailData[id];
  assert.deepEqual(Object.keys(details).sort(),entry.localities.map(p=>p.name).sort(),id);
  for(const p of entry.localities){
   const record=localityPopupData(details,p.name);
   assert.ok(record,id+' '+p.name);
   assert.equal(typeof record.complete,'boolean');
   assert.ok(record.sources.length,id+' '+p.name+' sources');
   const sports=new Set(record.venues.flatMap(v=>v.sports));
   assert.deepEqual([...sports].sort(),[...record.sports].sort(),id+' '+p.name+' exact sport union');
   for(const v of record.venues){assert.ok(v.name.trim()&&v.sports.length);assert.equal(new URL(v.source).protocol,'https:')}
   for(const src of record.sources)assert.equal(new URL(src).protocol,'https:');
   localities++;venues+=record.venues.length;if(record.complete)complete++;else partial++;
  }
 }
 assert.equal(localities,429);assert.equal(venues,993);assert.equal(complete,365);assert.equal(partial,64);
 assert.equal(localityPopupData(detailData['2026-Winter'],'Stockholm'),null);
 assert.equal(localityPopupData(detailData['1956-Summer'],'Stockholm'),null);
 assert.ok(localityPopupData(detailData['1956-Equestrian'],'Stockholm'));
 assert.equal(localityPopupData(detailData['2026-Winter'],'milano'),null);
 assert.ok(localityPopupData(detailData['2024-Summer'],'Teahupoʻo (Tahiti)').sports.includes('Surfing'));
});

import {editionMarkerLayout} from '../public/edition-regional-map.mjs';
test('all reviewed regional maps have separated number labels and unchanged geographic anchors',()=>{
 let count=0;
 for(const [id,entry] of Object.entries(data)){
  for(const frame of editionRegionalMapModel({localities:entry.localities}).frames){
   const layout=editionMarkerLayout(frame);
   assert.equal(layout.length,frame.points.length);
   for(let i=0;i<layout.length;i++){
    const a=layout[i],source=frame.points[i];
    assert.deepEqual(a.p.coord,source.p.coord,id);
    assert.ok(Math.abs(a.px-(source.x-frame.x)*720/frame.width)<1e-8,id);
    assert.ok(Math.abs(a.py-(source.y-frame.y)*720/frame.width)<1e-8,id);
    assert.ok(a.lx>=25&&a.lx<=695&&a.ly>=25&&a.ly<=380,id);
    assert.ok(!(a.lx>608&&a.ly>293),id+' unobstructed zoom control');
    for(let j=0;j<i;j++)assert.ok(Math.hypot(a.lx-layout[j].lx,a.ly-layout[j].ly)>=43.9,id+' label collision');
    count++;
   }
  }
 }
 assert.equal(count,429);
});
