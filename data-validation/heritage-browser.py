"""Visual and functional QA for the standalone historical encyclopedia."""
import json, os, re, sys, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get("HERITAGE_URL", "http://127.0.0.1:8765/udda-os-grenar.html")
out = Path(os.environ.get("HERITAGE_QA_DIR", "/tmp/heritage-qa"))
out.mkdir(parents=True, exist_ok=True)
origin = urllib.parse.urlsplit(url)
pilot = [
    ("Amerikansk fotboll – Los Angeles 1932", "american-football-1932", False),
    ("Roque", "roque-1904", True),
    ("Repklättring", "rope-climbing-1896", True),
    ("Militärpatrull", "military-patrol-1924", True),
    ("Skidbalett", "ski-ballet-1988", False),
    ("Dragkamp", "tug-of-war-1912", True),
    ("Krocket", "croquet-1900", True),
    ("Längddykning", "plunge-for-distance-1904", True),
    ("Polo", "polo-1936", True),
    ("Hindersimning", "obstacle-swimming-1900", True),
]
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
        assert page.locator(".heritage-illustration").count()==len(pilot)
        assert page.evaluate("!document.querySelector('#sportIndex').open")
        assert page.evaluate("getComputedStyle(document.querySelector('h1')).fontWeight === '700'")
        verify_width(page,name+" landing")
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
            assert card.locator(".heritage-archive figure" if archival else ".heritage-original-art figure").count()==1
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
        checks.append({"device":name,"width":width,"status":"PASS","articles":173,"illustrations":len(pilot),"checks":"layout, images, archive figures, result panels, search, bookmarks, filters, timeline, medals"})
        print(json.dumps(checks[-1],ensure_ascii=False),flush=True)
        context.close()
    browser.close()
(out/"report.json").write_text(json.dumps(checks,indent=2,ensure_ascii=False))
