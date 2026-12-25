const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {collect}=require('./build_result_coverage.cjs');
const {parseCsv}=require('../results-pipeline/import.cjs');
const html=fs.readFileSync('public/index.html','utf8');
const manifestPath='results-pipeline/historical-gap-review.json',manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const files=JSON.parse(html.match(/const resultFiles\s*=\s*(\{[^\n]*\})\s*;/)[1]);
const hash=rows=>crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const raw=parseCsv(fs.readFileSync(process.argv[2],'utf8'));
const rawSet=new Set(raw.map(r=>JSON.stringify([r.year,r.season,r.sport,r.event,r.id,r.noc])));
let count=0, linked=0;
for(const m of manifest){
 const d=JSON.parse(fs.readFileSync(path.join('public',files[[m.year,'Summer',m.sport].join('|')]),'utf8'));
 const e=d.events.find(e=>e.event===m.event);assert(e,m.event);assert.equal(e.sourcePage,m.source);assert(m.relatedSources.length);
 assert.equal(e.rows.length,m.rows);assert.equal(e.rows.filter(r=>r.id).length,m.linked);assert.equal(e.rows.filter(r=>!r.id&&r.medal).length,m.unlinkedMedalists);
 if(process.argv[3]==='--initialise')m.sha256=hash(e.rows);else assert.equal(hash(e.rows),m.sha256,m.event);
 for(const r of e.rows)if(r.id){const ev=m.event.replace(/^(Sailing Mixed 0\.5-1 Ton), Race [12]$/,'$1');assert(rawSet.has(JSON.stringify([m.year,'Summer',m.sport,ev,r.id,r.noc])),`${m.event} ${r.id} ${r.noc}`);linked++;}
 count+=e.rows.length;
}
assert.equal(manifest.length,20);assert.equal(count,789);assert.equal(linked,437);
if(process.argv[3]==='--initialise')fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
const source=html.slice(html.indexOf('function coverageKey('),html.indexOf('const coverageNum='));
const api=new Function('athletes','let coverageSource=null,coverageExpected=null;'+source+'return {expectedCoverage,coverageMatches,regularCoverageRow};')(raw);
const expected=api.expectedCoverage(),actual=collect(html,url=>fs.readFileSync(path.join('public',url),'utf8'));const matched=api.coverageMatches(expected,actual);
const matchedKeys=new Set(matched.map(x=>JSON.stringify(x)));const residual=[...expected.values()].filter(e=>!matchedKeys.has(JSON.stringify(e)));assert.equal(residual.length,0);
console.log('HISTORICAL GAP RESULTS',manifest.length,count,linked,'raw medal coverage',matched.length,'/',expected.size,'missing',JSON.stringify(residual));
const sample=['1900','Summer','Sailing','Sailing Mixed 0.5-1 Ton'],a=[...sample.slice(0,3),sample[3]+', Race 1',1],b=[...sample.slice(0,3),sample[3]+', Race 2',1],map=new Map([[JSON.stringify(sample),sample]]);
assert.equal(api.coverageMatches(map,[a,b]).length,1);assert.equal(api.coverageMatches(map,[a]).length,0);assert.equal(api.coverageMatches(map,[b]).length,0);assert.equal(api.coverageMatches(map,[[...sample,10]]).length,0);
assert(!api.regularCoverageRow({year:'1906'}));assert(!api.regularCoverageRow({sport:'Art Competitions'}));assert(!api.regularCoverageRow({sport:'Alpinism'}));assert(!api.regularCoverageRow({sport:'Aeronautics'}));
assert(!api.regularCoverageRow({year:'1900',season:'Summer',sport:'Equestrianism',event:'Equestrianism Mixed Four-In-Hand Competition'}));assert(!api.regularCoverageRow({year:'2018',season:'Winter',sport:'Alpine Skiing',event:'Alpine Skiing ski cross'}));
