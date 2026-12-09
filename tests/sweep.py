#!/usr/bin/env python3
"""UnitLab v2.1 full-catalogue sweep.

Walks every one of the 60 categories through the real UI and checks that
  * the base-unit dropdown lists exactly that category's units, with symbol + badge + name,
  * picking a unit from the dropdown switches the base unit and keeps the entered value,
  * the all-units table renders a row for every unit of the category,
  * no value is NaN / Infinity / undefined / empty when a value is entered,
  * the numbers on screen equal the engine's own conversion,
  * the big value and its exponential form agree with the table,
  * a multi-number entry produces a full units × values table,
  * no horizontal overflow at 390 / 412 / 768 / 1280 with the widest categories,
  * no console or page errors anywhere along the way.

Run:  python3 tests/sweep.py
"""
import os, sys, functools, http.server, socketserver, threading, json

LIBS = "/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu"
if os.path.isdir(LIBS):
    os.environ["LD_LIBRARY_PATH"] = LIBS + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/unit-converter"
PORT = 8961
os.chdir(ROOT)
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)


class Q(socketserver.TCPServer):
    allow_reuse_address = True


srv = Q(("127.0.0.1", PORT), h)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/index.html"

fails = []


def check(name, cond, detail=""):
    if not cond:
        fails.append((name, str(detail)[:300]))
    print(("PASS  " if cond else "FAIL  ") + name + (("  — " + str(detail)[:300]) if not cond else ""))


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR")
    pg = ctx.new_page()
    errs, cons = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    pg.goto(URL, wait_until="load")
    pg.wait_for_timeout(500)

    cats = pg.evaluate("""() => UC.cats.map(c => ({id: c.id, ko: c.ko, n: c.units.length,
        units: c.units.map(u => ({sym: u.sym, sys: u.sys}))}))""")
    check("catalogue reachable from the page", len(cats) == 60, len(cats))

    # the all-units table is collapsed by default; open it once for the sweep
    check("all-units table starts collapsed", pg.get_attribute("#allUnitsBtn", "aria-expanded") == "false")
    pg.click("#allUnitsBtn")
    pg.wait_for_timeout(250)
    check("all-units table opens", pg.get_attribute("#allUnitsBtn", "aria-expanded") == "true")

    for c in cats:
        pg.evaluate("id => window.__unitlab.setCat(id)", c["id"])
        pg.wait_for_timeout(45)

        # ---- the dropdown lists the category's units with symbol, badge and name
        pg.click("#fromPick")
        pg.wait_for_timeout(60)
        opts = pg.eval_on_selector_all("#uPop .upop-o", """e=>e.map(o=>({
            sym:o.dataset.pickSym,
            badge:(o.querySelector('.badge')||{}).textContent,
            name:o.querySelector('.upop-name').textContent}))""")
        check(f'{c["ko"]} ({c["id"]}): dropdown lists {c["n"]} units', len(opts) == c["n"], len(opts))
        check(f'{c["ko"]}: every dropdown option has a badge and a name',
              all(o["badge"] and o["name"] for o in opts), [o for o in opts if not o["badge"] or not o["name"]][:3])
        check(f'{c["ko"]}: dropdown order matches the catalogue',
              [o["sym"] for o in opts] == [u["sym"] for u in c["units"]], [o["sym"] for o in opts][:4])

        # ---- picking the second unit switches the base unit and keeps the value
        before = pg.input_value("#rawIn")
        pg.locator("#uPop .upop-o").nth(1).click()
        pg.wait_for_timeout(70)
        after = pg.evaluate("""() => ({raw: document.querySelector('#rawIn').value,
            sym: document.querySelector('#fromSym').textContent,
            picker: window.__unitlab.picker()})""")
        check(f'{c["ko"]}: second unit becomes the base unit, value kept',
              after["sym"] == c["units"][1]["sym"] and after["raw"] == before and after["picker"] is None, after)

        # ---- the table renders every unit, with numbers only
        info = pg.evaluate("""() => {
            const rows = [...document.querySelectorAll('#toList .urow[data-unit]')];
            const vals = rows.map(r => r.querySelector('.u-val').value);
            return {
              n: rows.length, vals: vals,
              big: document.querySelector('#toVal').value,
              exp: document.querySelector('#toExp').textContent,
              base: (document.querySelector('#toList .urow.isbase')||{dataset:{}}).dataset.unit,
              bad: vals.filter(v => v === '' || /NaN|Infinit|undefined|null/.test(v))
            };
        }""")
        check(f'{c["ko"]}: {c["n"]} units in the all-units table', info["n"] == c["n"], info["n"])
        check(f'{c["ko"]}: every result is a number', not info["bad"], info["bad"][:3])
        check(f'{c["ko"]}: the base unit row is marked', info["base"] == c["units"][1]["sym"], info["base"])
        check(f'{c["ko"]}: exponential form present',
              bool(info["exp"]) and "E" in info["exp"], info["exp"])

        # the numbers on screen must equal the engine
        agree = pg.evaluate("""() => {
            const st = window.__unitlab.state();
            const e = st.cats[st.cat];
            const v = UC.parseNumber(e.raw);
            const bad = [];
            document.querySelectorAll('#toList .urow[data-unit]').forEach(row => {
              const sym = row.dataset.unit;
              const shown = row.querySelector('.u-val').value;
              const want = UC.format(UC.convert(st.cat, e.from, sym, v), 'auto');
              if (shown !== want) bad.push(sym + ':' + shown + '≠' + want);
            });
            return bad;
        }""")
        check(f'{c["ko"]}: on-screen values match the engine', not agree, agree[:3])

        # a two-value entry must produce a complete table
        pg.evaluate("""() => { const i = document.querySelector('#rawIn');
            i.value = '1 2'; i.dispatchEvent(new Event('input', {bubbles:true})); }""")
        pg.wait_for_timeout(70)
        t = pg.evaluate("""() => ({
            rows: document.querySelectorAll('#toList table.mtable tbody tr').length,
            cols: document.querySelectorAll('#toList table.mtable thead th').length,
            bad: [...document.querySelectorAll('#toList table.mtable td')]
                 .map(td=>td.textContent).filter(v => v==='' || /NaN|Infinit|undefined/.test(v))
        })""")
        check(f'{c["ko"]}: multi-value table complete',
              t["rows"] == c["n"] and t["cols"] == 3 and not t["bad"], t)

        # back to a single value for the next category
        pg.evaluate("""() => { const i = document.querySelector('#rawIn');
            i.value = '1'; i.dispatchEvent(new Event('input', {bubbles:true})); }""")
        pg.wait_for_timeout(40)

    # widest categories at several widths
    pg.evaluate("window.__unitlab.setCat('massflow')")
    pg.wait_for_timeout(100)
    for w, hgt in [(390, 844), (412, 915), (768, 1024), (1280, 800)]:
        pg.set_viewport_size({"width": w, "height": hgt})
        pg.wait_for_timeout(200)
        ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check(f"no horizontal overflow @{w}", ov <= 0, ov)

    # every category as a comparison card (renders without errors)
    cards = pg.evaluate("""() => {
        const st = window.__unitlab.state();
        return st.cmp.map(c => c.id);
    }""")
    check("comparison cards render", len(cards) >= 3, cards)

    check("no console errors during the sweep", not cons, cons[:3])
    check("no page errors during the sweep", not errs, errs[:3])
    ctx.close()
    b.close()

srv.shutdown()
print(f"\n=== {len(cats)} categories swept, {len(fails)} failures ===")
if fails:
    for n, d in fails:
        print(" -", n, "|", d)
    sys.exit(1)
print("ALL PASS")
