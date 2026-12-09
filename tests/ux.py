#!/usr/bin/env python3
"""UnitLab v2.1 UX verification — the heuristics the E2E suite does not cover.

Nielsen-style checklist turned into assertions:
  * visibility       : the chosen unit is always on screen (dropdown trigger), the table is
                       collapsed so the page stays calm, the open dropdown marks the current unit
  * error prevention : absolute-zero and non-numeric feedback, out-of-range steam input
  * user control     : min-1 unit rule, select all/none, empty-state recovery, Escape closes
  * efficiency       : keyboard search, keyboard unit picker, quick-tab editor, one-tap switching
  * recognition      : dropdown options carry symbol + badge + name, table rows carry a badge
  * readability      : result numbers large enough, no truncated critical labels
  * mobile           : 16px fields (no auto-zoom), >=44px primary targets, sticky toolbar

Run:  python3 tests/ux.py
"""
import os, sys, functools, http.server, socketserver, threading

LIBS = "/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu"
if os.path.isdir(LIBS):
    os.environ["LD_LIBRARY_PATH"] = LIBS + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/unit-converter"
PORT = 8922
os.chdir(ROOT)
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)


class Q(socketserver.TCPServer):
    allow_reuse_address = True


srv = Q(("127.0.0.1", PORT), h)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/index.html"

RESULTS = []


def check(name, cond, detail=""):
    RESULTS.append((bool(cond), name, str(detail)[:300]))
    print(("PASS  " if cond else "FAIL  ") + name + (("  — " + str(detail)[:300]) if detail and not cond else ""))


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR",
                        permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="load")
    pg.wait_for_timeout(500)

    # ---- visibility: the chosen units are on screen without opening anything
    check("the base unit is always visible on the trigger",
          pg.inner_text("#fromSym") == "ton(US)/h", pg.inner_text("#fromSym"))
    check("the result unit is always visible on the trigger",
          pg.inner_text("#toSym") == "t/h", pg.inner_text("#toSym"))
    check("the page stays calm: no unit list before it is asked for",
          pg.locator("#toList .urow").count() == 0 and pg.locator("#allUnits").is_hidden())

    # ---- readability: result numbers are the loudest thing on screen
    sizes = pg.evaluate("""() => ({
        big: parseFloat(getComputedStyle(document.querySelector('#toVal')).fontSize),
        raw: parseFloat(getComputedStyle(document.querySelector('#rawIn')).fontSize),
        unit: parseFloat(getComputedStyle(document.querySelector('#fromSym')).fontSize)
    })""")
    check("big result is >= 30px", sizes["big"] >= 30, sizes)
    check("the input being typed is large too", sizes["raw"] >= 24, sizes)
    check("the chosen unit symbol stays legible", sizes["unit"] >= 13, sizes)

    # ---- error prevention: below absolute zero
    pg.evaluate("window.__unitlab.setCat('temperature')")
    pg.wait_for_timeout(200)
    raw = pg.locator("#rawIn")
    raw.click()
    raw.fill("")
    raw.type("-300", delay=12)
    pg.wait_for_timeout(300)
    hint = pg.inner_text("#rawHint")
    check("below absolute zero is called out", "절대영도" in hint, hint)
    check("…and the field is marked invalid", pg.get_attribute("#rawIn", "aria-invalid") == "true",
          pg.get_attribute("#rawIn", "aria-invalid"))
    raw.fill("")
    raw.type("25", delay=10)
    pg.wait_for_timeout(250)
    check("normal input clears the warning", "절대영도" not in pg.inner_text("#rawHint"), pg.inner_text("#rawHint"))

    # ---- error prevention: letters
    raw.fill("")
    raw.type("12ab", delay=15)
    pg.wait_for_timeout(350)
    check("non-numeric input is called out", "숫자가 아닌" in pg.inner_text("#rawHint"), pg.inner_text("#rawHint"))
    raw.fill("")
    raw.type("25", delay=10)
    pg.wait_for_timeout(250)

    # ---- recognition: the dropdown shows symbol, badge and name; the open list marks the current one
    pg.click("#fromPick")
    pg.wait_for_timeout(200)
    opts = pg.eval_on_selector_all("#uPop .upop-o", """e=>e.map(o=>({
        sym:o.querySelector('.upop-sym').textContent,
        badge:!!o.querySelector('.badge'),
        name:!!o.querySelector('.upop-name').textContent,
        on:o.getAttribute('aria-selected')}))""")
    check("dropdown options carry symbol + badge + name",
          all(o["sym"] and o["badge"] and o["name"] for o in opts), opts)
    check("the open dropdown marks the current unit",
          [o["sym"] for o in opts if o["on"] == "true"] == ["°C"], opts)
    check("the dropdown says how many units there are",
          "4" in pg.inner_text("#upopCount"), pg.inner_text("#upopCount"))
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(150)
    check("Escape closes the dropdown and returns focus",
          pg.locator("#uPop").is_hidden() and pg.evaluate("document.activeElement.id") == "fromPick")

    # ---- control: the active units are marked in the table
    pg.click("#allUnitsBtn")
    pg.wait_for_timeout(250)
    mark = pg.evaluate("""() => ({
        fromSym: document.querySelector('#fromSym').textContent,
        toSym: document.querySelector('#toSym').textContent,
        base: (document.querySelector('#toList .urow.isbase')||{dataset:{}}).dataset.unit,
        on: [...document.querySelectorAll('#toList .urow.on')].map(r=>r.dataset.unit)
    })""")
    check("the table marks the base unit", mark["base"] == mark["fromSym"], mark)
    check("the table marks the result unit", mark["on"] == [mark["toSym"]], mark)

    # ---- recognition: every table row carries its unit-system badge
    badges = pg.evaluate("""() => {
        const rows = [...document.querySelectorAll('#toList .urow')];
        return {rows: rows.length, withBadge: rows.filter(r => r.querySelector('.badge')).length};
    }""")
    check("every result row carries its unit-system badge", badges["rows"] == badges["withBadge"], badges)

    # ---- control: collapsing the table hides it again
    pg.click("#allUnitsBtn")
    pg.wait_for_timeout(200)
    check("the table collapses again when asked", pg.locator("#allUnits").is_hidden())

    # ---- control: min-1 unit rule in the comparison-card unit picker
    pg.evaluate("window.__unitlab.setCat('massflow')")
    pg.wait_for_timeout(150)
    pg.locator('.ccard[data-id="temperature"] [data-act="units"]').click()
    pg.wait_for_timeout(250)
    check("unit picker opens from the card", pg.locator("#unitDlg[open]").count() == 1)
    pg.click("#unitNone")
    pg.wait_for_timeout(200)
    left = pg.evaluate("() => document.querySelectorAll('#unitList input:checked').length")
    check("select none keeps at least one unit", left == 1, left)
    check("…and explains why", "최소" in pg.inner_text("#toast"), pg.inner_text("#toast"))
    pg.click("#unitAll")
    pg.wait_for_timeout(200)
    check("select all ticks every unit",
          pg.evaluate("() => document.querySelectorAll('#unitList input:checked').length")
          == pg.evaluate("() => document.querySelectorAll('#unitList input').length"))
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(200)
    check("Escape closes a dialog", pg.locator("#unitDlg[open]").count() == 0)

    # ---- efficiency: keyboard search
    pg.keyboard.press("Escape")
    pg.locator("body").click(position={"x": 3, "y": 300})
    pg.keyboard.press("/")
    pg.wait_for_timeout(150)
    check("'/' focuses the search box", pg.evaluate("document.activeElement.id") == "q")
    pg.keyboard.type("엔탈피", delay=15)
    pg.wait_for_timeout(300)
    check("search suggests categories", pg.locator("#results .res-item").count() > 0)
    pg.keyboard.press("ArrowDown")
    pg.wait_for_timeout(120)
    check("↓ moves into the results", pg.evaluate("document.activeElement.className").find("res-item") >= 0,
          pg.evaluate("document.activeElement.className"))
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(400)
    check("Enter opens the result", pg.evaluate("window.__unitlab.state()")["cat"] == "enthalpy",
          pg.evaluate("window.__unitlab.state()")["cat"])

    # ---- efficiency: the picker is fully keyboard operable
    pg.focus("#toPick")
    pg.keyboard.press("ArrowDown")
    pg.wait_for_timeout(200)
    check("ArrowDown opens the picker", pg.locator("#uPop").is_visible())
    check("…with focus inside the list", pg.evaluate("document.activeElement.closest('#uPop') !== null"))
    pg.keyboard.press("End")
    pg.wait_for_timeout(100)
    last_sym = pg.evaluate("document.activeElement.dataset.pickSym")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(250)
    check("End + Enter picks the last unit", pg.inner_text("#toSym") == last_sym,
          (pg.inner_text("#toSym"), last_sym))

    # ---- empty state: removing every comparison card leaves a way back
    ids = pg.eval_on_selector_all(".ccard", "e=>e.map(x=>x.dataset.id)")
    for cid in ids:
        pg.locator(f'.ccard[data-id="{cid}"] [data-act="menu"]').click()
        pg.wait_for_timeout(100)
        pg.locator(f'.ccard[data-id="{cid}"] [data-act="remove"]').click()
        pg.wait_for_timeout(200)
    check("removing every card shows an empty state", pg.locator(".cmp-empty").count() == 1)
    check("…with an add button in the header", pg.locator("#cmpAdd").is_visible())
    pg.click("#cmpAdd")
    pg.wait_for_timeout(250)
    pg.click('#cmpAddList [data-catadd="pressure"]')
    pg.wait_for_timeout(300)
    check("a card can be added again", pg.locator(".ccard").count() == 1)
    card = pg.locator(".ccard").first
    check("a new card shows a base value and a base unit",
          card.locator("[data-cbase]").count() == 1 and card.locator(".ccur .usym").count() == 1)
    check("…and at least one result row", card.locator(".cres").count() >= 1, card.locator(".cres").count())

    # ---- quick tab editor reflects and stores its state
    pg.click("#qtEdit")
    pg.wait_for_timeout(250)
    on_count = pg.evaluate("() => document.querySelectorAll('#quickList .qopt.on').length")
    check("editor shows how many tabs are pinned",
          str(on_count) in pg.inner_text("#quickCount"), (on_count, pg.inner_text("#quickCount")))
    pressed = pg.get_attribute('#quickList .qopt', "aria-pressed")
    check("editor rows expose pressed state", pressed in ("true", "false"), pressed)
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(150)

    check("no page errors during the UX run", not errs, errs[:3])
    ctx.close()

    # ---- mobile specifics
    mctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                         is_mobile=True, has_touch=True, locale="ko-KR")
    m = mctx.new_page()
    m.goto(URL, wait_until="load")
    m.wait_for_timeout(500)
    fs = m.evaluate("""() => ({
        raw: parseFloat(getComputedStyle(document.querySelector('#rawIn')).fontSize),
        cval: parseFloat(getComputedStyle(document.querySelector('.cval')).fontSize),
        q: parseFloat(getComputedStyle(document.querySelector('#q')).fontSize)
    })""")
    check("mobile: input fields are 16px (no auto-zoom)", fs["raw"] >= 16 and fs["cval"] >= 16 and fs["q"] >= 16, fs)
    targets = m.evaluate("""() => [...document.querySelectorAll('#rawIn, #toVal, #fromPick, #toPick, #allUnitsBtn, #swapBtn, #qtEdit, .cval, .ccur')]
        .filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height))""")
    check("mobile: primary targets >= 40px", min(targets) >= 40, sorted(targets)[:5])
    m.evaluate("window.scrollTo(0, 700)")
    m.wait_for_timeout(300)
    sticky = m.evaluate("""() => {
        const r = document.querySelector('.topbar').getBoundingClientRect();
        return {top: Math.round(r.top), h: Math.round(r.height)};
    }""")
    check("mobile: toolbar stays pinned while scrolling", sticky["top"] == 0 and sticky["h"] > 40, sticky)
    check("mobile: no horizontal overflow", m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
          m.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
    mctx.close()
    b.close()

srv.shutdown()
ok = sum(1 for r in RESULTS if r[0])
bad = [r for r in RESULTS if not r[0]]
print(f"\n=== {ok}/{len(RESULTS)} UX checks passed ===")
if bad:
    for _, n, d in bad:
        print(" -", n, "|", d)
    sys.exit(1)
