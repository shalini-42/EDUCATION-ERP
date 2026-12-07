"""Keyboard, modal, drawer and print checks, plus screenshots in qa/out. Usage: python qa/interact.py"""
import json
from playwright.sync_api import sync_playwright
import os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(__file__).resolve().parent / "out"; OUT.mkdir(exist_ok=True)
BASE = os.environ.get("EDUCORE_URL", "http://localhost:4173")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text(encoding="utf-8")

out=[]
def axe(page, label):
    page.add_script_tag(content=AXE)
    v=page.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','best-practice']}).then(r=>r.violations.map(v=>v.id+' ('+v.impact+') x'+v.nodes.length+' '+v.nodes[0].target.join(' ').slice(0,80)))")
    out.append((label, 'axe', v or 'clean'))
with sync_playwright() as p:
    b=p.chromium.launch()
    # signed-out login, mobile
    ctx=b.new_context(viewport={"width":375,"height":780}); page=ctx.new_page(); errs=[]
    page.on("pageerror", lambda e: errs.append(str(e)[:150]))
    page.goto(BASE+"/login", wait_until="networkidle"); axe(page,"login mobile")
    out.append(("login mobile","overflow",page.evaluate("document.documentElement.scrollWidth-innerWidth")))
    page.screenshot(path=str(OUT / "login_mobile.png"), full_page=True)
    page.get_by_label("Teacher").check(force=True); page.get_by_role("button",name="Sign in as Teacher").click(); page.wait_for_url("**/dashboard")
    out.append(("after login","url",page.url))
    # drawer closed: tabbing must never reach the sidebar
    page.wait_for_timeout(400)
    reached=False
    for _ in range(25):
        page.keyboard.press("Tab")
        if page.evaluate("!!document.activeElement.closest('aside')"): reached=True
    out.append(("mobile drawer closed","tab reaches hidden sidebar?",reached))
    page.get_by_role("button",name="Open menu").click(); page.wait_for_timeout(450)
    out.append(("drawer open","sidebar visible",page.evaluate("getComputedStyle(document.querySelector('aside')).visibility")))
    page.screenshot(path=str(OUT / "drawer_mobile.png")); axe(page,"drawer open mobile")
    page.keyboard.press("Escape"); page.wait_for_timeout(450)
    out.append(("after Escape","sidebar visibility",page.evaluate("getComputedStyle(document.querySelector('aside')).visibility")))
    ctx.close()
    # admin: modal trap + popovers
    ctx=b.new_context(viewport={"width":375,"height":780}); ctx.add_init_script("localStorage.setItem('educore.demo.role','institution_admin')")
    page=ctx.new_page(); page.goto(BASE+"/students", wait_until="networkidle")
    page.get_by_role("button",name="Add student").click(); page.wait_for_timeout(300)
    d=page.get_by_role("dialog")
    box=d.bounding_box(); out.append(("modal mobile","fits viewport",box and box["height"]<=780 and box["y"]>=0))
    outside=False
    for _ in range(60):
        page.keyboard.press("Tab")
        if not page.evaluate("!!document.activeElement.closest('[role=dialog]')"): outside=True
    out.append(("modal","focus escaped dialog after 60 Tabs?",outside))
    axe(page,"modal open mobile"); page.screenshot(path=str(OUT / "modal_mobile.png"))
    page.keyboard.press("Escape"); page.wait_for_timeout(200)
    out.append(("modal","closed on Escape",page.get_by_role("dialog").count()==0))
    page.get_by_role("button",name="Notifications").click(); axe(page,"notifications panel")
    page.keyboard.press("Escape"); page.get_by_role("button",name=lambda n: "Anita" in n if callable(n) else False) if False else None
    ctx.close()
    # print emulation on a receipt
    ctx=b.new_context(viewport={"width":1100,"height":900}); ctx.add_init_script("localStorage.setItem('educore.demo.role','institution_admin')")
    page=ctx.new_page(); page.goto(BASE+"/fees/receipt/fp1", wait_until="networkidle"); page.emulate_media(media="print"); page.wait_for_timeout(200)
    out.append(("print receipt","sidebar/header display",page.evaluate("[getComputedStyle(document.querySelector('aside')).display, getComputedStyle(document.querySelector('header.glass')).display]")))
    page.pdf(path=str(OUT / "receipt.pdf")); ctx.close()
    # desktop screenshots
    for role,path,name in [("signedout","/login","login_desktop"),("institution_admin","/dashboard","admin_dashboard"),("super_admin","/dashboard","super_dashboard"),("institution_admin","/timetable","timetable_desktop")]:
        ctx=b.new_context(viewport={"width":1366,"height":850})
        if role!="signedout": ctx.add_init_script(f"localStorage.setItem('educore.demo.role','{role}')")
        page=ctx.new_page(); page.goto(BASE+path, wait_until="networkidle"); page.wait_for_timeout(700); page.screenshot(path=str(OUT / f"{name}.png")); ctx.close()
    for role,path,name in [("institution_admin","/students","students_mobile"),("institution_admin","/dashboard","admin_dashboard_mobile"),("institution_admin","/timetable","timetable_mobile")]:
        ctx=b.new_context(viewport={"width":375,"height":780}); ctx.add_init_script(f"localStorage.setItem('educore.demo.role','{role}')")
        page=ctx.new_page(); page.goto(BASE+path, wait_until="networkidle"); page.wait_for_timeout(700); page.screenshot(path=str(OUT / f"{name}.png")); ctx.close()
    b.close()
for o in out: print(o)
print("pageerrors:", errs)
