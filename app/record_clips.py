import os, time
from playwright.sync_api import sync_playwright

OUT = r"C:\Users\rhmna\envel\repo\app\footage"
os.makedirs(OUT, exist_ok=True)
BASE = "https://rahaman786mys.github.io/envel/"
SETTLED = "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39"

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(
        viewport={"width": 1920, "height": 1080},
        device_scale_factor=1,
        record_video_dir=OUT,
        record_video_size={"width": 1920, "height": 1080},
    )
    pg = ctx.new_page()

    # clip 1: judge auction home
    pg.goto(BASE, wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(5000)
    pg.mouse.move(500, 300, steps=18)
    pg.wait_for_timeout(2500)
    pg.mouse.wheel(0, 240)
    pg.wait_for_timeout(3500)

    # clip 2: settled demo auction
    pg.goto(BASE + "?a=" + SETTLED, wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(6000)
    pg.mouse.move(700, 500, steps=20)
    pg.wait_for_timeout(3000)
    pg.mouse.wheel(0, 180)
    pg.wait_for_timeout(4000)

    # clip 3: proof page
    pg.goto(BASE + "proof/", wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(5000)
    pg.mouse.move(800, 600, steps=20)
    pg.wait_for_timeout(2500)
    pg.mouse.wheel(0, 360)
    pg.wait_for_timeout(4500)

    ctx.close()
    b.close()

for f in sorted(os.listdir(OUT)):
    if f.endswith(".webm"):
        p = os.path.join(OUT, f)
        print(f, os.path.getsize(p))
