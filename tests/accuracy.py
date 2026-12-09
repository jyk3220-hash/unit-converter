#!/usr/bin/env python3
"""Runs tests/accuracy.spec.js against units.js in Chromium (no Node needed).

The suite itself is plain JS (tests/accuracy.spec.js); this file only loads
units.js + the spec and prints the report. The engine is UI-independent, so the
v2.1 dropdown / collapsed-table redesign does not change these assertions — the
UI side of v2.1 is covered by tests/sweep.py (dropdown contents), tests/e2e.py
(collapsed table, picker, cards) and tests/ux.py.

Run:  python3 tests/accuracy.py
"""
import os, sys, json

LIBS = "/path/does-not-exist"
for cand in ("/workspace/work/_browser_libs/usr/lib/x86_64-linux-gnu",):
    if os.path.isdir(cand):
        LIBS = cand
        os.environ["LD_LIBRARY_PATH"] = cand + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.set_content("<!doctype html><html><body></body></html>")
        pg.add_script_tag(content=open(os.path.join(ROOT, "units.js"), encoding="utf-8").read())
        pg.add_script_tag(content=open(os.path.join(ROOT, "tests", "accuracy.spec.js"), encoding="utf-8").read())
        if errs:
            print("script errors:", errs)
            return 1
        res = pg.evaluate("window.runAccuracy()")
        b.close()

    s = res["stats"]
    print("UnitLab accuracy test")
    print("  categories      :", s["categories"])
    print("  units           :", s["units"])
    print("  factors checked :", s["checkedUnits"])
    print("  systems checked :", s["systems"], json.dumps(s["sysTotals"]))
    print("  ordered pairs   :", s["pairs"], "round trips")
    print("  steam T->p->T   :", f'{s["steamRoundTrip"]:.2e}')
    print("  assertions pass :", res["pass"])
    print("  assertions fail :", res["fail"])
    if res["fail"]:
        print("\nFAILURES")
        for f in res["failures"]:
            print(" -", f)
        return 1
    print("\nALL PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
