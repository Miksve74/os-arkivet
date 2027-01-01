from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,re,hashlib,gzip,os,subprocess
from urllib.parse import quote

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='public'))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
html=Path('public/index.html').read_text()
m=json.JSONDecoder().raw_decode(html.split('const preparedArchive=',1)[1])[0]
counts=[]
for chunk in m['parts']:
 p=Path('public')/chunk['url'][2:]
 b=p.read_bytes()
 assert hashlib.sha256(b).hexdigest()==p.name.split('.')[0]
 d=json.loads(gzip.decompress(b));assert len(d['rows'])==chunk['rows'];assert all(len(r)==len(d['keys']) for r in d['rows'])
 counts.append(len(d['rows']))
assert sum(counts)==315287
print('INDEPENDENT DECODED ARCHIVE ROWS',sum(counts),flush=True)
coverage=json.loads(Path('public/results-coverage.json').read_text())
assert len(coverage['events'])==7041 and sum(e[4] for e in coverage['events'])==311132
print('CERTIFIED COVERAGE EXACT',len(coverage['events']),sum(e[4] for e in coverage['events']),flush=True)
# Check the actual rendered catalogue against the authoritative current module, never a stale release number.
media_count=int(subprocess.check_output(['node','--input-type=module','-e',"import {mediaEntries} from './public/media-page.mjs';console.log(mediaEntries().length)"],text=True).strip())
assert media_count>=1062
print('EXPECTED CURRENT MEDIA COUNT',media_count,flush=True)

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('OS_KOLLEN_QA_CHROMIUM','/tmp/chromium'))
 for w,h in [(390,844),(768,1024),(1366,920)]:
  for lang in ['sv','en']:
   page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,service_workers='block',reduced_motion='no-preference')
   errors=[]
   page.on('pageerror',lambda e: errors.append(str(e)))
   # Test the actual app using only its generated local independent archive.
   # All third-party frames have separate source playback verification.
   page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
   page.set_default_timeout(25000)
   page.goto(f'{base}/?view=media&lang={lang}',wait_until='domcontentloaded')
   expect(page.locator('html')).to_have_attribute('lang',lang)
   page.wait_for_function("(n)=>(document.querySelectorAll('.media-card').length+(document.body.firstElementChild?.shadowRoot?.querySelectorAll('.media-card').length||0))===n",arg=media_count,timeout=60000)
   expect(page.locator('.media-content')).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(w,lang,'media overflow')
   hero=page.locator('.media-hero');grid=page.locator('.media-grid');tabs=page.locator('.media-tabs')
   expect(hero).to_be_visible();expect(grid).to_be_visible();expect(tabs).to_be_visible()
   hb=hero.bounding_box();gb=grid.bounding_box();tb=tabs.bounding_box()
   assert max(abs(hb['x']-gb['x']),abs(hb['width']-gb['width']),abs(hb['x']-tb['x']),abs(hb['width']-tb['width']))<=1,(w,lang,hb,gb,tb)
   assert hero.evaluate("(h)=>['borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius'].every(k=>getComputedStyle(h)[k]==='0px')"),(w,lang,'media hero corners')

   search=page.locator('.media-content input[type=search]').first
   search.fill('Jakob Fuglsang')
   expect(page.locator('.media-card')).to_have_count(1)
   page.locator('.media-card button').click()
   p=page.locator('iframe.media-libsyn')
   expect(p).to_have_count(1)
   assert '35152530' in p.get_attribute('src')
   # Close the actual app dialog via its own control, not by modifying state.
   page.keyboard.press('Escape')
   expect(p).to_have_count(0)
   # A newly reviewed exact Olympic interview must be searchable and use its publisher iframe.
   search.fill('Joan McCusker')
   expect(page.locator('.media-card')).to_have_count(1)
   page.locator('.media-card button').click()
   p=page.locator('iframe.media-libsyn')
   expect(p).to_have_count(1)
   assert '6296989' in p.get_attribute('src')
   page.keyboard.press('Escape')
   expect(p).to_have_count(0)
   page.goto(f'{base}/?view=sports&lang={lang}',wait_until='domcontentloaded')
   page.wait_for_function("(document.querySelector('[data-sport=\\'Alpine Skiing\\']')||document.body.firstElementChild?.shadowRoot?.querySelector('[data-sport=\\'Alpine Skiing\\']'))!==null",timeout=120000)
   for sport,asset in [('Alpine Skiing','alpine-skiing.mp4'),('Bobsleigh','bobsleigh.mp4'),('Basque Pelota','basque-pelota.mp4')]:
    expect(page.locator('[data-sport="'+sport+'"]:visible').first).to_be_visible(timeout=50000)
    page.locator('[data-sport="'+sport+'"]:visible').first.click()
    page.wait_for_function("(asset)=>[...document.querySelectorAll('video'),...(document.body.firstElementChild?.shadowRoot?.querySelectorAll('video')||[])].some(v=>v.src.includes(asset)&&v.readyState>=2&&v.muted)",arg=asset,timeout=50000)
    assert page.evaluate("(asset)=>[...document.querySelectorAll('video'),...(document.body.firstElementChild?.shadowRoot?.querySelectorAll('video')||[])].some(v=>v.src.includes(asset)&&v.duration>0&&v.videoWidth>0)",asset)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(w,lang,sport,'overflow')
    page.goto(f'{base}/?view=sports&lang={lang}',wait_until='domcontentloaded')
    page.wait_for_function("(document.querySelector('[data-sport=\\'Alpine Skiing\\']')||document.body.firstElementChild?.shadowRoot?.querySelector('[data-sport=\\'Alpine Skiing\\']'))!==null",timeout=120000)
   page.goto(f'{base}/?athlete=94406&lang={lang}',wait_until='domcontentloaded')
   page.wait_for_function("[...document.querySelectorAll('img[data-bio-image]'),...(document.body.firstElementChild?.shadowRoot?.querySelectorAll('img[data-bio-image]')||[])].some(i=>i.complete&&i.naturalWidth>0)",timeout=120000)
   assert not errors,errors[:5]
   page.close()
   print('RESPONSIVE',w,lang,'Media/Libsyn/lazy close/3 live sport videos',flush=True)
 b.close()
server.shutdown()
print('RESPONSIVE RELEASE QA PASS',flush=True)
