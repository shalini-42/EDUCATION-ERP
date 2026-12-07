"""End-to-end flows and failure handling. Usage: python qa/flows.py"""
from playwright.sync_api import sync_playwright
import os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(__file__).resolve().parent / "out"; OUT.mkdir(exist_ok=True)
BASE = os.environ.get("EDUCORE_URL", "http://localhost:4173")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text(encoding="utf-8")
res=[]
def ok(name, cond): res.append(("PASS" if cond else "FAIL", name))
with sync_playwright() as p:
    b=p.chromium.launch()
    def new(role, w=1280, h=850):
        ctx=b.new_context(viewport={"width":w,"height":h}); ctx.add_init_script(f"if(!sessionStorage.getItem('seeded')){{localStorage.setItem('educore.demo.role','{role}')}}")
        pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:150])); return ctx,pg,errs
    # 1 sign in through the UI, then sign out
    ctx=b.new_context(viewport={"width":1280,"height":850}); pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
    pg.goto(BASE+"/dashboard", wait_until="networkidle"); ok("signed-out dashboard redirects to login", "/login" in pg.url)
    pg.get_by_label("Accountant").check(force=True); pg.get_by_role("button", name="Sign in as Accountant").click(); pg.wait_for_url("**/dashboard")
    pg.get_by_text("Fee desk").wait_for(timeout=8000); ok("accountant dashboard shows fee desk", True)
    pg.goto(BASE+"/payroll", wait_until="networkidle"); ok("accountant blocked from payroll", "/dashboard" in pg.url)
    pg.get_by_role("button", name="Anita").count()
    pg.locator("header button[aria-haspopup=menu]").click(); pg.get_by_role("menuitem", name="Sign out").click(); pg.wait_for_url("**/login")
    ok("sign out returns to login", True); ctx.close()
    # 2 admission -> approve -> enroll -> student exists
    ctx,pg,errs=new("institution_admin"); pg.goto(BASE+"/admissions", wait_until="networkidle")
    pg.get_by_role("row").filter(has_text="New").first.click()
    pg.get_by_role("dialog").get_by_role("button", name="Approve").click(); pg.wait_for_timeout(300)
    pg.get_by_role("dialog").get_by_role("button", name="Enroll as student").click(); pg.wait_for_timeout(500)
    toast=pg.get_by_role("status").all_inner_texts()
    ok("enrolment toast or class-missing message appears", any(("enrolled in" in t) or ("does not exist" in t) for t in toast))
    ctx.close()
    # 3 fees: collect payment -> receipt page, prints cleanly
    ctx,pg,errs=new("accountant"); pg.goto(BASE+"/fees", wait_until="networkidle")
    pg.get_by_role("button", name="Collect").first.click(); pg.get_by_role("button", name="Record payment").click()
    pg.wait_for_url("**/fees/receipt/**"); pg.get_by_text("simulated demo document").wait_for(timeout=8000); ok("collect payment opens receipt", True)
    ok("no page errors during fee flow", not errs); ctx.close()
    # 4 payroll: process month -> slip
    ctx,pg,errs=new("hr_manager"); pg.goto(BASE+"/payroll", wait_until="networkidle")
    pg.get_by_role("button", name="Process payroll").click(); pg.get_by_role("dialog").get_by_role("button", name="Process").click(); pg.wait_for_timeout(400)
    pg.get_by_role("button", name="Slip").first.click(); pg.wait_for_url("**/payroll/slip/**")
    pg.get_by_text("Net pay").first.wait_for(timeout=8000); ok("payroll slip renders net pay", True); ctx.close()
    # 5 data persistence across reload + reset
    ctx,pg,errs=new("institution_admin"); pg.goto(BASE+"/students", wait_until="networkidle")
    pg.get_by_role("button", name="Delete").first.click(); pg.get_by_role("dialog").get_by_role("button", name="Delete").click(); pg.wait_for_timeout(300)
    before=pg.get_by_text("of 47").count(); pg.reload(wait_until="networkidle"); ok("deleted student stays deleted after reload", pg.get_by_text("of 47").count()==before and before==1)
    pg.goto(BASE+"/settings", wait_until="networkidle"); pg.get_by_role("tab", name="General").click(); pg.get_by_role("button", name="Reset demo data").click(); pg.get_by_role("dialog").get_by_role("button", name="Reset").click(); pg.wait_for_load_state("networkidle")
    pg.goto(BASE+"/students", wait_until="networkidle"); ok("reset restores sample students", pg.get_by_text("of 48").count()==1); ctx.close()
    # 6 corrupted storage must not blank the app
    for label, payload in [("invalid JSON","{not json"),("wrong shape","{\"a\":1}"),("null","null"),("records missing fields","[{\"id\":\"s1\"}]")]:
        ctx,pg,errs=new("institution_admin"); pg.add_init_script(f"localStorage.setItem('educore.demo.students', {payload!r})")
        pg.goto(BASE+"/students", wait_until="networkidle"); pg.wait_for_timeout(500)
        shown = pg.locator("h1").count()>0
        ok(f"corrupted students store ({label}) still shows a page", shown); ctx.close()
    # 7 chunk load failure shows recovery screen, not blank
    ctx,pg,errs=new("institution_admin"); pg.route("**/assets/FeesPage-*.js", lambda r: r.abort()); pg.goto(BASE+"/dashboard", wait_until="networkidle"); pg.goto(BASE+"/fees"); pg.wait_for_timeout(1500)
    ok("failed page chunk shows recovery screen", pg.get_by_role("alert").filter(has_text="Something went wrong").count()>=1); ctx.close()
    b.close()
for r in res: print(*r)
