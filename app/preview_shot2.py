import subprocess, time, os
from playwright.sync_api import sync_playwright

OUT = r"C:\Users\rhmna\envel\repo\app\out"
srv = subprocess.Popen(["python", "-m", "http.server", "4175"], cwd=OUT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        pg = b.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        # proof page
        pg.goto("http://localhost:4175/proof/", wait_until="networkidle")
        pg.wait_for_timeout(1000)
        fn = r"C:\Users\rhmna\envel\repo\app\screenshot-proof.png"
        pg.screenshot(path=fn)
        print("saved", fn)
        # settled auction via query string (static: relative ?a= works on the index route)
        pg.goto("http://localhost:4175/?a=0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39", wait_until="networkidle")
        pg.wait_for_timeout(1200)
        fn2 = r"C:\Users\rhmna\envel\repo\app\screenshot-settled.png"
        pg.screenshot(path=fn2)
        print("saved", fn2)
        b.close()
finally:
    srv.terminate()
