import os, subprocess, json, math
from playwright.sync_api import sync_playwright

ROOT = r"C:\Users\rhmna\envel\repo\app"
FILM = os.path.join(ROOT, "film2")
CARDS = os.path.join(FILM, "cards")
AUDIO = os.path.join(ROOT, "footage", "audio2")
FOOT_WEBM = sorted([f for f in os.listdir(os.path.join(ROOT, "footage")) if f.endswith(".webm")])[-1]
FOOT = os.path.join(ROOT, "footage", FOOT_WEBM)
FF = r"C:\Users\rhmna\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
FP = r"C:\Users\rhmna\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"
os.makedirs(CARDS, exist_ok=True)

CARD_CSS = """
* { margin:0; padding:0; box-sizing:border-box; }
body { width:1920px; height:1080px; overflow:hidden; background:#05070d; font-family:"Space Grotesk","Segoe UI",sans-serif; color:#eef1f6; }
.wrap { position:relative; width:1920px; height:1080px; overflow:hidden; background:
  radial-gradient(1000px 700px at 82% -10%, rgba(217,164,65,.14), transparent 62%),
  radial-gradient(900px 640px at -8% 110%, rgba(111,227,255,.07), transparent 62%), #05070d; }
.frame { position:absolute; inset:70px; border:1px solid rgba(217,164,65,.22); }
.kick { position:absolute; left:130px; top:150px; font-family:"JetBrains Mono",monospace; font-size:22px; letter-spacing:.3em; color:#d9a441; text-transform:uppercase; }
.rule { position:absolute; left:130px; top:196px; width:120px; height:1px; background:linear-gradient(90deg, rgba(217,164,65,.9), transparent); }
h1 { position:absolute; left:126px; top:260px; right:140px; font-family:Fraunces,Georgia,serif; font-weight:500; font-size:138px; line-height:.98; letter-spacing:-.03em; }
h1 em { font-style:italic; font-weight:380; background:linear-gradient(180deg,#fff6e6,#ffe0a3 40%,#d9a441); -webkit-background-clip:text; background-clip:text; color:transparent; }
.sub { position:absolute; left:132px; top:700px; right:200px; font-size:40px; line-height:1.3; color:#aab3c4; max-width:1250px; }
.sub b { color:#eef1f6; font-weight:600; }
.mono { position:absolute; left:132px; bottom:170px; font-family:"JetBrains Mono",monospace; font-size:24px; letter-spacing:.12em; color:#7d8798; text-transform:uppercase; }
.mono i { color:#4fe3ff; font-style:normal; }
.brand { position:absolute; right:130px; bottom:150px; display:flex; align-items:center; gap:18px; font-family:Fraunces,Georgia,serif; font-size:34px; letter-spacing:.04em; }
.seal { width:86px; height:86px; border-radius:47% 53% 51% 49% / 49% 47% 53% 51%; display:flex; align-items:center; justify-content:center;
  font-family:Fraunces,Georgia,serif; font-weight:700; font-size:44px; color:#3a1d00;
  background:radial-gradient(circle at 34% 28%, #ffe7a8 0%, #ffd67a 24%, #d9a441 52%, #8a5a12 100%);
  box-shadow:0 18px 40px rgba(0,0,0,.6), inset 0 3px 6px rgba(255,255,255,.45), inset 0 -8px 16px rgba(60,28,0,.55), 0 0 50px rgba(217,164,65,.35); }
.hex { position:absolute; font-family:"JetBrains Mono",monospace; color:rgba(255,195,110,.28); }
.bignums { position:absolute; left:130px; right:130px; top:330px; display:grid; grid-template-columns:repeat(4,1fr); gap:30px; }
.bignums > div { border-top:1px solid rgba(217,164,65,.4); padding-top:26px; }
.bignums b { display:block; font-family:Fraunces,Georgia,serif; font-weight:420; font-size:190px; line-height:1; color:#ffd67a; }
.bignums span { display:block; margin-top:12px; font-family:"JetBrains Mono",monospace; font-size:21px; letter-spacing:.14em; text-transform:uppercase; color:#aab3c4; line-height:1.5; }
.links { position:absolute; left:132px; bottom:250px; display:flex; gap:46px; font-family:"JetBrains Mono",monospace; font-size:26px; color:#cfd6e4; }
.links b { color:#d9a441; font-weight:500; } .links span { color:#4fe3ff; }
"""

CARDS_DEF = [
    ("title", dict(kick="BNB Privacy Hackathon · Zama track", h1="ENVEL", h1_em=None,
                   sub="Confidential token launches on BNB Chain.<br><b>Private demand. Public fairness.</b>",
                   mono="sealed-bid allocations · <i>FHE</i> · BSC testnet")),
    ("problem", dict(kick="The problem", h1="Every launch<br><em>leaks.</em>", h1_em=None,
                     sub="Public bids. Watched whales. Leaked screenshots.<br>Commit–reveal still exposes <b>every bid</b> before settlement.",
                     mono="the bid book is public")),
    ("seal", dict(kick="01 · seal", h1="Handles,<br><em>not numbers.</em>", h1_em=None,
                  sub="Encrypted quantity + encrypted price.<br>The contract ranks them with <b>FHE.gt</b> and <b>FHE.select</b>.",
                  mono="constant circuit · no branch · no oracle")),
    ("reveal", dict(kick="02 · reveal one number", h1="Only <em>b3</em><br>comes out.", h1_em=None,
                    sub="The third-highest bid is the clearing price.<br><b>KMS-signed</b> and verified on-chain. No top bids. No winner list.",
                    mono="one handle · one number")),
    ("claim", dict(kick="03 · claim blind", h1="Same call,<br><em>different outcome.</em>", h1_em=None,
                   sub="won = eq(myIndex, l1|l2|l3) inside FHE.<br>Winners pay the clearing price; losers get a full encrypted refund.",
                   mono="winners never named")),
    ("vest", dict(kick="04 · vest privately", h1="Allocation<br><em>vests in secret.</em>", h1_em=None,
                  sub="vested = allocation × elapsed / duration, computed in FHE.<br>Claimable stays encrypted. Only the bidder decrypts.",
                  mono="cliff · linear · repeatable claims")),
]

def card_html(name, d):
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CARD_CSS}</style></head><body><div class="wrap">
<div class="frame"></div>
<div class="kick">{d['kick']}</div><div class="rule"></div>
<h1>{d['h1']}</h1>
<div class="sub">{d['sub']}</div>
<div class="mono">{d['mono']}</div>
<div class="brand"><div class="seal">E</div>ENVEL</div>
<div class="hex" style="right:180px; top:220px; font-size:26px;">0x8f3c…a91d</div>
<div class="hex" style="right:260px; top:270px; font-size:20px;">b1 b2 b3 sealed</div>
<div class="hex" style="left:140px; bottom:110px; font-size:20px;">FHE.gt · FHE.select · checkSignatures ✓</div>
</div></body></html>"""

def nums_html():
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CARD_CSS}</style></head><body><div class="wrap">
<div class="frame"></div>
<div class="kick">The result</div><div class="rule"></div>
<h1 style="font-size:110px; top:230px;">Verifiable rules.<br><em>Unreadable bidders.</em></h1>
<div class="bignums">
  <div><b>5</b><span>sealed bids</span></div>
  <div><b>1</b><span>price revealed</span></div>
  <div><b>0</b><span>winner names</span></div>
  <div><b>2</b><span>losing bids sealed forever</span></div>
</div>
<div class="brand"><div class="seal">E</div>ENVEL</div>
</div></body></html>"""

def end_html():
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CARD_CSS}</style></head><body><div class="wrap">
<div class="frame"></div>
<div class="kick">ENVEL · BNB Privacy Hackathon · Zama track</div><div class="rule"></div>
<h1 style="top:230px;">5 bids in. 1 price out.<br><em>Winners never named.</em></h1>
<div class="links"><div><b>site</b> rahaman786mys.github.io/envel</div><div><b>code</b> github.com/rahaman786mys/envel</div><div><b>x</b> <span>@envel_xyz</span></div></div>
<div class="mono" style="bottom:130px;">testnet prototype · mock assets · no real value · not an offering</div>
<div class="brand"><div class="seal">E</div>ENVEL</div>
</div></body></html>"""

HTMLS = {name: card_html(name, d) for name, d in CARDS_DEF}
HTMLS["numbers"] = nums_html()
HTMLS["end"] = end_html()

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    for name, html in HTMLS.items():
        hp = os.path.join(CARDS, name + ".html")
        open(hp, "w", encoding="utf-8").write(html)
        pg.goto("file:///" + hp.replace("\\", "/"))
        pg.wait_for_timeout(500)
        png = os.path.join(CARDS, name + ".png")
        pg.screenshot(path=png)
        print("card", png)
    b.close()

# ---------------- timeline ----------------
def dur(path):
    return float(subprocess.check_output([FP, "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", path], text=True).strip())

A = {f[:-4]: dur(os.path.join(AUDIO, f)) for f in sorted(os.listdir(AUDIO)) if f.endswith(".mp3")}
order = ["v1","v2","v3","v4","v5","v6","v7","v8","v9","v10","v11","v12"]
GAP = 0.55
START = 4.0
times, t = {}, START
for k in order:
    times[k] = t
    t += A[k] + GAP
TOTAL = math.ceil((t + 6) * 10) / 10
print("narration end", round(t, 1), "total", TOTAL)

# visual segments: (kind, source, start, dur)
def seg(kind, src, start, d):
    return dict(kind=kind, src=src, start=start, dur=d, end=start + d)

def at(k):
    return times[k]

segs = []
segs.append(seg("card", "title", 0, at("v2") - 0.6))
segs.append(seg("card", "problem", at("v2") - 0.6, at("v3") - at("v2") + 0.2))
segs.append(seg("foot", None, at("v3") - 0.4, at("v4") - at("v3") + 0.4))
segs.append(seg("card", "seal", at("v4") - 0.4, at("v5") - at("v4") + 0.6))
segs.append(seg("card", "reveal", at("v5") - 0.6, at("v6") - at("v5") + 0.8))
segs.append(seg("foot", None, at("v6") - 0.8, at("v7") - at("v6") + 0.6))
segs.append(seg("card", "claim", at("v7") - 0.6, at("v8") - at("v7") + 0.8))
segs.append(seg("card", "vest", at("v8") - 0.8, at("v9") - at("v8") + 0.6))
segs.append(seg("card", "numbers", at("v9") - 0.6, at("v10") - at("v9") + 0.4))
segs.append(seg("card", "end", at("v10") - 0.4, TOTAL - (at("v10") - 0.4)))

# fix overlaps: ensure contiguous
for i in range(1, len(segs)):
    if segs[i]["start"] < segs[i-1]["end"]:
        segs[i]["start"] = segs[i-1]["end"]
        segs[i]["end"] = segs[i]["start"] + segs[i]["dur"]
segs[-1]["end"] = TOTAL
segs[-1]["dur"] = segs[-1]["end"] - segs[-1]["start"]
print(json.dumps(segs, indent=1))

# ---------------- render ----------------
TMP = os.path.join(FILM, "clips")
os.makedirs(TMP, exist_ok=True)
FPS = 30
W, H = 1920, 1080

# footage source -> mp4
foot_mp4 = os.path.join(FILM, "footage.mp4")
subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", "-i", FOOT, "-vf", f"fps={FPS},scale={W}:{H}", "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", foot_mp4], check=True)

# footage segment windows (inside the 45s recording)
foot_windows = [[2, 11], [15, 28], [33, 43]]
fw = 0
clips = []
for i, s in enumerate(segs):
    out = os.path.join(TMP, f"c{i:02d}.mp4")
    d = max(1.0, s["dur"])
    if s["kind"] == "card":
        subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", "-loop", "1", "-t", f"{d:.2f}", "-i", os.path.join(CARDS, s["src"] + ".png"),
                        "-vf", f"fps={FPS},format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st={max(0,d-0.35):.2f}:d=0.35",
                        "-c:v", "libx264", "-crf", "18", "-preset", "fast", out], check=True)
    else:
        w = foot_windows[fw % len(foot_windows)]
        fw += 1
        win = w[1] - w[0]
        sp = s["start"]
        # take a window of available footage, loop if needed
        subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", "-ss", str(w[0]), "-t", str(min(d, win)), "-i", foot_mp4,
                        "-vf", f"fps={FPS},format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st={max(0,min(d,win)-0.35):.2f}:d=0.35",
                        "-c:v", "libx264", "-crf", "18", "-preset", "fast", out], check=True)
        if d > win:
            # extend by holding the last frame
            hold = os.path.join(TMP, f"h{i:02d}.mp4")
            subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", "-i", out, "-vf", f"tpad=stop_mode=clone:stop_duration={d-win:.2f}", "-c:v", "libx264", "-crf", "18", "-preset", "fast", hold], check=True)
            os.replace(hold, out)
    clips.append(out)

lst = os.path.join(FILM, "list.txt")
with open(lst, "w", encoding="utf-8") as f:
    for c in clips:
        f.write("file '" + c.replace("\\", "/") + "'\n")
video = os.path.join(FILM, "video.mp4")
subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", video], check=True)

# audio mix
inputs = []
for k in order:
    inputs += ["-i", os.path.join(AUDIO, k + ".mp3")]
fc = ""
for j, k in enumerate(order):
    ms = int(times[k] * 1000)
    fc += f"[{j}:a]aresample=48000,adelay={ms}|{ms}[a{j}];"
mix = "".join(f"[a{j}]" for j in range(len(order))) + f"amix=inputs={len(order)}:normalize=0,apad=whole_dur={TOTAL},alimiter=limit=0.9[aout]"
audio = os.path.join(FILM, "narration.m4a")
subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error"] + inputs + ["-filter_complex", fc + mix, "-map", "[aout]", "-c:a", "aac", "-b:a", "192k", audio], check=True)

final = os.path.join(ROOT, "ENVEL-pitch-film-draft2.mp4")
subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", "-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", final], check=True)
print("FINAL", final, os.path.getsize(final))
