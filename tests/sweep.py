#!/usr/bin/env python3
"""UnitLab full-catalogue sweep: every category on screen at once, every panel rendered,
value conversion cross-checked against the engine, overflow + console checked at 5 widths."""
import os, http.server, socketserver, threading, functools, json, sys

LIBS = "/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu"
if os.path.isdir(LIBS):
    os.environ["LD_LIBRARY_PATH"] = LIBS + ":" + os.environ.get("LD_LIBRARY_PATH", "")
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/unit-converter"; os.chdir(ROOT)
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(socketserver.TCPServer): allow_reuse_address = True
srv = Q(("127.0.0.1", 8961), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:8961/index.html"

fails = []
def check(name, cond, detail=""):
    if not cond: fails.append((name, detail))
    print(("PASS  " if cond else "FAIL  ") + name + (("  — " + str(detail)[:200]) if not cond else ""))

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    pg = ctx.new_page()
    errs, cons = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    pg.goto(URL, wait_until="load"); pg.wait_for_timeout(500)

    cats = pg.evaluate("window.UC.cats.map(c=>({id:c.id, defaults:c.defaults, units:c.units.length, base:c.base.sym}))")
    state = {
        "lang": "ko", "theme": "light", "sig": "auto", "system": "all",
        "panels": [{"id": c["id"], "mode": "single", "pinned": c["defaults"],
                    "input": {"unit": c["defaults"][0], "raw": "12.5"},
                    "batch": {"raw": "", "base": c["defaults"][0]}} for c in cats]
    }
    pg.evaluate("s => localStorage.setItem('unitlab.state.v1', s)", json.dumps(state, ensure_ascii=False))
    pg.reload(wait_until="load"); pg.wait_for_timeout(900)

    check("all categories rendered", pg.locator(".panel").count() == 25, pg.locator(".panel").count())
    check("no page errors", not errs, errs)
    check("no console errors", not cons, cons)

    # each panel: row count equals pinned count, and every displayed value matches the engine
    report = pg.evaluate("""() => {
        const out = [];
        for (const c of window.UC.cats) {
            const el = document.querySelector('.panel[data-id="' + c.id + '"]');
            if (!el) { out.push({id:c.id, error:'missing panel'}); continue; }
            const rows = [...el.querySelectorAll('.urow')];
            const vals = rows.map(r => ({sym: r.dataset.unit, v: r.querySelector('.u-val').value}));
            out.push({id:c.id, cat:c, rows: rows.length, vals: vals, pinned: c.defaults.length});
        }
        return out;
    }""")
    bad = []
    for r in report:
        if "error" in r: bad.append(r); continue
        if r["rows"] != r["pinned"]: bad.append({"id": r["id"], "why": "row count", "got": r["rows"], "want": r["pinned"]})
        for cell in r["vals"]:
            expect = pg.evaluate("a => window.UC.format(window.UC.convert(a[0], a[1], a[2], 12.5), 'auto')",
                                 [r["id"], r["cat"]["defaults"][0], cell["sym"], cell["v"]])
            if cell["v"] != expect:
                bad.append({"id": r["id"], "unit": cell["sym"], "got": cell["v"], "want": expect})
    check("every panel converts 12.5 correctly", not bad, bad[:6])

    # all units of a category visible when everything is pinned (spot-check the largest: length 13)
    pg.evaluate("""() => {
        const s = JSON.parse(localStorage.getItem('unitlab.state.v1'));
        const len = window.UC.cat('length');
        s.panels.find(p => p.id === 'length').pinned = len.units.map(u => u.sym);
        const pr = window.UC.cat('pressure');
        s.panels.find(p => p.id === 'pressure').pinned = pr.units.map(u => u.sym);
        localStorage.setItem('unitlab.state.v1', JSON.stringify(s));
    }""")
    pg.reload(wait_until="load"); pg.wait_for_timeout(700)
    check("length panel shows all 13 units",
          pg.locator('.panel[data-id="length"] .urow').count() == 13,
          pg.locator('.panel[data-id="length"] .urow').count())
    check("pressure panel shows all 14 units",
          pg.locator('.panel[data-id="pressure"] .urow').count() == 14,
          pg.locator('.panel[data-id="pressure"] .urow').count())

    # negative + exponent + big/small input through the UI
    pg.set_viewport_size({"width": 1280, "height": 800})
    first = pg.locator('.panel[data-id="length"] .u-val').first
    for raw, want_sym, want in [("-273.15", "ft", None), ("1e6", "mi", None), ("0.000001", "in", None)]:
        first.click(); first.fill(raw); pg.wait_for_timeout(120)
        got = pg.evaluate("""() => {
            const el = document.querySelector('.panel[data-id="length"]');
            const inp = el.querySelector('.u-val');
            const m = [...el.querySelectorAll('.urow')].find(r => r.dataset.unit === 'mi').querySelector('.u-val');
            return m.value;
        }""")
        exp = pg.evaluate("r => { const v = Number(r); const u = window.UC.cat('length'); "
                          "return window.UC.format(window.UC.convert('length', u.defaults[0], 'mi', v), 'auto'); }", raw)
        check(f"input {raw} m → mi = {exp}", got == exp, got)

    for w, hh in [(1440, 900), (1280, 800), (768, 1024), (412, 915), (360, 780)]:
        pg.set_viewport_size({"width": w, "height": hh}); pg.wait_for_timeout(250)
        ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check(f"no horizontal overflow @{w} (all panels)", ov <= 0, ov)

    # duplicate ids / overlapping panels sanity: grid columns at 1280 == 3
    pg.set_viewport_size({"width": 1280, "height": 800}); pg.wait_for_timeout(200)
    cols = pg.evaluate("getComputedStyle(document.getElementById('grid')).gridTemplateColumns.trim().split(/\\s+/).length")
    check("desktop grid is 3 columns", cols == 3, cols)
    pg.set_viewport_size({"width": 390, "height": 844}); pg.wait_for_timeout(200)
    cols = pg.evaluate("getComputedStyle(document.getElementById('grid')).gridTemplateColumns.trim().split(/\\s+/).length")
    check("mobile grid is 1 column", cols == 1, cols)

    pg.set_viewport_size({"width": 1440, "height": 2400}); pg.wait_for_timeout(300)
    pg.screenshot(path="shots/all-panels.png")
    pg.set_viewport_size({"width": 390, "height": 844}); pg.wait_for_timeout(300)
    pg.screenshot(path="shots/all-panels-mobile.png")
    ctx.close(); b.close()
srv.shutdown()

print(f"\n=== sweep: {len(fails)} failures ===")
for n, d in fails: print(" -", n, "|", d)
sys.exit(1 if fails else 0)
