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
    for width,height in [(390,844),(820,1180),(1440,900)]:
        page.set_viewport_size(dict(width=width,height=height))
        home()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        button('Meny').click()
        expect(page.get_by_text('Klassiska arkivet',exact=True)).to_be_visible()
        button('Meny').click()
        button('Nästa').click()
        expect(page.locator('article h1')).to_contain_text('2024')
        button('Föregående').click()
        page.locator('#cta').click()
        expect(page.locator('#details .os-host h2')).to_contain_text('2026')
        page.locator('#detailBody [data-game-target="nations"]').first.click()
        expect(page.locator('main')).to_be_visible()
        expect(page.locator('#year')).to_have_value('2026')
        home()
        button('Sporter').click()
        expect(page.locator('#heading')).to_contain_text('Sporter')
    for label,mode in [('Spel','games'),('Idrottare','people'),('Länder','nations'),('Statistik','stats')]:
        home()
        button(label).click()
        expect(page.locator('#nav [data-mode="'+mode+'"]')).to_have_class(re.compile(r'\bactive\b'))
    home()
    field = page.get_by_role('combobox', name='Sök spel, sport, land eller idrottare')
    field.fill('1952')
    expect(page.locator('#matches button').filter(has_text='1952').first).to_be_visible()
    expect(page.locator('#matches')).to_contain_text('Vinter')
    expect(page.locator('#matches')).to_contain_text('Sommar')
    field.fill('Sverige')
    page.locator('#matches button').filter(has_text='Sverige').first.click()
    expect(page.locator('#country')).to_have_value('SWE')
    expect(page.locator('.os-nation h3')).to_contain_text('Sverige')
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
    home()
    button('Länder').click()
    page.locator('.os-leaders button').first.click()
    expect(page.locator('.os-nation')).to_be_visible()
    button('Hela medaljligan →').click()
    expect(page.locator('.os-leaders')).to_be_visible()
    home()
    button('Sporter').click()
    page.locator('.os-seasons button[value="Winter"]').click()
    expect(page.locator('.sportTile:visible').first).to_be_visible()
    page.locator('.sportTile[data-sport="Biathlon"]').click()
    page.locator('.os-games button').first.click()
    expect(page.locator('.os-games button').first).to_have_attribute('aria-pressed','true')
    button('← Startsidan').click()
    field.fill('Klæbo')
    expect(page.locator('#matches')).to_contain_text('Johannes')
    field.press('Escape')
    expect(page.locator('#matches')).to_be_hidden()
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
    selector.select_option(index=0)
    button('Nästa värdort').click()
    assert selector.evaluate('el => el.selectedIndex') == 1
    button('Föregående värdort').click()
    assert selector.evaluate('el => el.selectedIndex') == 0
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
    page.goto(url+'?edition=1952-Winter',wait_until='domcontentloaded')
    expect(page.locator('#details .os-host h2')).to_contain_text('Oslo 1952',timeout=150000)
    button('Kopiera länk').click()
    expect(page.locator('.os-share [role="status"]')).to_have_text('Länken kopierad')
    assert page.evaluate('navigator.clipboard.readText()') == url+'?edition=1952-Winter'
    page.locator('#closeDetails').click()
    page.goto(url+'?classic=1',wait_until='domcontentloaded')
    expect(page.locator('main .archiveHero')).to_be_visible()
    assert not errors, errors
    browser.close()
server.shutdown()
