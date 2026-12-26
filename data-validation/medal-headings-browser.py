"""Focused real application test after building public assets.
Optionally set OS_MEDAL_TEST_PUBLIC to a prior built checkout for read-only
fixture reuse; the current checkout's changed presentation modules are served.
"""
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from os import environ
from shutil import which
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
import json
base=Path(environ.get('OS_MEDAL_TEST_PUBLIC','public')).resolve()
overlay=Path('public').resolve()
csv=Path(environ.get('OS_TEST_CSV_PATH','/tmp/os-athletes.csv')).resolve()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def translate_path(self,path):
        name=urlparse(path).path.lstrip('/')
        if name in ('medal-headings.mjs','medal-headings.css','premium.js','udda-os-grenar.html'):
            return str(overlay/name)
        return super().translate_path(path)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(base)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium') or pw.chromium.executable_path,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1024,'height':768},service_workers='block')
    page.route('**/athlete_events_through_2026.csv',lambda r:r.fulfill(path=csv,headers={'Access-Control-Allow-Origin':'*'}))
    page.route('**/api/biographies/**',lambda r:r.abort())
    page.set_default_timeout(30000)
    page.goto(url,wait_until='domcontentloaded')
    page.get_by_role('button',name='Idrottare',exact=True).click()
    table=page.locator('#results .result-people')
    expect(table).to_be_visible(timeout=120000)
    def verify_headers(table,sortable=True):
        expect(table.locator('thead th[data-medal-column]')).to_have_count(4)
        for k,label in [('gold','Guld'),('silver','Silver'),('bronze','Brons'),('total','Totalt')]:
            th=table.locator('thead th[data-medal-column='+k+']')
            expect(th.locator('.medal-heading-art')).to_have_count(1)
            expect(th.locator('.medal-heading-piece')).to_have_count(3 if k=='total' else 1)
            target=th.locator('button') if sortable else th
            if sortable: expect(target).to_have_accessible_name(label)
            else: expect(th).to_have_accessible_name(label)
    def nums():
        return table.locator('tbody tr td:nth-last-child(4)').all_text_contents()
    def sort_state(key):return table.locator('thead th[data-medal-column='+key+']').get_attribute('aria-sort')
    for width in [1024,390,320]:
        page.set_viewport_size({'width':width,'height':844})
        verify_headers(table)
        gold=table.get_by_role('button',name='Guld',exact=True)
        initial=sort_state('gold')
        gold.click()
        expect(table.locator('thead th[data-medal-column=gold]')).to_have_attribute('aria-sort','ascending' if initial=='descending' else 'descending')
        a=[int(x) for x in nums()]
        assert a==sorted(a,reverse=initial!='descending'),(width,a[:20])
        # Keyboard activation must use the same existing sort handler after redraw.
        gold.focus();gold.press('Enter')
        expect(table.locator('thead th[data-medal-column=gold]')).to_have_attribute('aria-sort','descending' if initial=='descending' else 'ascending')
        b=[int(x) for x in nums()]
        assert b==sorted(b,reverse=initial=='descending'),(width,b[:20])
        total=table.get_by_role('button',name='Totalt',exact=True)
        total.click()
        expect(table.locator('thead th[data-medal-column=total]')).to_have_attribute('aria-sort','descending')
        sizes=table.locator('thead th[data-medal-column]').evaluate_all("""ths=>ths.map(th=>{let a=th.querySelector('.medal-heading-art'),r=th.getBoundingClientRect(),ar=a.getBoundingClientRect();return {w:r.width,art:ar.width,left:ar.left-r.left,right:r.right-ar.right}})""")
        assert all(x['left']>=-0.6 and x['right']>=-0.6 for x in sizes),(width,sizes)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),width
        print('PEOPLE',width,json.dumps(sizes),flush=True)
    # A true athlete profile: existing medal history is non-sortable.
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#results tbody tr').first.click()
    hist=page.locator('.os-medal-history table')
    expect(hist).to_be_visible(timeout=30000)
    verify_headers(hist,False)
    assert hist.locator('thead button').count()==0
    print('PROFILE HISTORY HEADERS PASS',flush=True)
    page.locator('#closeDetails').click()
    # Actual odd-sport page, direct route and static/dynamically regenerated tables.
    page.goto(url+'udda-os-grenar.html',wait_until='domcontentloaded')
    expect(page.locator('.history-table thead th[data-medal-column=gold]').first).to_be_attached()
    assert page.locator('.history-table thead th[data-medal-column=gold]').count()>10
    assert page.locator('.history-table thead button').count()==0
    print('HERITAGE TABLES PASS',page.locator('.history-table thead th[data-medal-column=gold]').count(),flush=True)
    browser.close()
server.shutdown()
