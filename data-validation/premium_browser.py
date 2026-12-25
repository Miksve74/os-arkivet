"""Run from the repository root after building public/ assets."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import re

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory='public'))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(service_workers='block')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/athlete_events_through_2026.csv', lambda r: r.fulfill(
        path='/tmp/os-athletes.csv', headers={'Access-Control-Allow-Origin': '*'}))
    page.set_default_timeout(15000)
    page.goto(url, wait_until='domcontentloaded')
    def button(name):
        return page.get_by_role('button', name=name, exact=True).first
    def home():
        button('OS-kollen').click()
        expect(page.locator('#cta')).to_be_visible()
    page.wait_for_function("typeof personList !== 'undefined' && personList.length >= 157374 && athletes.length >= 315169 && editions.length > 30", timeout=150000)
    assert page.evaluate('personList.filter(p=>p.summary.total>0).length') >= 32199
    # Release audit: exercise the application's own file loader and compare every event with the coverage manifest.
    audit=page.evaluate("""async()=>{
      const {heroGames,lookupHero}=await import('./hero-games.mjs')
      const {readShareTarget,shareUrl}=await import('./discover.mjs')
      const {verifiedTopProfile}=await import('./top-profiles.mjs')
      const expected=expectedCoverage(), manifest=await (await fetch('./results-coverage.json')).json()
      const counts=new Map(manifest.events.map(e=>[coverageKey(...e.slice(0,4)),e[4]]))
      const loaded=new Map(), failures=[]
      for(const key of Object.keys(resultFiles)){
        const [year,season,sport]=key.split('|')
        const data=await loadResults(year,season,sport)
        for(const e of data.events){
          const id=coverageKey(year,season,sport,e.event)
          if(!e.rows.length||loaded.has(id)||counts.get(id)!==e.rows.length)failures.push(key+' '+e.event)
          if(year==='2018'&&sport==='Cross Country Skiing'&&e.event.includes('Relay')){
            if(e.rows.length!==56||teamResultsHTML(e).indexOf('team-rank gold')<0)failures.push(e.event)
            if(e.rows.some(r=>r.status==='DSQ')&&teamResultsHTML(e).indexOf('Diskvalificerad')<teamResultsHTML(e).indexOf('team-rank gold'))failures.push('DSQ order')
            for(const r of e.rows){
              if(!personList.some(p=>p.records.some(x=>x.year===year&&x.event===e.event&&x.id===r.id)))failures.push(r.name)
            }
          }
          loaded.set(id,e.rows.length)
        }
      }
      const top=personList.filter(p=>p.summary.total).sort((a,b)=>b.summary.total-a.summary.total||b.summary.g-a.summary.g||b.summary.s-a.summary.s||a.name.localeCompare(b.name,'sv')).slice(0,30)
      for(const p of top){
        const id=readShareTarget(shareUrl(location.href,{person:p.id}))?.person
        if(personIndex.get(id)!==p||!verifiedTopProfile(p.records)?.curated?.text)failures.push(p.name)
      }
      for(const g of heroGames){
        const target=readShareTarget(shareUrl(location.href,{edition:g.id}))
        const edition=lookupHero(target.edition,editions)
        if(!edition||!gameHistory[g.year+'|'+g.season]?.[1])failures.push(g.id)
      }
      const paths=[...new Set([...document.links,...document.body.firstElementChild.shadowRoot.querySelectorAll('a[href]')].map(a=>a.href).filter(h=>h.startsWith(location.origin+'/')).map(h=>new URL(h).pathname))]
      for(const path of paths)if(!(await fetch(path,{method:'HEAD'})).ok)failures.push(path)
      return {events:loaded.size,manifest:counts.size,files:Object.keys(resultFiles).length,matched:[...loaded.keys()].filter(k=>expected.has(k)).length,expected:expected.size,rows:[...loaded.values()].reduce((a,b)=>a+b,0),links:paths.length,editions:heroGames.length,profiles:top.length,failures}
    }""")
    print('QA_ARCHIVE',audit,flush=True)
    assert audit['events']==audit['manifest'] and not audit['failures'],audit
    # One verified merge across two source IDs, both medal winners.
    assert page.evaluate("personList.filter(p=>new Set(p.records.map(r=>r.id)).size>1).map(p=>p.id)") == ['id:136632']
    ids = page.evaluate("""['Klæbo','Klaebo','Kläbo'].map(q => findSuggestions(q).find(p=>p.name.includes('Johannes'))?.id)""")
    assert all(ids) and len(set(ids)) == 1, ids
    kalla = page.evaluate("""() => personList.filter(p=>/Charlotte Kalla$/i.test(p.name)).map(p=>({
      name:p.name,id:p.id,summary:p.summary,rows:p.records.map(r=>[r.year,r.sport,r.event,r.medal,r.id,r.noc]),
      seasons:['2010','2014','2018','2022'].map(y=>summarizePerson(p,p.records.filter(r=>r.year===y)))
    }))""")
    print('KALLA', [p['summary'] for p in kalla],flush=True)
    assert len(kalla)==1 and kalla[0]['name']=='Charlotte Kalla'
    assert {r[4] for r in kalla[0]['rows']} == {'136632','56898'}
    assert all(r[5]=='SWE' for r in kalla[0]['rows'])
    assert [(s['g'],s['s'],s['b'],s['events']) for s in kalla[0]['seasons']] == [(1,1,0,5),(1,2,0,4),(1,3,0,5),(0,0,0,3)]
    assert page.evaluate("""['Charlotte Kalla','Marina Charlotte Kalla'].every(q=>findSuggestions(q).length===1 && findSuggestions(q)[0].name==='Charlotte Kalla')""")
    # Homepage ranks unique canonical identities by total, then gold and silver.
    expect(page.locator('#top-profiles button')).to_have_count(60)
    assert page.evaluate("""() => {
      const rail=document.body.firstElementChild.shadowRoot.querySelector('#top-profiles');
      const cards=[...rail.children];
      const expected=personList.filter(p=>p.summary.total>0).sort((a,b)=>b.summary.total-a.summary.total||b.summary.g-a.summary.g||b.summary.s-a.summary.s||a.name.localeCompare(b.name,'sv')).slice(0,60);
      return cards.every((c,i)=>c.dataset.profileId===expected[i].id&&Number(c.dataset.medals)===expected[i].summary.total)&&new Set(cards.map(c=>c.dataset.profileId)).size===60;
    }""")
    for title, season in [('Sommar-OS', 'Summer'), ('Vinter-OS', 'Winter')]:
        button(title).click()
        expect(button(title)).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('#top-profiles button')).to_have_count(60)
        assert page.evaluate("""season => {
            const rail=document.body.firstElementChild.shadowRoot.querySelector('#top-profiles');
            const scope=personList.filter(p=>p.summary.total)
              .map(p=>summarizePerson(p,p.records.filter(r=>r.season===season))).filter(v=>v.total)
              .sort((a,b)=>b.total-a.total||b.g-a.g||b.s-a.s||a.name.localeCompare(b.name,'sv')).slice(0,60);
            return [...rail.children].every((c,i)=>c.dataset.profileId===scope[i].id&&Number(c.dataset.medals)===scope[i].total)
              && rail.scrollLeft<=3;
        }""", season)
    expect(page.locator('#top-profiles .profile-name').first).to_have_text('Johannes Klæbo')
    button('Utvalda').click()
    expect(page.locator('#profile-seasons')).to_be_hidden()
    button('Flest medaljer').click()
    expect(button('Vinter-OS')).to_have_attribute('aria-pressed', 'true')
    button('Totalt').click()
    expect(page.locator('#top-profiles .profile-name').first).to_have_text('Michael Phelps')
    # Each current top athlete must have an identity-matched local biography and loadable local picture.
    missing = page.evaluate("""async () => {
      const {verifiedTopProfile}=await import('./top-profiles.mjs');
      const ranked=personList.filter(p=>p.summary.total>0).sort((a,b)=>b.summary.total-a.summary.total||b.summary.g-a.summary.g||b.summary.s-a.summary.s||a.name.localeCompare(b.name,'sv')).slice(0,30);
      const results=await Promise.all(ranked.map(async p=>{
        const profile=verifiedTopProfile(p.records);
        if(!profile?.curated?.text||!profile.photo?.src)return p.name;
        const img=new Image();img.src=profile.photo.src;
        try{await img.decode()}catch{return p.name}
        return null;
      }));
      return results.filter(Boolean)
    }""")
    assert missing == [], missing
    assert page.evaluate("""async()=>{
      const {topProfiles}=await import('./top-profiles.mjs')
      return (await Promise.all(Object.values(topProfiles).map(async p=>{
        if(!p.curated?.text||!p.photo?.source||!p.photo.short||!p.photo.src.startsWith('./athlete-portraits/'))return false
        const story=p.curated.story
        if(!story?.heading||story.paragraphs.length<2||story.paragraphs.some(t=>t.length<70||t.includes(p.curated.text)||/https?:|Född |medaljrikaste OS/i.test(t)))return false
        const img=new Image();img.src=p.photo.src;await img.decode()
        return img.naturalWidth>0&&(!p.photo.illustration||!!p.photo.caption)
      }))).every(Boolean)
    }""")
    page.set_viewport_size(dict(width=390,height=844))
    button('Nästa profiler').click()
    page.wait_for_function("document.body.firstElementChild.shadowRoot.querySelector('#top-profiles').scrollLeft>20")
    button('Föregående profiler').click()
    page.wait_for_function("document.body.firstElementChild.shadowRoot.querySelector('#top-profiles').scrollLeft<=3")
    expect(button('Föregående profiler')).to_be_disabled()
    first = page.locator('#top-profiles button').first
    expect(first.locator('.profile-name')).to_have_text('Michael Phelps')
    expect(page.locator('#top-profiles .profile-name')).to_contain_text(['Jenny Thompson'])
    name = first.evaluate('el=>personIndex.get(el.dataset.profileId).name')
    assert page.locator('#home .tools').count()==0
    expect(page.locator('.features a')).to_have_attribute('href','./udda-os-grenar.html')
    page.locator('.features').scroll_into_view_if_needed()
    page.locator('.features img').evaluate_all('imgs=>Promise.all(imgs.map(img=>img.decode()))')
    first.click()
    expect(page.locator('#athleteEnrichment h2')).to_have_text(name)
    expect(page.locator('#athleteEnrichment .profileMetrics')).to_be_visible()
    expect(page.locator('.career-lead')).to_contain_text('Baltimore')
    page.locator('.career-stop').filter(has_text='Flest medaljer').click()
    expect(page.locator('.os-selection')).to_contain_text('2008')
    page.locator('.career-steps button').last.click()
    expect(page.locator('.os-selection')).to_contain_text('2012')
    page.locator('.career-steps button').first.click()
    expect(page.locator('.os-selection')).to_contain_text('2008')
    page.locator('.os-edition-all').click()
    for width in [820,1440,390]:
        page.set_viewport_size(dict(width=width,height=844))
        assert page.locator('#details').evaluate('el=>el.scrollWidth <= el.clientWidth+1')
    expect(page.locator('#athleteEnrichment [data-bio-image]')).to_be_visible()
    page.locator('#athleteEnrichment [data-bio-details] summary').click()
    expect(page.locator('.career-lead')).to_be_visible()
    article = page.locator('#athleteEnrichment .bioArticle')
    expect(article).to_contain_text('Čavić')
    expect(article).not_to_contain_text('Baltimore')
    expect(page.locator('#athleteEnrichment [data-bio-body]')).not_to_contain_text('30 juni 1985')
    expect(page.locator('#athleteEnrichment a[href^="http"]')).to_have_count(0)
    assert page.evaluate("Array.from(document.links).every(a=>a.origin===location.origin)")
    page.locator('#athleteEnrichment [data-bio-details] summary').click()
    expect(page.locator('.os-medal-history table')).to_be_visible()
    expect(page.locator('.os-medal-history summary')).to_have_count(0)
    expect(page.locator('.os-edition-picture img')).to_have_count(0)
    expect(page.locator('.os-athlete-results')).to_have_count(1)
    expect(page.get_by_text('Fullständiga tävlingsresultat',exact=True)).to_have_count(0)
    expect(page.locator('.os-athlete-results th')).to_have_text(['OS','Gren','Plats','Resultat'])
    all_starts=page.locator('.os-athlete-results tbody tr').count()
    button('Endast medaljer').click()
    visible_medals=page.locator('.os-athlete-results tbody tr:visible .team-rank:is(.gold,.silver,.bronze)')
    assert visible_medals.count()>0
    assert page.locator('.os-athlete-results tbody tr:visible').count() == visible_medals.count()
    button('Alla starter').click()
    assert page.locator('.os-athlete-results tbody tr:visible').count()==all_starts
    expect(page.locator('.os-athlete-results')).to_have_attribute('data-enriched','true',timeout=30000)
    assert page.locator('.os-athlete-results .profile-result-value').evaluate_all("cells=>cells.some(c=>c.textContent.trim()!=='–')")
    expect(page.locator('.os-medal-history table')).to_be_visible()
    assert page.locator('#details').evaluate('el=>el.scrollWidth <= el.clientWidth+1')
    # An event result opens above the existing athlete, and dismissing restores its scroll/filter.
    button('Endast medaljer').click()
    race=page.locator('.os-athlete-results tbody tr:visible .profile-event-link').first
    race.scroll_into_view_if_needed()
    saved_scroll=page.locator('#details').evaluate('el=>el.scrollTop')
    original_name=page.locator('#athleteEnrichment h2').inner_text()
    race.click()
    popup=page.locator('#profile-event-dialog')
    expect(popup).to_be_visible()
    expect(popup.locator('.competition-result-table').first).to_be_visible(timeout=30000)
    # Rio 2016 men's 100 m butterfly has three tied silver medallists.
    # Known ranks must precede the archive's unranked participant records.
    race_places=popup.locator('.individual-result-table tbody .fullResultPlace')
    expect(race_places.locator('.team-rank').first).to_have_text('1')
    assert race_places.evaluate_all("cells=>{const ranks=cells.map(c=>{const b=c.querySelector('.team-rank');return b?parseInt(b.textContent,10):Infinity});return ranks.slice(0,8).join(',')==='1,2,2,2,5,6,7,8' && ranks.every((r,i)=>!i||r>=ranks[i-1])}")
    expect(page.locator('#athleteEnrichment h2')).to_have_text(original_name)
    popup.get_by_role('button',name='Stäng ×').click()
    expect(popup).to_have_count(0)
    expect(page.locator('#athleteEnrichment h2')).to_have_text(original_name)
    expect(button('Endast medaljer')).to_have_attribute('aria-pressed','true')
    assert abs(page.locator('#details').evaluate('el=>el.scrollTop')-saved_scroll)<10
    # Relay results use the same national team and roster renderer.
    relay=page.locator('.os-athlete-results tbody tr:visible .profile-event-link').filter(has_text='stafett').first
    relay.click()
    expect(popup.locator('.team-result-table').first).to_be_visible(timeout=30000)
    popup.get_by_role('button',name='Stäng ×').click()
    race.click()
    other=popup.locator('button[data-result-person]:not([aria-current="true"])').first
    expect(other).to_be_visible(timeout=30000)
    other_name=other.evaluate('el=>personIndex.get(el.dataset.resultPerson).name')
    other.click()
    expect(popup).to_have_count(0)
    expect(page.locator('#athleteEnrichment h2')).to_have_text(other_name)
    page.locator('#closeDetails').click()
    page.locator('#top-profiles button').filter(has_text='Takashi Ono').click()
    button('Biografi').click()
    expect(page.locator('.career-lead')).to_be_visible()
    expect(article).to_contain_text('olympiska eden')
    expect(article).not_to_contain_text('fyra raka OS')
    expect(page.locator('[data-bio-body]')).not_to_contain_text('26 juli 1931')
    page.locator('#closeDetails').click()
    for width,height in [(390,844),(820,1180),(1440,900)]:
        page.set_viewport_size(dict(width=width,height=height))
        home()
        assert page.locator('#top-profiles .profile-medals').evaluate_all('els=>new Set(els.map(e=>Math.round(e.getBoundingClientRect().top))).size===1')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        button('Meny').click()
        expect(page.locator('#drawer [data-go="world"]')).to_be_visible()
        expect(page.locator('a[href*="classic="]')).to_have_count(0)
        button('Meny').click()
        expect(page.locator('article')).to_have_attribute('data-edition','2026-Winter')
        expect(page.locator('article')).to_have_attribute('data-image-ready','true')
        button('Nästa').click()
        expect(page.locator('article h1')).to_contain_text('2024')
        expect(page.locator('article')).to_have_attribute('data-image-ready','true')
        button('Föregående').click()
        page.locator('#cta').click()
        expect(page.locator('#details .os-host h2')).to_contain_text('2026')
        expect(page.locator('.edition-cover')).to_have_attribute('src','ski.webp')
        expect(page.locator('.edition-pair .gameSweden')).to_be_visible()
        expect(page.locator('#details .gameFacts strong')).to_have_count(4)
        assert page.locator('#details').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        page.locator('.edition-nav').get_by_role('button',name='Sporter',exact=True).click()
        expect(page.locator('.gameSportList[open] .gameSportGrid button').first).to_be_visible()
        page.locator('.edition-nav').get_by_role('button',name='Historik',exact=True).click()
        expect(page.locator('.gameHistoryIntro h3')).to_be_visible()
        page.locator('#detailBody [data-game-target="nations"]').first.click()
        expect(page.locator('main')).to_be_visible()
        expect(page.locator('#year')).to_have_value('2026')
        home()
        button('Sporter').click()
        expect(page.locator('#heading')).to_contain_text('Sporter')
    # The selector disambiguates Summer and Winter games that share a year.
    home()
    picker = page.locator('#hero-select')
    expect(picker.locator('option')).to_have_count(55)
    assert page.evaluate("async () => { const {heroGames,lookupHero}=await import('./hero-games.mjs');return heroGames.every(g=>lookupHero(g.id,editions)) }")
    page.set_viewport_size(dict(width=390,height=844))
    for i in range(55):
        picker.select_option(index=i)
        expect(page.locator('article')).to_have_attribute('data-image-ready','true')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    page.set_viewport_size(dict(width=1440,height=900))
    for index,key,city in [(37,'1952-Summer','Helsingfors'),(38,'1952-Winter','Oslo')]:
        picker.select_option(index=index)
        expect(page.locator('article')).to_have_attribute('data-edition',key)
        expect(page.locator('article h1')).to_contain_text(city)
        page.locator('#cta').click()
        expect(page.locator('#details .os-host h2')).to_contain_text(city+' 1952')
        expect(page.locator('.edition-cover')).to_have_attribute('src','olympic-heroes/'+key+'.webp')
        expect(page.locator('#details .os-host p').first).to_contain_text('Sommar' if 'Summer' in key else 'Vinter')
        page.locator('#closeDetails').click()
    picker.select_option(index=54)
    expect(button('Nästa')).to_be_disabled()
    picker.select_option(index=0)
    expect(button('Föregående')).to_be_disabled()
    for label,mode in [('Spel','games'),('Idrottare','people'),('Länder','nations'),('Statistik','stats')]:
        home()
        button(label).click()
        expect(page.locator('#nav [data-mode="'+mode+'"]')).to_have_class(re.compile(r'\bactive\b'))
    home()
    field = page.get_by_role('combobox', name='Sök spel, sport, land eller idrottare')
    for width in [390,820,1440]:
        page.set_viewport_size(dict(width=width,height=844))
        field.fill('Phelps')
        portrait=page.locator('#matches .hit-person img').first
        expect(portrait).to_be_visible()
        assert portrait.evaluate('async img=>{await img.decode();return img.naturalWidth>0}')
        assert page.locator('#matches').evaluate('el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth+1')
    field.fill('Skidskytte')
    expect(page.locator('#matches .hit-group').first).to_have_text('Sporter')
    expect(page.locator('#matches button').first.locator('img')).to_be_visible()
    field.fill('SWE')
    expect(page.locator('#matches button').first.locator('.hit-flag img')).to_be_visible()
    field.fill('1952')
    expect(page.locator('#matches button').filter(has_text='1952').first).to_be_visible()
    expect(page.locator('#matches')).to_contain_text('Vinter')
    expect(page.locator('#matches')).to_contain_text('Sommar')
    field.fill('Sverige')
    page.locator('#matches button').filter(has_text='Sverige').first.click()
    expect(page.locator('#country')).to_have_value('SWE')
    expect(page.locator('.os-nation h3')).to_contain_text('Sverige')
    expect(page.locator('.country-stars button')).to_have_count(5)
    totals = page.locator('.star-line.star-head ~ button > span:last-child').all_text_contents()
    assert list(map(int,totals)) == sorted(map(int,totals),reverse=True)
    page.locator('.country-stars button').first.click()
    expect(page.locator('#athleteEnrichment')).to_be_visible()
    page.locator('#closeDetails').click()
    page.locator('.country-controls button').first.click()
    assert int(page.locator('.os-columns button[aria-pressed=true] b').inner_text()) == max(map(int,page.locator('.os-columns b').all_text_contents()))
    for width in [390,768,1280]:
        page.set_viewport_size(dict(width=width,height=900))
        assert page.locator('.os-country-view').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    page.locator('.os-columns button').first.click()
    expect(page.locator('.os-columns button').first).to_have_attribute('aria-pressed','true')
    selected_year = page.locator('.os-columns button').first.locator(':scope > span').nth(1).inner_text()
    button('Visa medaljörer för valt OS →').click()
    expect(page.locator('#year')).to_have_value(selected_year)
    expect(page.locator('#country')).to_have_value('SWE')
    expect(page.locator('#heading')).to_contain_text('Medaljörer')
    home()
    field.fill('Sverige')
    page.locator('#matches button').filter(has_text='Sverige').first.click()
    button('Deltagare →').click()
    expect(page.locator('#country')).to_have_value('SWE')
    expect(page.locator('#heading')).to_contain_text('Idrottare')
    page.set_viewport_size(dict(width=390,height=844))
    people=page.locator('#results .result-people')
    people.locator('[data-sort="total"]').click()
    expect(people.locator('th').last).to_have_attribute('aria-sort','descending')
    assert people.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    people.locator('tbody tr').first.click()
    expect(page.locator('#athleteEnrichment')).to_be_visible()
    page.locator('#closeDetails').click()
    page.set_viewport_size(dict(width=1280,height=900))
    home()
    button('Länder').click()
    grid=page.locator('#results .result-medals')
    expect(grid).to_be_visible()
    grid.locator('th button').last.click()
    values=[int(x) for x in grid.locator('tbody td:last-child').all_text_contents()]
    assert values==sorted(values,reverse=True)
    grid.locator('th button').last.click()
    expect(grid.locator('th').last).to_have_attribute('aria-sort','ascending')
    for width in [390,820,1280]:
        page.set_viewport_size(dict(width=width,height=850))
        assert grid.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    grid.locator('tbody td:last-child button').first.click()
    expect(page.locator('#awardSort')).to_be_visible()
    page.locator('#closeDetails').click()
    page.locator('.os-leaders button').first.click()
    expect(page.locator('.os-nation')).to_be_visible()
    button('Hela medaljligan →').click()
    expect(page.locator('.os-leaders')).to_be_visible()
    home()
    button('Sporter').click()
    # Premium sports gallery preserves the complete archive and real filtering.
    expect(page.locator('main')).to_have_attribute('data-sport-view','directory')
    expect(page.locator('.sportTile')).to_have_count(69)
    # Check every archive sport, not just the first row.
    sports = page.locator('.sportTile').evaluate_all("(els)=>els.map(e=>({sport:e.dataset.sport,photo:e.querySelector('img.os-sport-image')?.getAttribute('src')}))")
    missing = [s['sport'] for s in sports if not s.get('photo')]
    print(f'SPORT IMAGE COVERAGE {len(sports)-len(missing)}/{len(sports)}, missing: {missing}', flush=True)
    assert not missing, f'Sport images missing: {missing}'
    page.locator('.sportTile img.os-sport-image').evaluate_all("(imgs)=>imgs.forEach(img=>img.loading='eager')")
    expect(page.locator('.sportTile .os-sport-visual.has-photo')).to_have_count(len(sports)-len(missing), timeout=30000)
    expect(page.locator('.sportTile[data-sport="Alpine Skiing"]')).to_have_attribute('data-premium-card','true')
    page.set_viewport_size(dict(width=390,height=844))
    gallery = page.locator('.sportDirectory')
    assert len(gallery.evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ')")) == 2
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    page.locator('.os-seasons button[value="Winter"]').click()
    expect(page.locator('.sportTile:visible').first).to_be_visible()
    assert page.locator('.sportTile:visible').count() < 69
    page.locator('#sportSearch').fill('skidskytte')
    expect(page.locator('.sportTile:visible')).to_have_count(1)
    expect(page.locator('.sportTile[data-sport="Biathlon"] .os-sport-visual')).to_have_class(re.compile(r'has-photo'))
    page.locator('.sportTile[data-sport="Biathlon"]').click()
    expect(page.locator('main')).to_have_attribute('data-sport-view','detail')
    expect(page.locator('#heading')).to_have_text('Skidskytte')
    expect(page.locator('.os-sport-detail-visual .os-sport-visual')).to_have_class(re.compile(r'has-photo'))
    page.set_viewport_size(dict(width=1440,height=900))
    page.locator('.os-games button').first.click()
    expect(page.locator('.os-games button').first).to_have_attribute('aria-pressed','true')
    page.locator('#sportBack').click()
    expect(page.locator('main')).to_have_attribute('data-sport-view','directory')
    expect(page.locator('#sportSearch')).to_have_value('skidskytte')
    expect(page.locator('.sportTile:visible')).to_have_count(1)
    button('← Startsidan').click()
    for spelling in ['Klaebo','Kläbo','Klæbo']:
        field.fill(spelling)
        expect(page.locator('#matches')).to_contain_text('Johannes')
    field.press('ArrowDown')
    expect(field).to_have_attribute('aria-activedescendant','hit0')
    field.press('Enter')
    expect(page.locator('#athleteEnrichment h2')).to_contain_text('Johannes')
    page.locator('#closeDetails').click()
    field.fill('Klæbo')
    expect(page.locator('#matches')).to_contain_text('Johannes')
    field.press('Escape')
    expect(page.locator('#matches')).to_be_hidden()
    button('Utvalda').click()
    button('Usain Bolt').click()
    expect(page.locator('#details')).to_contain_text('Bolt')
    rail = page.locator('#details .os-edition')
    expect(rail.first).to_have_attribute('aria-pressed','true')
    starts = page.locator('#details .os-scroll').last.locator('tbody tr:visible')
    total = starts.count()
    rail.nth(1).click()
    assert 0 < starts.count() < total
    rail.first.click()
    assert starts.count() == total
    page.locator('#closeDetails').click()
    home()
    button('Statistik').click()
    expect(page.locator('.os-compare')).to_be_visible()
    page.locator('.os-picks select').first.select_option(index=0)
    expect(page.locator('.os-compare tbody tr')).to_have_count(4)
    page.locator('.stat-menu button').nth(1).click()
    picks=page.locator('.stat-panel select')
    expect(picks.first).to_have_value('SWE')
    picks.last.select_option('USA')
    expect(page.locator('.stat-duel .stat-pair')).to_have_count(4)
    expect(picks.last).to_have_value('USA')
    page.locator('.stat-menu button').last.click()
    expect(page.locator('button.stat-entry')).to_have_count(10)
    page.locator('.stat-choice button').nth(1).click()
    expect(page.locator('button.stat-entry').first).to_contain_text('Phelps')
    page.locator('.stat-choice button').last.click()
    for width in [390,768,1280]:
        page.set_viewport_size(dict(width=width,height=900))
        assert page.locator('.stat-panel').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    page.locator('button.stat-entry').first.click()
    expect(page.locator('#athleteEnrichment')).to_be_visible()
    page.locator('#closeDetails').click()
    page.locator('.stat-menu button').first.click()
    expect(page.locator('#chartbox')).to_be_visible()
    home()
    button('Meny').click()
    button('Mitt OS-land').click()
    page.locator('#favorite').select_option('SWE')
    expect(page.locator('.os-record')).to_be_visible()
    button('Landets topplista →').click()
    expect(page.locator('#rankCountry')).to_have_value('SWE')
    page.locator('[data-rank-order="total"]').click()
    expect(page.locator('.os-place').first).to_have_text('1')
    page.locator('.os-rail-ranks button').first.click()
    expect(page.locator('#athleteEnrichment')).to_be_visible()
    page.locator('#closeDetails').click()
    home()
    button('Utforska världskartan →').click()
    selector = page.locator('.wm-tour select')
    expect(selector).to_be_enabled()
    expect(page.locator('.wm-map image')).to_have_attribute('href','./olympic-atlas.svg')
    assert page.locator('.wm-marker').count() > 5
    assert page.locator('.wm-mapgroup').evaluate("el=>el.getBoundingClientRect().width") > 0
    page.locator('[data-region="europe"]').click()
    expect(page.locator('[data-region="europe"]')).to_have_attribute('aria-pressed','true')
    page.locator('[data-wm="world"]').click()
    expect(page.locator('[data-wm="map"]')).to_have_attribute('viewBox','0 0 720 360')
    page.locator('.wm-advanced summary').click()
    expect(page.locator('[data-wm="status"]')).to_be_visible()
    page.locator('[data-wm="status"]').select_option('future')
    assert selector.locator('option').count() == 4
    page.locator('[data-wm="reset"]').click()
    page.locator('.wm-advanced summary').click()
    for width in [390, 768, 1280]:
        page.set_viewport_size(dict(width=width,height=900))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        if width <= 850:
            boxes = page.locator('.wm-mapgroup, .wm-detail, .wm-journey').evaluate_all("(els)=>Object.fromEntries(els.map(e=>[e.className,e.getBoundingClientRect().top]))")
            assert boxes['wm-mapgroup'] < boxes['wm-detail'] < boxes['wm-journey'], boxes
    page.set_viewport_size(dict(width=1280,height=900))
    # Timeline follows the map, rather than stretching with the detail column.
    gap = page.evaluate("document.querySelector('.wm-journey').getBoundingClientRect().top-document.querySelector('.wm-mapgroup').getBoundingClientRect().bottom")
    assert 0 <= gap <= 26, gap
    page.locator('[data-wm="latestyear"]').click()
    expect(page.locator('[data-wm="yearout"]')).to_have_text('2026')
    expect(page.locator('.wm-sweden-head')).to_be_visible()
    expect(page.locator('.wm-medals dt')).to_have_text(['Guld','Silver','Brons'])
    assert page.locator('.wm-sweden').evaluate("""el=>Number(el.querySelector('.wm-sweden-total strong').textContent.replace(/\\s/g,''))===[...el.querySelectorAll('.wm-medal dd')].reduce((n,x)=>n+Number(x.textContent.replace(/\\s/g,'')),0)""")
    expect(page.locator('.wm-story h4')).to_be_visible()
    assert page.locator('.wm-venues li').count() >= 1
    page.locator('[data-wm="prevyear"]').click()
    assert int(page.locator('[data-wm="yearout"]').inner_text()) < 2026
    page.locator('[data-wm="nextyear"]').click()
    expect(page.locator('[data-wm="yearout"]')).to_have_text('2026')
    page.locator('[data-wm="play"]').click()
    expect(page.locator('[data-wm="play"]')).to_have_attribute('aria-pressed','true')
    page.locator('[data-wm="play"]').click()
    expect(page.locator('[data-wm="play"]')).to_have_attribute('aria-pressed','false')
    page.locator('[data-wm="allyears"]').click()
    selector.select_option(index=0)
    button('Nästa värdort').click()
    assert selector.evaluate('el => el.selectedIndex') == 1
    button('Föregående värdort').click()
    assert selector.evaluate('el => el.selectedIndex') == 0
    # Direct map links must reveal the archive rather than mount behind the home screen.
    page.set_viewport_size(dict(width=390,height=844))
    page.goto(url+'?world=1',wait_until='domcontentloaded')
    expect(page.locator('.wm-map')).to_be_visible(timeout=150000)
    expect(page.locator('#home')).to_be_hidden()
    expect(page.locator('.wm-map image')).to_have_attribute('href','./olympic-atlas.svg')
    assert page.locator('.wm-marker').count() > 5
    assert page.locator('.wm-mapgroup').evaluate("el=>el.getBoundingClientRect().width") > 0
    assert page.request.get(url+'olympic-atlas.svg').ok
    page.set_viewport_size(dict(width=1280,height=900))
    page.goto(url+'udda-os-grenar.html', wait_until='domcontentloaded')
    shelf = page.locator('.history-shelf button')
    expect(shelf).to_be_visible()
    saved = page.locator('.history-save').first
    saved.click()
    page.reload(wait_until='domcontentloaded')
    shelf.click()
    expect(page.locator('#entries article:not([hidden])')).to_have_count(1)
    page.locator('#entries article:not([hidden]) .history-save').click()
    expect(page.locator('#entries article:not([hidden])')).to_have_count(0)
    page.locator('#resetFilters').click()
    expect(page.locator('#entries article:not([hidden])')).to_have_count(173)
    # Direct profile links retain the verified identity (including its legacy source ID).
    page.goto(url+'?person=id%3A56898',wait_until='domcontentloaded')
    expect(page.locator('#athleteEnrichment h2')).to_have_text('Charlotte Kalla',timeout=150000)
    page.context.grant_permissions(['clipboard-read','clipboard-write'])
    button('Kopiera länk').click()
    expect(page.locator('.os-share [role="status"]')).to_have_text('Länken kopierad')
    shared = page.evaluate('navigator.clipboard.readText()')
    assert shared == url+'?person=id%3A136632', shared
    page.goto(shared,wait_until='domcontentloaded')
    expect(page.locator('#athleteEnrichment h2')).to_have_text('Charlotte Kalla',timeout=150000)
    page.locator('#closeDetails').click()
    # Games from the same year must not collapse into one link.
    page.goto(url+'?view=stats',wait_until='domcontentloaded')
    expect(page.locator('.stat-menu')).to_be_visible(timeout=150000)
    page.goto(url+'?country=ZZZZ',wait_until='domcontentloaded')
    expect(page.locator('#notice')).to_contain_text('Länken kunde inte öppnas',timeout=150000)
    page.goto(url+'?country=nor',wait_until='domcontentloaded')
    expect(page.locator('.os-nation h3')).to_contain_text('Norge',timeout=150000)
    page.goto(url+'?edition=1952-Winter',wait_until='domcontentloaded')
    expect(page.locator('#details .os-host h2')).to_contain_text('Oslo 1952',timeout=150000)
    button('Kopiera länk').click()
    expect(page.locator('.os-share [role="status"]')).to_have_text('Länken kopierad')
    assert page.evaluate('navigator.clipboard.readText()') == url+'?edition=1952-Winter'
    page.locator('#closeDetails').click()
    home()
    button('Resultat').click()
    results = page.locator('#result-page')
    expect(results.locator('#total')).to_have_text(str(audit['events'])+' grenar', timeout=30000)
    expect(page.locator('nav [data-go="results"]')).to_have_attribute('aria-current','page')
    feature = results.locator('#feature')
    expect(feature).to_be_visible()
    results.locator('.hero img').evaluate('img=>img.decode()')
    featured = feature.inner_text()
    results.get_by_role('button',name='Nästa prestation').click()
    assert feature.inner_text()!=featured
    feature.click()
    expect(results.locator('.panel:visible table').first).to_be_visible()
    results.locator('#sort').select_option('old')
    expect(results.locator('.open').first).to_contain_text('1924')
    results.locator('#sort').select_option('sport')
    results.locator('#discipline').select_option('Cross Country Skiing')
    results.locator('#games').select_option('2018-Winter')
    expect(results.locator('.entry')).to_have_count(2)
    results.locator('.open').filter(has_text='damer').first.click()
    expect(results.locator('.panel:visible tbody tr')).to_have_count(14)
    for width in [320,390,820,1440]:
        page.set_viewport_size(dict(width=width,height=900))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert results.evaluate('el=>el.scrollWidth <= el.clientWidth+1')
    results.get_by_role('button',name='Charlotte Kalla',exact=True).click()
    expect(page.locator('#athleteEnrichment h2')).to_have_text('Charlotte Kalla')
    page.locator('#closeDetails').click()
    # Verify the Shadow DOM in the Results tab, where the global site CSS is not inherited.
    results.locator('#reset').click()
    results.locator('#discipline').select_option('Ice Hockey')
    results.locator('#games').select_option('2026-Winter')
    results.locator('.open').filter(has_text='Ishockey, herrar').click()
    gold=results.locator('.panel:visible .team-rank.gold')
    expect(gold).to_have_text('1')
    page.set_viewport_size(dict(width=390,height=844))
    assert gold.evaluate("el=>getComputedStyle(el).backgroundImage.includes('glory-gold.webp') && getComputedStyle(el).color==='rgba(0, 0, 0, 0)' && el.getBoundingClientRect().height>=38")
    expect(results.locator('.panel:visible .team-medal-label')).to_have_count(0)
    expect(gold).to_have_attribute('aria-label','Guld, plats 1')
    expect(results.locator('.panel:visible .team-subtitle')).to_have_count(0)
    roster=results.locator('.panel:visible .team-roster').first
    expect(roster.locator('summary')).to_contain_text('25 deltagare')
    roster.locator('summary').click()
    assert roster.locator('.team-roster-list').evaluate("el=>getComputedStyle(el).overflowY==='auto' && el.scrollHeight>el.clientHeight")
    assert results.evaluate('el=>el.scrollWidth <= el.clientWidth+1')
    roster.locator('summary').click()
    # Individual results must use the exact same medal/rank components in the isolated view.
    results.locator('#reset').click()
    results.locator('#discipline').select_option('Cross Country Skiing')
    results.locator('#games').select_option('2026-Winter')
    results.locator('.open').filter(has_text='50 km klassiskt, damer').click()
    individual=results.locator('.panel:visible .individual-result-table')
    expect(individual.locator('.team-rank.gold')).to_have_text('1')
    expect(individual.locator('.team-rank.silver')).to_have_text('2')
    expect(individual.locator('.team-rank.bronze')).to_have_text('3')
    expect(individual.locator('.team-medal-label')).to_have_count(0)
    assert individual.locator('.team-rank.gold').evaluate("el=>getComputedStyle(el).backgroundImage.includes('glory-gold.webp') && getComputedStyle(el).color==='rgba(0, 0, 0, 0)' && el.getBoundingClientRect().height>=38")
    assert individual.locator('.team-rank').nth(3).evaluate("el=>getComputedStyle(el).borderRadius==='12px' && el.textContent==='4'")
    assert results.evaluate('el=>el.scrollWidth <= el.clientWidth+1')
    results.locator('#reset').click()
    expect(results.locator('#total')).to_have_text(str(audit['events'])+' grenar')
    results.locator('#games').select_option('2024-Summer')
    results.locator('.open').filter(has_text='Hopp, damer').click()
    expect(results.locator('.panel:visible table')).to_have_count(2)
    button('Sporter').click()
    expect(results).to_be_hidden()
    page.goto(url+'?view=results',wait_until='domcontentloaded')
    expect(results.locator('#feature')).to_be_visible(timeout=150000)
    results.locator('#back').click()
    expect(page.locator('#cta')).to_be_visible()
    page.goto(url+'?classic=1',wait_until='domcontentloaded')
    expect(page.locator('#cta')).to_be_visible(timeout=90000)
    expect(page.locator('main .archiveHero')).to_be_hidden()
    assert page.evaluate("Array.from(document.links).every(a=>a.origin===location.origin)")
    assert not errors, errors
    browser.close()
server.shutdown()
