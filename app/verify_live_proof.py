import sys, io
from playwright.sync_api import sync_playwright
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
    pg.goto("https://rahaman786mys.github.io/envel/proof/", wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(1200)
    lead = pg.inner_text(".sec-head p")
    print("RENDERED LEAD:", " ".join(lead.split()))
    has = "0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f" in pg.content()
    print("CONTAINS 0xB9B1:", has)
    print("CONTAINS 0x29Cf:", "0x29Cfd06d" in pg.content())
    # evidence that the page renders the four proof dimensions + matrix + accounting + limitations
    for sel, label in [(".ptable", "matrix/proof table"), (".receipt2", "accounting receipt"), (".limits", "limitations")]:
        print(label, "present:", pg.locator(sel).count() > 0)
    headers = pg.locator(".ptable th").all_inner_texts()
    print("TABLE HEADERS:", headers)
    pg.screenshot(path=r"C:\Users\rhmna\envel\repo\app\shots\live-proof.png", full_page=True)
    print("saved live proof screenshot")
    b.close()
