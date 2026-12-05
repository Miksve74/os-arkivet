const fs=require('node:fs');const assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const parser=html.slice(html.indexOf('function csv('),html.indexOf('async function load('));
const code=html.slice(html.indexOf('const verifiedCorrections='),html.indexOf('function buildPersonIndex'));
const summary=html.slice(html.indexOf('function summarizePerson('),html.indexOf('const verifiedCorrections='));
const api=new Function(parser+code+summary+'return {csv,applyVerifiedMedals,summarizePerson};')();
const data=api.csv(fs.readFileSync(process.argv[2],'utf8'));
const corrections=api.applyVerifiedMedals(data);
console.log('CORRECTION_RESULT',JSON.stringify(corrections));
const a=data.filter(r=>r.id==='136452');
console.log('KLAEBO_ROWS',JSON.stringify(a.map(r=>[r.year,r.event,r.noc,r.medal])));
assert.equal(corrections.unresolved.length,0);
const p={id:'136452',name:'Johannes Høsflot Klæbo'};
const totals=api.summarizePerson(p,a);
assert.deepEqual([totals.games,totals.g,totals.s,totals.b,totals.total],[3,11,1,1,13]);
for(const [year,g,s,b] of [['2018',3,0,0],['2022',2,1,1],['2026',6,0,0]]){
  const rs=a.filter(r=>r.year===year);
  const x=api.summarizePerson(p,rs);
  assert.deepEqual([x.g,x.s,x.b],[g,s,b]);
  assert.equal(rs.filter(r=>/\brelay\b/i.test(r.event)&&['Gold','Silver'].includes(r.medal)).length,1);
  assert.equal(rs.filter(r=>/\bteam\s+sprint\b/i.test(r.event)&&r.medal==='Gold').length,1);
}
assert.equal(api.applyVerifiedMedals(data).added,0);
assert.equal(api.applyVerifiedMedals(data).updated,0);
console.log('Full database regression: PASS',JSON.stringify(totals));
