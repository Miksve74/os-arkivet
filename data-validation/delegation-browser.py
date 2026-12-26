from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
import csv,json,os
from playwright.sync_api import sync_playwright,expect
root=Path(os.environ.get('OS_FLAG_PUBLIC','public')).resolve()
assert (root/'result-index.json').is_file(), 'Run validated Pages build before this test'
out=Path(os.environ.get('OS_FLAG_SCREENSHOTS','/tmp'))
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(root),**kw)
 def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('OS_TEST_BROWSER_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 page=b.new_page(viewport={'width':1024,'height':768},service_workers='block');page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.goto(url,wait_until='domcontentloaded');expect(page.locator('.main-links [data-go=nations]')).to_be_visible(timeout=60000)
 page.locator('.main-links [data-go=nations]').click()
 grid=page.locator('#country-directory');expect(grid).to_be_visible(timeout=120000)
 cards=grid.locator('button');count=cards.count();assert count==235,count
 print('235 grouped country entries (237 raw distinct nonblank codes)',flush=True)
 for name in ['Libanon','Flyktinglaget','Koreas förenade lag','Kreta','Individuella neutrala idrottare','Oberoende olympiska idrottare','Malaya','Mixade lag','Nederländska Antillerna','Newfoundland','Nordborneo','Nordjemen','Olympiska idrottare från Ryssland','Rhodesia','Ryska olympiska kommittén','Saar','Sydvietnam','Sydjemen','Kinesiska Taipei','Förenade laget (1992)','Förenade arabrepubliken','Okänd nation','Västindiska federationen','Serbien och Montenegro']:
  expect(cards.filter(has_text=name)).to_have_count(1)
 for bad in ['Lebanon','Refugee Olympic Athletes','Équipe Olympique des Réfugiés']:
  expect(cards.filter(has_text=bad)).to_have_count(0)
 decoded=grid.locator('img').evaluate_all("async imgs=>{for(const img of imgs)img.loading='eager';return await Promise.all(imgs.map(async img=>{await img.decode();return [img.closest('.flag').dataset.noc,img.getAttribute('src'),img.naturalWidth,img.naturalHeight]}))}")
 assert len(decoded)==235 and all(x[2]>0 and x[3]>0 for x in decoded),decoded
 neutral=[x for x in decoded if x[1].endswith('/neutral.svg')];assert not neutral,neutral
 print('ALL 235 flags decoded, no generic flag fallback',flush=True)
 for width in [320,390,768,1024]:
  page.set_viewport_size({'width':width,'height':844})
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  sw=grid.locator('.flag[data-noc=SWE] .flag-silk');sw.scroll_into_view_if_needed()
  assert sw.evaluate("e=>getComputedStyle(e).maskImage.includes('data:image/svg+xml')")
  ne=grid.locator('.flag[data-noc=NEP] .flag-silk');assert ne.evaluate("e=>getComputedStyle(e).maskImage==='none'")
  print('width',width,'Sweden silk',sw.bounding_box(),'Nepal shape unmasked',flush=True)
  if width in (390,768,1024):page.screenshot(path=str(out/f'grid-silk-{width}.png'))
 page.set_viewport_size({'width':1024,'height':844})
 # Group recognized aliases via global search; original country code preserved in rows.
 field=page.locator('input[aria-controls=matches]')
 for term,expected in [('LIB','Libanon'),('ROT','Flyktinglaget'),('EOR','Flyktinglaget')]:
  field.fill(term);expect(page.locator('#matches [role=option]').filter(has_text=expected)).to_be_visible();print('GLOBAL SEARCH',term,expected,flush=True)
 field.fill('')
 for code,name in [('LBN','Libanon'),('EOR','Flyktinglaget'),('MIX','Mixade lag')]:
  if not grid.is_visible():page.locator('.main-links [data-go=nations]').click()
  expect(grid).to_be_visible(timeout=120000)
  cards.filter(has_text=name).click();expect(page.locator('.os-nation h3')).to_contain_text(name)
  assert page.locator('#country').input_value()==code
  page.locator('.os-links button').filter(has_text='Deltagare').click()
  expect(page.locator('#results tbody tr').first).to_be_visible(timeout=120000)
  # Count from the actual current records with official country codes untouched.
  rows=page.evaluate("code=>personList.filter(p=>p.records.some(r=>matchesNoc(r,code))).length",code)
  assert rows>0,(code,rows)
  if code=='MIX':assert rows==39,rows
  print('GROUP PARTICIPANTS',code,rows,flush=True)
  page.locator('.main-links [data-go=nations]').click()
  # Reset any previous country selection via the country filter before next country.
  page.locator('#country').select_option('')
  page.evaluate('show()')
 for old,name in [('LIB','Libanon'),('ROT','Flyktinglaget')]:
  page.goto(url+'?country='+old,wait_until='domcontentloaded');expect(page.locator('.os-nation h3')).to_contain_text(name,timeout=120000);print('LEGACY COUNTRY',old,name,flush=True)
 page.locator('#logo').click()
 for name in ['Libanon','Flyktinglaget','Mixade lag']:
  expect(page.locator('#profile-country option').filter(has_text=name)).to_have_count(1)
 expect(page.locator('#top-profiles button').first.locator('.profile-noc .flag-silk').first).to_be_visible(timeout=60000)
 for width in [390,768,1024]:
  page.set_viewport_size({'width':width,'height':844});r=page.locator('#top-profiles');r.scroll_into_view_if_needed()
  flag=r.locator('button').first.locator('.flag-silk').first;before=flag.bounding_box();r.evaluate('e=>e.scrollBy({left:110})');page.wait_for_timeout(250);after=flag.bounding_box()
  assert before and after and before['x']!=after['x'],(width,before,after)
  print('profile scroll flags move',width,flush=True)
  r.evaluate('e=>e.scrollLeft=0')
  page.screenshot(path=str(out/f'profiles-silk-{width}.png'))
 print('FLAG UI PASS',flush=True)
 assert not errors,errors
 b.close()
