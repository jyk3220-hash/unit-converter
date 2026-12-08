#!/usr/bin/env python3
"""UnitLab end-to-end verification (Playwright, desktop 1280x800 + mobile 390x844).

Covers: load/console, horizontal overflow at 360/390/412/768/1280, bidirectional
conversion, temperature, precision, copy, add/remove/reorder panels, drag & drop,
batch table + TSV/CSV copy, search, unit-system filter, language, theme,
localStorage persistence, PWA service worker + manifest, screenshots.
"""
import http.server, socketserver, threading, functools, os, sys, time, json

LIBS = "/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu"
if os.path.isdir(LIBS):
    os.environ["LD_LIBRARY_PATH"] = LIBS + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/unit-converter"
PORT = 8921
os.chdir(ROOT)
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(socketserver.TCPServer):
    allow_reuse_address = True
srv = Q(("127.0.0.1", PORT), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/index.html"
DL = "/workspace/downloads"
os.makedirs(DL, exist_ok=True)

RESULTS = []
def check(name, cond, detail=""):
    RESULTS.append((bool(cond), name, str(detail)[:300]))
    print(("PASS  " if cond else "FAIL  ") + name + (("  — " + str(detail)[:300]) if detail and not cond else ""))

def approx(a, b, tol=1e-6):
    try:
        a, b = float(a), float(b)
    except Exception:
        return False
    return abs(a - b) <= tol * max(1.0, abs(b))

def num(s):
    return float(str(s).replace("−", "-").replace(" ", ""))

def panel(page, pid):
    return page.locator(f'.panel[data-id="{pid}"]')

def val(page, pid, sym):
    return panel(page, pid).locator(f'.u-val[data-unit="{sym}"]').input_value()

def open_menu(page, pid):
    panel(page, pid).locator('[data-act="menu"]').click()
    page.wait_for_timeout(150)


def menu_item(page, pid, act):
    open_menu(page, pid)
    panel(page, pid).locator(f'[data-act="{act}"]').click()
    page.wait_for_timeout(250)


def set_val(page, pid, sym, text):
    inp = panel(page, pid).locator(f'.u-val[data-unit="{sym}"]')
    inp.click()
    inp.fill("")
    inp.type(text, delay=12)
    page.wait_for_timeout(120)

with sync_playwright() as p:
    browser = p.chromium.launch()

    # ---------------------------------------------------------------- desktop
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR",
                              permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page()
    errors, console_errors = [], []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    pg.goto(URL, wait_until="load")
    pg.wait_for_timeout(600)

    check("desktop: no page errors", not errors, errors)
    check("desktop: no console errors", not console_errors, console_errors)
    check("desktop: title", "UnitLab" in pg.title(), pg.title())
    check("desktop: 4 default panels", pg.locator(".panel").count() == 4, pg.locator(".panel").count())
    check("desktop: catalogue 25 cats / 213 units",
          pg.evaluate("window.__unitlab.cats") == 25 and pg.evaluate("window.__unitlab.units") == 213)

    # ---- one-line card header (the "4 단위 / ⋮⋮ / × / ∧∨" clutter is gone)
    head = pg.evaluate("""() => {
        const p = document.querySelector('.panel[data-id="pressure"]');
        const h = p.querySelector('.ph');
        return {
          h: Math.round(h.getBoundingClientRect().height),
          buttons: [...h.querySelectorAll('button')].filter(b => !b.closest('.pmenu')).map(b => b.dataset.act || b.className),
          title: h.querySelector('h2').textContent,
          chip: h.querySelector('.upick').textContent.replace(/\s+/g, ' ').trim(),
          gripHidden: getComputedStyle(h.querySelector('.handle')).opacity === '0'
        };
    }""")
    check("card header is one compact row", head["h"] <= 56, head["h"])
    check("card header has only the unit chip and ⋯", head["buttons"] == ["units", "menu"], head["buttons"])
    check("unit chip reads '단위 n/total'", head["chip"].startswith("단위 5/14"), head["chip"])
    check("drag handle only shows on hover", head["gripHidden"])

    # ---- results read as text, the base row reads as an input
    look = pg.evaluate("""() => {
        const p = document.querySelector('.panel[data-id="pressure"]');
        const base = p.querySelector('.urow.active .u-val');
        const other = p.querySelector('.urow:not(.active) .u-val');
        const cs = getComputedStyle(other);
        return {
          baseBorder: getComputedStyle(base).borderTopColor,
          baseSize: parseFloat(getComputedStyle(base).fontSize),
          otherBg: cs.backgroundColor,
          otherBorder: cs.borderTopColor,
          otherSize: parseFloat(cs.fontSize)
        };
    }""")
    check("result rows have no box (transparent, borderless)",
          look["otherBg"] in ("rgba(0, 0, 0, 0)", "transparent") and look["otherBorder"] in ("rgba(0, 0, 0, 0)", "transparent"),
          look)
    check("base row is visibly framed", look["baseBorder"] not in ("rgba(0, 0, 0, 0)", "transparent"), look["baseBorder"])
    check("numbers are large (>= 18px)", look["baseSize"] >= 18 and look["otherSize"] >= 18, look)

    # ---- copy stays out of the way until the row is used
    cp = pg.evaluate("""() => {
        const p = document.querySelector('.panel[data-id="pressure"]');
        const idle = p.querySelector('.urow:not(.active) .copy');
        const base = p.querySelector('.urow.active .copy');
        return [getComputedStyle(idle).opacity, getComputedStyle(base).opacity];
    }""")
    check("copy button hidden on idle rows, shown on the base row", float(cp[0]) == 0 and float(cp[1]) > 0, cp)

    # ---- ⋯ menu closes without choosing anything
    open_menu(pg, "pressure")
    check("⋯ menu opens", panel(pg, "pressure").locator(".pmenu").is_visible())
    pg.locator("body").click(position={"x": 5, "y": 400})
    pg.wait_for_timeout(200)
    check("⋯ menu closes on an outside click", panel(pg, "pressure").locator(".pmenu").is_hidden())
    open_menu(pg, "pressure")
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(200)
    check("⋯ menu closes on Escape", panel(pg, "pressure").locator(".pmenu").is_hidden())

    # ---- bidirectional conversion
    check("pressure bar=1 → Pa 100000", approx(val(pg, "pressure", "Pa"), 1e5, 1e-9), val(pg, "pressure", "Pa"))
    check("pressure bar=1 → atm 0.98692327", approx(val(pg, "pressure", "atm"), 0.9869232667, 1e-6), val(pg, "pressure", "atm"))
    check("pressure bar=1 → psi 14.503774", approx(val(pg, "pressure", "psi"), 14.503773773, 1e-6), val(pg, "pressure", "psi"))
    set_val(pg, "pressure", "psi", "100")
    check("reverse: psi=100 → bar 6.8947573", approx(val(pg, "pressure", "bar"), 6.894757293, 1e-7), val(pg, "pressure", "bar"))
    check("reverse: psi=100 → kPa 689.47573", approx(val(pg, "pressure", "kPa"), 689.4757293, 1e-7), val(pg, "pressure", "kPa"))
    check("active row marked", panel(pg, "pressure").locator('.urow[data-unit="psi"]').get_attribute("class").find("active") >= 0)

    # ---- temperature (non-linear)
    set_val(pg, "temperature", "°F", "100")
    check("temp 100°F → °C 37.777778", approx(val(pg, "temperature", "°C"), 37.77777778, 1e-7), val(pg, "temperature", "°C"))
    check("temp 100°F → K 310.92778", approx(val(pg, "temperature", "K"), 310.9277778, 1e-7), val(pg, "temperature", "K"))
    check("temp 100°F → °R 559.67", approx(val(pg, "temperature", "°R"), 559.67, 1e-9), val(pg, "temperature", "°R"))
    set_val(pg, "temperature", "°C", "-40")
    check("temp -40°C → °F -40", approx(val(pg, "temperature", "°F"), -40, 1e-9), val(pg, "temperature", "°F"))
    set_val(pg, "temperature", "°C", "25")

    # ---- precision
    pg.select_option("#precSel", "4")
    pg.wait_for_timeout(150)
    set_val(pg, "pressure", "bar", "1")
    check("precision 4: psi → 14.5", val(pg, "pressure", "psi") == "14.5", val(pg, "pressure", "psi"))
    pg.select_option("#precSel", "8")
    pg.wait_for_timeout(150)
    check("precision 8 restored", len(val(pg, "pressure", "psi")) >= 8, val(pg, "pressure", "psi"))

    # ---- copy single value
    panel(pg, "pressure").locator('.urow[data-unit="psi"] .copy').click()
    pg.wait_for_timeout(250)
    clip = pg.evaluate("navigator.clipboard.readText()")
    check("copy value to clipboard", clip.strip() == val(pg, "pressure", "psi"), clip)
    check("copy toast shown", pg.locator("#toast.on").count() == 1)

    # ---- unit-system filter (a lens over the whole card, not just the pinned set)
    pg.click('.chip[data-sys="FPS"]')
    pg.wait_for_timeout(250)
    fps_syms = pg.eval_on_selector_all('.panel[data-id="pressure"] .urow', "e=>e.map(x=>x.dataset.unit)")
    check("FPS filter hides SI rows", "Pa" not in fps_syms and "psi" in fps_syms, fps_syms)
    check("FPS filter shows every FPS unit of the card",
          fps_syms == ["psi", "inH₂O", "ftH₂O", "inHg", "psf"], fps_syms)
    check("FPS filter note names the system and count",
          "FPS" in panel(pg, "pressure").locator(".ph-note").inner_text(),
          panel(pg, "pressure").locator(".ph-note").inner_text())
    check("FPS filter base row moved into FPS",
          panel(pg, "pressure").locator(".urow.active").get_attribute("data-unit") == "psi",
          panel(pg, "pressure").locator(".urow.active").get_attribute("data-unit"))
    check("base row keeps its system badge under a filter",
          panel(pg, "pressure").locator('.urow.active .badge').inner_text().strip() == "FPS",
          panel(pg, "pressure").locator('.urow.active .badge').inner_text())
    check("chip counts shown units of the card",
          panel(pg, "pressure").locator(".upick").inner_text().replace("\n", " ").strip().startswith("단위 5/14"),
          panel(pg, "pressure").locator(".upick").inner_text())
    pg.click('.chip[data-sys="CGS"]')
    pg.wait_for_timeout(250)
    check("CGS filter on a card without CGS units explains itself",
          panel(pg, "pressure").locator(".rows-empty").is_visible() and
          "CGS" in panel(pg, "pressure").locator(".rows-empty").inner_text(),
          panel(pg, "pressure").locator(".rows-empty").inner_text())
    pg.locator('.panel[data-id="pressure"] [data-act="clear-filter"]').click()
    pg.wait_for_timeout(250)
    check("empty filter state offers a way back to all units",
          panel(pg, "pressure").locator(".urow").count() == 5 and
          pg.eval_on_selector('.chip[data-sys="all"]', "e=>e.classList.contains('on')"),
          panel(pg, "pressure").locator(".urow").count())
    check("returning to all restores the base value exactly",
          val(pg, "pressure", "bar") == "1" and
          panel(pg, "pressure").locator(".urow.active").get_attribute("data-unit") == "bar",
          (val(pg, "pressure", "bar"), panel(pg, "pressure").locator(".urow.active").get_attribute("data-unit")))

    # ---- add panel
    pg.click("#addBtn")
    pg.wait_for_timeout(250)
    check("add dialog opened", pg.locator("#addDlg[open]").count() == 1)
    pg.fill("#addQ", "밀도")
    pg.wait_for_timeout(150)
    pg.click('#addList [data-add="density"]')
    pg.wait_for_timeout(300)
    check("add panel: density", panel(pg, "density").count() == 1)
    check("add dialog closed", pg.locator("#addDlg[open]").count() == 0)
    check("panels now 5", pg.locator(".panel").count() == 5, pg.locator(".panel").count())

    # ---- batch mode
    menu_item(pg, "density", "mode-batch")
    pg.select_option('.panel[data-id="density"] select[data-base]', "g/cm³")
    pg.fill('.panel[data-id="density"] .binput', "1, 2.5, 7.85")
    pg.wait_for_timeout(300)
    rows = pg.eval_on_selector_all('.panel[data-id="density"] .btable tbody tr',
                                   "e=>e.map(r=>[...r.children].map(c=>c.textContent))")
    check("batch: 3 rows", len(rows) == 3, rows)
    check("batch header has pinned units",
          pg.eval_on_selector_all('.panel[data-id="density"] .btable thead th', "e=>e.map(x=>x.textContent)")[0] == "입력")
    # 1 g/cm3 -> 1000 kg/m3 ; column order follows pinned list (kg/m³, g/cm³, kg/L, lbm/ft³)
    if rows:
        check("batch row1 kg/m³ = 1000", approx(rows[0][1], 1000, 1e-9), rows[0])
        check("batch row3 kg/m³ = 7850", approx(rows[2][1], 7850, 1e-9), rows[2])
    pg.click('.panel[data-id="density"] [data-copy="tsv"]')
    pg.wait_for_timeout(250)
    tsv = pg.evaluate("navigator.clipboard.readText()")
    check("batch TSV copy has header + 3 rows", tsv.count("\n") == 3 and "\t" in tsv, tsv)
    check("batch TSV first cell is 1", tsv.split("\n")[1].split("\t")[0] == "1", tsv.split("\n")[1][:40])
    pg.click('.panel[data-id="density"] [data-copy="csv"]')
    pg.wait_for_timeout(250)
    csv = pg.evaluate("navigator.clipboard.readText()")
    check("batch CSV copy uses commas", "," in csv.split("\n")[0], csv.split("\n")[0])

    # ---- search
    pg.fill("#q", "psi")
    pg.wait_for_timeout(300)
    check("search results visible", pg.locator("#results:not([hidden]) .res-item").count() > 0,
          pg.locator("#results .res-item").count())
    pg.click('#results [data-open-unit="psi"]')
    pg.wait_for_timeout(500)
    check("search jump highlights psi", "active" in panel(pg, "pressure").locator('.urow[data-unit="psi"]').get_attribute("class"))
    check("search box cleared", pg.input_value("#q") == "")

    # ---- reorder from the card menu
    order0 = pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)")
    menu_item(pg, order0[0], "down")
    order1 = pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)")
    check("menu: move down reorders", order1[0] == order0[1] and order1[1] == order0[0], (order0[:2], order1[:2]))
    menu_item(pg, order1[1], "up")
    order2 = pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)")
    check("up arrow restores order", order2 == order0, (order2, order0))

    # ---- drag & drop (HTML5 DnD through mouse events)
    src = pg.locator('.panel[data-id="pressure"] .handle')
    dst = pg.locator('.panel[data-id="velocity"]')
    src.hover()
    pg.mouse.down()
    b = dst.bounding_box()
    pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] * 0.8, steps=14)
    pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] * 0.9, steps=6)
    pg.mouse.up()
    pg.wait_for_timeout(400)
    order3 = pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)")
    check("drag & drop moved pressure after velocity",
          order3.index("pressure") > order3.index("velocity"), order3)

    # ---- remove panel
    n_before = pg.locator(".panel").count()
    menu_item(pg, "density", "remove")
    check("remove panel", pg.locator(".panel").count() == n_before - 1)

    # ---- language
    pg.click("#langBtn")
    pg.wait_for_timeout(300)
    check("lang toggle to EN", pg.eval_on_selector("html", "e=>e.lang") == "en")
    check("EN panel title", panel(pg, "pressure").locator("h2").inner_text().strip() == "Pressure",
          panel(pg, "pressure").locator("h2").inner_text())
    open_menu(pg, "pressure")
    check("EN batch label", "Batch" in panel(pg, "pressure").locator('[data-act="mode-batch"]').inner_text(),
          panel(pg, "pressure").locator('[data-act="mode-batch"]').inner_text())
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(150)
    pg.click("#langBtn")
    pg.wait_for_timeout(250)
    check("lang back to KO", panel(pg, "pressure").locator("h2").inner_text().strip() == "압력")

    # ---- theme
    pg.click("#themeBtn")
    pg.wait_for_timeout(200)
    check("theme dark applied", pg.eval_on_selector("html", "e=>e.dataset.theme") == "dark")
    pg.screenshot(path="/workspace/work/unit-converter/shots/desktop-dark.png")
    pg.click("#themeBtn")
    pg.wait_for_timeout(200)
    check("theme back to light", pg.eval_on_selector("html", "e=>e.dataset.theme") == "light")

    # ---- persistence
    set_val(pg, "pressure", "bar", "3.5")
    pg.wait_for_timeout(400)
    state_before = pg.evaluate("window.__unitlab.state()")
    pg.reload(wait_until="load")
    pg.wait_for_timeout(600)
    check("persisted: panel order",
          pg.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)") == [x["id"] for x in state_before["panels"]])
    check("persisted: input value bar=3.5", val(pg, "pressure", "bar") == "3.5", val(pg, "pressure", "bar"))
    check("persisted: precision", pg.input_value("#precSel") == "8", pg.input_value("#precSel"))

    # ---- PWA
    sw = pg.evaluate("""async () => {
        if (!('serviceWorker' in navigator)) return 'no-sw';
        const r = await navigator.serviceWorker.getRegistration();
        return r ? (r.active ? 'active' : (r.installing ? 'installing' : 'registered')) : 'none';
    }""")
    check("service worker registered", sw in ("active", "installing", "registered"), sw)
    man = pg.evaluate("""async () => {
        const r = await fetch('manifest.webmanifest'); const j = await r.json();
        return {status:r.status, name:j.name, icons:j.icons.length, display:j.display};
    }""")
    check("manifest served + valid", man["status"] == 200 and man["icons"] == 3 and man["display"] == "standalone", man)

    # ---- offline (service worker cache)
    pg.wait_for_timeout(900)
    ctx.set_offline(True)
    pg.reload(wait_until="load")
    pg.wait_for_timeout(700)
    check("offline reload renders panels", pg.locator(".panel").count() >= 4, pg.locator(".panel").count())
    check("offline conversion works", approx(val(pg, "temperature", "K"), 298.15, 1e-9), val(pg, "temperature", "K"))
    ctx.set_offline(False)
    pg.wait_for_timeout(300)

    # ---- overflow across widths
    for w, h in [(360, 780), (390, 844), (412, 915), (768, 1024), (1280, 800)]:
        pg.set_viewport_size({"width": w, "height": h})
        pg.wait_for_timeout(250)
        ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check(f"no horizontal overflow @{w}", ov <= 0, ov)

    ctx.close()

    # ---- screenshots (desktop, fresh profile = first-run state)
    shot_ctx = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR")
    shot = shot_ctx.new_page()
    shot.goto(URL, wait_until="load")
    shot.wait_for_timeout(800)
    check("first run: default order", shot.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)")
          == ["temperature", "pressure", "velocity", "volflow"],
          shot.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)"))
    shot.screenshot(path=f"{DL}/unit-converter-desktop-1280x800.png")
    shot.screenshot(path="/workspace/work/unit-converter/shots/desktop-final.png")
    shot_ctx.close()

    # ---------------------------------------------------------------- mobile
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale="ko-KR",
                              permissions=["clipboard-read", "clipboard-write"])
    m = ctx.new_page()
    merr, mcon = [], []
    m.on("pageerror", lambda e: merr.append(str(e)))
    m.on("console", lambda x: mcon.append(x.text) if x.type == "error" else None)
    m.goto(URL, wait_until="load")
    m.wait_for_timeout(600)
    check("mobile: no page errors", not merr, merr)
    check("mobile: no console errors", not mcon, mcon)
    check("mobile: 1 column stack", m.evaluate("getComputedStyle(document.getElementById('grid')).gridTemplateColumns.trim().split(/\\s+/).length") == 1,
          m.evaluate("getComputedStyle(document.getElementById('grid')).gridTemplateColumns"))
    # target policy: every control >= 40px (above WCAG 2.5.8 AA), primary inputs >= 44px
    small = m.evaluate("""() => [...document.querySelectorAll('button, .chip, select, .u-val')]
        .filter(e=>e.offsetParent)
        .filter(e=>e.getBoundingClientRect().height < 39.5)
        .map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height))""")
    check("mobile: every control >= 40px", not small, small)
    tiny_primary = m.evaluate("""() => [...document.querySelectorAll('.u-val, #addBtn')]
        .filter(e=>e.offsetParent)
        .filter(e=>e.getBoundingClientRect().height < 43.5)
        .map(e=>(e.className||e.id)+':'+Math.round(e.getBoundingClientRect().height))""")
    check("mobile: row inputs and add button >= 44px", not tiny_primary, tiny_primary)

    # mobile tap: temperature °C → 30 → °F 86
    m.locator('.panel[data-id="temperature"] .u-val[data-unit="°C"]').tap()
    m.locator('.panel[data-id="temperature"] .u-val[data-unit="°C"]').fill("30")
    m.wait_for_timeout(200)
    check("mobile: 30°C → 86°F", approx(m.locator('.panel[data-id="temperature"] .u-val[data-unit="°F"]').input_value(), 86, 1e-9),
          m.locator('.panel[data-id="temperature"] .u-val[data-unit="°F"]').input_value())

    # mobile batch
    open_menu(m, "volflow")
    m.locator('.panel[data-id="volflow"] [data-act="mode-batch"]').tap()
    m.wait_for_timeout(250)
    m.locator('.panel[data-id="volflow"] .binput').fill("100\n200\n300")
    m.wait_for_timeout(250)
    check("mobile: batch 3 rows", m.locator('.panel[data-id="volflow"] .btable tbody tr').count() == 3,
          m.locator('.panel[data-id="volflow"] .btable tbody tr').count())
    m.locator('.panel[data-id="volflow"] [data-act="single-back"]').tap()
    m.wait_for_timeout(200)

    # mobile dialog add
    m.locator("#addBtn").tap()
    m.wait_for_timeout(300)
    check("mobile: add dialog as sheet", m.locator("#addDlg[open]").count() == 1)
    m.locator('#addList [data-add="force"]').tap()
    m.wait_for_timeout(300)
    check("mobile: force panel added", m.locator('.panel[data-id="force"]').count() == 1)
    check("mobile: no overflow after add", m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth"))

    # drag reorder on desktop-ish behaviour: use arrow buttons on mobile
    first_id = m.eval_on_selector_all(".panel", "e=>e[0].dataset.id")
    open_menu(m, first_id)
    m.locator(f'.panel[data-id="{first_id}"] [data-act="down"]').tap()
    m.wait_for_timeout(250)
    order_m = m.eval_on_selector_all(".panel", "e=>e.map(x=>x.dataset.id)")
    check("mobile: ▼ reorders panels", order_m[1] == first_id, order_m[:3])
    open_menu(m, first_id)
    m.locator(f'.panel[data-id="{first_id}"] [data-act="up"]').tap()
    m.wait_for_timeout(250)

    check("mobile: final overflow 0", m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
    ctx.close()

    # ---- screenshots (mobile, fresh profile)
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                               is_mobile=True, has_touch=True, locale="ko-KR")
    ms = mctx.new_page()
    ms.goto(URL, wait_until="load")
    ms.wait_for_timeout(800)
    ms.screenshot(path=f"{DL}/unit-converter-mobile-390x844.png")
    ms.screenshot(path="/workspace/work/unit-converter/shots/mobile-final.png")
    ms.evaluate("window.scrollTo(0, 900)")
    ms.wait_for_timeout(300)
    ms.screenshot(path="/workspace/work/unit-converter/shots/mobile-scrolled.png")
    mctx.close()
    browser.close()

srv.shutdown()
ok = sum(1 for r in RESULTS if r[0])
bad = [r for r in RESULTS if not r[0]]
print(f"\n=== {ok}/{len(RESULTS)} checks passed ===")
if bad:
    print("FAILED:")
    for _, n, d in bad:
        print(" -", n, "|", d)
    sys.exit(1)
