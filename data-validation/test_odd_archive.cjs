const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/udda-os-grenar.html','utf8'),main=fs.readFileSync('public/index.html','utf8');
const cards=[...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(x=>x[0]);
assert.equal(cards.length,150);assert.equal(new Set(cards.map(c=>c.match(/<h2>(.*?)<\/h2>/)[1])).size,150);
assert(!/<a\b[^>]*href\s*=\s*["']https?:\/\//i.test(html),'External source link');
const scopes=JSON.parse(html.match(/const archiveScopes=(\{[^\n]*\});/)[1]);
for(const c of cards){const panel=c.match(/class="archive" data-entry="([^"]+)"/);if(c.includes('data-type="Medaljgrenar"'))assert(panel,'Missing ordinary event panel');if(panel)assert(scopes[panel[1]],'Missing exact scope');}
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);new Function(main.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert(main.includes('window.osArchiveReady=archiveLoadPromise'));assert(html.includes('index.html?archiveBridge=1'));
console.log('150 articles, no external links, all ordinary event panels and scripts checked');
const searchHelper=html.slice(html.indexOf('function oddSearchNormalize'),html.indexOf('const alpha='));
const oddScore=new Function(searchHelper+'\nreturn oddSearchScore')();
const rope={title:'Repklättring',aliases:'rope climbing',sport:'Gymnastik',years:'OS: 1896, 1904, 1924, 1932',body:'Klättra uppför ett rep.'};
assert(oddScore(rope,'rep')>oddScore({title:'Gymnastisk mångkamp',body:'Ett rep användes.'},'rep'));
assert.equal(oddScore(rope,'repklattring'),1000);assert(oddScore(rope,'rope climbing')>0);assert.equal(oddScore(rope,'basketboll'),-1);assert(html.includes('role="combobox"'));console.log('Article prefix and accent-insensitive search verified');

const gallery=JSON.parse(html.match(/const oddGalleryImages=(\{[^\n]*\});/)[1]);
const galleryStep=new Function('return '+html.slice(html.indexOf('function galleryStep'),html.indexOf('\nfunction imageSource')).trim())();
assert.equal(galleryStep(0,-1,3),2);assert.equal(galleryStep(2,1,3),0);assert.equal(galleryStep(0,1,3),1);assert.equal(cards.filter(c=>c.includes('data-audit-batch="1"')).length,25);
for(const [title,images] of Object.entries(gallery)){assert(cards.some(c=>c.includes('<h2>'+title+'</h2>')));assert(images.length&&images.every(p=>p.file&&p.caption&&p.license));assert.equal(new Set(images.map(p=>p.file)).size,images.length)}
assert(gallery['Dragkamp'].length>=2);assert(gallery['Konstsim – solo'].length>=2);console.log('Batch 1, gallery wraparound, image credits and article mappings verified');

 
// Historical overview regression tests: execute the exact pure helpers shipped in the page.
const overviewSource=html.slice(html.indexOf('function oddOverviewYear('),html.indexOf('function oddOverviewRead('));
const overview=new Function(overviewSource+'\nreturn {oddOverviewYear,oddOverviewIsMedalTable,oddOverviewYears,oddOverviewMedalKind,oddOverviewMedals,oddOverviewSeasonYears,oddOverviewMedalMatches}')();
const stripOverview=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const overviewRecords=cards.map(card=>{
 const attr=k=>card.match(new RegExp('data-'+k+'="([^"]*)"'))?.[1]||'';
 const table=card.match(/<details class="historical-results">[\s\S]*?<\/details>/)?.[0]?.match(/<table\b[\s\S]*?<\/table>/)?.[0]||'';
 const [headers=[],...rows]=[...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map(c=>stripOverview(c[1])));
 const title=stripOverview(card.match(/<h2>(.*?)<\/h2>/)[1]),type=attr('type'),season=attr('season');
 const years=overview.oddOverviewYears(type,stripOverview(card.match(/<p class="years">[\s\S]*?<\/p>/)?.[0]||''),headers,rows);
 const medals=overview.oddOverviewMedals(type,headers,rows);
 assert(years.length,title+' is missing all edition years');
 assert.equal(years[0],Number(attr('first')),title+' debut');
 assert.equal(years.at(-1),Number(attr('last')),title+' final edition');
 assert.equal(new Set(years).size,years.length,title+' duplicate edition');
 if(type==='Uppvisning'||type==='Hederspris')assert.equal(medals.length,0,title+' must not have sports medals');
 return {title,type,season,years,medals};
});
const record=t=>{const x=overviewRecords.find(r=>r.title===t);assert(x,'Missing '+t);return x};
assert.deepEqual(record('Repklättring').years,[1896,1904,1924,1932]);
assert(!record('Segling – Starbåt').years.includes(1976));
assert(record('Segling – Starbåt').years.includes(1980));
const c2=record('Kanadensare C2 – 500 meter, herrar').years;
assert(c2.includes(2008)&&c2.includes(2024)&&![2012,2016,2020].some(y=>c2.includes(y)));
assert(record('Segling – Finnjolle').years.includes(2020));
assert(!record('Segling – Finnjolle').years.includes(2021));
assert.deepEqual(overview.oddOverviewSeasonYears(record('Alpinism – olympiskt hederspris'),'Vinter'),[1924]);
assert.deepEqual(overview.oddOverviewSeasonYears(record('Alpinism – olympiskt hederspris'),'Sommar'),[1932,1936]);
const tug=record('Dragkamp').medals;
assert.equal(tug.filter(m=>m.kind==='sport').length,1);
assert.equal(tug.filter(m=>m.kind==='mixed').length,1);
assert.equal(record('Bandy').medals.length,0);
assert.equal(record('Vinterfemkamp').medals.length,0);
assert(record('Olympiska konsttävlingar').medals.every(m=>m.kind==='art'));
assert.equal(record('Raka höga hopp – herrar').medals.length,7);
assert.equal(record('Kajak K2 – 10 000 meter').medals.length,3);
assert.equal(record('Segling – Tempest').medals.filter(m=>m.kind==='sport'&&m.value==='gold'&&m.year===1976).length,1);
assert(overview.oddOverviewMedalMatches({year:1912,kind:'sport',value:'silver'},'sport','silver','1912'));
assert(!overview.oddOverviewMedalMatches({year:1912,kind:'sport',value:'silver'},'sport','gold','1912'));
assert(!overview.oddOverviewMedalMatches({year:1900,kind:'mixed',value:'gold'},'sport','',''));
assert(overview.oddOverviewMedalMatches({year:1900,kind:'mixed',value:'gold'},'all','gold','1900'));
for(const id of ['oddBookView','oddTimelineView','oddSwedenView','oddTimelinePanel','oddMedalsPanel','oddTimelineYear','oddMedalYear','oddMedalColour','oddMedalKind','oddTimelineBody','oddMedalsBody','oddMedalSummary','oddTimelineCount','oddMedalsCount'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id+' unique');
assert(html.includes('function oddOpenArticle(card)'));
assert(html.includes('oddSetView(\'book\',false)'));
assert(html.includes('oddTimelineYear.value=\'\';oddMedalYear.value=\'\';'));
const sports=overviewRecords.flatMap(r=>r.medals.filter(m=>m.kind==='sport'));
console.log('Historical overview verified:',overviewRecords.length,'articles;',new Set(overviewRecords.flatMap(r=>r.years)).size,'edition years;',overviewRecords.filter(r=>r.medals.some(m=>m.kind==='sport')).length,'Swedish medal articles;',sports.length,'sports medal results');
