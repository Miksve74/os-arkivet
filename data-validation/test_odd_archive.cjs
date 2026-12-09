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
