import os, re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

OUT = r"C:\Users\rhmna\envel\repo\app\out"
href_re = re.compile(r'href="(/envel)?(/[^"#?]*)"')
pages = []
for root, _, files in os.walk(OUT):
    for f in files:
        if f.endswith(".html"):
            pages.append(os.path.join(root, f))

targets = {}
for page in pages:
    html = open(page, encoding="utf-8", errors="replace").read()
    rel = os.path.relpath(page, OUT)
    for m in href_re.finditer(html):
        href = m.group(2)
        if href.startswith("/_next") or href.endswith((".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico", ".css", ".js", ".txt", ".json")):
            continue
        targets.setdefault(href, set()).add(rel)

def exists(href):
    p = href.strip("/")
    candidates = [
        os.path.join(OUT, p, "index.html") if p else os.path.join(OUT, "index.html"),
        os.path.join(OUT, p + ".html"),
        os.path.join(OUT, p),
    ]
    return any(os.path.exists(c) for c in candidates)

bad = []
print(f"pages: {len(pages)} · internal targets: {len(targets)}")
for href in sorted(targets):
    ok = exists(href)
    print(("OK   " if ok else "MISS ") + href + ("" if ok else f"  <- linked from {sorted(targets[href])[:3]}"))
    if not ok:
        bad.append(href)
print(f"\nbroken internal links: {len(bad)}")
