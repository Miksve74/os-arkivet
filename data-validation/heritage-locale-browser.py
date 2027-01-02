"""Verify the standalone heritage locale without downloading archive results.
The source archive is not modified; this test deliberately checks presentation
only, and never claims the full release/underlying results QA."""
import os, json, re, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.environ.get('HERITAGE_URL','http://127.0.0.1:8765/udda-os-grenar.html')
out=Path(os.environ.get('HERITAGE_QA_DIR','/tmp/heritage-locale-qa'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}),args=['--no-sandbox'])
 for width,height in [(1280,900),(820,1180),(390,844)]:
  context=browser.new_context(viewport={'width':width,'height':height},service_workers='block',reduced_motion='reduce')
  page=context.new_page();errors=[];requests=[]
  page.on('pageerror',lambda e: errors.append(e.stack or str(e)))
  page.on('request',lambda r:requests.append(r.url))
  origin=urllib.parse.urlsplit(base).netloc
  def route_qa(route):
   url=route.request.url
   if urllib.parse.urlsplit(url).netloc!=origin:return route.abort()
   if 'archiveBridge=1' in url:
    # Mock bridge response verifies presentation alone; the live source dataset is NOT available here.
    fixture={'rows':[{'year':1912,'event':'Tug-Of-War','name':'Exact Athlete Name Å','noc':'SWE','medal':'Gold'},{'year':1900,'event':'Tug-Of-War','name':'Other Participant É','noc':'FRA','medal':''}],
             'verified':[{'year':1912,'event':'Tug-Of-War','title':'Tug of war','detailLevel':'classification','source':'QA fixture','rows':[{'rank':1,'name':'Exact Athlete Name Å','noc':'SWE','score':'1'}]}],
             'failed':[]}
    event="Fencing Men's Foil, Masters, Individual"
    fencing={'rows':[{'year':1896,'event':event,'name':'Exact Athlete Name Å','noc':'GRE','medal':'Gold'},{'year':1900,'event':event,'name':'Exact Athlete Name É','noc':'FRA','medal':'Gold'}],
      'verified':[{'year':1896,'event':event,'title':'Florett för fäktmästare, herrar','detailLevel':'classification','source':'QA fixture','rows':[{'rank':1,'name':'Exact Athlete Name Å','noc':'GRE'}]},
       {'year':1900,'event':event,'title':'Florett individuellt, fäktmästare','detailLevel':'classification','source':'QA fixture','rows':[{'rank':1,'name':'Exact Athlete Name É','noc':'FRA'}]}],'failed':[]}
    return route.fulfill(status=200,content_type='text/html',body='<script>window.osArchiveReady=Promise.resolve({query:async(request)=>request.sport==="Fencing"?('+json.dumps(fencing)+'):('+json.dumps(fixture)+')})</script>')
   route.continue_()
  page.route('**/*',route_qa)
  def width_ok():assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),width
  page.goto(base+'?lang=sv',wait_until='domcontentloaded')
  page.locator('html.heritage-edition').wait_for()
  page.wait_for_timeout(300)
  assert page.locator('html').get_attribute('lang')=='sv'
  assert page.locator('h1').inner_text()=='Udda OS-grenar'
  assert len([r for r in requests if r.endswith('/heritage-en.mjs')])==0,'SV downloaded English dictionary'
  assert page.locator('article').count()==173
  assert page.locator('#oddSwedenView').is_visible()
  assert page.locator('article h3').filter(has_text=re.compile(r'^(Svensk och nordisk koppling|Sverige och medaljörer)$')).count()==173
  assert page.locator('.heritage-sweden-only').count()==0
  page.locator('#oddSwedenView').click()
  assert page.locator('#oddMedalsPanel').is_visible() and page.locator('#oddMedalsBody .odd-medal-group').count()>0
  page.locator('#oddBookView').click()
  page.locator('#query').fill('Florett för fäktmästare');page.locator('#query').press('Enter')
  sv_archive=page.locator('article:not([hidden]) .archive').first
  sv_archive.locator('summary').click();sv_archive.locator('.archive-data h4').first.wait_for()
  assert sv_archive.locator('.archive-data h4').all_text_contents()==['1896 · Florett för fäktmästare, herrar','1900 · Florett individuellt, fäktmästare']
  assert sv_archive.locator('select').count()==2
  assert sv_archive.locator('summary').inner_text()=='Tävlingsresultat'
  assert 'Florett för fäktmästare, herrar' in sv_archive.inner_text() and 'Florett individuellt, fäktmästare' in sv_archive.inner_text()
  assert 'Exact Athlete Name Å' in sv_archive.inner_text()
  page.locator('#resetFilters').click()
  snapshot=page.evaluate("""oddRecords.map(r=>({title:r.title,type:r.type,season:r.season,sport:r.sport,years:r.years,medals:r.medals}))""")
  # The same bookmark key survives a language change.
  page.locator('#query').fill('Roque');page.locator('#query').press('Enter')
  page.locator('article:not([hidden]) .history-save').click()
  assert json.loads(page.evaluate("localStorage.getItem('os-kollen.history.saved.v1')"))==['Roque']
  page.goto(base+'?lang=en',wait_until='domcontentloaded')
  page.locator('html[data-heritage-locale="en"]').wait_for(timeout=20000)
  assert page.locator('html').get_attribute('lang')=='en'
  assert page.locator('h1').inner_text()=='Forgotten Olympic events'
  assert page.locator('#query').get_attribute('placeholder')=='e.g. rope, swimming, 1900'
  assert page.locator('#season option').all_text_contents()==['All','Summer','Winter']
  assert page.locator('#season option').evaluate_all("(opts)=>opts.map(o=>o.value)")==['Alla','Sommar','Vinter']
  assert page.locator('article:not([hidden])').count()==173
  assert not page.locator('#oddSwedenView').is_visible()
  assert page.locator('article h3.heritage-sweden-only[hidden]').count()==173
  assert page.locator('article .heritage-sweden-only:visible').count()==0
  page.locator('#query').fill('Foil for fencing masters');page.locator('#query').press('Enter')
  en_archive=page.locator('article:not([hidden]) .archive').first
  en_archive.locator('summary').click();en_archive.locator('.archive-data h4').first.wait_for()
  assert en_archive.locator('.archive-data h4').all_text_contents()==["1896 · Men's Foil, Masters, Individual","1900 · Men's Foil, Masters, Individual"]
  assert en_archive.locator('select').count()==2
  assert en_archive.locator('summary').inner_text()=='Competition results'
  assert "Men's Foil, Masters, Individual" in en_archive.inner_text()
  assert 'Florett' not in en_archive.inner_text() and 'Exact Athlete Name Å' in en_archive.inner_text()
  page.locator('#resetFilters').click()
  assert page.evaluate("""oddRecords.map(r=>({title:r.title,type:r.type,season:r.season,sport:r.sport,years:r.years,medals:r.medals}))""")==snapshot
  assert page.locator('article h2').evaluate_all("(els)=>new Set(els.map(e=>e.textContent)).size")==173
  width_ok();page.screenshot(path=str(out/f'en-{width}-overview.png'))
  page.locator('.history-shelf button').click()
  assert page.locator('article:not([hidden]) h2').inner_text()=='Roque'
  assert page.locator('article:not([hidden]) .history-save').inner_text()=='✓ Saved'
  page.locator('.history-shelf button').click()
  page.locator('#query').fill('tug of war')
  page.locator('#searchSuggestions [role="option"]').first.wait_for()
  page.locator('#query').press('Enter')
  card=page.locator('article:not([hidden])')
  assert card.count()==1
  assert card.locator('h2').inner_text()=='Tug of war'
  assert card.locator('h3').first.inner_text()=='History and origins'
  assert card.locator('.heritage-illustration figcaption').inner_text()=='AI-generated historical illustration · not an archive photograph.'
  assert card.locator('.historical-results summary').first.inner_text()=='Medallists'
  card.locator('.historical-results summary').first.click()
  assert 'Danish-Swedish mixed team' in card.locator('.historical-results').first.inner_text()
  assert 'Adolf Bergman' in card.text_content() and 'Adolf Bergman' not in card.inner_text()
  width_ok();page.screenshot(path=str(out/f'en-{width}-tug.png'))
  # Actual historical result names and NOC codes survive English display.
  archive=card.locator('.archive').first
  archive.locator('summary').click()
  archive.locator('[data-no-translate]').first.wait_for()
  assert 'Exact Athlete Name Å' in archive.inner_text() and 'SWE' in archive.inner_text()
  assert 'Times and scores may be unavailable.' in archive.inner_text()
  assert archive.locator('select').count()==2
  assert 'All archive records' not in archive.inner_text() and 'verified event/year result lists' not in archive.inner_text()
  assert 'Other Participant É' in archive.inner_text() and 'Final placings are unavailable.' in archive.inner_text()
  assert card.locator('.heritage-result-deck > details').evaluate_all('(nodes)=>nodes.map(n=>n.className)')==['historical-results','archive','heritage-sources']
  assert card.locator('.heritage-article-head .quality-mark').is_hidden()
  sources=card.locator('.heritage-sources')
  assert sources.locator('summary').inner_text()=='Sources' and sources.locator('.heritage-source-content').is_hidden()
  assert 'QA fixture' not in archive.inner_text()
  sources.locator('summary').click()
  assert 'QA fixture' in sources.inner_text() and 'Olympedia' in sources.inner_text()
  width_ok();page.screenshot(path=str(out/f'en-{width}-expanded.png'))
  sources.locator('summary').click()
  archive.locator('select').nth(0).select_option('1900')
  assert 'Other Participant É' in archive.inner_text() and 'Exact Athlete Name Å' not in archive.inner_text()
  archive.locator('select').nth(0).select_option('')
  archive.locator('select').nth(1).select_option('SWE')
  assert 'Exact Athlete Name Å' in archive.inner_text() and 'Other Participant É' not in archive.inner_text()
  archive.locator('select').nth(1).select_option('')
  archive.locator('summary').click()

  page.locator('#resetFilters').click()
  page.locator('#season').select_option('Vinter')
  assert 0<page.locator('article:not([hidden])').count()<173
  page.locator('#resetFilters').click()
  page.locator('#oddTimelineView').click()
  page.locator('#oddTimelineBody table').wait_for()
  assert page.locator('#oddTimelineHeading').inner_text()=='Historical timeline'
  assert page.locator('#oddTimelineBody tbody tr').count()==173
  assert '173 of 173 articles' in page.locator('#oddTimelineCount').inner_text()
  width_ok()
  page.locator('#oddMedalsPanel').wait_for(state='hidden')
  assert not page.locator('#oddSwedenView').is_visible()
  # Even a programmatic click on the hidden button cannot open the Swedish-only view.
  page.locator('#oddSwedenView').evaluate('(b)=>b.click()')
  assert not page.locator('#oddMedalsPanel').is_visible()
  width_ok()
  assert not errors,errors
  print(f'PASS {width}px SV and EN, all 173 canonical article scopes and medal snapshots unchanged, filters, English search, bookmark, timeline, both languages of result names, Swedish-only sections and medals',flush=True)
  context.close()
 browser.close()
