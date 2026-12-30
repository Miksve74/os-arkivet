import assert from 'node:assert/strict';
import fs from 'node:fs';
import {premiumSportEnabled,scopedSportRows,orderSportMedals,rankSportPeople} from '../public/sport-premium.mjs';
assert(premiumSportEnabled('Alpine Skiing'));
for(const sp of ['Athletics','Cross Country Skiing','Judo','Ski Jumping','Alpinism',''])assert(!premiumSportEnabled(sp));
const match=(r,n)=>r.noc===n;
const rows=[
 {id:'1',name:'A',year:'2026',season:'Winter',event:'D',noc:'SUI',medal:'Gold'},
 {id:'1',name:'A',year:'2026',season:'Winter',event:'S',noc:'SUI',medal:'Silver'},
 {id:'2',name:'B',year:'2026',season:'Winter',event:'D',noc:'ITA',medal:'Bronze'},
 {id:'3',name:'C',year:'2022',season:'Winter',event:'D',noc:'SUI',medal:'Gold'}
];
assert.deepEqual(scopedSportRows(rows,{year:'2026',season:'Winter',country:'SUI',event:'D'},match).map(r=>r.id),['1']);
assert.equal(scopedSportRows(rows,{},match).length,4);
const ranked=rankSportPeople(rows,r=>r.id,(p,rs)=>({id:p.id,name:p.name,g:rs.filter(r=>r.medal==='Gold').length,s:rs.filter(r=>r.medal==='Silver').length,b:rs.filter(r=>r.medal==='Bronze').length,total:rs.length}));
assert.equal(ranked.find(r=>r.id==='1').total,2);
assert.equal(orderSportMedals(ranked,'total')[0].name,'A');
assert.equal(orderSportMedals(ranked,'total','ascending')[0].name,'B');
const real=JSON.parse(fs.readFileSync('public/results/2026-winter-alpine-skiing-v1.json','utf8'));
assert(real.events.length>=10);assert(real.events.some(e=>e.rows.some(r=>r.noc==='SUI'&&r.medal==='Gold')));
const source=fs.readFileSync('public/index.html','utf8'),bridge=fs.readFileSync('public/premium.js','utf8');
assert(source.includes("if(!window.osSportPremiumPilot?.($('sport').value))renderSportPage()"));
assert(bridge.includes('premiumSportEnabled(sp)&&sportPilot.mount'));
console.log('Sport Premium: exact pilot gate, scoped filtering, ordinal sorting, stable identity grouping and actual alpine certified results PASS');
