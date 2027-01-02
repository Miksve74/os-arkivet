import os,re,sys,time,json
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright,expect
# Run from the prepared release checkout; an optional overlay can support independent asset QA.
prepared=Path(os.environ.get('OS_KOLLEN_QA_PUBLIC','public')).resolve(); overlay=Path(os.environ.get('OS_KOLLEN_QA_OVERLAY',str(prepared))).resolve(); source=prepared
# Exact 16:9 display assets; every motion poster is the displayed film first frame.
formats=json.JSONDecoder().raw_decode((overlay/'sport-motion-formats.mjs').read_text().split('Object.freeze(',1)[1])[0]
qa_out=Path(os.environ.get('OS_KOLLEN_QA_SCREENSHOTS','/tmp'));qa_out.mkdir(parents=True,exist_ok=True)
class Overlay(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(prepared),**kwargs)
 def log_message(self,*a):pass
 def translate_path(self,path):
  rel=unquote(urlsplit(path).path).lstrip('/')
  for d in (overlay,prepared,source):
   p=d/rel
   if p.is_file():return str(p)
  return super().translate_path(path)
server=ThreadingHTTPServer(('127.0.0.1',0),Overlay);Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
print(base,flush=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('OS_KOLLEN_QA_CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 for w,h,lang in [(w,h,lang) for w,h in [(390,844),(768,1024),(1366,920)] for lang in ['sv','en']]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,service_workers='block',reduced_motion='reduce')
  errors=[];requests=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('request',lambda r:requests.append(r.url));page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  page.set_default_timeout(25000)
  page.goto(f'{base}/?view=sports&lang={lang}',wait_until='domcontentloaded')
  expect(page.locator('html')).to_have_attribute('lang',lang)
  page.wait_for_function("(document.querySelector('[data-sport=\\'Freestyle Skiing\\']')||document.body.firstElementChild?.shadowRoot?.querySelector('[data-sport=\\'Freestyle Skiing\\']'))!==null",timeout=120000)
  expected_size=None
  for sport,asset,cardposter in [('Alpine Skiing','alpine-skiing.mp4',None),('Curling','curling.mp4',None),('Cricket','cricket.mp4',None),('Freestyle Skiing','freestyle-skiing.mp4','freestyle-skiing-film-poster.webp'),('Gymnastics','gymnastics.mp4','gymnastics-film-poster.webp'),('Golf','golf.mp4',None),('Ice Hockey','ice-hockey.mp4',None),('Fencing','fencing.mp4',None),('Football','football.mp4',None),('Hockey','field-hockey.mp4',None),('Weightlifting','weightlifting.mp4',None),('Swimming','swimming.mp4',None),('Sailing','sailing.mp4',None),('Water Polo','water-polo.mp4',None),('Lacrosse','lacrosse.mp4',None),('Modern Pentathlon','modern-pentathlon.mp4',None)]:
   f=formats['./sport-motion/'+asset];ratio=16/9;source_w=f['width'];source_h=f['height'];poster=f['poster'].split('/')[-1];display_src=f['src']
   sporttile=page.locator('[data-sport="'+sport+'"]:visible').first
   expect(sporttile).to_be_visible(timeout=50000)
   if cardposter:expect(sporttile.locator('img.os-sport-image')).to_have_attribute('src',re.compile(cardposter+'$'))
   sporttile.click()
   hero=page.locator('.sp-hero.sp-hero-motion');expect(hero).to_be_visible()
   v=hero.locator('video');expect(v).to_have_attribute('poster',re.compile(poster+'$'));expect(hero.locator('img')).to_have_attribute('src',re.compile(poster+'$'))
   # Reduced motion ensures the poster is the visible first frame and autoplay does not start.
   assert v.evaluate('(v)=>v.paused&&!v.src&&!v.classList.contains("is-visible")'),(sport,'poster not waiting')
   dimensions=hero.evaluate('el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,ratio:getComputedStyle(el).aspectRatio,fit:getComputedStyle(el.querySelector("img")).objectFit,videoFit:getComputedStyle(el.querySelector("video")).objectFit})')
   assert abs(dimensions['w']/dimensions['h']-ratio)<.006,(sport,ratio,dimensions)
   expect(hero.locator('img')).to_have_attribute('width',str(source_w));expect(hero.locator('img')).to_have_attribute('height',str(source_h))
   page.wait_for_function("[...document.querySelectorAll('.sp-hero img'),...(document.body.firstElementChild?.shadowRoot?.querySelectorAll('.sp-hero img')||[])].some(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
   before=hero.bounding_box()
   if expected_size is None:expected_size=(before['width'],before['height'])
   assert abs(before['width']-expected_size[0])<.1 and abs(before['height']-expected_size[1])<.1,(sport,expected_size,before)
   assert dimensions['fit']==dimensions['videoFit']=='contain',dimensions
   print('POSTER_RATIO',w,lang,sport,dimensions,flush=True)
   # Player still supports full uncropped playback with actual packaged film and pause.
   control=hero.locator('.sp-motion-control');control.click()
   page.wait_for_function("(asset)=>[...document.querySelectorAll('video'),...(document.body.firstElementChild?.shadowRoot?.querySelectorAll('video')||[])].some(v=>v.src.includes(asset)&&v.readyState>=2&&v.muted&&v.currentTime>0.1)",arg=display_src[1:],timeout=50000)
   assert v.evaluate('(v)=>v.videoWidth>0&&v.videoHeight>0&&v.duration>0&&v.classList.contains("is-visible")')
   after=hero.bounding_box();assert abs(before['width']-after['width'])<.1 and abs(before['height']-after['height'])<.1,(sport,before,after)
   assert abs(v.evaluate('v=>v.videoWidth/v.videoHeight')-ratio)<.006,(sport,ratio)
   # Screenshot example of fully visible film on each equivalent viewport.
   if (w,lang,sport) in [(768,'sv','Golf'),(768,'sv','Ice Hockey'),(390,'en','Freestyle Skiing'),(1366,'en','Gymnastics')]:
    hero.screenshot(path=str(qa_out/f'sport-motion-{w}-{lang}-{sport.replace(" ","-")}.png'))
   control.click();assert v.evaluate('(v)=>v.paused'),(sport,'pause failed')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(w,lang,sport,'overflow')
   assert hero.locator('h1').is_visible();assert hero.locator('.sp-motion-control').is_visible()
   page.locator('[data-sp-back]').click();expect(page.locator('[data-sport="'+sport+'"]:visible').first).to_be_visible(timeout=50000)
  # Static judo hero retains former banner geometry, no video controls.
  page.locator('[data-sport="Judo"]:visible').first.click();hero=page.locator('.sp-hero');expect(hero).to_be_visible();expect(hero.locator('video')).to_have_count(0)
  assert not hero.evaluate('(el)=>el.classList.contains("sp-hero-motion")')
  assert abs(hero.evaluate('el=>el.getBoundingClientRect().width/el.getBoundingClientRect().height')-16/9)>.15
  assert not errors,errors[:5]
  print('PASS actual application sport route',w,lang,'list/initial poster/first playable frame/pause/uniform 16:9/no poster-to-film resize/static fallback',flush=True)
  page.close()
 browser.close()
server.shutdown()
