import subprocess, time, sys, io, json
from playwright.sync_api import sync_playwright
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

OUT = r"C:\Users\rhmna\envel\repo\app\out"
srv = subprocess.Popen(["python", "-m", "http.server", "4179"], cwd=OUT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        pg = b.new_page(viewport={"width": 1440, "height": 1000})
        bodies = []
        def on_resp(r):
            if "publicnode" in r.url:
                try:
                    bodies.append((r.request.post_data or "")[:300] + " => " + (r.text() or "")[:300])
                except Exception:
                    pass
        pg.on("response", on_resp)
        pg.goto("http://localhost:4179/app/", wait_until="networkidle")
        pg.wait_for_timeout(6000)
        for x in bodies[:8]:
            print(x)
            print("---")
        b.close()
finally:
    srv.terminate()
