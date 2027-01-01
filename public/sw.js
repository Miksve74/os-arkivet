const C='os-arkivet-premium-74-settings-statistics-redesign';
const shell=['./','./index.html','./premium.js','./preferences.mjs','./delegations.js','./flag-silk.css','./navigation.mjs','./browser-history.mjs','./navigation.css','./statistics-premium.mjs','./statistics-premium.css','./result-page.mjs','./media-page.mjs','./media-page.css','./edition-films.mjs','./edition-films.css','./media-banner.webp','./profile-interviews.mjs','./result-index.json','./results-view.mjs','./medal-headings.mjs','./medal-headings.css','./athlete-profile.js','./biography-sources.mjs','./biography-translation.mjs','./biography-languages.mjs','./biographies/index.json','./top-profiles.mjs','./hero-games.mjs','./sport-cards.mjs','./sport-premium.mjs','./sport-event-aliases.mjs','./sport-premium.css','./game-cards.mjs','./game-images.mjs','./game-cards.css','./discover.mjs','./dossiers.mjs','./countries.mjs','./country-portrait.mjs','./country-portrait.css','./insights.mjs','./olympic.css','./heritage.css','./world-map.mjs','./olympic-atlas.svg','./ski.webp','./os.ttf','./manifest.json','./icon.svg','./archive-header.svg','./medal-corrections.json'];
// The first visit gets only the small home shell; archive/results/biography assets are cached when opened.
const homeShell=['./index.html','./premium.js','./preferences.mjs','./delegations.js','./flag-silk.css','./navigation.mjs','./browser-history.mjs','./navigation.css','./edition-films.mjs','./game-cards.mjs','./game-images.mjs','./top-profiles.mjs','./results-view.mjs','./medal-headings.mjs','./medal-headings.css','./insights.mjs','./countries.mjs','./country-portrait.mjs','./country-portrait.css','./dossiers.mjs','./discover.mjs','./hero-games.mjs','./sport-cards.mjs','./sport-premium.mjs','./sport-event-aliases.mjs','./sport-premium.css','./game-cards.css','./olympic.css','./home-profiles.json','./ski.webp','./os.ttf','./manifest.json','./icon.svg','./medalscope-animation-poster.webp'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(homeShell.map(url=>new Request(url,{cache:'default'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('os-arkivet-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==location.origin)return;
 // Content-addressed archive files use the browser HTTP cache, not a second large service-worker copy.
 if(u.pathname.startsWith('/results/')&&u.searchParams.get('askFresh')==='1')return;
 if(u.pathname==='/os-kollen-results-loop.mp4'||u.pathname==='/os-kollen-media-rewind.mp4')return;
 if(u.pathname.startsWith('/sport-motion/')&&u.pathname.endsWith('.mp4'))return; // Browser range requests; never duplicate film in the service-worker cache.
 if(u.pathname==='/medalscope-animation.mp4')return; // Preserve native byte-range media requests and avoid prefetch/cache duplication.
 if(u.pathname.endsWith('/results-coverage.json')||u.pathname.startsWith('/archive-data/'))return;
 const biography=u.pathname.startsWith('/biographies/');
 const cacheName=biography?'os-biography-published-v1':C;
 const localeFresh=['/i18n.mjs','/archive-static-i18n.mjs','/locale-labels.mjs','/result-notes-en.mjs','/ask-en.mjs','/profile-editorial-i18n.mjs','/profile-editorial-en-batch2.mjs','/profile-editorial-en-leads.mjs','/profile-editorial-en-stories.mjs','/media-editorial-i18n.mjs','/profile-media-en.mjs','/profile-media-en-a.mjs','/replay-captions-en.mjs','/country-history-en.json','/edition-history-en.mjs','/sport-history-en.mjs','/sport-event-labels-sv.mjs','/world-map-history-en.mjs','/edition-venue-en.mjs','/edition-regional-map.mjs','/heritage-locale.mjs','/heritage-en.mjs','/heritage-layout.js','/sport-motion.mjs','/sport-motion-formats.mjs'];
 const fresh=biography||localeFresh.includes(u.pathname)||['/ask-ui.mjs','/ask-core.mjs','/ask-v2.mjs','/ask-v21.mjs','/ask-v22.mjs','/ask-external.mjs','/ask-structured.mjs'].includes(u.pathname)||shell.some(path=>u.pathname===path.slice(1))||req.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html'||u.pathname.startsWith('/results/')||['/medal-corrections.json','/home-profiles.json','/athlete-name-patches.json','/country-facts.json','/country-history.json'].includes(u.pathname);
 e.respondWith((async()=>{
  try{
   const r=await fetch(req,fresh?{cache:'no-store'}:undefined);
   if(r.ok){try{const c=await caches.open(cacheName);await c.put(req,r.clone());}catch{}}
   return r;
  }catch(err){
   const c=await caches.open(cacheName);const cached=await c.match(req)||(
    u.searchParams.has('v')&&['/premium.js','/result-page.mjs','/olympic.css'].includes(u.pathname)
      ?await c.match(new URL(u.pathname,u.origin)):null);
   if(cached)return cached;
   if(req.mode==='navigate'){const page=await c.match('./index.html');if(page)return page;}
   throw err;
  }
 })());
});

