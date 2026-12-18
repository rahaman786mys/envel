import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
    pg.goto("https://rahaman786mys.github.io/envel/", wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(1500)
    fn = r"C:\Users\rhmna\envel\repo\app\screenshot-live-home.png"
    pg.screenshot(path=fn)
    print("saved", fn)
    pg.goto("https://rahaman786mys.github.io/envel/proof/", wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(1200)
    fn2 = r"C:\Users\rhmna\envel\repo\app\screenshot-live-proof.png"
    pg.screenshot(path=fn2)
    print("saved", fn2)
    b.close()
