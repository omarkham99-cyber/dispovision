"""morph.py : works out how the DispoVision logo turns into the phone app's icon (assets/home/morph.json, drawn by assets/home.js).

Both drawings are the same bow tie, so every letter unfolds into its own stretch of the icon's outline: DISPO makes the top half, VISION the
bottom half. Each letter's outline is split at two corners into the side that faces out and the side that faces in; the same is done with its
stretch of the outline; and both get the same number of points, so the page only has to slide each point from one place to the other. The holes
in D, P and the O's close up on the way. Neither drawing is redrawn: the start is assets/dv-logo.svg and the end is the app's own icon file.
Units are the icon's (1024 x 1024).   python tools/morph.py <icon_dark.png> [preview.png]     (needs numpy and Pillow)
"""
import sys, os, re, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
N_OUT, N_IN = 60, 60          # points along the outward and the inward side of each piece

# ---- the icon: its white line (not the red dot) as an inner and an outer edge, seen from the middle ----
rgb = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float)
red = (rgb[..., 0] - rgb[..., 1]) > 60
line = np.where(red, 0, rgb.min(axis=2)) / 255
soft = np.asarray(Image.fromarray((line * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(3))) / 255.0
ys, xs = np.nonzero(soft > .5); box = (xs.min(), ys.min(), xs.max(), ys.max()); cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
ry, rx = np.nonzero(red); dot = [float(rx.mean()), float(ry.mean()), float(np.sqrt(red.sum() / np.pi))]
A = 7200; ang = np.arange(A) * 2 * np.pi / A - np.pi     # clockwise on the page, starting at the left
r = np.arange(60, 700)
px = np.clip((cx + np.cos(ang)[:, None] * r).round().astype(int), 0, 1023); py = np.clip((cy + np.sin(ang)[:, None] * r).round().astype(int), 0, 1023)
on = soft[py, px] > .5
rin = r[on.argmax(axis=1)].astype(float); rout = r[len(r) - 1 - on[:, ::-1].argmax(axis=1)].astype(float)
edge = lambda rad: np.stack([cx + np.cos(ang) * rad, cy + np.sin(ang) * rad], 1)
outer, inner = edge(rout), edge(rin)

# ---- the logo, as wide as the icon's bow tie and on the same middle ----
d = re.search(r' d="([^"]+)"', open(os.path.join(HERE, "assets", "dv-logo.svg")).read()).group(1)
subs = [np.array([[float(v) for v in q.split()] for q in re.findall(r"-?[\d.]+ -?[\d.]+", s)]) for s in re.split(r"(?=M)", d) if s.strip()]
S = (box[2] - box[0]) / 1977
subs = [(p - [1977 / 2, 1474 / 2]) * S + [cx, cy] for p in subs]
area = lambda p: float(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]) / 2)
letters = [p for p in subs if area(p) > 0]; holes = [p for p in subs if area(p) < 0]
assert len(letters) == 11 and len(holes) == 4, (len(letters), len(holes))
top, bot = letters[:5], letters[5:]

def walk(p, n):
    """n points evenly spaced along the open line p"""
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)

def corner(p, sx, sy):
    lo, hi = p.min(0), p.max(0); q = (p - lo) / (hi - lo) * 2 - 1
    return int(np.argmax(q[:, 0] * sx + q[:, 1] * sy))

def split(p, a, b):
    """the closed outline p (clockwise) as the side from corner a to corner b, and the way back"""
    roll = np.roll(p, -a, axis=0); m = (b - a) % len(p)
    return np.concatenate([walk(roll[:m + 1], N_OUT), walk(np.concatenate([roll[m:], roll[:1]]), N_IN)])

at = lambda x, y: int(((np.arctan2(y - cy, x - cx) + np.pi) / (2 * np.pi) * A)) % A
gap = lambda a, b: (a[:, 0].max() + b[:, 0].min()) / 2
topcut = [at(x, outer[np.argmin(np.where(outer[:, 1] < cy, abs(outer[:, 0] - x), 1e9)), 1]) for x in (gap(top[i], top[i + 1]) for i in range(4))]
botcut = [at(x, outer[np.argmin(np.where(outer[:, 1] > cy, abs(outer[:, 0] - x), 1e9)), 1]) for x in (gap(bot[i], bot[i + 1]) for i in range(5))]
left, right = at(cx - 300, cy), at(cx + 300, cy)

def piece(a, b):
    a -= 6; b += 6            # a hair of overlap, so no gap shows between two pieces
    if b <= a: b += A
    i = np.arange(a, b + 1) % A
    return np.concatenate([walk(outer[i], N_OUT), walk(inner[i][::-1], N_IN)])

TL, TR, BL, BR = (-1, -1), (1, -1), (-1, 1), (1, 1)
plan = []                     # letter, first corner, last corner, stretch of the outline (clockwise)
for i, p in enumerate(top): plan.append((p, BL if i == 0 else TL, BR if i == 4 else TR, left if i == 0 else topcut[i - 1], right if i == 4 else topcut[i]))
for i, p in enumerate(bot): plan.append((p, TR if i == 5 else BR, TL if i == 0 else BL, right if i == 5 else botcut[i], left if i == 0 else botcut[i - 1]))
out = {"dot": [round(v, 1) for v in dot], "logo": [round(float(v), 2) for v in (cx - 1977 / 2 * S, cy - 1474 / 2 * S, 1977 * S, 1474 * S)], "pieces": []}   # logo: where the whole logo sits
for k, (p, a, b, s, e) in enumerate(plan):
    ia, ib = corner(p, *a), corner(p, *b)
    if k == 5: ia = int(np.argmax(p[:, 1] * 1.0 + p[:, 0] * .35))      # the V: its outward side is the foot and the left stroke
    q = {"a": split(p, ia, ib).round(1).tolist(), "b": piece(s, e).round(1).tolist()}
    mine = [h for h in holes if p[:, 0].min() < h[:, 0].mean() < p[:, 0].max() and p[:, 1].min() < h[:, 1].mean() < p[:, 1].max()]
    if mine:
        h = np.concatenate([mine[0], mine[0][:1]]); q["h"] = walk(h, 41)[:-1].round(1).tolist()
        mid = (s + ((e - s) % A) // 2) % A; q["c"] = ((outer[mid] + inner[mid]) / 2).round(1).tolist()
    out["pieces"].append(q)
flat = lambda o: [v for pt in o for v in pt]
for q in out["pieces"]:
    for key in ("a", "b", "h"):
        if key in q: q[key] = [int(round(v)) for v in flat(q[key])]
f = os.path.join(HERE, "assets", "home", "morph.json"); json.dump(out, open(f, "w"), separators=(",", ":"))
print(os.path.getsize(f), "bytes; bow tie", box, "dot", out["dot"], "logo scale", round(S, 4))

if len(sys.argv) > 2:
    sheet = Image.new("L", (8 * 420, 320), 20)
    for n, t in enumerate(np.linspace(0, 1, 8)):
        im = Image.new("L", (1024, 1024), 20); dr = ImageDraw.Draw(im)
        for q in out["pieces"]:
            a, b = np.array(q["a"]).reshape(-1, 2), np.array(q["b"]).reshape(-1, 2); dr.polygon([tuple(v) for v in a + (b - a) * t], fill=255)
            if "h" in q: h = np.array(q["h"]).reshape(-1, 2); u = min(1, t * 2); dr.polygon([tuple(v) for v in h + (np.array(q["c"]) - h) * u], fill=20)
        sheet.paste(im.crop((60, 160, 964, 860)).resize((410, 317)), (n * 420, 0))
    sheet.save(sys.argv[2])
