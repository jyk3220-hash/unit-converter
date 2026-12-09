#!/usr/bin/env python3
"""UnitLab v2.1 end-to-end verification (Playwright, desktop 1280x800 + mobile 390x844).

Covers: load/console, compact converter with base/result unit dropdowns, the
collapsed-by-default all-units table, V1.35 parity numbers (604 ton(US)/hr),
exponential notation, unit switching from the dropdowns and from the table,
keyboard operation of the picker, swap, reverse calculation from the big value
and from any table row, multi-number table + TSV/CSV, category switching (quick
tabs, panel, search), quick-tab customisation (add/remove/reset + persistence),
system filter, precision, comparison cards (base dropdown, value, expand,
add/remove/reorder/drag), that the comparison cards are visible in the first
1280x800 screen, saturation T<->P tool, language, theme, localStorage,
PWA + offline, horizontal overflow at 360/390/412/768/1280, mobile touch targets
and screenshots.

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


def pick_cat(page, cat):
    page.click(f'#catPane [data-pick="{cat}"]')
    page.wait_for_timeout(220)


def pick_unit(page, which, sym):
    """Open the base/result unit dropdown and choose a unit."""
    page.click(f"#{which}Pick")
    page.wait_for_timeout(180)
    page.click(f'#uPop [data-pick-sym="{sym}"]')
    page.wait_for_timeout(220)


def open_table(page):
    if page.get_attribute("#allUnitsBtn", "aria-expanded") != "true":
        page.click("#allUnitsBtn")
        page.wait_for_timeout(240)


def close_table(page):
    if page.get_attribute("#allUnitsBtn", "aria-expanded") == "true":
        page.click("#allUnitsBtn")
        page.wait_for_timeout(200)


def table_values(page):
    return page.evaluate("""() => {
        const out = {};
        document.querySelectorAll('#toList .urow[data-unit]').forEach(r => {
          out[r.dataset.unit] = r.querySelector('.u-val').value;
        });
        return out;
    }""")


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

    # ---- layout: category panel | compact converter, comparison cards under it
    boxes = pg.evaluate("""() => {
        const r = s => { const e = document.querySelector(s); const b = e.getBoundingClientRect();
                         return {l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width),
                                 t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height)}; };
        return {pane: r('.catpane'), conv: r('.conv'), cmp: r('.cmp'), card: r('.ccard'), vw: window.innerWidth, vh: innerHeight};
    }""")
    check("panel and converter side by side", boxes["pane"]["r"] <= boxes["conv"]["l"], boxes)
    check("sidebar is a real column (>=180px)", boxes["pane"]["w"] >= 180, boxes["pane"])
    check("converter is compact: <= 200px tall", boxes["conv"]["h"] <= 200, boxes["conv"])
    check("converter fits above the fold", boxes["conv"]["b"] < boxes["vh"], boxes)
    check("comparison cards are visible in the first 1280x800 screen",
          boxes["cmp"]["t"] < boxes["vh"] - 120 and boxes["card"]["b"] <= boxes["vh"] + 1, boxes)

    # ---- default state: dropdowns + a collapsed all-units table
    st = pg.evaluate("window.__unitlab.state()")
    check("default category is mass flow with the photo's 604 ton(US)/hr",
          st["cat"] == "massflow" and st["cats"]["massflow"]["from"] == "ton(US)/h"
          and st["cats"]["massflow"]["to"] == "t/h" and st["cats"]["massflow"]["raw"] == "604", st["cats"])
    check("base unit dropdown shows symbol + badge + name",
          pg.inner_text("#fromSym") == "ton(US)/h" and pg.inner_text("#fromBadge").strip() == "FPS"
          and "숏톤" in pg.inner_text("#fromName"),
          (pg.inner_text("#fromSym"), pg.inner_text("#fromBadge"), pg.inner_text("#fromName")))
    check("result unit dropdown shows symbol + badge + name",
          pg.inner_text("#toSym") == "t/h" and pg.inner_text("#toBadge").strip() == "MKS",
          (pg.inner_text("#toSym"), pg.inner_text("#toBadge")))
    check("all-units table is collapsed by default",
          pg.get_attribute("#allUnitsBtn", "aria-expanded") == "false" and pg.locator("#allUnits").is_hidden())
    check("…and renders no unit list while collapsed", pg.locator("#toList .urow").count() == 0,
          pg.locator("#toList .urow").count())

    # ---- big value + exponential notation (5.4794E+002 as in the photo)
    check("big value is the selected result unit",
          approx(pg.input_value("#toVal"), 547.93958, 1e-8), pg.input_value("#toVal"))
    check("exponential notation next to the value", pg.inner_text("#toExp") == "5.4794E+002", pg.inner_text("#toExp"))

    # ---- dropdown opens with symbol, badge and both names, search + keyboard
    pg.click("#fromPick")
    pg.wait_for_timeout(200)
    check("dropdown opens a listbox", pg.locator("#uPop").is_visible() and pg.locator("#uPop [role=option]").count() == 10,
          pg.locator("#uPop [role=option]").count())
    opts = pg.eval_on_selector_all("#uPop .upop-o", """e=>e.map(o=>({
        sym:o.querySelector('.upop-sym').textContent,
        badge:(o.querySelector('.badge')||{}).textContent,
        name:o.querySelector('.upop-name').textContent,
        on:o.getAttribute('aria-selected')}))""")
    check("every option carries symbol, system badge and name",
          all(o["sym"] and o["badge"] and o["name"] for o in opts), opts[:3])
    check("the current unit is marked in the dropdown",
          [o["sym"] for o in opts if o["on"] == "true"] == ["ton(US)/h"], opts)
    check("long unit lists get a search field", pg.locator("#upopQ").is_visible())
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(150)
    check("Escape closes the dropdown", pg.locator("#uPop").is_hidden())
    check("…and returns focus to the trigger", pg.evaluate("document.activeElement.id") == "fromPick",
          pg.evaluate("document.activeElement.id"))

    # keyboard: Enter opens, arrows move, Enter selects
    pg.focus("#fromPick")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(200)
    pg.keyboard.press("ArrowDown")
    pg.keyboard.press("ArrowDown")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(250)
    check("keyboard selects a unit from the dropdown", pg.inner_text("#fromSym") == "kg/min",
          pg.inner_text("#fromSym"))
    check("…closing the dropdown after a keyboard pick", pg.locator("#uPop").is_hidden())
    pick_unit(pg, "from", "ton(US)/h")
    check("dropdown pick restores the base unit", pg.inner_text("#fromSym") == "ton(US)/h", pg.inner_text("#fromSym"))

    # ---- the all-units table: open, values, V1.35 parity
    open_table(pg)
    check("table toggle expands the all-units table",
          pg.get_attribute("#allUnitsBtn", "aria-expanded") == "true" and pg.locator("#allUnits").is_visible())
    check("table lists every unit of the category", pg.locator("#toList .urow[data-unit]").count() == 10,
          pg.locator("#toList .urow[data-unit]").count())
    check("table marks the result unit", pg.locator("#toList .urow.on").get_attribute("data-unit") == "t/h",
          pg.locator("#toList .urow.on").get_attribute("data-unit"))
    check("table marks the base unit", pg.locator("#toList .urow.isbase").get_attribute("data-unit") == "ton(US)/h",
          pg.locator("#toList .urow.isbase").get_attribute("data-unit"))
    check("table row values are editable", pg.locator("#toList .u-val[data-edit=\"t/h\"]").count() == 1)

    vals = table_values(pg)
    check("V1.35: ton(US)/hr → kg/sec 152.2055", approx(vals.get("kg/s"), 152.20544, 1e-7), vals.get("kg/s"))
    check("V1.35: → kg/min 9132.326", approx(vals.get("kg/min"), 9132.3264, 1e-7), vals.get("kg/min"))
    check("V1.35: → kg/hr 547940", approx(vals.get("kg/h"), 547939.58, 1e-8), vals.get("kg/h"))
    check("V1.35: → g/sec 152205.5", approx(vals.get("g/s"), 152205.44, 1e-8), vals.get("g/s"))
    check("V1.35: → ton/hr 547.9397", approx(vals.get("t/h"), 547.93958, 1e-8), vals.get("t/h"))
    check("V1.35: → lbm/sec 335.5556", approx(vals.get("lbm/s"), 335.55556, 1e-7), vals.get("lbm/s"))
    check("V1.35: → lbm/min 20133.33", approx(vals.get("lbm/min"), 20133.3333, 1e-7), vals.get("lbm/min"))
    check("V1.35: → lbm/hr 1208000", approx(vals.get("lbm/h"), 1208000, 1e-9), vals.get("lbm/h"))
    check("V1.35: the from value itself is shown in the table", vals.get("ton(US)/h") == "604", vals.get("ton(US)/h"))

    # ---- switch units from the table: symbol → result unit, 기준 → base unit
    pg.click('#toList [data-sel="kg/h"]')
    pg.wait_for_timeout(200)
    check("table unit click switches the result unit", pg.inner_text("#toSym") == "kg/h", pg.inner_text("#toSym"))
    check("big value follows the new result unit",
          approx(pg.input_value("#toVal"), 547939.58, 1e-8), pg.input_value("#toVal"))
    check("exponential notation follows too", pg.inner_text("#toExp") == "5.4794E+005", pg.inner_text("#toExp"))
    pg.click('#toList [data-base="kg/s"]')
    pg.wait_for_timeout(250)
    check("table 기준 click switches the base unit", pg.inner_text("#fromSym") == "kg/s", pg.inner_text("#fromSym"))
    check("…the result unit is untouched", pg.inner_text("#toSym") == "kg/h", pg.inner_text("#toSym"))
    pick_unit(pg, "from", "ton(US)/h")
    pick_unit(pg, "to", "t/h")
    open_table(pg)

    # ---- swap
    before = pg.evaluate("window.__unitlab.state()")["cats"]["massflow"]
    pg.click("#swapBtn")
    pg.wait_for_timeout(250)
    after = pg.evaluate("window.__unitlab.state()")["cats"]["massflow"]
    check("swap exchanges the two units", after["from"] == before["to"] and after["to"] == before["from"], (before, after))
    check("swap keeps the quantity (604 t/h becomes 547.94 t/h)",
          approx(pg.input_value("#rawIn"), 547.93958, 1e-7), pg.input_value("#rawIn"))
    pg.click("#swapBtn")
    pg.wait_for_timeout(200)

    # ---- reverse: typing in the big value drives the left side
    pick_unit(pg, "from", "kg/s")
    pick_unit(pg, "to", "kg/h")
    raw(pg, "604")
    check("setup: 604 kg/s = 2 174 400 kg/h", approx(pg.input_value("#toVal"), 2174400, 1e-9), pg.input_value("#toVal"))
    pg.fill("#toVal", "")
    pg.type("#toVal", "1000", delay=20)
    pg.wait_for_timeout(250)
    check("editing the big value computes the from value back (1000 kg/h = 0.27778 kg/s)",
          approx(pg.input_value("#rawIn"), 0.27777778, 1e-6), pg.input_value("#rawIn"))
    open_table(pg)
    check("…and refreshes the table rows",
          approx(pg.locator('#toList .u-val[data-edit="t/h"]').input_value(), 1.0, 1e-6),
          pg.locator('#toList .u-val[data-edit="t/h"]').input_value())

    # ---- reverse: typing in any table row
    rowv = pg.locator('#toList .u-val[data-edit="kg/min"]')
    rowv.click()
    rowv.fill("")
    rowv.type("500", delay=20)
    pg.wait_for_timeout(250)
    check("editing a table row makes that unit the result unit", pg.inner_text("#toSym") == "kg/min", pg.inner_text("#toSym"))
    check("…and back-computes the from value (500 kg/min = 8.3333 kg/s)",
          approx(pg.input_value("#rawIn"), 8.3333333, 1e-6), pg.input_value("#rawIn"))

    # ---- multi-number input
    pick_unit(pg, "from", "kg/s")
    raw(pg, "604, 1200, 2500")
    check("multi: chips for every value", pg.locator("#toMulti .mchip").count() == 3,
          pg.locator("#toMulti .mchip").count())
    check("multi: value count label", "3" in pg.inner_text("#valueCount"), pg.inner_text("#valueCount"))
    open_table(pg)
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
    open_table(pg)
    pg.click('#toList .urow[data-unit="t/h"] .copy')
    pg.wait_for_timeout(250)
    clip = pg.evaluate("navigator.clipboard.readText()")
    check("copy a table row value", clip.strip() == pg.locator('#toList .u-val[data-edit="t/h"]').input_value(), clip)
    check("copy shows a toast", pg.locator("#toast.on").count() == 1)
    pg.click("#copyBig")
    pg.wait_for_timeout(250)
    check("copy the big result value",
          pg.evaluate("navigator.clipboard.readText()").strip() == pg.input_value("#toVal"))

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
    fps = pg.eval_on_selector_all("#toList .urow[data-unit]", "e=>e.map(x=>x.dataset.unit)")
    check("FPS filter shows FPS units of the category", "lbm/s" in fps and "g/s" not in fps, fps)
    check("FPS filter keeps the units in use visible", "kg/s" in fps and "kg/min" in fps, fps)
    pg.click('.chip[data-sys="all"]')
    pg.wait_for_timeout(200)
    check("filter back to all restores every unit",
          pg.locator("#toList .urow[data-unit]").count() == 10, pg.locator("#toList .urow[data-unit]").count())
    close_table(pg)
    check("table toggle collapses again", pg.locator("#allUnits").is_hidden())

    # ---- categories: panel, quick tabs, search
    pick_cat(pg, "temperature")
    check("category panel switches category", pg.evaluate("window.__unitlab.state()")["cat"] == "temperature")
    pg.click("#toPick")
    pg.wait_for_timeout(200)
    check("temperature dropdown offers °C/°F/K/°R", pg.locator("#uPop .upop-o").count() == 4,
          pg.locator("#uPop .upop-o").count())
    pg.click('#uPop [data-pick-sym="°R"]')
    pg.wait_for_timeout(220)
    check("result unit switched to °R", pg.inner_text("#toSym") == "°R", pg.inner_text("#toSym"))

    pg.click('#qtabs [data-quick="pressure"]')
    pg.wait_for_timeout(220)
    check("quick tab switches category", pg.evaluate("window.__unitlab.state()")["cat"] == "pressure")
    raw(pg, "1")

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

    # ---- volumetric flow is named 부피유량, not the bare 유량 (질량유량·몰유량과 구분)
    check("quick tab reads 부피유량",
          pg.locator('#qtabs [data-quick="volflow"]').inner_text().strip() == "부피유량",
          pg.locator('#qtabs [data-quick="volflow"]').inner_text())
    check("category panel reads 부피유량",
          pg.locator('#catPane [data-pick="volflow"]').inner_text().strip() == "부피유량",
          pg.locator('#catPane [data-pick="volflow"]').inner_text())
    check("volflow comparison card reads 부피유량",
          "부피유량" in pg.inner_text('.ccard[data-id="volflow"] .ccard-h'),
          pg.inner_text('.ccard[data-id="volflow"] .ccard-h'))
    pick_cat(pg, "volflow")
    check("converter switches to 부피유량", pg.evaluate("window.__unitlab.state()")["cat"] == "volflow")
    for q in ("유량", "flow rate", "volumetric flow"):
        pg.fill("#q", q)
        pg.wait_for_timeout(320)
        check(f'search "{q}" still offers 부피유량',
              pg.locator('#results [data-open-cat="volflow"]').count() == 1,
              pg.locator("#results").inner_text()[:180])
        pg.fill("#q", "")
        pg.wait_for_timeout(150)
    pick_cat(pg, "pressure")          # leave the state the later checks expect
    pg.wait_for_timeout(200)


    # ---- quick tab customisation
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
    card = pg.locator('.ccard[data-id="temperature"]')
    check("card has a base value field and a base-unit dropdown",
          card.locator("[data-cbase]").count() == 1 and card.locator('[data-act="base"]').count() == 1)
    check("card shows only its pinned units (4 units, base excluded)", card.locator(".cres").count() == 3,
          card.locator(".cres").count())
    card.locator('[data-act="base"]').click()
    pg.wait_for_timeout(250)
    check("card base dropdown opens", pg.locator("#uPop .upop-o").count() == 4,
          pg.locator("#uPop .upop-o").count())
    pg.click('#uPop [data-pick-sym="K"]')
    pg.wait_for_timeout(300)
    check("card base unit changes and keeps the quantity (25 °C = 298.15 K)",
          card.locator('.ccur .usym').inner_text() == "K"
          and approx(card.locator("[data-cbase]").input_value(), 298.15, 1e-6),
          (card.locator('.ccur .usym').inner_text(), card.locator("[data-cbase]").input_value()))
    card.locator('[data-act="base"]').click()
    pg.wait_for_timeout(200)
    pg.click('#uPop [data-pick-sym="°C"]')
    pg.wait_for_timeout(300)
    card.locator('.cres-u[data-set="°F"]').click()
    pg.wait_for_timeout(250)
    check("card row symbol makes that unit the base (25 °C → 77 °F)",
          card.locator('.ccur .usym').inner_text() == "°F"
          and approx(card.locator("[data-cbase]").input_value(), 77, 1e-6),
          (card.locator('.ccur .usym').inner_text(), card.locator("[data-cbase]").input_value()))
    card.locator('[data-act="base"]').click()
    pg.wait_for_timeout(200)
    pg.click('#uPop [data-pick-sym="°C"]')
    pg.wait_for_timeout(300)
    card.locator('.cval').click()
    card.locator('.cval').fill("")
    card.locator('.cval').type("100", delay=15)
    pg.wait_for_timeout(250)
    check("card converts independently (100 °C = 212 °F)",
          approx(card.locator('.cres[data-unit="°F"] .u-val').input_value(), 212, 1e-9),
          card.locator('.cres[data-unit="°F"] .u-val').input_value())
    card.locator('[data-act="all"]').click()
    pg.wait_for_timeout(250)
    check("card expands to every unit", card.locator(".cres").count() == 3, card.locator(".cres").count())
    check("…and offers to collapse again", "접기" in card.locator('[data-act="all"]').inner_text(),
          card.locator('[data-act="all"]').inner_text())
    card.locator('[data-act="all"]').click()
    pg.wait_for_timeout(200)
    card.locator('.cval').click()
    card.locator('.cval').fill("")
    card.locator('.cval').type("25, 100", delay=12)
    pg.wait_for_timeout(300)
    check("card accepts several values at once", card.locator(".cval-ro").count() == 3,
          card.locator(".cval-ro").count())
    card.locator('.cval').click()
    card.locator('.cval').fill("")
    card.locator('.cval').type("25", delay=12)
    pg.wait_for_timeout(250)

    pg.click("#cmpAdd")
    pg.wait_for_timeout(250)
    check("add-card dialog opens", pg.locator("#cmpAddDlg[open]").count() == 1)
    pg.fill("#cmpAddQ", "엔탈피")
    pg.wait_for_timeout(200)
    pg.click('#cmpAddList [data-catadd="enthalpy"]')
    pg.wait_for_timeout(300)
    check("comparison card added", pg.locator(".ccard").count() == 4, pg.locator(".ccard").count())
    card = pg.locator('.ccard[data-id="enthalpy"]')
    check("new card shows its default units", card.locator(".cres").count() == 3, card.locator(".cres").count())
    card.locator('.cval').click()
    card.locator('.cval').fill("")
    card.locator('.cval').type("100", delay=15)
    pg.wait_for_timeout(250)
    check("card converts independently (100 kJ/kg = 23.8846 kcal/kg)",
          approx(card.locator('.cres[data-unit="kcal/kg"] .u-val').input_value(), 23.88459, 1e-5),
          card.locator('.cres[data-unit="kcal/kg"] .u-val').input_value())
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
    check("EN column titles", "from" in pg.inner_text(".cside-from .cside-t").lower(),
          pg.inner_text(".cside-from .cside-t"))
    check("EN unit labels", "Base unit" in pg.inner_text("#fromPick"), pg.inner_text("#fromPick"))
    check("EN quick tab label", pg.locator('#qtabs [data-quick="pressure"]').inner_text().strip() == "Pressure",
          pg.locator('#qtabs [data-quick="pressure"]').inner_text())
    pg.click("#langBtn")
    pg.wait_for_timeout(250)
    check("back to KO", "변환 전" in pg.inner_text(".cside-from .cside-t"))
    pg.click("#themeBtn")
    pg.wait_for_timeout(200)
    check("dark theme applied", pg.eval_on_selector("html", "e=>e.dataset.theme") == "dark")
    pg.screenshot(path=ROOT + "/shots/v21-desktop-dark.png")
    pg.click("#themeBtn")
    pg.wait_for_timeout(150)

    # ---- persistence of the converter state (including the table state)
    pick_cat(pg, "enthalpy")
    raw(pg, "1234")
    open_table(pg)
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
    check("the expanded table state survives too",
          pg.get_attribute("#allUnitsBtn", "aria-expanded") == "true")
    close_table(pg)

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
    check("cache version bumped to v2.1.1", any("v2.1.1" in k for k in cachev), cachev)

    pg.wait_for_timeout(800)
    ctx.set_offline(True)
    pg.reload(wait_until="load")
    pg.wait_for_timeout(700)
    check("offline reload still renders the converter", pg.locator(".conv").count() == 1)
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
    shot.wait_for_timeout(900)
    shot.screenshot(path=f"{DL}/unitlab-v21-desktop-1280x800.png")
    shot.screenshot(path=ROOT + "/shots/v21-desktop-final.png")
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
        return {from: [r('.cside-from').top, r('.cside-from').bottom],
                to: [r('.cside-to').top, r('.cside-to').bottom],
                paneHidden: getComputedStyle(document.querySelector('.catpane')).display};
    }""")
    check("mobile: from/to stack vertically", mb["to"][0] >= mb["from"][1] - 2, mb)
    check("mobile: the category panel becomes a dialog", mb["paneHidden"] == "none", mb["paneHidden"])

    small = m.evaluate("""() => [...document.querySelectorAll('button, .chip, select, .u-val, .qtab, .cval')]
        .filter(e=>e.offsetParent)
        .filter(e=>e.getBoundingClientRect().height < 33)
        .map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height))""")
    check("mobile: every control >= 33px tall", not small, small)

    m.locator("#fromPick").tap()
    m.wait_for_timeout(300)
    check("mobile: dropdown opens with every unit", m.locator("#uPop .upop-o").count() == 10,
          m.locator("#uPop .upop-o").count())
    fits = m.evaluate("""() => { const r = document.querySelector('#uPop').getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight; }""")
    check("mobile: dropdown fits inside the screen", fits)
    m.locator('#uPop [data-pick-sym="kg/h"]').tap()
    m.wait_for_timeout(250)
    check("mobile: tapping an option switches the unit", m.inner_text("#fromSym") == "kg/h", m.inner_text("#fromSym"))
    inp = m.locator("#rawIn")
    inp.tap()
    inp.fill("150")
    m.wait_for_timeout(250)
    check("mobile: conversion updates (150 kg/h = 0.15 t/h)",
          approx(m.locator("#toVal").input_value(), 0.15, 1e-9),
          m.locator("#toVal").input_value())

    m.locator("#toPick").tap()
    m.wait_for_timeout(250)
    m.locator('#uPop [data-pick-sym="kg/s"]').tap()
    m.wait_for_timeout(250)
    check("mobile: result unit dropdown works", m.inner_text("#toSym") == "kg/s", m.inner_text("#toSym"))
    check("mobile: 150 kg/h = 0.0416667 kg/s",
          approx(m.locator("#toVal").input_value(), 0.041666667, 1e-6), m.locator("#toVal").input_value())

    # mobile all-units table
    m.locator("#allUnitsBtn").tap()
    m.wait_for_timeout(300)
    check("mobile: all-units table opens", m.locator("#toList .urow[data-unit]").count() == 10,
          m.locator("#toList .urow[data-unit]").count())
    check("mobile: no overflow with the table open",
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
    m.locator("#allUnitsBtn").tap()
    m.wait_for_timeout(200)

    # mobile category sheet
    m.locator("#catOpen").tap()
    m.wait_for_timeout(300)
    check("mobile: category sheet opens", m.locator("#catDlg[open]").count() == 1)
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
    m.locator("#allUnitsBtn").tap()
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
    ms.wait_for_timeout(900)
    ms.screenshot(path=f"{DL}/unitlab-v21-mobile-390x844.png")
    ms.screenshot(path=ROOT + "/shots/v21-mobile-final.png")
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
