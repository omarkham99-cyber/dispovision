# The first page's lens, turning to the side and back: 19 pictures, evenly spaced (1.5 degrees), and home.js turns them to every angle between (tools/lens-turn.md).
# lens_side_pack.py --poses > side.json (for lens_spin_render.py); lens_side_pack.py <folder with the pictures and where-0.json> <assets/home>
import json, os, sys
import lens_spin_move as m
N, YAW = 19, 27.164
if sys.argv[1] == '--poses': print(json.dumps([dict(yaw=round(YAW * (1 - i / (N - 1)), 4), color=[round(c, 5) for c in m.color(6 / 7 * .98)]) for i in range(N)])); sys.exit()
from PIL import Image
src, out = sys.argv[1:3]; w = json.load(open(src + '/where-0.json')); kb = {}
for i in range(N):
    im = Image.open(f'{src}/f{i:03d}.png').convert('RGBA')
    for d, px, q in (('hero5-l', 1200, 48), ('hero5-s', 720, 55)):
        os.makedirs(f'{out}/{d}', exist_ok=True); p = f'{out}/{d}/{i:02d}.webp'; im.resize((px, px), Image.LANCZOS).save(p, quality=q, method=6); kb[d] = kb.get(d, 0) + os.path.getsize(p) // 1024
    if i == N - 1: im.resize((1200, 1200), Image.LANCZOS).save(f'{out}/hero-rest4.webp', quality=86, method=6)
json.dump(dict(side=1, layers=m.LAYERS, at=[[round(i / (N - 1), 5)] + w[str(i)] for i in range(N)]), open(f'{out}/side.json', 'w'), separators=(',', ':')); print(kb)
