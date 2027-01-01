import assert from 'node:assert/strict';import fs from 'node:fs';
const sw=fs.readFileSync('public/sw.js','utf8');const list=n=>JSON.parse(sw.match(new RegExp('const '+n+'=(\\[[^;]+\\]);'))[1].replace(/'/g,'"'));
const home=list('homeShell'),fresh=list('localeFresh');
for(const f of ['/profile-editorial-en-batch2.mjs','/profile-editorial-en-leads.mjs','/profile-editorial-en-stories.mjs','/country-history-en.json','/edition-history-en.mjs','/sport-history-en.mjs','/sport-event-labels-sv.mjs','/world-map-history-en.mjs','/edition-venue-en.mjs']){assert(fresh.includes(f),f);assert(!home.includes('.'+f),f);}
for(const f of ['/i18n.mjs','/archive-static-i18n.mjs','/locale-labels.mjs','/ask-en.mjs','/profile-editorial-i18n.mjs','/media-editorial-i18n.mjs'])assert(fresh.includes(f),f);
assert.match(sw,/const C='os-arkivet-premium-73-settings-browser-history'/);assert(sw.match(/'\.\/preferences\.mjs'/g)?.length===2);assert(sw.match(/'\.\/browser-history\.mjs'/g)?.length===2);assert(home.includes('./browser-history.mjs'));assert.match(sw,/localeFresh.includes\(u.pathname\)/);assert.match(sw,/u.pathname==='\/os-kollen-results-loop.mp4'\|\|u.pathname==='\/os-kollen-media-rewind.mp4'\)return/);assert.match(sw,/u.pathname.startsWith\('\/archive-data\/'\)\)return/);console.log('Locale cache version and fresh runtime assets; no English editorial prefetch; exact native range/archive bypass PASS');
const heavy=['/result-notes-en.mjs','/profile-editorial-en-batch2.mjs','/profile-editorial-en-leads.mjs','/profile-editorial-en-stories.mjs','/profile-media-en.mjs','/profile-media-en-a.mjs','/replay-captions-en.mjs','/media-editorial-i18n.mjs','/country-history-en.json','/edition-history-en.mjs','/sport-history-en.mjs','/sport-event-labels-sv.mjs','/world-map-history-en.mjs','/edition-venue-en.mjs','/ask-en.mjs'];
for(const f of heavy){assert(fresh.includes(f),f);assert(!home.includes('.'+f),f)}
const seen=new Set();function visit(file){if(seen.has(file))return;seen.add(file);const text=fs.readFileSync('public/'+file,'utf8');for(const line of text.split('\n')){const m=line.match(/^import\s+.*?['"]\.\/([^'"]+)['"]/);if(m)visit(m[1].split('?')[0])}}
for(const f of ['premium.js','athlete-profile.js'])visit(f);
for(const f of heavy)assert(!seen.has(f.slice(1)),f);
for(const f of ['edition-films.mjs','profile-interviews.mjs'])assert.match(fs.readFileSync('public/'+f,'utf8'),/if\(getLocale\(\)==='en'\)import\('\.\/media-editorial-i18n\.mjs'\)/);
console.log('No heavy English sidecars in Swedish startup or optional portrait static dependency graph; runtime fresh on demand PASS');
