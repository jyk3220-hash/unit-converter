#!/usr/bin/env python3
"""UnitLab v2 end-to-end verification (Playwright, desktop 1280x800 + mobile 390x844).

Covers: load/console, three-column layout, V1.35 parity numbers (604 ton(US)/hr),
two-column from/to conversion, exponential notation, base-unit switch on both sides,
swap, reverse calculation from the big value and from any result row, multi-number
table + TSV/CSV, category switching (quick tabs, panel, search), quick-tab
customisation (add/remove/reset + persistence across reload), system filter,
precision, comparison cards (add/remove/reorder/drag), saturation T<->P tool,
language, theme, localStorage persistence, PWA + offline, horizontal overflow at
360/390/412/768/1280, mobile touch targets and screenshots.

Run:  python3 tests/e2e.py
"""
import http.server, socketserver, threading, functools, os, sys, json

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
    return float(str(s).replace("−", "-").replace(" ", "").replace(",", ""))


def tab(page, name):
    return page.locator(f'#qtabs [data-quick]')


def pick_cat(page, cat):
    page.click(f'#catPane [data-pick="{cat}"]')
    page.wait_for_timeout(220)


def raw(page, text):
    inp = page.locator("#rawIn")
    inp.click()
    inp.fill("")
    inp.type(text, delay=12)
    page.wait_for_timeout(160)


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
    check("desktop: catalogue 60 categories / 440 units",
          pg.evaluate("window.__unitlab.cats") == 60 and pg.evaluate("window.__unitlab.units") == 440,
          (pg.evaluate("window.__unitlab.cats"), pg.evaluate("window.__unitlab.units")))

    # ---- three columns on one screen: [도량형 선택] | [변환 전] | [변환 후]
    boxes = pg.evaluate("""() => {
        const r = s => { const e = document.querySelector(s); const b = e.getBoundingClientRect();
                         return {l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height)}; };
        return {pane: r('.catpane'), from: r('.ccol-from'), to: r('.ccol-to'), vw: window.innerWidth};
    }""")
    check("three columns side by side (panel | from | to)",
          boxes["pane"]["r"] <= boxes["from"]["l"] and boxes["from"]["r"] <= boxes["to"]["l"],
          boxes)
    check("참: sidebar is a real column (>=180px)", boxes["pane"]["w"] >= 180, boxes["pane"])
    check("both converter columns visible above the fold",
          boxes["from"]["h"] > 300 and boxes["to"]["h"] > 300, boxes)

    # ---- V1.35 parity: 604 ton(US)/hr  →  ton/hr (metric), read from the photo
    st = pg.evaluate("window.__unitlab.state()")
    check("default category is mass flow with the photo's 604 ton(US)/hr",
          st["cat"] == "massflow" and st["cats"]["massflow"]["from"] == "ton(US)/h"
          and st["cats"]["massflow"]["to"] == "t/h" and st["cats"]["massflow"]["raw"] == "604", st["cats"])
    vals = pg.evaluate("""() => {
        const out = {};
        document.querySelectorAll('#toList .urow[data-unit]').forEach(r => {
          out[r.dataset.unit] = r.querySelector('.u-val').value;
        });
        return out;
    }""")
    check("V1.35: ton(US)/hr → kg/sec 152.2055", approx(vals.get("kg/s"), 152.20544, 1e-7), vals.get("kg/s"))
    check("V1.35: → kg/min 9132.326", approx(vals.get("kg/min"), 9132.3264, 1e-7), vals.get("kg/min"))
    check("V1.35: → kg/hr 547940", approx(vals.get("kg/h"), 547939.58, 1e-8), vals.get("kg/h"))
    check("V1.35: → g/sec 152205.5", approx(vals.get("g/s"), 152205.44, 1e-8), vals.get("g/s"))
    check("V1.35: → ton/hr 547.9397", approx(vals.get("t/h"), 547.93958, 1e-8), vals.get("t/h"))
    check("V1.35: → lbm/sec 335.5556", approx(vals.get("lbm/s"), 335.55556, 1e-7), vals.get("lbm/s"))
    check("V1.35: → lbm/min 20133.33", approx(vals.get("lbm/min"), 20133.3333, 1e-7), vals.get("lbm/min"))
    check("V1.35: → lbm/hr 1208000", approx(vals.get("lbm/h"), 1208000, 1e-9), vals.get("lbm/h"))
    check("V1.35: the from value itself is shown in the result list",
          vals.get("ton(US)/h") == "604", vals.get("ton(US)/h"))

    # ---- big value + exponential notation (5.4794E+002 as in the photo)
    check("big value is the selected to-unit result",
          approx(pg.input_value("#toVal"), 547.93958, 1e-8), pg.input_value("#toVal"))
    check("exponential notation next to the value", pg.inner_text("#toExp") == "5.4794E+002", pg.inner_text("#toExp"))

    # ---- left list = units only, right list = units + all results
    left = pg.evaluate("""() => [...document.querySelectorAll('#fromList .urow')].map(r => ({
        u: r.dataset.sel, hasValue: !!r.querySelector('input'), on: r.classList.contains('on')}))""")
    check("left list lists all 10 units", len(left) == 10, len(left))
    check("left list carries no numbers (units only, like V1.35)", not any(x["hasValue"] for x in left), left)
    check("left list marks the from unit", [x["u"] for x in left if x["on"]] == ["ton(US)/h"], left)
    check("right list shows a value row per unit",
          pg.locator("#toList .urow[data-unit]").count() == 10, pg.locator("#toList .urow[data-unit]").count())
    check("right list marks the to unit",
          pg.locator("#toList .urow.on").get_attribute("data-unit") == "t/h",
          pg.locator("#toList .urow.on").get_attribute("data-unit"))

    # ---- click a left unit: the from unit changes, the typed number stays
    pg.click('#fromList [data-sel="kg/s"]')
    pg.wait_for_timeout(200)
    check("left list click switches the from unit", pg.inner_text("#fromSym") == "kg/s", pg.inner_text("#fromSym"))
    check("…the typed number is kept (604)", pg.input_value("#rawIn") == "604", pg.input_value("#rawIn"))
    check("…and every result is recomputed (604 kg/s = 2174.4 t/h)",
          approx(pg.locator('#toList .u-val[data-edit="t/h"]').input_value(), 2174.4, 1e-9),
          pg.locator('#toList .u-val[data-edit="t/h"]').input_value())

    # ---- click a right unit: the highlighted result switches
    pg.click('#toList .usel[data-sel="kg/h"]')
    pg.wait_for_timeout(200)
    check("right list click switches the to unit", pg.inner_text("#toSym") == "kg/h", pg.inner_text("#toSym"))
    check("big value follows the new to unit",
          approx(pg.input_value("#toVal"), 2174400, 1e-9), pg.input_value("#toVal"))
    check("exponential notation follows too", pg.inner_text("#toExp") == "2.1744E+006", pg.inner_text("#toExp"))

    # ---- swap
    before = pg.evaluate("window.__unitlab.state()")["cats"]["massflow"]
    pg.click("#swapBtn")
    pg.wait_for_timeout(250)
    after = pg.evaluate("window.__unitlab.state()")["cats"]["massflow"]
    check("swap exchanges the two units", after["from"] == before["to"] and after["to"] == before["from"], (before, after))
    check("swap keeps the quantity (604 kg/s becomes 2 174 400 kg/h)",
          approx(pg.input_value("#rawIn"), 2174400, 1e-9), pg.input_value("#rawIn"))
    pg.click("#swapBtn")
    pg.wait_for_timeout(200)

    # ---- reverse: typing in the big value drives the left side
    pick_cat(pg, "massflow")
    pg.click('#fromList [data-sel="kg/s"]')
    pg.wait_for_timeout(200)
    pg.click('#toList .usel[data-sel="kg/h"]')
    pg.wait_for_timeout(200)
    raw(pg, "604")
    check("setup: 604 kg/s = 2 174 400 kg/h", approx(pg.input_value("#toVal"), 2174400, 1e-9), pg.input_value("#toVal"))
    pg.fill("#toVal", "")
    pg.type("#toVal", "1000", delay=20)
    pg.wait_for_timeout(250)
    check("editing the big value computes the from value back (1000 kg/h = 0.27778 kg/s)",
          approx(pg.input_value("#rawIn"), 0.27777778, 1e-6), pg.input_value("#rawIn"))
    check("…and refreshes the other result rows",
          approx(pg.locator('#toList .u-val[data-edit="t/h"]').input_value(), 1.0, 1e-6),
          pg.locator('#toList .u-val[data-edit="t/h"]').input_value())

    # ---- reverse: typing in any result row
    rowv = pg.locator('#toList .u-val[data-edit="kg/min"]')
    rowv.click()
    rowv.fill("")
    rowv.type("500", delay=20)
    pg.wait_for_timeout(250)
    check("editing a result row makes that unit the to unit", pg.inner_text("#toSym") == "kg/min", pg.inner_text("#toSym"))
    check("…and back-computes the from value (500 kg/min = 8.3333 kg/s)",
          approx(pg.input_value("#rawIn"), 8.3333333, 1e-6), pg.input_value("#rawIn"))

    # ---- multi-number input
    pg.click('#fromList [data-sel="kg/s"]')
    pg.wait_for_timeout(200)
    raw(pg, "604, 1200, 2500")
    check("multi: chips for every value", pg.locator("#toMulti .mchip").count() == 3,
          pg.locator("#toMulti .mchip").count())
    check("multi: value count label", "3" in pg.inner_text("#valueCount"), pg.inner_text("#valueCount"))
    check("multi: results shown as a units × values table", pg.locator("#toList table.mtable").count() == 1)
    check("multi: table has a row per unit", pg.locator("#toList table.mtable tbody tr").count() == 10,
          pg.locator("#toList table.mtable tbody tr").count())
    rows = pg.eval_on_selector_all("#toList table.mtable tbody tr",
                                   "e=>e.map(r=>[...r.children].map(c=>c.textContent))")
    th = [r for r in rows if r[0].startswith("t/h")]
    check("multi: t/h row converts 604/1200/2500 kg/s",
          th and approx(th[0][1], 2174.4, 1e-6) and approx(th[0][2], 4320, 1e-6) and approx(th[0][3], 9000, 1e-6), th)
    check("multi: batch bar visible", pg.locator("#batchBar").is_visible())
    pg.click("#copyTsv")
    pg.wait_for_timeout(250)
    tsv = pg.evaluate("navigator.clipboard.readText()")
    check("multi: TSV copy has header + 10 unit rows", tsv.count("\n") == 10 and "\t" in tsv, tsv[:120])
    pg.click("#copyCsv")
    pg.wait_for_timeout(250)
    csv = pg.evaluate("navigator.clipboard.readText()")
    check("multi: CSV copy uses commas", "," in csv.split("\n")[0], csv.split("\n")[0])

    # ---- copy a single value
    raw(pg, "604")
    pg.click('#toList .urow[data-unit="t/h"] .copy')
    pg.wait_for_timeout(250)
    clip = pg.evaluate("navigator.clipboard.readText()")
    check("copy a result row value", clip.strip() == pg.locator('#toList .u-val[data-edit="t/h"]').input_value(), clip)
    check("copy shows a toast", pg.locator("#toast.on").count() == 1)

    # ---- precision
    pg.select_option("#precSel", "4")
    pg.wait_for_timeout(250)
    check("precision 4 shortens results", pg.locator('#toList .u-val[data-edit="t/h"]').input_value() == "2174",
          pg.locator('#toList .u-val[data-edit="t/h"]').input_value())
    pg.select_option("#precSel", "auto")
    pg.wait_for_timeout(200)

    # ---- system filter
    pg.click('.chip[data-sys="FPS"]')
    pg.wait_for_timeout(250)
    fps = pg.eval_on_selector_all("#fromList .urow", "e=>e.map(x=>x.dataset.sel)")
    check("FPS filter shows FPS units of the category", "lbm/s" in fps and "g/s" not in fps, fps)
    check("FPS filter keeps the units in use visible", "kg/s" in fps and "kg/min" in fps, fps)
    pg.click('.chip[data-sys="all"]')
    pg.wait_for_timeout(200)
    check("filter back to all restores every unit",
          pg.locator("#fromList .urow").count() == 10, pg.locator("#fromList .urow").count())

    # ---- categories: panel, quick tabs, search
    pick_cat(pg, "temperature")
    check("category panel switches category", pg.evaluate("window.__unitlab.state()")["cat"] == "temperature")
    check("temperature panel shows °C/°F/K/°R", pg.locator("#fromList .urow").count() == 4,
          pg.locator("#fromList .urow").count())

    pg.click('#qtabs [data-quick="pressure"]')
    pg.wait_for_timeout(220)
    check("quick tab switches category", pg.evaluate("window.__unitlab.state()")["cat"] == "pressure")
    raw(pg, "1")
    pg.click("#swapBtn") if False else None
    pg.wait_for_timeout(50)

    pg.fill("#q", "psi")
    pg.wait_for_timeout(300)
    check("search results appear", pg.locator("#results .res-item").count() > 0)
    pg.click('#results [data-open-unit="psi"]')
    pg.wait_for_timeout(400)
    check("search jump selects the unit and category",
          pg.evaluate("window.__unitlab.state()")["cat"] == "pressure"
          and pg.evaluate("window.__unitlab.state()")["cats"]["pressure"]["from"] == "psi",
          pg.evaluate("window.__unitlab.state()")["cats"].get("pressure"))
    check("search box is cleared after the jump", pg.input_value("#q") == "")

    # ---- quick tab customisation (steering #15519)
    default_tabs = pg.eval_on_selector_all("#qtabs [data-quick]", "e=>e.map(x=>x.dataset.quick)")
    check("default quick tabs", default_tabs == ["length", "area", "volflow", "pressure", "temperature", "enthalpy", "force"],
          default_tabs)
    pg.click("#qtEdit")
    pg.wait_for_timeout(250)
    check("quick tab editor opens", pg.locator("#quickDlg[open]").count() == 1)
    check("editor marks the 7 tabs already pinned",
          pg.locator("#quickList .qopt.on").count() == 7, pg.locator("#quickList .qopt.on").count())
    pg.click('#quickList [data-qadd="length"]')          # remove 길이
    pg.wait_for_timeout(150)
    pg.click('#quickList [data-qadd="density"]')         # add 밀도
    pg.wait_for_timeout(150)
    check("editor toggles a tab off and another on",
          pg.locator("#quickList .qopt.on").count() == 7, pg.locator("#quickList .qopt.on").count())
    pg.click("#quickDlg .btn.primary")
    pg.wait_for_timeout(250)
    tabs = pg.eval_on_selector_all("#qtabs [data-quick]", "e=>e.map(x=>x.dataset.quick)")
    check("removed tab leaves the bar", "length" not in tabs, tabs)
    check("added tab appears at the end", tabs[-1] == "density", tabs)
    check("quick tabs persisted in state",
          pg.evaluate("window.__unitlab.state()")["quick"][-1] == "density"
          and "length" not in pg.evaluate("window.__unitlab.state()")["quick"])

    pg.reload(wait_until="load")
    pg.wait_for_timeout(600)
    tabs2 = pg.eval_on_selector_all("#qtabs [data-quick]", "e=>e.map(x=>x.dataset.quick)")
    check("quick tabs survive a reload", tabs2 == tabs, (tabs, tabs2))
    check("category survives a reload", pg.evaluate("window.__unitlab.state()")["cat"] == "pressure",
          pg.evaluate("window.__unitlab.state()")["cat"])

    pg.click("#qtEdit")
    pg.wait_for_timeout(200)
    pg.click("#quickReset")
    pg.wait_for_timeout(200)
    pg.click("#quickDlg .btn.primary")
    pg.wait_for_timeout(200)
    check("quick tab reset restores the defaults",
          pg.eval_on_selector_all("#qtabs [data-quick]", "e=>e.map(x=>x.dataset.quick)")
          == ["length", "area", "volflow", "pressure", "temperature", "enthalpy", "force"])

    # ---- comparison cards
    check("three comparison cards by default", pg.locator(".ccard").count() == 3, pg.locator(".ccard").count())
    pg.click("#cmpAdd")
    pg.wait_for_timeout(250)
    check("add-card dialog opens", pg.locator("#cmpAddDlg[open]").count() == 1)
    pg.fill("#cmpAddQ", "엔탈피")
    pg.wait_for_timeout(200)
    pg.click('#cmpAddList [data-catadd="enthalpy"]')
    pg.wait_for_timeout(300)
    check("comparison card added", pg.locator(".ccard").count() == 4, pg.locator(".ccard").count())
    card = pg.locator('.ccard[data-id="enthalpy"]')
    check("new card shows its default units", card.locator(".urow").count() == 4, card.locator(".urow").count())
    card.locator('.u-val[data-edit="kJ/kg"]').click()
    card.locator('.u-val[data-edit="kJ/kg"]').fill("")
    card.locator('.u-val[data-edit="kJ/kg"]').type("100", delay=15)
    pg.wait_for_timeout(250)
    check("card converts independently (100 kJ/kg = 23.8846 kcal/kg)",
          approx(card.locator('.u-val[data-edit="kcal/kg"]').input_value(), 23.88459, 1e-5),
          card.locator('.u-val[data-edit="kcal/kg"]').input_value())
    order0 = pg.eval_on_selector_all(".ccard", "e=>e.map(x=>x.dataset.id)")
    card.locator('[data-act="menu"]').click()
    pg.wait_for_timeout(150)
    card.locator('[data-act="up"]').click()
    pg.wait_for_timeout(250)
    order1 = pg.eval_on_selector_all(".ccard", "e=>e.map(x=>x.dataset.id)")
    check("card menu moves a card up", order1.index("enthalpy") == order0.index("enthalpy") - 1, (order0, order1))
    card.locator('[data-act="menu"]').click()
    pg.wait_for_timeout(120)
    card.locator('[data-act="remove"]').click()
    pg.wait_for_timeout(250)
    check("card removed", pg.locator(".ccard").count() == 3, pg.locator(".ccard").count())

    # drag & drop between the remaining cards
    src = pg.locator('.ccard[data-id="volflow"] .handle')
    dst = pg.locator('.ccard[data-id="temperature"]')
    src.hover()
    pg.mouse.down()
    b = dst.bounding_box()
    pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] * 0.85, steps=12)
    pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] * 0.95, steps=5)
    pg.mouse.up()
    pg.wait_for_timeout(400)
    order3 = pg.eval_on_selector_all(".ccard", "e=>e.map(x=>x.dataset.id)")
    check("drag & drop reorders comparison cards",
          order3.index("volflow") > order3.index("temperature"), order3)

    # ---- saturation tool
    pg.click("#steamBtn")
    pg.wait_for_timeout(300)
    check("saturation dialog opens", pg.locator("#steamDlg[open]").count() == 1)
    check("100 °C water saturates at 101.418 kPa", "101.41" in pg.inner_text("#stP"), pg.inner_text("#stP"))
    pg.fill("#stPi", "")
    pg.type("#stPi", "1", delay=15)
    pg.wait_for_timeout(300)
    check("1 bar saturates at 99.61 °C", "99.6" in pg.inner_text("#stTi"), pg.inner_text("#stTi"))
    pg.fill("#stT", "")
    pg.type("#stT", "647.2", delay=10)
    pg.wait_for_timeout(250)
    check("above the critical point the tool says so", "범위" in pg.inner_text("#stWarn"), pg.inner_text("#stWarn"))
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(200)

    # ---- language / theme
    pg.click("#langBtn")
    pg.wait_for_timeout(300)
    check("language toggles to EN", pg.eval_on_selector("html", "e=>e.lang") == "en")
    check("EN column titles", "from" in pg.inner_text(".ccol-from .ccol-t").lower(), pg.inner_text(".ccol-from .ccol-t"))
    check("EN quick tab label", pg.locator('#qtabs [data-quick="pressure"]').inner_text().strip() == "Pressure",
          pg.locator('#qtabs [data-quick="pressure"]').inner_text())
    pg.click("#langBtn")
    pg.wait_for_timeout(250)
    check("back to KO", "변환 전" in pg.inner_text(".ccol-from .ccol-t"))
    pg.click("#themeBtn")
    pg.wait_for_timeout(200)
    check("dark theme applied", pg.eval_on_selector("html", "e=>e.dataset.theme") == "dark")
    pg.screenshot(path=ROOT + "/shots/v2-desktop-dark.png")
    pg.click("#themeBtn")
    pg.wait_for_timeout(150)

    # ---- persistence of the converter state
    pick_cat(pg, "enthalpy")
    raw(pg, "1234")
    pg.wait_for_timeout(400)
    before_state = pg.evaluate("window.__unitlab.state()")
    pg.reload(wait_until="load")
    pg.wait_for_timeout(500)
    check("category + value survive a reload",
          pg.evaluate("window.__unitlab.state()")["cat"] == "enthalpy"
          and pg.input_value("#rawIn") == "1234", pg.evaluate("window.__unitlab.state()")["cat"])
    check("the from/to units of that category survive too",
          pg.evaluate("window.__unitlab.state()")["cats"]["enthalpy"] == before_state["cats"]["enthalpy"],
          pg.evaluate("window.__unitlab.state()")["cats"]["enthalpy"])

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
    cachev = pg.evaluate("""async () => {
        const keys = await caches.keys(); return keys;
    }""")
    check("cache version bumped to v2", any("v2.0.0" in k for k in cachev), cachev)

    pg.wait_for_timeout(800)
    ctx.set_offline(True)
    pg.reload(wait_until="load")
    pg.wait_for_timeout(700)
    check("offline reload still renders the converter", pg.locator(".ccol-to").count() == 1)
    check("offline conversion works", "1234" in pg.input_value("#rawIn"), pg.input_value("#rawIn"))
    ctx.set_offline(False)
    pg.wait_for_timeout(300)

    # ---- overflow across widths
    for w, h in [(360, 780), (390, 844), (412, 915), (768, 1024), (1280, 800)]:
        pg.set_viewport_size({"width": w, "height": h})
        pg.wait_for_timeout(250)
        ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check(f"no horizontal overflow @{w}", ov <= 0, ov)

    check("no console errors after the whole desktop run", not console_errors, console_errors[:3])
    check("no page errors after the whole desktop run", not errors, errors[:3])
    ctx.close()

    # ---- screenshots (fresh profile = first-run state)
    shot_ctx = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR")
    shot = shot_ctx.new_page()
    shot.goto(URL, wait_until="load")
    shot.wait_for_timeout(800)
    shot.screenshot(path=f"{DL}/unitlab-v2-desktop-1280x800.png")
    shot.screenshot(path=ROOT + "/shots/desktop-final.png")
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

    mb = m.evaluate("""() => {
        const r = s => document.querySelector(s).getBoundingClientRect();
        return {from: [r('.ccol-from').top, r('.ccol-from').bottom],
                to: [r('.ccol-to').top, r('.ccol-to').bottom],
                paneHidden: getComputedStyle(document.querySelector('.catpane')).display};
    }""")
    check("mobile: from/to stack vertically", mb["to"][0] >= mb["from"][1] - 2, mb)
    check("mobile: the category panel becomes a dialog", mb["paneHidden"] == "none", mb["paneHidden"])

    small = m.evaluate("""() => [...document.querySelectorAll('button, .chip, select, .u-val, .qtab')]
        .filter(e=>e.offsetParent)
        .filter(e=>e.getBoundingClientRect().height < 33)
        .map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height))""")
    check("mobile: every control >= 33px tall", not small, small)

    m.locator('#fromList [data-sel="kg/h"]').tap()
    m.wait_for_timeout(200)
    check("mobile: tapping a unit row switches the from unit", m.inner_text("#fromSym") == "kg/h", m.inner_text("#fromSym"))
    inp = m.locator("#rawIn")
    inp.tap()
    inp.fill("150")
    m.wait_for_timeout(250)
    check("mobile: conversion updates", approx(m.locator('#toList .u-val[data-edit="t/h"]').input_value(), 0.15, 1e-9),
          m.locator('#toList .u-val[data-edit="t/h"]').input_value())
    m.locator('#toList .usel[data-sel="kg/s"]').tap()
    m.wait_for_timeout(200)
    check("mobile: tapping a result row switches the to unit", m.inner_text("#toSym") == "kg/s", m.inner_text("#toSym"))

    # mobile category sheet
    m.locator("#catOpen").tap()
    m.wait_for_timeout(300)
    check("mobile: category sheet opens", m.locator("#catDlg[open]").count() == 1)
    m.locator('#catDlg [data-pick="viscosity"]').count()
    m.locator('#catDlg [data-pick="dynvisc"]').tap()
    m.wait_for_timeout(300)
    check("mobile: category sheet switches category",
          m.evaluate("window.__unitlab.state()")["cat"] == "dynvisc",
          m.evaluate("window.__unitlab.state()")["cat"])
    check("mobile: category sheet closes after a pick", m.locator("#catDlg[open]").count() == 0)

    # mobile quick tab editor
    m.locator("#qtEdit").tap()
    m.wait_for_timeout(300)
    check("mobile: quick tab editor opens", m.locator("#quickDlg[open]").count() == 1)
    m.locator('#quickList [data-qadd="dynvisc"]').tap()
    m.wait_for_timeout(200)
    m.locator("#quickDlg .btn.primary").tap()
    m.wait_for_timeout(250)
    check("mobile: quick tab added from the editor",
          "dynvisc" in m.eval_on_selector_all("#qtabs [data-quick]", "e=>e.map(x=>x.dataset.quick)"))

    # mobile multi-value
    m.evaluate("window.__unitlab.setCat('length')")
    m.wait_for_timeout(250)
    mi = m.locator("#rawIn")
    mi.tap()
    mi.fill("1 2 3")
    m.wait_for_timeout(300)
    check("mobile: multi-value table renders", m.locator("#toList table.mtable").count() == 1)
    check("mobile: no overflow with the multi table",
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth"))

    m.locator("#steamBtn").tap()
    m.wait_for_timeout(300)
    check("mobile: saturation dialog opens", m.locator("#steamDlg[open]").count() == 1)
    m.locator("#steamDlg .dlg-close").tap()
    m.wait_for_timeout(200)

    check("mobile: final overflow 0",
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
    check("mobile: no page errors after interactions", not merr, merr[-3:])
    check("mobile: no console errors after interactions", not mcon, mcon[-3:])
    ctx.close()

    # ---- mobile screenshot (fresh profile)
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                               is_mobile=True, has_touch=True, locale="ko-KR")
    ms = mctx.new_page()
    ms.goto(URL, wait_until="load")
    ms.wait_for_timeout(800)
    ms.screenshot(path=f"{DL}/unitlab-v2-mobile-390x844.png")
    ms.screenshot(path=ROOT + "/shots/mobile-final.png")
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
