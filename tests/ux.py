#!/usr/bin/env python3
"""UnitLab UX verification (Playwright) — heuristics that the E2E suite does not cover.

Nielsen checklist turned into assertions:
  * error prevention  : absolute-zero and non-numeric input feedback
  * user control      : empty-state recovery buttons, min-1 unit rule
  * efficiency        : select all/none, presets, keyboard-driven search, jump-to-panel
  * minimalist design : "base" tag on the active row, system badges only where informative
  * mobile            : 16px inputs (no iOS auto-zoom), >=44px targets, compact sticky toolbar

Run:  python3 tests/ux.py
"""
import http.server, socketserver, threading, functools, os, sys

LIBS = "/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu"
if os.path.isdir(LIBS):
    os.environ["LD_LIBRARY_PATH"] = LIBS + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/unit-converter"
PORT = 8922
os.chdir(ROOT)
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(socketserver.TCPServer):
    allow_reuse_address = True
srv = Q(("127.0.0.1", PORT), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/index.html"

RESULTS = []
def check(name, cond, detail=""):
    RESULTS.append((bool(cond), name, str(detail)[:280]))
    print(("PASS  " if cond else "FAIL  ") + name + (("  — " + str(detail)[:280]) if detail and not cond else ""))

def panel(page, pid):
    return page.locator(f'.panel[data-id="{pid}"]')

def val(page, pid, sym):
    return panel(page, pid).locator(f'.u-val[data-unit="{sym}"]').input_value()


def menu(page, pid, act):
    panel(page, pid).locator('[data-act="menu"]').click()
    page.wait_for_timeout(150)
    panel(page, pid).locator(f'[data-act="{act}"]').click()
    page.wait_for_timeout(280)

with sync_playwright() as p:
    browser = p.chromium.launch()

    # ------------------------------------------------------------------ desktop
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR")
    pg = ctx.new_page()
    errors, console_errors = [], []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    pg.goto(URL, wait_until="load")
    pg.wait_for_timeout(500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)

    # ---- base-unit tag
    check("one base tag per panel", pg.evaluate(
        "()=>[...document.querySelectorAll('.panel')].every(p=>p.querySelectorAll('.urow.active .ubase').length===1)"),
        pg.evaluate("()=>[...document.querySelectorAll('.panel')].map(p=>p.querySelectorAll('.urow.active .ubase').length)"))
    check("active row keeps .active class", "active" in panel(pg, "pressure").locator('.urow[data-unit="bar"]').get_attribute("class"))

    # ---- absolute zero (error prevention)
    inp = panel(pg, "temperature").locator('.u-val[data-unit="°C"]')
    inp.click(); inp.fill(""); inp.type("-400", delay=12); pg.wait_for_timeout(500)
    warn = panel(pg, "temperature").locator(".pwarn").inner_text().strip()
    check("below absolute zero warns", "절대영도" in warn, warn)
    inp.fill("-273.15"); pg.wait_for_timeout(400)
    check("absolute zero itself is accepted",
          panel(pg, "temperature").locator(".pwarn").inner_text().strip() == "" and val(pg, "temperature", "K") == "0",
          (panel(pg, "temperature").locator(".pwarn").inner_text(), val(pg, "temperature", "K")))

    # ---- non-numeric input
    inp.fill(""); inp.type("abc", delay=12); pg.wait_for_timeout(500)
    check("non-numeric input flagged", inp.get_attribute("aria-invalid") == "true", inp.get_attribute("aria-invalid"))
    check("non-numeric message names the token", "abc" in panel(pg, "temperature").locator(".pwarn").inner_text(),
          panel(pg, "temperature").locator(".pwarn").inner_text())
    inp.fill("25"); pg.wait_for_timeout(300)
    check("warning clears on valid input",
          panel(pg, "temperature").locator(".pwarn").inner_text().strip() == "" and inp.get_attribute("aria-invalid") is None)

    # ---- batch hint + invalid tokens
    menu(pg, "volflow", "mode-batch")
    check("batch separator hint visible", panel(pg, "volflow").locator(".bsep").count() == 1)
    bi = panel(pg, "volflow").locator(".binput")
    bi.fill("10, x2, 30"); pg.wait_for_timeout(300)
    check("batch lists the invalid token", "x2" in panel(pg, "volflow").locator(".bactions .warn").inner_text(),
          panel(pg, "volflow").locator(".bactions .warn").inner_text())
    bi.fill("10, 25, 50"); pg.wait_for_timeout(300)
    panel(pg, "volflow").locator('[data-act="single-back"]').click(); pg.wait_for_timeout(250)

    # ---- system filter: one badge per row is enough, but the base row never loses its system
    pg.locator('.chip[data-sys="SI"]').click(); pg.wait_for_timeout(300)
    check("filtered panel hides the repeated badge on result rows",
          pg.evaluate("""()=>{const p=document.querySelector('.panel[data-id="pressure"]');
            return p.classList.contains('is-filtered') &&
              [...p.querySelectorAll('.urow:not(.active) .badge')].every(b=>b.offsetParent===null);}"""))
    check("filtered panel keeps the base row's system badge",
          pg.evaluate("""()=>{const p=document.querySelector('.panel[data-id="pressure"]');
            const b=p.querySelector('.urow.active .badge');
            return !!b && b.offsetParent!==null && b.textContent.trim()==='SI';}"""))
    pg.locator('.chip[data-sys="all"]').click(); pg.wait_for_timeout(250)
    check("unfiltered rows all carry a visible badge",
          pg.evaluate("""()=>{const p=document.querySelector('.panel[data-id="pressure"]');
            return [...p.querySelectorAll('.urow')].every(r=>{const b=r.querySelector('.badge');return b&&b.offsetParent!==null;});}"""))

    # ---- a system with no unit in this card is explained, not silently replaced
    pg.locator('.chip[data-sys="MKS"]').click(); pg.wait_for_timeout(300)
    check("card without MKS units shows an explanation instead of foreign rows",
          pg.evaluate("""()=>{const p=document.querySelector('.panel[data-id="temperature"]');
            return p.querySelectorAll('.urow').length===0 && /MKS/.test(p.querySelector('.rows-empty').textContent);}"""))
    check("that explanation offers a way back",
          pg.locator('.panel[data-id="temperature"] [data-act="clear-filter"]').count() == 1)
    pg.locator('.panel[data-id="temperature"] [data-act="clear-filter"]').click(); pg.wait_for_timeout(300)
    check("recovery button returns to 전체 with the original base",
          pg.eval_on_selector('.chip[data-sys="all"]', "e=>e.classList.contains('on')") and
          pg.evaluate("""()=>document.querySelector('.panel[data-id="temperature"] .urow.active').dataset.unit""") == "°C")

    # ---- units dialog: select all / none
    panel(pg, "pressure").locator('[data-act="units"]').click(); pg.wait_for_timeout(300)
    check("unit dialog has select all / none", pg.locator("#unitAll").count() == 1 and pg.locator("#unitNone").count() == 1)
    check("unit dialog shows the selection count", "5/14" in pg.locator("#unitCount").inner_text(), pg.locator("#unitCount").inner_text())
    pg.locator("#unitAll").click(); pg.wait_for_timeout(300)
    check("select all shows every unit", panel(pg, "pressure").locator(".urow").count() == 14,
          panel(pg, "pressure").locator(".urow").count())
    pg.locator("#unitNone").click(); pg.wait_for_timeout(300)
    check("select none keeps at least one unit", panel(pg, "pressure").locator(".urow").count() == 1,
          panel(pg, "pressure").locator(".urow").count())
    pg.locator("#unitReset").click(); pg.wait_for_timeout(250)
    check("defaults button restores 5 units", panel(pg, "pressure").locator(".urow").count() == 5)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)

    # ---- add dialog: presets + jump to an existing panel
    pg.locator("#addBtn").click(); pg.wait_for_timeout(300)
    check("add dialog has 3 presets", pg.locator("#addPresets [data-preset]").count() == 3)
    check("add dialog shows how many panels are open", "4" in pg.locator("#addCount").inner_text(), pg.locator("#addCount").inner_text())
    added_row = pg.locator('#addList [data-goto="pressure"]')
    check("added category offers a jump instead of a dead row", added_row.count() == 1)
    added_row.click(); pg.wait_for_timeout(500)
    check("jump closes the dialog and keeps the panel", pg.locator("#addDlg[open]").count() == 0 and panel(pg, "pressure").count() == 1)
    pg.locator("#addBtn").click(); pg.wait_for_timeout(300)
    pg.locator('#addPresets [data-preset="fluid"]').click(); pg.wait_for_timeout(500)
    ids = pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)")
    check("fluid preset adds its categories",
          all(x in ids for x in ["volflow", "massflow", "velocity", "pressure", "density", "dynvisc"]), ids)
    check("preset does not duplicate open panels", len(ids) == len(set(ids)), ids)

    # ---- keyboard search
    pg.locator("#q").click(); pg.fill("#q", "k"); pg.wait_for_timeout(350)
    n_items = pg.locator("#results .res-item").count()
    pg.keyboard.press("ArrowDown"); pg.keyboard.press("ArrowDown"); pg.keyboard.press("ArrowDown")
    focused = pg.evaluate("document.activeElement.classList.contains('res-item') ? document.activeElement.querySelector('.res-sym').textContent : 'none'")
    check("ArrowDown walks the result list", n_items > 3 and focused not in ("none", ""), (n_items, focused))
    check("keyboard hint shown", pg.locator(".res-hint").count() == 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    check("Escape closes results without reopening", pg.locator("#results").is_hidden())
    pg.locator("#q").fill(""); pg.wait_for_timeout(150)

    # ---- empty state recovery
    for _ in range(30):
        panels = pg.locator('.panel')
        if panels.count() == 0:
            break
        pid = panels.first.get_attribute("data-id")
        menu(pg, pid, "remove")
        pg.wait_for_timeout(80)
    check("empty state offers two recovery buttons", pg.locator(".grid .empty button").count() == 2)
    pg.locator('[data-empty="reset"]').click(); pg.wait_for_timeout(400)
    check("restore defaults brings back 4 panels",
          pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)") == ["temperature", "pressure", "velocity", "volflow"],
          pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)"))

    check("desktop: no page errors", not errors, errors)
    check("desktop: no console errors", not console_errors, console_errors)
    check("desktop: no horizontal overflow", pg.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    pg.screenshot(path="shots/ux-desktop.png")
    ctx.close()

    # ------------------------------------------------------------------- mobile
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale="ko-KR")
    m = ctx.new_page()
    merr = []
    m.on("pageerror", lambda e: merr.append(str(e)))
    m.goto(URL, wait_until="load"); m.wait_for_timeout(600)
    m.evaluate("localStorage.clear()"); m.reload(); m.wait_for_timeout(600)

    fs = m.evaluate("""()=>[...document.querySelectorAll('input,textarea,select')]
        .filter(e=>e.offsetParent!==null)
        .map(e=>({id:e.id||e.className, fs:parseFloat(getComputedStyle(e).fontSize)}))""")
    small_fs = [x for x in fs if x["fs"] < 16]
    check("mobile: input font-size >= 16px (no iOS zoom)", not small_fs, small_fs)

    small = m.evaluate("""()=>[...document.querySelectorAll('button, .chip, select, .u-val, label.uopt')]
        .filter(e=>e.offsetParent!==null)
        .filter(e=>e.getBoundingClientRect().height < 39.5)
        .map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height))""")
    check("mobile: touch targets >= 40px", not small, small)
    primary = m.evaluate("""()=>[...document.querySelectorAll('.u-val, #addBtn')]
        .filter(e=>e.offsetParent!==null)
        .filter(e=>e.getBoundingClientRect().height < 43.5)
        .map(e=>(e.className||e.id)+':'+Math.round(e.getBoundingClientRect().height))""")
    check("mobile: row inputs and add button >= 44px", not primary, primary)

    head_h = m.evaluate("document.querySelector('.brandbar').getBoundingClientRect().height + document.querySelector('.topbar').getBoundingClientRect().height")
    m.evaluate("window.scrollTo(0, 900)"); m.wait_for_timeout(500)
    brand_visible = m.evaluate("()=>{const r=document.querySelector('.brandbar').getBoundingClientRect(); return r.bottom>0;}")
    pinned_h = m.evaluate("document.querySelector('.topbar').getBoundingClientRect().height")
    top_pinned = m.evaluate("Math.round(document.querySelector('.topbar').getBoundingClientRect().top)")
    check("mobile: brand bar scrolls away", not brand_visible)
    check("mobile: toolbar stays pinned while scrolling", top_pinned == 0, top_pinned)
    check("mobile: pinned toolbar is compact", pinned_h <= 120 and pinned_h < head_h, (head_h, pinned_h))
    m.screenshot(path="shots/ux-mobile-scrolled.png")
    m.evaluate("window.scrollTo(0, 0)"); m.wait_for_timeout(400)

    m.locator('.panel[data-id="temperature"] [data-act="units"]').tap(); m.wait_for_timeout(400)
    check("mobile: unit dialog opens as a sheet with bulk buttons",
          m.locator("#unitDlg[open]").count() == 1 and m.locator("#unitAll").is_visible())
    m.keyboard.press("Escape"); m.wait_for_timeout(250)
    m.locator("#addBtn").tap(); m.wait_for_timeout(400)
    check("mobile: presets reachable in the add sheet", m.locator("#addPresets [data-preset]").first.is_visible())
    m.keyboard.press("Escape"); m.wait_for_timeout(200)

    check("mobile: no page errors", not merr, merr)
    check("mobile: no horizontal overflow", m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    m.screenshot(path="shots/ux-mobile.png")
    ctx.close()
    browser.close()

srv.shutdown()
ok = sum(1 for r in RESULTS if r[0])
bad = [r for r in RESULTS if not r[0]]
print(f"\n=== ux: {ok}/{len(RESULTS)} checks passed ===")
if bad:
    print("FAILED:")
    for _, n, d in bad:
        print(" -", n, "|", d)
    sys.exit(1)
