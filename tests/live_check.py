#!/usr/bin/env python3
"""Live (GitHub Pages) verification for UnitLab v2.1.

Checks the deployed site — not the local files — for console/page errors, the
compact converter with base/result dropdowns, the collapsed all-units table,
the V1.35 parity numbers, quick tabs, the saturation tool, overflow at two
widths, the manifest, the service worker and the v2.1.1 cache.

Run after Pages has rebuilt:  python3 tests/live_check.py
"""
import os, sys, time

LIBS = "/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu"
if os.path.isdir(LIBS):
    os.environ["LD_LIBRARY_PATH"] = LIBS + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright

URL = "https://jyk3220-hash.github.io/unit-converter/?cb=%d" % int(time.time())
fails = []


def check(n, c, d=""):
    if not c:
        fails.append((n, d))
    print(("PASS  " if c else "FAIL  ") + n + (("  — " + str(d)[:220]) if not c else ""))


def approx(a, b, tol=1e-6):
    try:
        return abs(float(a) - float(b)) <= tol * max(1, abs(float(b)))
    except Exception:
        return False


with sync_playwright() as p:
    b = p.chromium.launch()
    for label, vp, mobile in [("live desktop 1280x800", {"width": 1280, "height": 800}, False),
                              ("live mobile 390x844", {"width": 390, "height": 844}, True)]:
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1,
                            is_mobile=mobile, has_touch=mobile, locale="ko-KR")
        pg = ctx.new_page()
        errs, cons, bad_resp = [], [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
        pg.on("response", lambda r: bad_resp.append((r.status, r.url)) if r.status >= 400 else None)
        pg.goto(URL, wait_until="load")
        pg.wait_for_timeout(1500)

        check(f"{label}: no page errors", not errs, errs)
        check(f"{label}: no console errors", not cons, cons)
        check(f"{label}: no failed requests", not bad_resp, bad_resp[:3])
        check(f"{label}: 60 categories / 440 units",
              pg.evaluate("window.__unitlab.cats") == 60 and pg.evaluate("window.__unitlab.units") == 440,
              (pg.evaluate("window.__unitlab.cats"), pg.evaluate("window.__unitlab.units")))
        check(f"{label}: version badge v2.1.1", pg.inner_text(".ver").strip() == "v2.1.1", pg.inner_text(".ver"))
        check(f"{label}: 7 quick tabs on a first visit",
              pg.locator("#qtabs [data-quick]").count() == 7, pg.locator("#qtabs [data-quick]").count())
        check(f"{label}: comparison cards present", pg.locator(".ccard").count() == 3,
              pg.locator(".ccard").count())

        # compact converter: dropdowns, collapsed table
        check(f"{label}: base/result unit dropdowns show the photo's units",
              pg.inner_text("#fromSym") == "ton(US)/h" and pg.inner_text("#toSym") == "t/h",
              (pg.inner_text("#fromSym"), pg.inner_text("#toSym")))
        check(f"{label}: all-units table collapsed by default",
              pg.get_attribute("#allUnitsBtn", "aria-expanded") == "false" and pg.locator("#allUnits").is_hidden())
        conv_h = pg.evaluate("Math.round(document.querySelector('.conv').getBoundingClientRect().height)")
        conv_limit = 380 if mobile else 220
        check(f"{label}: converter stays compact (<= {conv_limit}px)", conv_h <= conv_limit, conv_h)

        # V1.35 parity through the live UI: 604 ton(US)/hr → ton/hr
        check(f"{label}: 604 ton(US)/hr → 547.94 ton/hr",
              approx(pg.input_value("#toVal"), 547.93958, 1e-7), pg.input_value("#toVal"))
        check(f"{label}: exponential form 5.4794E+002", pg.inner_text("#toExp") == "5.4794E+002",
              pg.inner_text("#toExp"))

        # open the dropdown on the live site and pick a unit
        pg.evaluate("window.__unitlab.setCat('pressure')")
        pg.wait_for_timeout(300)
        pg.click("#fromPick")
        pg.wait_for_timeout(350)
        check(f"{label}: dropdown lists the pressure units",
              pg.locator("#uPop .upop-o").count() == pg.evaluate("UC.cat('pressure').units.length"),
              pg.locator("#uPop .upop-o").count())
        pg.click('#uPop [data-pick-sym="bar"]')
        pg.wait_for_timeout(300)
        pg.click("#toPick")
        pg.wait_for_timeout(300)
        pg.click('#uPop [data-pick-sym="Pa"]')
        pg.wait_for_timeout(300)
        pg.fill("#rawIn", "")
        pg.type("#rawIn", "1", delay=25)
        pg.wait_for_timeout(350)
        check(f"{label}: 1 bar → 100000 Pa", approx(pg.input_value("#toVal"), 100000, 1e-9),
              pg.input_value("#toVal"))

        # the collapsed table still holds every unit
        pg.click("#allUnitsBtn")
        pg.wait_for_timeout(400)
        check(f"{label}: all-units table opens with every unit",
              pg.locator("#toList .urow[data-unit]").count() == pg.evaluate("UC.cat('pressure').units.length"),
              pg.locator("#toList .urow[data-unit]").count())

        # saturation tool on the live site
        pg.click("#steamBtn")
        pg.wait_for_timeout(400)
        check(f"{label}: saturation 100 °C → 101.4 kPa", "101.4" in pg.inner_text("#stP"), pg.inner_text("#stP"))
        pg.keyboard.press("Escape")

        ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check(f"{label}: no horizontal overflow", ov <= 0, ov)
        man = pg.evaluate("""async () => { const r = await fetch('manifest.webmanifest'); const j = await r.json();
            return {s:r.status, icons:j.icons.length}; }""")
        check(f"{label}: manifest", man["s"] == 200 and man["icons"] == 3, man)
        sw = pg.evaluate("""async () => { if(!('serviceWorker' in navigator)) return 'none';
            const r = await navigator.serviceWorker.getRegistration(); return r ? 'registered' : 'none'; }""")
        check(f"{label}: service worker", sw == "registered", sw)
        cache = pg.evaluate("async () => await caches.keys()")
        check(f"{label}: v2.1.1 cache installed", any("v2.1.1" in k for k in cache), cache)

        pg.screenshot(path=f"/workspace/work/unit-converter/shots/live-{'mobile' if mobile else 'desktop'}.png")
        ctx.close()
    b.close()

print(f"\n=== live: {len(fails)} failures ===")
for n, d in fails:
    print(" -", n, "|", d)
sys.exit(1 if fails else 0)
