import os
from playwright.sync_api import sync_playwright

ROOT = r"C:\Users\rhmna\envel\repo\app\cards"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    for name in ["title", "end"]:
        pg.goto(f"file:///{ROOT.replace(chr(92), '/')}/{name}.html")
        pg.wait_for_timeout(600)
        out = os.path.join(ROOT, f"{name}.png")
        pg.screenshot(path=out)
        print("saved", out, os.path.getsize(out))
    b.close()
