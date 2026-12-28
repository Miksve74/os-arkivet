import test from 'node:test';
import assert from 'node:assert/strict';
import {setLocale} from '../public/i18n.mjs';
import {filterPlaces,mapIllustration} from '../public/world-map.mjs';

const host={city:'Helsingfors',wiki:'Helsinki',label:'Helsingfors 1952',raw:{year:1952,season:'Summer'},country:'Finland',countryEn:'Finland',status:'held'};
const stockholm={city:'Stockholm',wiki:'Stockholm',label:'Stockholm · ridsport 1956',secondary:true,raw:{year:1956,season:'Summer'},country:'Sverige',countryEn:'Sweden',status:'held'};
const future={city:'Milano',wiki:'Milan',label:'Milano 2026',raw:{year:2026,season:'Winter'},country:'Italien',countryEn:'Italy',status:'future'};
const f={from:1896,to:2034};
test('world map searches both original and English terms without rewriting source IDs',()=>{
 try{
  setLocale('en',{reload:false});
  assert.deepEqual(filterPlaces([host,stockholm,future],{...f,query:'Helsinki'}),[host]);
  assert.deepEqual(filterPlaces([host,stockholm,future],{...f,query:'Helsingfors'}),[host]);
  assert.deepEqual(filterPlaces([host,stockholm,future],{...f,query:'equestrian Sweden'}),[stockholm]);
  assert.deepEqual(filterPlaces([host,stockholm,future],{...f,query:'upcoming Italy'}),[future]);
  assert.equal(mapIllustration(host).label,'Historical AI image');
  setLocale('sv',{reload:false});
  assert.deepEqual(filterPlaces([host,stockholm,future],{...f,query:'ridsport Sverige'}),[stockholm]);
  assert.equal(mapIllustration(host).label,'Historisk AI-bild');
 }finally{setLocale('sv',{reload:false})}
});
