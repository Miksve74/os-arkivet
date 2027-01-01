// Build a small publication snapshot from the actual registered result files.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const keyOf=e=>JSON.stringify(e.slice(0,4));
function collect(html,read,index=[]){
 const m=html.match(/const resultFiles\s*=\s*(\{[^\n]*\})\s*;/);
 assert(m,'resultFiles JSON registry missing');
 const files=JSON.parse(m[1]),events=[],seen=new Set();
 for(const [key,url] of Object.entries(files)){
  assert(/^\.\/results\/[A-Za-z0-9._-]+\.json$/.test(url),'unsafe result file path');
  const d=JSON.parse(read(url));
  assert(d.schema===1&&[d.year,d.season,d.sport].join('|')===key&&Array.isArray(d.events),'result scope mismatch: '+key);
  for(const e of d.events){
   assert(typeof e.event==='string'&&e.event.length&&Array.isArray(e.rows)&&e.rows.length,'invalid result event: '+key);
   const first=e.rows.find(r=>r.rank===1&&r.status==='OK')
   const winner=first?.historicalTeam?.name||(first?.teamSize?first.noc:first?.name||'')
   const mark=first?.time?first.time.replace('.',','):first?.score!=null?String(first.score).replace('.',',')+(e.resultProfile==='athens-1896-athletics'||e.resultLabel==='Höjd (m)'?' m':e.resultLabel==='Vikt (kg)'?' kg':e.resultLabel==='Distans (km)'?' km':e.resultProfile==='tokyo-2020-golf'&&e.resultLabel==='Slag'?' slag':e.resultProfile==='tokyo-2020-equestrian'&&e.resultLabel==='Poäng (%)'?' %':e.resultProfile==='paris-2024-verified'?({'Slag':' slag','Poäng (%)':' %','Meter':' m','Kilo':' kg'}[e.resultLabel]||' p'):' p'):''
   // Presentation metadata only: the displayed winner is the very same certified
   // first OK row used above. Never infer a country from an athlete's name.
   const winnerNoc=first?.historicalTeam?.noc||first?.noc||'';
   index.push({year:d.year,season:d.season,id:d.year+'-'+d.season,sport:d.sport,event:e.event,title:e.title||e.event,date:e.date||'',count:e.rows.length,winner,mark,...(/^[A-Z]{3}$/.test(winnerNoc)?{winnerNoc}:{}),...(first?.historicalTeam||first?.teamSize?{winnerTeam:true}:{})})
   const item=[d.year,d.season,d.sport,e.event,e.rows.length];
   assert(!seen.has(keyOf(item)),'duplicate event: '+e.event);
   seen.add(keyOf(item));events.push(item);
  }
 }
 return events.sort((a,b)=>keyOf(a).localeCompare(keyOf(b)));
}
function snapshot(events,prior,now,commit){
 assert(Number.isFinite(Date.parse(now)),'invalid snapshot time');
 const counts=x=>x.reduce((n,e)=>n+e[4],0);
 if(prior){
  assert(prior.schema===1&&Array.isArray(prior.events)&&Array.isArray(prior.history)&&Number.isFinite(Date.parse(prior.baselineAt))&&Number.isFinite(Date.parse(prior.publishedAt)),'invalid previous snapshot');
  assert(Date.parse(now)>=Date.parse(prior.publishedAt),'snapshot time moved backwards');
  assert(prior.events.every(e=>Array.isArray(e)&&e.length===5&&Number.isSafeInteger(e[4])&&e[4]>0),'invalid prior event counts');
  assert(prior.history.every(x=>Array.isArray(x)&&x.length===3&&Number.isFinite(Date.parse(x[0]))&&Number.isSafeInteger(x[1])&&Number.isSafeInteger(x[2])),'invalid prior history');
 }
 const history=prior?prior.history.filter(x=>Date.parse(x[0])>=Date.parse(now)-30*86400000):[];
 if(prior){
  const de=events.length-prior.events.length,dr=counts(events)-counts(prior.events);
  if(de||dr)history.push([now,de,dr]);
 }
 return {schema:1,baselineAt:prior?prior.baselineAt:now,publishedAt:now,commit,events,history};
}
function selfTest(){
 const a=['1924','Winter','Cross Country Skiing','18 km',48],b=['1924','Winter','Cross Country Skiing','50 km',43],c=['1928','Winter','Cross Country Skiing','18 km',30];
 const initial=snapshot([a,b],null,'2026-12-05T18:00:00Z','a');
 assert.equal(initial.history.length,0);
 const next=snapshot([a,b,c],initial,'2026-12-05T19:00:00Z','b');
 assert.deepEqual(next.history,[['2026-12-05T19:00:00Z',1,30]]);
 const same=snapshot([a,b,c],next,'2026-12-05T20:00:00Z','c');
 assert.deepEqual(same.history,next.history);
 const corrected=snapshot([a,b],same,'2026-12-05T21:00:00Z','d');
 assert.deepEqual(corrected.history.at(-1),['2026-12-05T21:00:00Z',-1,-30]);
 const data={schema:1,year:'1924',season:'Winter',sport:'Cross Country Skiing',events:[{event:'18 km',rows:[{},{}]}]};
 assert.deepEqual(collect('const resultFiles={"1924|Winter|Cross Country Skiing":"./results/test.json"};',()=>JSON.stringify(data)),[['1924','Winter','Cross Country Skiing','18 km',2]]);
 assert.throws(()=>collect('const resultFiles={"1924|Winter|Cross Country Skiing":"./results/test.json"};',()=>JSON.stringify({...data,events:[...data.events,...data.events]})));
 const scoped={schema:1,year:'1924',season:'Winter',sport:'Cross Country Skiing',events:[{event:'18 km',rows:[{rank:1,status:'OK',name:'Winner',noc:'NOR',time:'25:00.0'},{rank:2,status:'OK',noc:'SWE'}]},{event:'50 km',rows:[{rank:1,status:'DSQ',name:'Wrong',noc:'ZZZ'},{rank:1,status:'OK',name:'Right',noc:'FIN'}]},{event:'Relay',rows:[{rank:1,status:'OK',noc:'MIX',historicalTeam:{noc:'URS',name:'Historical team'}}]}]};
 const idx=[];collect('const resultFiles={"1924|Winter|Cross Country Skiing":"./results/test.json"};',()=>JSON.stringify(scoped),idx);
 assert.deepEqual(idx.map(r=>[r.winner,r.winnerNoc,r.winnerTeam||false]),[['Winner','NOR',false],['Right','FIN',false],['Historical team','URS',true]]);
 const aged=snapshot([a,b],corrected,'2027-01-06T21:00:00Z','e');assert.equal(aged.history.length,0);
 console.log('RESULT COVERAGE: 8 tests passed; winner flags derive only from exact certified first OK row');
}
if(require.main===module){
 selfTest();
 if(process.argv[2]==='--test')process.exit(0);
 const previous=process.argv[2]||'',prior=previous?JSON.parse(fs.readFileSync(previous,'utf8')):null;
 const index=[]
 const events=collect(fs.readFileSync('public/index.html','utf8'),url=>fs.readFileSync(path.join('public',url),'utf8'),index);
 fs.writeFileSync('public/result-index.json',JSON.stringify(index));
 const out=snapshot(events,prior,new Date().toISOString(),process.env.GITHUB_SHA||'local');
 fs.writeFileSync('public/results-coverage.json',JSON.stringify(out));
 console.log('Result coverage:',events.length,'events;',events.reduce((n,e)=>n+e[4],0),'rows');
}
module.exports={collect,snapshot,selfTest};