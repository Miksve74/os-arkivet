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