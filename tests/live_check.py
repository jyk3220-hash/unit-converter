#!/usr/bin/env python3
"""Live (GitHub Pages) verification for UnitLab: console errors, rendering, conversions,
overflow, PWA assets. Run after Pages has rebuilt."""
import os, sys, time
LIBS = "/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu"
if os.path.isdir(LIBS):
    os.environ["LD_LIBRARY_PATH"] = LIBS + ":" + os.environ.get("LD_LIBRARY_PATH", "")
from playwright.sync_api import sync_playwright

URL = "https://jyk3220-hash.github.io/unit-converter/?cb=%d" % int(time.time())
fails = []
def check(n, c, d=""):
    if not c: fails.append((n, d))
    print(("PASS  " if c else "FAIL  ") + n + (("  — " + str(d)[:200]) if not c else ""))

def approx(a, b, tol=1e-6):
    try: return abs(float(a) - float(b)) <= tol * max(1, abs(float(b)))
    except Exception: return False

with sync_playwright() as p:
    b = p.chromium.launch()
    for label, vp, mobile in [("live desktop 1280x800", {"width":1280,"height":800}, False),
                              ("live mobile 390x844", {"width":390,"height":844}, True)]:
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1,
                            is_mobile=mobile, has_touch=mobile, locale="ko-KR")
        pg = ctx.new_page()
        errs, cons, bad_resp = [], [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
        pg.on("response", lambda r: bad_resp.append((r.status, r.url)) if r.status >= 400 else None)
        pg.goto(URL, wait_until="load"); pg.wait_for_timeout(1200)
        check(f"{label}: no page errors", not errs, errs)
        check(f"{label}: no console errors", not cons, cons)
        check(f"{label}: no failed requests", not bad_resp, bad_resp[:3])
        check(f"{label}: 4 panels", pg.locator(".panel").count() == 4, pg.locator(".panel").count())
        check(f"{label}: 25 cats / 213 units",
              pg.evaluate("window.__unitlab.cats") == 25 and pg.evaluate("window.__unitlab.units") == 213)
        # conversion through the UI
        inp = pg.locator('.panel[data-id="pressure"] .u-val[data-unit="bar"]')
        inp.click(); inp.fill(""); inp.type("1")
        pg.wait_for_timeout(250)
        pa = pg.locator('.panel[data-id="pressure"] .u-val[data-unit="Pa"]').input_value()
        check(f"{label}: 1 bar → 100000 Pa", approx(pa, 100000, 1e-9), pa)
        ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check(f"{label}: no horizontal overflow", ov <= 0, ov)
        man = pg.evaluate("""async () => { const r = await fetch('manifest.webmanifest'); const j = await r.json();
            return {s:r.status, icons:j.icons.length}; }""")
        check(f"{label}: manifest", man["s"] == 200 and man["icons"] == 3, man)
        sw = pg.evaluate("""async () => { if(!('serviceWorker' in navigator)) return 'none';
            const r = await navigator.serviceWorker.getRegistration(); return r ? 'registered' : 'none'; }""")
        check(f"{label}: service worker", sw == "registered", sw)
        if mobile:
            pg.screenshot(path="/workspace/work/unit-converter/shots/live-mobile.png")
        else:
            pg.screenshot(path="/workspace/work/unit-converter/shots/live-desktop.png")
        ctx.close()
    b.close()

print(f"\n=== live: {len(fails)} failures ===")
for n, d in fails: print(" -", n, "|", d)
sys.exit(1 if fails else 0)
