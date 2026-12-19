import subprocess, time, os, sys
from playwright.sync_api import sync_playwright

OUT = r"C:\Users\rhmna\envel\repo\app\out"
PORT = 4176
route = sys.argv[1] if len(sys.argv) > 1 else "/"
name = sys.argv[2] if len(sys.argv) > 2 else "full"
srv = subprocess.Popen(["python", "-m", "http.server", str(PORT)], cwd=OUT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        pg = b.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        pg.goto(f"http://localhost:{PORT}{route}", wait_until="networkidle")
        pg.wait_for_timeout(1400)
        fn = rf"C:\Users\rhmna\envel\repo\app\screenshot-{name}.png"
        pg.screenshot(path=fn, full_page=True)
        print("saved", fn)
        b.close()
finally:
    srv.terminate()
