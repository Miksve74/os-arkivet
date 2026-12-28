const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/udda-os-grenar.html','utf8'),main=fs.readFileSync('public/index.html','utf8');
const cards=[...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(x=>x[0]);
const gapBatches=JSON.parse(fs.readFileSync('data-validation/odd-archive-gap-batches.json','utf8'));
const gapTitles=gapBatches.batches.flatMap(b=>b.articles);
assert.equal(gapTitles.length,23);
assert.equal(cards.length,gapBatches.existing_articles+gapTitles.length);
assert.equal(new Set(cards.map(c=>c.match(/<h2>(.*?)<\/h2>/)[1])).size,cards.length);
const additions=cards.filter(c=>c.includes('data-audit="gap-review"'));
assert.equal(additions.length,gapTitles.length);
for (const title of gapTitles){
 const c=additions.find(a=>a.includes('<h2>'+title+'</h2>'));
 assert(c,title);
 assert(c.includes('class="historical-results"')&&c.includes('Källor och avgränsning'));
 assert(c.includes('class="years"')&&c.includes('Historik och ursprung'));
}
// Preserve the original four reviewed photographs and allow new sourced additions.
const originalReviewedPhotos=['Längdskidor – 18 kilometer, herrar','Hastighetsåkning på skridskor – allround','Laggymnastik i barr och räck – Aten 1896','Lacrosse – St. Louis och London'];
for(const title of originalReviewedPhotos)assert(additions.some(c=>c.includes('<h2>'+title+'</h2>')&&c.includes('data-photo="checked"')),title+' lost its archival photograph');
for(const c of cards.filter(c=>c.includes('data-photo="checked"'))){
 const title=c.match(/<h2>(.*?)<\/h2>/)[1];
 const fig=c.match(/<figure>[\s\S]*?<\/figure>/)?.[0];
 assert(fig&&/<img\b[^>]*\bsrc="[^"]+"[^>]*>/.test(fig)&&fig.includes('Bildkälla och rättigheter'),title+' missing archival image or credit');
}
assert(!/<a\b[^>]*href\s*=\s*["']https?:\/\//i.test(html),'External source link');
const scopes=JSON.parse(html.match(/const archiveScopes=(\{[^\n]*\});/)[1]);
for(const c of cards){const panel=c.match(/class="archive" data-entry="([^"]+)"/);if(c.includes('data-type="Medaljgrenar"'))assert(panel,'Missing ordinary event panel');if(panel)assert(scopes[panel[1]],'Missing exact scope');}
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);new Function(main.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert(main.includes('window.osArchiveReady=archiveLoadPromise'));assert(html.includes('index.html?archiveBridge=1'));
console.log(cards.length,'articles; no external links; all ordinary event panels and scripts checked');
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


// Regression suite for the map: source edition identifiers and host names from the pinned CC BY 4.0 dataset.
(async()=>{
 const wm=await import('../public/world-map.mjs');
 const source=[{"edition_id":"1","year":"1896","season":"Summer","city":"Athina","participants":"176","notes":""},{"edition_id":"2","year":"1900","season":"Summer","city":"Paris","participants":"1241","notes":""},{"edition_id":"3","year":"1904","season":"Summer","city":"St. Louis","participants":"650","notes":""},{"edition_id":"4","year":"1906","season":"Summer","city":"Athina","participants":"841","notes":""},{"edition_id":"5","year":"1908","season":"Summer","city":"London","participants":"2024","notes":""},{"edition_id":"6","year":"1912","season":"Summer","city":"Stockholm","participants":"2409","notes":""},{"edition_id":"50","year":"1916","season":"Summer","city":"Berlin","participants":"","notes":"cancelled"},{"edition_id":"7","year":"1920","season":"Summer","city":"Antwerpen","participants":"2680","notes":""},{"edition_id":"8","year":"1924","season":"Summer","city":"Paris","participants":"3255","notes":""},{"edition_id":"29","year":"1924","season":"Winter","city":"Chamonix","participants":"312","notes":""},{"edition_id":"9","year":"1928","season":"Summer","city":"Amsterdam","participants":"3296","notes":""},{"edition_id":"30","year":"1928","season":"Winter","city":"Sankt Moritz","participants":"458","notes":""},{"edition_id":"10","year":"1932","season":"Summer","city":"Los Angeles","participants":"1924","notes":""},{"edition_id":"31","year":"1932","season":"Winter","city":"Lake Placid","participants":"241","notes":""},{"edition_id":"11","year":"1936","season":"Summer","city":"Berlin","participants":"4483","notes":""},{"edition_id":"32","year":"1936","season":"Winter","city":"Garmisch-Partenkirchen","participants":"669","notes":""},{"edition_id":"51","year":"1940","season":"Summer","city":"Helsinki","participants":"","notes":"cancelled"},{"edition_id":"55","year":"1940","season":"Winter","city":"Garmisch-Partenkirchen","participants":"","notes":"cancelled"},{"edition_id":"52","year":"1944","season":"Summer","city":"London","participants":"","notes":"cancelled"},{"edition_id":"56","year":"1944","season":"Winter","city":"Cortina d'Ampezzo","participants":"","notes":"cancelled"},{"edition_id":"12","year":"1948","season":"Summer","city":"London","participants":"4421","notes":""},{"edition_id":"33","year":"1948","season":"Winter","city":"Sankt Moritz","participants":"667","notes":""},{"edition_id":"13","year":"1952","season":"Summer","city":"Helsinki","participants":"4932","notes":""},{"edition_id":"34","year":"1952","season":"Winter","city":"Oslo","participants":"693","notes":""},{"edition_id":"14","year":"1956","season":"Summer","city":"Melbourne","participants":"3190","notes":""},{"edition_id":"48","year":"1956","season":"Summer","city":"Stockholm","participants":"158","notes":""},{"edition_id":"35","year":"1956","season":"Winter","city":"Cortina d'Ampezzo","participants":"822","notes":""},{"edition_id":"15","year":"1960","season":"Summer","city":"Roma","participants":"5348","notes":""},{"edition_id":"36","year":"1960","season":"Winter","city":"Squaw Valley","participants":"665","notes":""},{"edition_id":"16","year":"1964","season":"Summer","city":"Tokyo","participants":"5137","notes":""},{"edition_id":"37","year":"1964","season":"Winter","city":"Innsbruck","participants":"1094","notes":""},{"edition_id":"17","year":"1968","season":"Summer","city":"Ciudad de México","participants":"5558","notes":""},{"edition_id":"38","year":"1968","season":"Winter","city":"Grenoble","participants":"1160","notes":""},{"edition_id":"18","year":"1972","season":"Summer","city":"München","participants":"7114","notes":""},{"edition_id":"39","year":"1972","season":"Winter","city":"Sapporo","participants":"1005","notes":""},{"edition_id":"19","year":"1976","season":"Summer","city":"Montréal","participants":"6073","notes":""},{"edition_id":"40","year":"1976","season":"Winter","city":"Innsbruck","participants":"1129","notes":""},{"edition_id":"20","year":"1980","season":"Summer","city":"Moskva","participants":"5255","notes":""},{"edition_id":"41","year":"1980","season":"Winter","city":"Lake Placid","participants":"1072","notes":""},{"edition_id":"21","year":"1984","season":"Summer","city":"Los Angeles","participants":"6800","notes":""},{"edition_id":"42","year":"1984","season":"Winter","city":"Sarajevo","participants":"1273","notes":""},{"edition_id":"22","year":"1988","season":"Summer","city":"Seoul","participants":"8453","notes":""},{"edition_id":"43","year":"1988","season":"Winter","city":"Calgary","participants":"1424","notes":""},{"edition_id":"23","year":"1992","season":"Summer","city":"Barcelona","participants":"9385","notes":""},{"edition_id":"44","year":"1992","season":"Winter","city":"Albertville","participants":"1801","notes":""},{"edition_id":"45","year":"1994","season":"Winter","city":"Lillehammer","participants":"1738","notes":""},{"edition_id":"24","year":"1996","season":"Summer","city":"Atlanta","participants":"10340","notes":""},{"edition_id":"46","year":"1998","season":"Winter","city":"Nagano","participants":"2180","notes":""},{"edition_id":"25","year":"2000","season":"Summer","city":"Sydney","participants":"10647","notes":""},{"edition_id":"47","year":"2002","season":"Winter","city":"Salt Lake City","participants":"2399","notes":""},{"edition_id":"26","year":"2004","season":"Summer","city":"Athina","participants":"10557","notes":""},{"edition_id":"49","year":"2006","season":"Winter","city":"Torino","participants":"2494","notes":""},{"edition_id":"53","year":"2008","season":"Summer","city":"Beijing","participants":"10899","notes":""},{"edition_id":"57","year":"2010","season":"Winter","city":"Vancouver","participants":"2536","notes":""},{"edition_id":"54","year":"2012","season":"Summer","city":"London","participants":"10518","notes":""},{"edition_id":"58","year":"2014","season":"Winter","city":"Sochi","participants":"2747","notes":""},{"edition_id":"59","year":"2016","season":"Summer","city":"Rio de Janeiro","participants":"11182","notes":""},{"edition_id":"60","year":"2018","season":"Winter","city":"PyeongChang","participants":"2793","notes":""},{"edition_id":"61","year":"2020","season":"Summer","city":"Tokyo","participants":"11318","notes":""},{"edition_id":"62","year":"2022","season":"Winter","city":"Beijing","participants":"2786","notes":""},{"edition_id":"63","year":"2024","season":"Summer","city":"Paris","participants":"10763","notes":""},{"edition_id":"72","year":"2026","season":"Winter","city":"Milano-Cortina d'Ampezzo","participants":"2807","notes":""}];
 const coords=JSON.parse(main.match(/const gameCoordinates=(\{[^\n]*\});/)[1]);
 const future=[{year:'2028',season:'Summer',city:'Los Angeles',future:true},{year:'2030',season:'Winter',city:'Franska Alperna',future:true},{year:'2032',season:'Summer',city:'Brisbane',future:true},{year:'2034',season:'Winter',city:'Salt Lake City–Utah',future:true}];
 const api={editions:()=>source,upcoming:future,coordinates:coords,city:r=>r.city,isCancelled:r=>r.notes==='cancelled',isExtra:r=>r.year==='1906'||r.edition_id==='48'};
 const c=wm.buildPlaces(api),st=wm.stats(c.places);
 assert.equal(c.unmapped.length,0);assert.equal(c.places.length,67);assert.equal(st.games,65);assert.equal(st.summer,30);assert.equal(st.winter,25);assert.equal(st.future,4);assert.equal(st.special,6);
 assert.equal(new Set(c.places.map(p=>p.id)).size,c.places.length);
 const stockholm=c.places.find(p=>p.game==='1956|Summer'&&p.city==='Stockholm');assert.equal(stockholm.status,'held');assert.equal(stockholm.raw.participants,'158');assert(stockholm.secondary);
 assert(c.places.some(p=>p.game==='2026|Winter'&&p.city.includes('Cortina')&&p.secondary));
 const filters={query:'',from:1896,to:2034,season:'',status:''};
 assert.equal(wm.filterPlaces(c.places,{...filters,status:'future'}).length,4);
 assert.equal(wm.filterPlaces(c.places,{...filters,query:'Sverige 1956'}).length,1);
 assert.equal(wm.filterPlaces(c.places,{...filters,query:'Stockholm 1912'}).length,1);
 assert.equal(wm.filterPlaces(c.places,{...filters,query:'Paris',season:'Winter'}).length,0);
 assert.equal(wm.filterPlaces(c.places,{...filters,from:2030,to:2034}).length,3);
 assert.equal(wm.filterPlaces(c.places,{...filters,query:'ingenmatchxyz'}).length,0);
 for(const z of [1,2,5,12]){const groups=wm.clusterPlaces(c.places,z);assert.equal(groups.flatMap(g=>g.items).length,c.places.length);assert.equal(new Set(groups.flatMap(g=>g.items.map(p=>p.id))).size,c.places.length);}
 assert.deepEqual(wm.project([0,0]),[360,180]);assert.equal(wm.bounds(2,0,0).x,0);assert.equal(wm.bounds(2,720,360).y,180);
 assert(/world-map\.mjs\?v=\d+-\d+/.test(main));assert(main.includes('id="worldMapPanel"'));assert(main.includes('worldMapFavorite'));assert(!main.includes('worldMapSweden'));assert(main.includes('favorite:worldMapFavorite'));assert(main.includes("if(typeof worldMapActive!=='undefined'&&worldMapActive)return"));
 const years=wm.timelineYears(c.places,filters);
 assert(years.includes(1896)&&years.includes(1972)&&years.includes(2026)&&years.includes(2034));assert(!years.includes(1973));
 assert.equal(wm.snapYear(1973,years),1972);assert.equal(wm.snapYear(1973,years,'from'),1976);
 assert.equal(wm.snapYear(2034,[]),null);assert.equal(wm.hostPhotoTitles.length,46);
 assert.equal(wm.timelineYears(c.places,{...filters,status:'future'}).join(','),'2028,2030,2032,2034');
 assert.equal(wm.filterPlaces(c.places,{...filters,from:1972,to:1972}).length,2);
 assert.equal(wm.localPhotoInfo({path:'https://example.com/image.jpg',artist:'Test',license:'CC BY 4.0',file:'Test.jpg'}),null);
 assert(wm.localPhotoInfo({path:'world-photos/'+'a'.repeat(64)+'.jpg',artist:'Test',license:'CC BY 4.0',file:'Test.jpg'}).url.startsWith('./world-photos/'));
 console.log('Olympic world map: 65 editions, 67 locations, discrete Olympic timeline, 46 photo locations, filters and map invariants verified');
})().catch(err=>{console.error(err);process.exitCode=1;});
