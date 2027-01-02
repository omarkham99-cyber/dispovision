# Makes the pictures of the lens in its parts for the page (see lens-parts.md): housing, insert, glass, each with its own moments and cut to what is in it, and lens-parts.json.
# lens_parts.py FOLDER-OF-RENDERS [quality]     writes assets/home/lens-parts-l, lens-parts-s, lens-parts.json. Then: data-n in src/home.html (how many pictures), pack_pictures.py
import json, os, sys, glob, numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
FULL = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets/home'); Q = int(sys.argv[2]) if len(sys.argv) > 2 else 55
poses = json.load(open(HERE + '/lens-parts/poses.json')); w = json.load(open(HERE + '/lens-parts/where.json'))
HOUSING = [0, 18, 30, 39, 44, 58, 73, 95]; INSERT = [0, 18, 24, 30, 35, 39, 44, 48, 53, 58, 64, 73, 95]
GLASS = sorted(int(f[-7:-4]) for f in glob.glob(FULL + '/inner-*.png') if os.path.exists(f.replace('inner', 'glass')))
FIRST = [[0, 30, 58, 95], [0, 30, 44, 58, 95], [k for i, k in enumerate(GLASS) if i % 3 == 0 or k == 95]]   # it can start with these
KEYS = [HOUSING, INSERT, GLASS]; sm = lambda p: p * p * (3 - 2 * p)
def one(a):
    i, part, f, full = a; L = lambda n: Image.open(f'{FULL}/{n}-{f:03d}.png').convert('RGBA'); im = L(['housing', 'insert', 'inner'][part])
    px = round(full * (1040 + 760 * sm(1 - f / 95)) / 1800); px = max(px, int(full * (.91 if f == 95 else .8)))
    if part == 2: im.putalpha(Image.fromarray((np.asarray(im)[..., 3].astype(float) * np.asarray(L('glass'))[..., 3] / 255).round().astype('uint8')))
    al = np.asarray(im)[..., 3]; y = np.where((al > 2).any(1))[0]; x = np.where((al > 2).any(0))[0]; n = im.width; b = [max(0, x[0] / n - .004), max(0, y[0] / n - .004), min(1, (x[-1] + 1) / n + .004), min(1, (y[-1] + 1) / n + .004)]
    im = im.resize((px, px), Image.LANCZOS); c = [int(b[0] * px), int(b[1] * px), int(np.ceil(b[2] * px)), int(np.ceil(b[3] * px))]; im = im.crop(c)
    p = f'{OUT}/lens-parts-{"l" if full == 1800 else "s"}/{i:02d}.webp'; im.save(p, quality=70 if f == 0 else Q, method=6, alpha_quality=90); return [round(c[0] / px, 5), round(c[1] / px, 5), round((c[2] - c[0]) / px, 5), round((c[3] - c[1]) / px, 5)], os.path.getsize(p)
jobs = [(part, f) for part in range(3) for f in KEYS[part]]; rows = list(range(0, 96, 4)) + [95]; box = {}
for full in (1800, 1200):
    d = f'{OUT}/lens-parts-{"l" if full == 1800 else "s"}'; os.makedirs(d, exist_ok=True); [os.remove(f) for f in glob.glob(d + '/*.webp')]
    with ThreadPoolExecutor(8) as ex: R = list(ex.map(one, [(i, p, f, full) for i, (p, f) in enumerate(jobs)]))
    box['/assets/home/' + os.path.basename(d)] = [b for b, _ in R]; n = lambda p: sum(s for (q, _), (_, s) in zip(jobs, R) if q == p) // 1024
    print(full, len(jobs), 'pictures', sum(s for _, s in R) // 1024, 'KB; housing, insert, glass:', n(0), n(1), n(2), '; to start:', sum(s for (q, f), (_, s) in zip(jobs, R) if f in FIRST[q]) // 1024)
first = [i for i, (p, f) in enumerate(jobs) if f in FIRST[p]]
json.dump(dict(keys=KEYS, order=first + [i for i in range(len(jobs)) if i not in first], need=len(first), rows=rows, at=[[round(v, 5) for v in w[str(r)]] + [round(poses[r][n] / 10, 4) for n in ('housing', 'insert', 'lens')] for r in rows], box=box), open(f'{OUT}/lens-parts.json', 'w'), separators=(',', ':'))
print('moments of the glass', GLASS, 'json', os.path.getsize(f'{OUT}/lens-parts.json'))
