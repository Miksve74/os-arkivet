"""OS-kollen 3.0 focused local Chromium navigation regression.
Run from repo root after Pages build. External requests blocked.
Optional OS_NAV_OVERLAY and OS_NAV_PUBLIC support an isolated source overlay.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
import sys,json,os
from shutil import which
expect.set_options(timeout=45000)
source=Path(os.environ.get('OS_NAV_OVERLAY','public')).resolve()
compiled=Path(os.environ.get('OS_NAV_PUBLIC','public')).resolve()
assert (compiled/'result-index.json').is_file(), 'Run cloudflare/build-pages.sh before this test'
overlays={'premium.js','navigation.mjs','navigation.css','insights.mjs','result-page.mjs','sw.js','statistics-premium.mjs','statistics-premium.css','browser-history.mjs','medal-headings.mjs'}
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(compiled),**kwargs)
 def log_message(self,*a):pass
 def translate_path(self,path):
  rel=urlparse(path).path.lstrip('/')
  if rel in overlays:return str(source/rel)
  return super().translate_path(path)
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
print('URL',url,flush=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('OS_TEST_BROWSER_PATH') or which('chromium') or pw.chromium.executable_path, args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 page=browser.new_page(service_workers='block',viewport={'width':390,'height':844}); errors=[]
 page.on('pageerror',lambda e: (errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 page.set_default_timeout(120000)
 def nav(key,width=390,keyboard=False):
  if width<=650:
   page.locator('#menu').click(); el=page.locator('#drawer button[data-go="'+key+'"]')
  else:el=page.locator('.main-links button[data-go="'+key+'"]')
  if keyboard:el.focus();el.press('Enter')
  else:el.click()
 def sub(key):page.locator('#section-nav [data-go="'+key+'"]').click()
 def home():page.locator('#logo').click();expect(page.locator('#home')).to_be_visible()
 def no_overflow(width):
  data=page.evaluate('()=>({body:document.body.scrollWidth,doc:document.documentElement.scrollWidth,viewport:innerWidth,nav:document.body.firstElementChild.shadowRoot.querySelector("nav").scrollWidth})');assert data['doc']<=width+1,data;print('WIDTH',width,data,flush=True)
 page.goto(url,wait_until='domcontentloaded');expect(page.locator('#top-profiles button')).to_have_count(60);expect(page.locator('#hero-select option')).to_have_count(55)
 print('HOME',page.locator('#top-profiles button').count(),flush=True)
 for width in [320,390,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':844});no_overflow(width)
  if width<=650:
   page.locator('#menu').click();expect(page.locator('#drawer button')).to_have_count(6);assert page.locator('#drawer button').all_text_contents()==['Spel','Sporter','Länder','Idrottare','Resultat & statistik','Media'];page.locator('#drawer button').first.focus();page.keyboard.press('Escape');expect(page.locator('#drawer')).to_be_hidden()
  else:expect(page.locator('.main-links button')).to_have_count(6)
  assert all(r['h']==44 for r in page.locator('#profile-seasons :is(button,select)').evaluate_all('els=>els.map(e=>({h:e.getBoundingClientRect().height}))'))
 page.screenshot(path=os.path.join(os.environ.get('OS_NAV_SCREENSHOTS','/tmp'),'os-nav3-home.png'))
 page.set_viewport_size({'width':768,'height':1024});page.screenshot(path=os.path.join(os.environ.get('OS_NAV_SCREENSHOTS','/tmp'),'os-nav3-tablet.png'))
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path=os.path.join(os.environ.get('OS_NAV_SCREENSHOTS','/tmp'),'os-nav3-mobile.png'));page.locator('#menu').click();page.screenshot(path=os.path.join(os.environ.get('OS_NAV_SCREENSHOTS','/tmp'),'os-nav3-mobile-menu.png'));page.locator('#menu').click()
 page.set_viewport_size({'width':390,'height':844})
 nav('games',keyboard=True);expect(page.locator('#results .os-game-card').first).to_be_visible();print('GAMES',page.locator('#results .os-game-card').count(),flush=True)
 # Open Sarajevo from the directory and then the sport from its detail.
 page.locator('#results .os-game-card').filter(has_text='Sarajevo 1984').first.click();expect(page.locator('#details')).to_be_visible();print('EDITION',page.locator('#detailBody h2').all_text_contents(),flush=True)
 page.locator('.gameSportList summary').click();page.locator('.gameSportList [data-game-sport="Cross Country Skiing"]').click()
 expect(page.locator('#sportEdition')).to_have_value('1984|Winter');expect(page.locator('#results .fullResultTable').first).to_be_visible()
 # Select the identical exact event and open the canonical results page.
 event="Cross Country Skiing Men's 15 kilometres"
 page.locator('#sportEvent').select_option(value=event);expect(page.locator('#results .fullResultTable').first).to_be_visible();source_rows=page.locator('#results .fullResultTable tbody tr').count()
 page.locator('.nav3-route-link').click();expect(page.locator('#result-page')).to_be_visible();expect(page.locator('#result-page #games')).to_have_value('1984-Winter');expect(page.locator('#result-page #discipline')).to_have_value('Cross Country Skiing');expect(page.locator('#result-page .panel:not([hidden]) .fullResultTable').first).to_be_visible();rows=page.locator('#result-page .panel:not([hidden]) .fullResultTable tbody tr').count();print('RESULT PATH A',source_rows,rows,page.url,flush=True);assert source_rows==rows
 page.locator('#result-page #origin-back').click();expect(page.locator('#sportEdition')).to_have_value('1984|Winter');expect(page.locator('#sportEvent')).to_have_value(event);expect(page.locator('#results .fullResultTable').first).to_be_visible();print('EXACT FILTERED BACK OK',flush=True)
 nav('sports',keyboard=True);expect(page.locator('.sportTile').first).to_be_visible();page.locator('.sportTile[data-sport="Cross Country Skiing"]').click();page.locator('#sportEdition').select_option(value='1984|Winter');page.locator('#sportEvent').select_option(value=event);page.locator('.nav3-route-link').click();expect(page.locator('#result-page .panel:not([hidden]) .fullResultTable').first).to_be_visible();assert rows==page.locator('#result-page .panel:not([hidden]) .fullResultTable tbody tr').count();print('RESULT PATH B',page.url,flush=True)
 nav('results',keyboard=True);page.locator('#result-page #discipline').select_option('Cross Country Skiing');page.locator('#result-page #games').select_option('1984-Winter');page.locator('#result-page .open').filter(has_text='15 km, herrar').click();expect(page.locator('#result-page .panel:not([hidden]) .fullResultTable').first).to_be_visible();assert rows==page.locator('#result-page .panel:not([hidden]) .fullResultTable tbody tr').count();print('RESULT PATH C',page.url,flush=True)
 nav('nations',keyboard=True);expect(page.locator('#country-directory')).to_be_visible();assert page.locator('#country-directory button').count()>190;print('COUNTRIES',page.locator('#country-directory button').count(),flush=True);page.screenshot(path=os.path.join(os.environ.get('OS_NAV_SCREENSHOTS','/tmp'),'os-nav3-countries.png'))
 page.locator('#country-directory button').filter(has_text='Sverige').first.click();expect(page.locator('.os-nation')).to_be_visible();sub('sweden');expect(page.locator('#favbox')).to_be_visible();page.locator('#favorite').select_option('SWE');expect(page.locator('#favorite')).to_have_value('SWE');print('FAVORITE',page.evaluate('localStorage.getItem("os.favorite")'),flush=True)
 nav('people',keyboard=True);expect(page.locator('#results tbody tr').first).to_be_visible();sub('winners');expect(page.locator('#results tbody tr').first).to_be_visible();print('WINNERS',page.locator('#count').inner_text(),flush=True)
 nav('results',keyboard=True);expect(page.locator('#section-nav button')).to_have_count(3);page.screenshot(path=os.path.join(os.environ.get('OS_NAV_SCREENSHOTS','/tmp'),'os-nav3-results.png'));sub('medals');expect(page.locator('#statistics-page .stat-nations')).to_be_visible();page.locator('#statistics-page .stat-nations thead button').last.click();print('MEDALS',page.locator('#statistics-page .stat-nations [aria-sort]').count(),flush=True)
 page.locator('#statistics-page button[data-stat-view="rankings"]').click();expect(page.locator('#statistics-page .stat-athletes')).to_be_visible();sub('history');page.locator('#statistics-page button[data-stat-view="comparisons"]').click();expect(page.locator('#statistics-page .stat-comparison-chart')).to_be_visible();page.locator('#statistics-page button[data-stat-view="compare-games"]').click();expect(page.locator('#statistics-page .stat-table')).to_be_visible();print('COMPARE OK',flush=True);page.screenshot(path=os.path.join(os.environ.get('OS_NAV_SCREENSHOTS','/tmp'),'os-nav3-comparison.png'))
 nav('media',keyboard=True);expect(page.locator('#media-page .media-card').first).to_be_visible();print('MEDIA',page.locator('#media-page .media-card').count(),flush=True)
 for width in (390,768):page.set_viewport_size({'width':width,'height':844});no_overflow(width)
 home();page.locator('#profile-seasons [data-profile-season="Winter"]').click();page.locator('#profile-sport').select_option('Cross Country Skiing');page.locator('#profile-country').select_option('SWE');expect(page.locator('#top-profiles button').first).to_be_visible();print('HOME FILTERS',page.locator('#top-profiles .profile-name').first.inner_text(),flush=True)
 page.locator('#top-profiles button').first.click();expect(page.locator('#details')).to_be_visible();ev=page.locator('.os-athlete-results .profile-event-link').first;ev.click();expect(page.locator('#profile-event-dialog')).to_be_visible();page.locator('#profile-event-dialog .profile-event-close').click();expect(page.locator('#details')).to_be_visible();page.locator('#closeDetails').click();print('PROFILE RETURN OK',flush=True)
 for suffix,selector in [('?view=stats','#statistics-page .stat-trend'),('?world=1','#worldMapPanel'),('?game=1912-Summer','#details'),('?athlete=136632','#details'),('?edition=1956-Equestrian','#details'),('?country=SWE','.os-nation'),('?person=id%3A136267','#details'),('?person=id%3A84628','#details'),('?view=media','#media-page'),('?view=results&lopp=stafett-herrar-1994','#result-page .panel:not([hidden]) .fullResultTable'),('udda-os-grenar.html','main')]:
  page.goto(url+suffix,wait_until='domcontentloaded');expect(page.locator(selector)).to_be_visible();print('OLD',suffix,'OK',flush=True)
  if suffix=='?edition=1956-Equestrian':expect(page.locator('#detailBody h2')).to_contain_text('Stockholm')
  if suffix in ['?person=id%3A136267','?person=id%3A84628']:expect(page.locator('#athleteEnrichment h2')).to_contain_text('Sandra Näslund')
  if 'stafett-herrar-1994' in suffix:expect(page.locator('#result-page #games')).to_have_value('1994-Winter')
 assert not errors,errors
 print('PASS',flush=True)
 browser.close()
