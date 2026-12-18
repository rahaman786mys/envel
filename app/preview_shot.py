import subprocess, time, os
from playwright.sync_api import sync_playwright

OUT = r"C:\Users\rhmna\envel\repo\app\out"
srv = subprocess.Popen(["python", "-m", "http.server", "4174"], cwd=OUT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        pg = b.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        pg.goto("http://localhost:4174/", wait_until="networkidle")
        pg.wait_for_timeout(1200)
        fn = r"C:\Users\rhmna\envel\repo\app\screenshot-home.png"
        pg.screenshot(path=fn, full_page=False)
        print("saved", fn)
        b.close()
finally:
    srv.terminate()
