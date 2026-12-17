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
    page.wait_for_function("typeof personList !== 'undefined' && personList.length >= 157375 && athletes.length >= 315169 && editions.length > 30", timeout=150000)
    assert page.evaluate('personList.filter(p=>p.summary.total>0).length') >= 32200
    ids = page.evaluate("""['Klæbo','Klaebo','Kläbo'].map(q => findSuggestions(q).find(p=>p.name.includes('Johannes'))?.id)""")
    assert all(ids) and len(set(ids)) == 1, ids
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
    page.goto(url+'?classic=1',wait_until='domcontentloaded')
    expect(page.locator('main .archiveHero')).to_be_visible()
    assert not errors, errors
    browser.close()
server.shutdown()
