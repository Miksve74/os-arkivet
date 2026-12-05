const fs=require('node:fs');const assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const parser=html.slice(html.indexOf('function csv('),html.indexOf('async function load('));
const code=html.slice(html.indexOf('const verifiedCorrections='),html.indexOf('function buildPersonIndex'));
const summary=html.slice(html.indexOf('function summarizePerson('),html.indexOf('const verifiedCorrections='));
const api=new Function(parser+code+summary+'return {csv,applyVerifiedMedals,summarizePerson,removeVerifiedNonAthleteRows};')();
const fixture=[{id:'one',name:'Example Athlete',year:'2026',season:'Winter',sport:'Bobsleigh',event:'Bobsleigh Two, Men',medal:'',noc:''}];const recovery={...fixture[0],noc:'GER',medal:'Gold',action:'update',country_recovery:true};assert.equal(api.applyVerifiedMedals(fixture.map(r=>({...r})),[{...recovery,country_recovery:false}]).unresolved.length,1);const good=api.applyVerifiedMedals(fixture,[recovery]);assert.equal(good.updated,1);assert.equal(fixture[0].noc,'GER');assert.equal(api.applyVerifiedMedals(fixture,[recovery]).already,1);assert.equal(api.applyVerifiedMedals(fixture,[{...recovery,noc:'AUT'}]).unresolved.length,1);const ambiguous=[{...fixture[0],noc:'',medal:''},{...fixture[0],id:'two',noc:'',medal:''}];assert.equal(api.applyVerifiedMedals(ambiguous,[recovery]).unresolved.length,1);
const data=api.csv(fs.readFileSync(process.argv[2],'utf8'));
const originalRows=data.length;const corrections=api.applyVerifiedMedals(data); const extra=JSON.parse(fs.readFileSync('public/medal-corrections.json','utf8')); if(process.env.PREVIOUS_PATCHES){const prior=JSON.parse(fs.readFileSync(process.env.PREVIOUS_PATCHES,'utf8'));assert.ok(Array.isArray(prior)&&prior.length>=1063);const key=c=>JSON.stringify([c.id,c.name,c.year,c.season,c.noc,c.sport,c.event,c.medal,c.action==='add'?'add':'update']);const now=new Set(extra.map(key));for(const c of prior)assert.ok(now.has(key(c)),'previous correction lost: '+key(c));console.log('PRESERVED_PREVIOUS_PATCHES',prior.length)} assert.ok(extra.length>=1063,'previous correction count must be preserved'); const batch=api.applyVerifiedMedals(data,extra); console.log('BATCH_RESULT',JSON.stringify({updated:batch.updated,already:batch.already,added:batch.added,unresolved:batch.unresolved})); assert.equal(batch.unresolved.length,0); assert.equal(batch.added,extra.filter(c=>c.action==='add').length); assert.ok(batch.updated>0);assert.equal(data.length,originalRows+corrections.added+batch.added); for(const c of extra){const hits=data.filter(r=>r.id===c.id&&r.name===c.name&&r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event);assert.equal(hits.length,1);assert.equal(hits[0].medal,c.medal);assert.equal(hits[0].noc,c.noc)} const repeat=api.applyVerifiedMedals(data,extra);assert.equal(repeat.updated,0);assert.equal(repeat.added,0);assert.equal(repeat.unresolved.length,0);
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
const known=[['Michael Fred Phelps, II',23,3,2,28],['Frederick Carlton "Carl" Lewis',9,1,0,10]]; for(const [name,g,s,b,total] of known){const rs=data.filter(r=>r.name===name); assert.ok(rs.length,'missing regression athlete '+name); assert.equal(new Set(rs.map(r=>r.id)).size,1);const q=api.summarizePerson({id:rs[0].id,name},rs);assert.deepEqual([q.g,q.s,q.b,q.total],[g,s,b,total]);console.log('CAREER_REGRESSION',JSON.stringify(q));} console.log('Full database regression: PASS',JSON.stringify(totals));


const official=JSON.parse(fs.readFileSync('data-validation/official_relay_2026.json','utf8'));for(const c of official){const matches=data.filter(r=>r.id===c.id&&r.year===c.year&&r.season===c.season&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal);assert.equal(matches.length,1,'missing official relay medal '+c.name)}for(const c of official.filter((_,i)=>i%4===0)){const actual=data.filter(r=>r.year===c.year&&r.season===c.season&&r.event===c.event&&r.noc===c.noc&&r.medal===c.medal);assert.equal(new Set(actual.map(r=>r.id)).size,4,'wrong official relay roster size '+c.event+' '+c.noc)}console.log('OFFICIAL_RELAY_ROSTERS PASS 6 teams 24 athletes');

const roleAudit=api.removeVerifiedNonAthleteRows(data);assert.equal(roleAudit.unresolved.length,0);assert.equal(roleAudit.removed.length,2);for(const [event,ids] of [['Curling Doubles, Mixed',['150216','155972']],['Curling Team, Women',['150262','150263','150264','153582','155944']]]){const actual=data.filter(r=>r.year==='2026'&&r.season==='Winter'&&r.noc==='SWE'&&r.event===event&&r.medal==='Gold').map(r=>r.id).sort();assert.deepEqual(actual,ids.sort(),'official Swedish curling roster '+event)}console.log('OFFICIAL_CURLING_ROSTERS PASS two gold teams, seven athletes, two coach rows excluded');
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(data));
