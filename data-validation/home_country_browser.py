"""Focused live-DOM regression for the built homepage country rank (local only).
Run after cloudflare/build-pages.sh with a pinned CSV at OS_TEST_CSV_PATH.
"""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from os import environ
from shutil import which
from playwright.sync_api import sync_playwright, expect
import json

csv_path = Path(environ.get('OS_TEST_CSV_PATH', '/tmp/os-home-country-athletes.csv'))
assert csv_path.is_file(), f'Pinned athlete CSV required: {csv_path}'
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory='public'))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    explicit_browser=environ.get('OS_TEST_BROWSER_PATH')
    binary=explicit_browser or (None if Path(pw.chromium.executable_path).exists() else which('chromium'))
    browser=pw.chromium.launch(**({'executable_path':binary} if binary else {}))
    page=browser.new_page(service_workers='block',viewport={'width':768,'height':1024})
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/athlete_events_through_2026.csv',lambda r:r.fulfill(path=csv_path,headers={'Access-Control-Allow-Origin':'*'}))
    page.set_default_timeout(25000)
    page.goto(url,wait_until='domcontentloaded')
    rail=page.locator('#top-profiles')
    country=page.locator('#profile-country')
    sport=page.locator('#profile-sport')
    expect(rail.locator('button')).to_have_count(60,timeout=150000)
    assert country.locator('option[value="URS"]').count()==1
    expect(rail.locator('.profile-name').first).to_have_text('Michael Phelps')
    assert rail.locator('button').first.locator('.profile-flags [data-noc="USA"] img').get_attribute('src').endswith('/us.svg')
    assert rail.locator('button').nth(1).locator('.profile-flags [data-noc="URS"] img').get_attribute('src').endswith('/urs.svg')
    assert rail.locator('button').nth(1).get_attribute('aria-label').count('Sovjetunionen')==1
    assert rail.locator('button').nth(1).evaluate("(el)=>[...el.children].map(c=>c.className)")[:4]==['portrait','profile-name','profile-flags','profile-sport']
    for width,height in [(1024,768),(768,1024),(390,844),(320,640)]:
        page.set_viewport_size({'width':width,'height':height})
        dims=page.locator('#profile-seasons').evaluate("""el=>({w:el.getBoundingClientRect().width, left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right, controls:[...el.querySelectorAll('button,select')].map(e=>{let r=e.getBoundingClientRect();return {h:r.height,w:r.width,x:r.x,y:r.y,right:r.right,appearance:getComputedStyle(e).appearance}})})""")
        controls=dims['controls']
        assert len(controls)==6 and all(c['h']==44 and c['w']>0 for c in controls),dims
        assert all(c['appearance']=='none' for c in controls[3:]),dims
        assert all(c['x']>=dims['left']-.5 and c['right']<=dims['right']+.5 for c in controls),dims
        assert max(c['y'] for c in controls[3:])-min(c['y'] for c in controls[3:])<.5,dims
        if width>=768: assert max(c['y'] for c in controls)-min(c['y'] for c in controls)<.5,dims
        else: assert controls[3]['y']>controls[0]['y'],dims
        print('HOME VIEWPORT',width,json.dumps(dims),flush=True)
    page.set_viewport_size({'width':768,'height':1024})
    page.wait_for_function("typeof personList!=='undefined'&&personList.length>150000",timeout=150000)
    def season_label(s): return {'all':'Totalt','Summer':'Sommar-OS','Winter':'Vinter-OS'}[s]
    def choose(s,sp,noc):
        page.get_by_role('button',name=season_label(s),exact=True).click()
        sport.select_option(value=sp)
        country.select_option(value=noc)
        expect(country).to_have_value(noc)
        expected=page.evaluate("""({season,sport,noc})=>{
          return personList.filter(p=>p.summary.total).map(p=>{const rows=p.records.filter(r=>(season==='all'||r.season===season)&&(!sport||r.sport===sport)&&(!noc||r.noc===noc));return summarizePerson(p,rows)}).filter(p=>p.total).sort((a,b)=>b.total-a.total||b.g-a.g||b.s-a.s||a.name.localeCompare(b.name,'sv')).slice(0,60).map(p=>({id:p.id,total:p.total,nocs:p.nocs.slice().sort()}))
        }""",{'season':s,'sport':sp,'noc':noc})
        expect(rail.locator('button')).to_have_count(len(expected))
        actual=rail.locator('button').evaluate_all("""cards=>cards.map(c=>({id:c.dataset.profileId,total:+c.dataset.medals,nocs:[...c.querySelectorAll('.profile-noc')].map(n=>n.dataset.noc).sort()}))""")
        assert actual==expected,(s,sp,noc,actual[:3],expected[:3])
        assert rail.evaluate("el=>el.scrollLeft")<=3
        print('HOME DOM SCOPE',s,sp,noc,actual[0] if actual else None,len(actual),flush=True)
        return actual
    choose('all','','SWE')
    choose('Summer','','SWE')
    choose('Winter','','SWE')
    choose('all','','NOR')
    choose('Winter','Cross Country Skiing','SWE')
    choose('Winter','Cross Country Skiing','NOR')
    edition=page.locator('#profile-edition')
    assert edition.locator('option[value="2024-Summer"]').count()==0
    assert edition.locator('option[value="1956-Equestrian"]').count()==0
    edition.select_option('2026-Winter')
    def check_edition(season,sp,noc,selected):
        expected=page.evaluate("""({season,sport,noc,edition})=>personList.filter(p=>p.summary.total).map(p=>{const rows=p.records.filter(r=>(season==='all'||r.season===season)&&(!sport||r.sport===sport)&&(!noc||r.noc===noc)&&(!edition||(edition==='1956-Equestrian'?r.year==='1956'&&r.season==='Summer'&&r.sport==='Equestrianism':r.year+'-'+r.season===edition&&!(edition==='1956-Summer'&&r.sport==='Equestrianism'))));return summarizePerson(p,rows)}).filter(p=>p.total).sort((a,b)=>b.total-a.total||b.g-a.g||b.s-a.s||a.name.localeCompare(b.name,'sv')).slice(0,60).map(p=>({id:p.id,total:p.total,nocs:p.nocs.slice().sort()}))""",{'season':season,'sport':sp,'noc':noc,'edition':selected})
        expect(rail.locator('button')).to_have_count(len(expected))
        actual=rail.locator('button').evaluate_all("""cards=>cards.map(c=>({id:c.dataset.profileId,total:+c.dataset.medals,nocs:[...c.querySelectorAll('.profile-noc')].map(n=>n.dataset.noc).sort()}))""")
        assert actual==expected,(selected,actual[:3],expected[:3])
        assert rail.evaluate("el=>el.scrollLeft")<=3
        print('HOME DOM EDITION',selected,sp,noc,actual[0] if actual else None,len(actual),flush=True)
    check_edition('Winter','Cross Country Skiing','NOR','2026-Winter')
    page.get_by_role('button',name='Sommar-OS').click()
    expect(edition).to_have_value('')
    assert edition.locator('option[value="2026-Winter"]').count()==0
    assert edition.locator('option[value="1956-Equestrian"]').count()==1
    assert edition.locator('option[value="1956-Summer"]').count()==1
    sport.select_option('');country.select_option('SWE')
    edition.select_option('1956-Equestrian');check_edition('Summer','','SWE','1956-Equestrian')
    edition.select_option('1956-Summer');check_edition('Summer','','SWE','1956-Summer')
    edition.select_option('2024-Summer');check_edition('Summer','','SWE','2024-Summer')
    page.get_by_role('button',name='Totalt',exact=True).click()
    expect(edition).to_have_value('2024-Summer')
    assert edition.locator('option[value="1956-Winter"]').count()==1
    country.select_option('');edition.select_option('2026-Winter');check_edition('all','','','2026-Winter')
    sport.select_option('Swimming');country.select_option('SWE');check_edition('all','Swimming','SWE','2026-Winter')
    expect(page.locator('#profile-status')).to_have_text('Inga medaljörer hittades för det här urvalet.')
    edition.select_option('');sport.select_option('');country.select_option('')
    expect(rail.locator('.profile-name').first).to_have_text('Michael Phelps')
    assert rail.locator('button').first.get_attribute('data-medals')=='28'
    choose('Summer','Gymnastics','URS')
    expect(rail.locator('.profile-name').first).to_have_text('Larisa Latynina')
    assert rail.locator('button').first.locator('[data-noc="URS"] img').get_attribute('src').endswith('/urs.svg')
    # Pager resetting across a filter, then exact profile nav.
    page.get_by_role('button',name='Nästa profiler').click()
    page.wait_for_function("document.body.firstElementChild.shadowRoot.querySelector('#top-profiles').scrollLeft>3")
    choose('all','','SWE')
    first=rail.locator('button').first
    id_=first.get_attribute('data-profile-id')
    expected_name=page.evaluate("id=>personIndex.get(id).name",id_)
    first.click()
    expect(page.locator('#athleteEnrichment .athleteBioHead h2')).to_have_text(expected_name,timeout=20000)
    print('HOME PROFILE NAV',id_,expected_name,flush=True)
    # Verify a multi-NOC profile visible in a top60 scoped sport list (if present).
    page.locator('#closeDetails').click()
    expect(page.locator('#details')).not_to_be_visible()
    candidate=page.evaluate("""()=>{
      const bySport=new Map();for(const p of personList){if(!p.summary.total)continue;for(const sport of new Set(p.records.filter(r=>['Gold','Silver','Bronze'].includes(r.medal)).map(r=>r.sport))){if(!bySport.has(sport))bySport.set(sport,[]);const rows=p.records.filter(r=>r.sport===sport);const summary=summarizePerson(p,rows);bySport.get(sport).push({p,summary})}}
      for(const [sport,items] of bySport){items.sort((a,b)=>b.summary.total-a.summary.total||b.summary.g-a.summary.g||b.summary.s-a.summary.s||a.p.name.localeCompare(b.p.name,'sv'));const hit=items.slice(0,60).find(x=>x.summary.nocs.length>1);if(hit)return {sport,id:hit.p.id,name:hit.p.name,nocs:hit.summary.nocs}}
      return null
    }""")
    assert candidate
    choose('all',candidate['sport'],'')
    card=rail.locator(f'button[data-profile-id="{candidate["id"]}"]')
    assert sorted(card.locator('.profile-noc').evaluate_all("n=>n.map(e=>e.dataset.noc)"))==sorted(candidate['nocs'])
    print('HOME DOM MULTI NOC',candidate,flush=True)
    assert not errors,errors
    browser.close()
server.shutdown()
