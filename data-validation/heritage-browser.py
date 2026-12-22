"""Visual and functional QA for the standalone historical encyclopedia."""
import json, os, re, sys, urllib.parse, html
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get("HERITAGE_URL", "http://127.0.0.1:8765/udda-os-grenar.html")
out = Path(os.environ.get("HERITAGE_QA_DIR", "/tmp/heritage-qa"))
out.mkdir(parents=True, exist_ok=True)
origin = urllib.parse.urlsplit(url)
public_dir=Path(__file__).resolve().parents[1]/"public"
source=(public_dir/"heritage-layout.js").read_text()
inventory=json.loads(re.search(r"const illustrations=(\{[\s\S]*?\n\});",source).group(1))
markup=(public_dir/"udda-os-grenar.html").read_text()
photo_by_title={html.unescape(title.strip()):re.search(r'data-photo="([^"]+)"',attrs).group(1) for attrs,title in re.findall(r'<article\b([^>]*)>[\s\S]*?<h2[^>]*>([^<]+)</h2>[\s\S]*?</article>',markup)}
assert len(photo_by_title)==173
assert set(inventory)==set(photo_by_title)
assert len({art["file"] for art in inventory.values()})==len(inventory)
# Full inventory checked for existence and decode. Exercise latest batch plus early regression samples on each viewport.
all_art=[(title,art["file"].removesuffix(".webp"),photo_by_title[title]!="pending") for title,art in inventory.items()]
pilot=list(dict.fromkeys(all_art[:3]+all_art[-30:]))
checks = []
def verify_width(page, name):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), f"{name}: global horizontal overflow"

def show_article(page, title):
    page.locator("#query").fill(title)
    page.locator("#query").press("Enter")
    card = page.locator("article:not([hidden])")
    assert card.count() == 1, title
    assert card.locator("h2").inner_text().strip() == title
    return card

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width,height,name in [(1440,1000,"desktop"), (820,1180,"tablet"), (390,844,"mobile")]:
        context = browser.new_context(viewport={"width":width,"height":height}, device_scale_factor=1, service_workers="block")
        page = context.new_page()
        errors = []
        page.on("pageerror",lambda e: errors.append(str(e)))
        # Only local images are required to load; external archive providers can rate-limit.
        page.route("**/*",lambda route: route.continue_() if urllib.parse.urlsplit(route.request.url).netloc==origin.netloc else route.abort())
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        page.locator("html.heritage-edition").wait_for()
        assert page.locator(".heritage-article-head").count()==173
        assert page.locator("article:not([hidden])").count()==173
        assert page.locator(".heritage-illustration").count()==len(all_art)
        assert page.locator(".heritage-original-art").count()==0
        assert page.locator(".heritage-archive").count()==sum(photo!="pending" for photo in photo_by_title.values())
        assert page.locator('article[data-photo="pending"] figure').count()==sum(photo=="pending" for photo in photo_by_title.values())
        assert page.evaluate("!document.querySelector('#sportIndex').open")
        assert page.evaluate("getComputedStyle(document.querySelector('h1')).fontWeight === '700'")
        verify_width(page,name+" landing")
        if name=="desktop":
            # Decode every generated image in fresh groups, including lazy/offscreen content.
            assert page.evaluate("""async (files) => { for(let i=0;i<files.length;i+=8){ const ok=await Promise.all(files.slice(i,i+8).map(url=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img.naturalWidth>0 && (!url.width || img.naturalWidth===url.width) && (!url.height || img.naturalHeight===url.height));img.onerror=()=>resolve(false);img.src=url.src;})));if(ok.some(x=>!x))return false;}return true;}""",[{"src":"./heritage-illustrations/"+art["file"],"width":art.get("width"),"height":art.get("height")} for art in inventory.values()])
        page.screenshot(path=str(out/f"{name}-home.png"),animations="disabled")
        for title,slug,archival in pilot:
            card=show_article(page,title)
            card.scroll_into_view_if_needed()
            page.evaluate("document.querySelector('article:not([hidden])').scrollIntoView({block:'start'})")
            hero=card.locator(".heritage-illustration img")
            hero.scroll_into_view_if_needed()
            page.wait_for_function("(img)=>img.complete && img.naturalWidth>0", arg=hero.element_handle(), timeout=15000)
            assert card.locator(".heritage-illustration figcaption").inner_text()=="AI-genererad historisk illustration · inte ett arkivfoto."
            assert card.locator(".heritage-media > :first-child").get_attribute("class")=="heritage-illustration"
            assert card.locator(".heritage-archive figure").count()==int(archival)
            assert card.locator(".heritage-original-art").count()==0
            if not archival:
                assert card.locator(".heritage-media figure").count()==1
            header=card.locator(".heritage-article-head").bounding_box()
            media=card.locator(".heritage-media").bounding_box()
            copy=card.locator(".copy").bounding_box()
            assert header and media and copy
            assert header["y"]+header["height"] <= media["y"]+1
            if width<=760:
                assert media["y"]+media["height"]<=copy["y"]+1
            else:
                assert media["x"]+media["width"]<=copy["x"]+1
            verify_width(page,name+" "+slug)
            page.evaluate("document.querySelector('article:not([hidden])').scrollIntoView({block:'start'})")
            page.screenshot(path=str(out/f"{name}-{slug}.png"),animations="disabled")
            results=card.locator(".historical-results").first
            results.locator("summary").click()
            assert results.get_attribute("open") is not None
            verify_width(page,name+" "+slug+" expanded results")
            results.locator("summary").click()
        # Save and retrieve a bookmark, then reset filters.
        card=show_article(page,"Roque")
        card.locator(".history-save").click()
        assert card.locator(".history-save").get_attribute("aria-pressed")=="true"
        page.locator(".history-shelf button").click()
        assert page.locator("article:not([hidden])").count()==1
        page.locator(".history-shelf button").click()
        page.locator("#resetFilters").click()
        assert page.locator("article:not([hidden])").count()==173
        page.locator("#season").select_option("Vinter")
        count=page.locator("article:not([hidden])").count()
        assert 0<count<173
        page.locator("#resetFilters").click()
        page.locator("#oddTimelineView").click()
        assert page.locator("#oddTimelinePanel").is_visible()
        assert page.locator("#oddTimelineBody tbody tr").count()==173
        verify_width(page,name+" timeline")
        page.locator("#oddSwedenView").click()
        assert page.locator("#oddMedalsPanel").is_visible()
        assert page.locator(".odd-medal-group").count()>0
        verify_width(page,name+" medals")
        page.locator("#oddBookView").click()
        assert page.locator("article:not([hidden])").count()==173
        assert not errors,errors
        checks.append({"device":name,"width":width,"status":"PASS","articles":173,"illustrations":len(all_art),"checks":"layout, images, archive figures, result panels, search, bookmarks, filters, timeline, medals"})
        print(json.dumps(checks[-1],ensure_ascii=False),flush=True)
        context.close()
    browser.close()
(out/"report.json").write_text(json.dumps(checks,indent=2,ensure_ascii=False))
