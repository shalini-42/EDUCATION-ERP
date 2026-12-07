"""Load timing, with and without network/CPU throttling. Usage: python qa/perf.py"""
from playwright.sync_api import sync_playwright
import os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(__file__).resolve().parent / "out"; OUT.mkdir(exist_ok=True)
BASE = os.environ.get("EDUCORE_URL", "http://localhost:4173")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text(encoding="utf-8")
with sync_playwright() as p:
    b=p.chromium.launch()
    for label,role,path,throttle in [("login (signed out)",None,"/login",False),("admin dashboard",'institution_admin',"/dashboard",False),("admin dashboard, slow 4G",'institution_admin',"/dashboard",True),("students list",'institution_admin',"/students",False),("fees",'institution_admin',"/fees",False)]:
        ctx=b.new_context(viewport={"width":1366,"height":800})
        if role: ctx.add_init_script(f"localStorage.setItem('educore.demo.role','{role}')")
        page=ctx.new_page()
        if throttle:
            cdp=ctx.new_cdp_session(page); cdp.send("Network.enable"); cdp.send("Network.emulateNetworkConditions",{"offline":False,"latency":150,"downloadThroughput":int(1.6*1024*1024/8),"uploadThroughput":int(750*1024/8)}); cdp.send("Emulation.setCPUThrottlingRate",{"rate":4})
        page.goto(BASE+path, wait_until="commit")
        page.wait_for_selector("h1", timeout=60000)
        m=page.evaluate("""()=>{const n=performance.getEntriesByType('navigation')[0]; const fcp=performance.getEntriesByName('first-contentful-paint')[0]; const res=performance.getEntriesByType('resource'); return {fcp:Math.round(fcp?fcp.startTime:0), dcl:Math.round(n.domContentLoadedEventEnd), kb:Math.round(res.reduce((a,r)=>a+(r.encodedBodySize||0),0)/1024), js:res.filter(r=>r.name.endsWith('.js')).length, h1: document.querySelector('h1').getBoundingClientRect().top>0, t:Math.round(performance.now())}}""")
        print(f"{label:28} FCP {m['fcp']:5} ms | h1 visible at {m['t']:5} ms | {m['kb']:5} KB over {m['js']} JS files (vite preview, uncompressed)")
        ctx.close()
    b.close()
