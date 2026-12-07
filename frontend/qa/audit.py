"""Responsive + accessibility audit. Usage: python qa/audit.py [mobile|tablet|desktop|all]
Needs the app running at EDUCORE_URL (default http://localhost:4173, i.e. `npm run build` then `npm run preview`)."""
import json, sys
from playwright.sync_api import sync_playwright
import os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(__file__).resolve().parent / "out"; OUT.mkdir(exist_ok=True)
BASE = os.environ.get("EDUCORE_URL", "http://localhost:4173")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text(encoding="utf-8")

VIEWPORTS = {"mobile": (375, 780), "tablet": (768, 1024), "desktop": (1366, 800)}

ROUTES = {
 "institution_admin": ["/dashboard","/admissions","/students","/students/s1","/parents","/parents/p1","/classes","/classes/c10","/academics","/attendance","/examinations","/examinations/report/x1/s1","/timetable","/homework","/staff","/staff/t1","/hr","/payroll","/fees","/fees/receipt/fp1","/library","/transport","/hostel","/certificates","/communication","/reports","/settings","/profile"],
 "super_admin": ["/dashboard","/institutions","/institutions/i1","/plans","/platform-analytics","/platform-settings"],
 "teacher": ["/dashboard","/classes","/attendance","/examinations","/homework","/timetable","/communication"],
 "accountant": ["/dashboard","/fees","/reports"],
 "hr_manager": ["/dashboard","/staff","/hr","/payroll"],
 "librarian": ["/dashboard","/library"],
 "parent": ["/dashboard","/children","/attendance","/examinations","/fees","/homework","/timetable","/communication"],
 "student": ["/dashboard","/attendance","/examinations","/homework","/timetable","/communication"],
 "principal": ["/dashboard","/reports","/transport"],
}
which = sys.argv[1] if len(sys.argv) > 1 else "all"
results = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for role, paths in ROUTES.items():
        for vp, (w, h) in VIEWPORTS.items():
            if which != "all" and which != vp: continue
            ctx = b.new_context(viewport={"width": w, "height": h})
            ctx.add_init_script(f"try{{localStorage.setItem('educore.demo.role','{role}')}}catch(e){{}}")
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)[:200]))
            page.on("console", lambda m: errors.append("console." + m.type + ": " + m.text[:200]) if m.type in ("error",) else None)
            for path in paths:
                errors.clear()
                try:
                    page.goto(BASE + path, wait_until="networkidle", timeout=20000)
                    page.wait_for_timeout(500)
                    overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                    widest = page.evaluate("""() => { let worst=null, max=0; document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.right > window.innerWidth + 1 && r.width > 0 && !el.closest('[class*=overflow-x-auto]') && getComputedStyle(el).position !== 'fixed') { if (r.right > max) { max = r.right; worst = el.tagName + '.' + (el.className||'').toString().slice(0,60) } } }); return worst }""")
                    page.add_script_tag(content=AXE)
                    ax = page.evaluate("axe.run(document, {runOnly:['wcag2a','wcag2aa','best-practice'], rules:{'color-contrast':{enabled:true}}}).then(r => r.violations.map(v => ({id:v.id, impact:v.impact, n:v.nodes.length, sample:v.nodes[0].target.join(' ').slice(0,120)})))")
                    results.append({"role": role, "vp": vp, "path": path, "overflow": overflow, "widest": widest if overflow > 0 else None, "errors": list(errors), "axe": ax})
                except Exception as e:
                    results.append({"role": role, "vp": vp, "path": path, "fail": str(e)[:200]})
            ctx.close()
    b.close()
json.dump(results, open(str(OUT / "results.json"), "w"))
print(len(results), "pages audited")


# ---- summary ----
import collections
r = json.load(open(OUT / "results.json"))
fails = [x for x in r if "fail" in x]
print("FAILED loads:", [(x['role'], x['path'], x['fail'][:80]) for x in fails][:10])
print("OVERFLOW:", [(x['role'], x['vp'], x['path'], x['overflow'], x.get('widest')) for x in r if x.get('overflow', 0) > 0][:25])
errs = collections.Counter()
for x in r:
    for e in x.get('errors', []): errs[e[:150]] += 1
print("CONSOLE/PAGE ERRORS:", errs.most_common(8))
agg = collections.defaultdict(lambda: [0, set(), ''])
for x in r:
    for v in x.get('axe', []):
        a = agg[(v['id'], v['impact'])]; a[0] += v['n']; a[1].add(x['path']); a[2] = v['sample']
print("AXE:")
for (i, imp), (n, paths, sample) in sorted(agg.items(), key=lambda k: -k[1][0]):
    print(f"  {imp:9} {i:32} nodes={n:4} pages={len(paths):2} e.g. {sample}")
