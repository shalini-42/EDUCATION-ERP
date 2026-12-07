# Browser QA scripts

These drive the real built app in headless Chromium (Playwright) and run axe-core accessibility checks.

## One-time setup (Windows PowerShell)

```powershell
pip install playwright
python -m playwright install chromium
npm install            # installs axe-core, which the scripts inject into pages
```

## Run

Terminal 1, build and serve:

```powershell
npm run build
npm run preview -- --port 4173 --strictPort
```

Terminal 2:

```powershell
python qa\audit.py all        # overflow + console errors + WCAG 2 A/AA across every role and route, at 375, 768 and 1366 px
python qa\flows.py            # sign in/out, admission to student, fee receipt, payroll slip, persistence, corrupted data, failed chunk
python qa\interact.py         # mobile menu, modal focus trap, popovers, print layout; writes screenshots to qa\out
python qa\perf.py             # load timing, including throttled slow-4G with a slow CPU
```

Set `EDUCORE_URL` to test another address. Output files go to `qa\out` (ignored by git).
