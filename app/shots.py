import subprocess, time, os, sys, io
from playwright.sync_api import sync_playwright
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

OUT = r"C:\Users\rhmna\envel\repo\app\out"
SHOTS = r"C:\Users\rhmna\envel\repo\app\shots"
os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen(["python", "-m", "http.server", "4180"], cwd=OUT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
routes = [("/", "home"), ("/app/", "app"), ("/proof/", "proof"), ("/studio/", "studio"), ("/settlement/", "settlement"), ("/docs/", "docs")]
sizes = [("desktop", 1440, 1000), ("mobile", 390, 844)]
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        for route, name in routes:
            for label, w, h in sizes:
                pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
                pg.goto(f"http://localhost:4180{route}", wait_until="networkidle")
                pg.wait_for_timeout(1200)
                fn = os.path.join(SHOTS, f"{name}-{label}.png")
                pg.screenshot(path=fn, full_page=(label == "desktop" and name in ("home", "proof")))
                print("saved", fn)
                pg.close()
        b.close()
finally:
    srv.terminate()
