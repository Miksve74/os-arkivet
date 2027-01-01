import os,re,sys,time,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
# Run after full locked Pages build, or pass an exact test-server URL.
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
server=None
if len(sys.argv)>1:url=sys.argv[1]
else:
 public=Path(os.environ.get('OS_STATISTICS_PUBLIC','public')).resolve();assert (public/'result-index.json').is_file(), 'Run the validated Pages build first'
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(public)));Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
out=Path(os.environ.get('OS_STATISTICS_SCREENSHOTS','/tmp/stat-redesign-shots'));out.mkdir(exist_ok=True)
def exact(s):return re.compile(re.escape(s),re.I)
with sync_playwright() as p:
 for lang,width in [('sv',390),('en',768)]:
  en=lang=='en';b=p.chromium.launch(executable_path=os.environ.get('OS_TEST_BROWSER_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process'])
  page=b.new_page(viewport={'width':width,'height':920},device_scale_factor=1,locale='en-GB' if en else 'sv-SE');page.set_default_timeout(45000);errs=[];page.on('pageerror',lambda e: errs.append(str(e)))
  page.goto(url+'?lang='+lang,wait_until='domcontentloaded',timeout=90000);expect(page.locator('#settings-button')).to_be_visible(timeout=90000)
  # Explicitly open main menu on a phone. Desktop direct button is visible.
  if page.locator('#menu').is_visible():page.locator('#menu').click()
  page.locator('button[data-go="results"]:visible').first.click()
  nav=page.locator('#section-nav');expect(nav.locator('button')).to_have_count(3);assert nav.locator('button').all_text_contents()==(['Competition results','Medal tables','History & comparisons'] if en else ['Tävlingsresultat','Medaljligor','Historik & jämförelser'])
  result=page.locator('#result-page');expect(result).to_be_visible();season=result.locator('#season');year=result.locator('#games');sport=result.locator('#discipline')
  expect(year.locator('option')).not_to_have_count(0,timeout=90000)
  season.select_option('Winter');expect(year.locator('option[value="2024-Summer"]')).to_have_count(0);year.select_option('2026-Winter');sport.select_option('Cross Country Skiing');expect(result.locator('.entry')).to_have_count(12,timeout=90000)
  names=result.locator('.entry .event strong').all_text_contents();print(lang,'BRANCHES',names,flush=True)
  expect(result.locator('.result-group')).to_have_count(1);expect(result.locator('.result-group')).to_contain_text('2026')
  target=result.locator('.entry .open').filter(has_text=exact('10 kilometres (Freestyle), Men' if en else '10 km fristil, herrar')).first
  target.click();expect(result.locator('.panel:not([hidden]) .fullResultTable')).to_be_visible(timeout=90000);expect(result.locator('.panel:not([hidden])')).to_contain_text('Klæbo');print(lang,'race rows',result.locator('.panel:not([hidden]) table tbody tr').count(),flush=True)
  page.screenshot(path=str(out/f'{lang}-results.png'),full_page=False)
  page.go_back();expect(result.locator('.panel:not([hidden])')).to_have_count(0,timeout=90000);page.go_forward();expect(result.locator('.panel:not([hidden]) .fullResultTable')).to_be_visible(timeout=90000)
  nav.locator('button[data-go="medals"]').click();stat=page.locator('#statistics-page');expect(stat).to_be_visible(timeout=90000)
  expect(stat.get_by_label('Season' if en else 'Säsong',exact=True)).to_have_value('Winter')
  expect(stat.get_by_label('Olympic Games' if en else 'Olympiska spel',exact=True)).to_have_value('2026')
  expect(stat.get_by_label('Sport',exact=True)).to_have_value('Cross Country Skiing')
  stat.get_by_role('button',name='Clear filters' if en else 'Rensa filter',exact=True).click()
  first=stat.locator('tbody tr').first;expect(first).to_contain_text('United States' if en else 'USA',timeout=90000);assert [x.replace('\xa0',' ').replace(' ','').replace(',','') for x in first.locator('.stat-number').all_text_contents()]==['1248','1024','898','3170'];expect(stat.locator('tbody tr')).to_have_count(10)
  assert page.locator('main:visible .os-leaders').count()==0
  # The sort header updates rank/order rather than displaying a duplicate Top 10.
  stat.get_by_role('button',name='Sort by Total' if en else 'Sortera efter Totalt').click();expect(stat.locator('thead th[data-stat-order="total"]')).to_have_attribute('aria-sort','descending')
  q=stat.get_by_placeholder('Search countries' if en else 'Sök nation');q.fill('Sweden' if en else 'Sverige');expect(stat.locator('tbody tr')).to_have_count(1,timeout=90000);assert stat.locator('.stat-rank').last.inner_text()!='1'
  q.fill('');expect(stat.locator('tbody tr')).to_have_count(10)
  stat.get_by_role('button',name='Sort by Gold' if en else 'Sortera efter Guld').click()
  page.screenshot(path=str(out/f'{lang}-countries.png'),full_page=False)
  # Nation links retain the real country page, Back preserves the table.
  stat.locator('button.stat-country').filter(has_text=exact('Sweden' if en else 'Sverige')).first.click();expect(page.locator('.country-portrait-hero')).to_be_visible(timeout=90000);page.go_back();expect(stat).to_be_visible(timeout=90000)
  stat.locator('button[data-stat-view="rankings"]').click();expect(stat.locator('tbody tr').first).to_contain_text('Michael Phelps',timeout=90000)
  assert [x.replace('\xa0',' ').replace(' ','').replace(',','') for x in stat.locator('tbody tr').first.locator('.stat-number').all_text_contents()]==['5','23','3','2','28']
  expect(stat.locator('tbody tr')).to_have_count(10)
  page.screenshot(path=str(out/f'{lang}-athletes.png'),full_page=False)
  aq=stat.get_by_placeholder('Search athletes' if en else 'Sök idrottare');aq.fill('Gunde Svan');expect(stat.locator('tbody tr')).to_have_count(1);expect(stat.locator('tbody tr')).to_contain_text('Gunde Svan')
  stat.locator('button.stat-person').click();expect(page.locator('#detailBody')).to_contain_text('Gunde Svan');page.go_back();expect(aq).to_have_value('Gunde Svan',timeout=90000)
  aq.fill('');expect(stat.locator('tbody tr')).to_have_count(10)
  nav.locator('button[data-go="history"]').click();expect(stat.locator('.stat-trend')).to_be_visible(timeout=90000);expect(stat.locator('.stat-table')).to_be_visible();stat.locator('button[data-stat-view="cumulative"]').click();expect(stat.locator('button[data-stat-view="cumulative"]')).to_have_attribute('aria-pressed','true')
  stat.locator('button[data-stat-view="comparisons"]').click();expect(stat.locator('.stat-comparison-chart')).to_be_visible();expect(stat.locator('.stat-trend')).to_have_count(0);expect(stat.locator('.stat-compare-pick').nth(0)).to_contain_text('727');expect(stat.locator('.stat-compare-pick').nth(1)).to_contain_text('619')
  page.screenshot(path=str(out/f'{lang}-comparison.png'),full_page=False)
  stat.locator('button[data-stat-view="compare-games"]').click();expect(stat.locator('.stat-comparison-chart')).to_be_visible();expect(stat.locator('.stat-table')).to_be_visible();expect(stat.locator('.stat-compare-pick')).to_have_count(2);assert stat.locator('.stat-compare-pick select').first.input_value()!=stat.locator('.stat-compare-pick select').nth(1).input_value()
  page.go_back();expect(stat.locator('button[data-stat-view="comparisons"]')).to_have_attribute('aria-pressed','true')
  for w in [320,390,768,1152]:
   page.set_viewport_size({'width':w,'height':920})
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),(lang,w,page.evaluate('document.documentElement.scrollWidth'))
   assert stat.evaluate('el=>el.scrollWidth <= el.clientWidth+1'),(lang,w,stat.evaluate('el=>el.scrollWidth'))
  print(lang,'ALL STATISTICS NAV PASS',flush=True)
  # Old aliases keep their exact destination and existing replay is preserved.
  for suffix,selector in [('view=board','#statistics-page .stat-nations'),('view=rankings','#statistics-page .stat-athletes'),('view=stats','#statistics-page .stat-trend'),('view=comparisons','#statistics-page .stat-comparison-chart'),('view=compare-games','#statistics-page .stat-comparison-chart'),('view=results&lopp=stafett-herrar-1994','#result-page .panel:not([hidden]) .fullResultTable')]:
   page.goto(url+'?lang='+lang+'&'+suffix,wait_until='domcontentloaded',timeout=90000);expect(page.locator(selector)).to_be_visible(timeout=90000)
   if 'lopp=' in suffix:expect(page.locator('#result-page #games')).to_have_value('1994-Winter')
  assert not errs,errs
  print(lang,'DIRECT LINKS PASS; ZERO PAGE ERRORS',flush=True);b.close()

if server:server.shutdown()
