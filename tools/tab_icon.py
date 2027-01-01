# The browser tab icon: the logo (assets/dv-logo.svg) in black on a white circle, clear outside it.
# White, because Safari's dark tabs put a light SQUARE behind a black circle, and none behind a white one (Owen 12-31: "Why is it square, it should be round like google").
# Usage: python tools/tab_icon.py   (needs Pillow and numpy) -> assets/dv-icon-32.png, assets/dv-icon-192.png, favicon.ico
# After a change raise the icons' ?v= in build.mjs, or browsers keep the stored one.
import re, os
import numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
svg = open(os.path.join(ROOT, 'assets/dv-logo.svg')).read()
W, H = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups())
N = 192 * 16      # drawn large, then scaled down
EDGE = 1.09       # circle radius / distance from the middle to the logo's corners
k = N / 2 / EDGE / (np.hypot(W, H) / 2)
ink = np.zeros((N, N), bool)
for d in re.findall(r'<path[^>]* d="([^"]+)"', svg):
    assert not re.search(r'[^MLZ\d.\s-]', d), 'only straight pieces are read'
    for part in re.findall(r'M[^M]+', d):
        xy = np.array(re.findall(r'-?[\d.]+', part), float).reshape(-1, 2)
        im = Image.new('1', (N, N))
        ImageDraw.Draw(im).polygon([(N/2 + (x - W/2)*k, N/2 + (y - H/2)*k) for x, y in xy], fill=1)
        ink ^= np.array(im)
y, x = np.mgrid[:N, :N] + .5
disk = np.hypot(x - N/2, y - N/2) <= N/2
def icon(n):
    s = lambda a: np.array(Image.fromarray(a.astype('float32')).resize((n, n), Image.BOX))
    al = s(disk); g = s(disk & ~ink) / np.maximum(al, 1e-6)   # the half-clear pixels around the circle are as white as the circle: gray ones were a thin ring on Safari's white tile (Owen, 1-1)
    b = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('uint8')
    return Image.fromarray(np.dstack([b(np.where(al > 0, g, 1))] * 3 + [b(al)]), 'RGBA')
icon(192).save(os.path.join(ROOT, 'assets/dv-icon-192.png'), optimize=True)
icon(32).save(os.path.join(ROOT, 'assets/dv-icon-32.png'), optimize=True)
icon(48).save(os.path.join(ROOT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=[icon(16), icon(32)])
