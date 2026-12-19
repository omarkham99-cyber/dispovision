"""Home page headlines in the logo's own lettering: two lines of Avenir Next Heavy capitals, set to the same width and bent as one
bow tie (straight line between the words, the outside edges pinched in the middle), exactly as the DISPO / VISION mark is built.
The letters are outlines, so every device shows the same shapes. Needs the logo studies folder (make_logos.py, make_profile2.py).

  python3 tools/headlines.py <logo studies folder> [sheet.png]     writes assets/home/h/<name>.svg, and a check sheet if asked
"""
import os, sys
sys.path.insert(0, sys.argv[1])
from make_logos import line, warp, curve, bbox, cap, glyph, HEAVY
from make_profile2 import level, SQ

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'home', 'h')
PINCH, TRACK, GAP, SPACE = .72, 78, 1.0, .42          # the mark's pinch and letter spacing; GAP: space between the lines, in letter spacings; SPACE: a word space, in cap heights

HEADS = {                                             # name: (top line, bottom line)
    'hero':  ('DISPOSABLE LOOK', 'YOUR CAMERA'),
    'short': ('THE SHORT', 'VERSION'),
    'look':  ('PICK', 'YOUR LOOK'),
    'in':    ('THE LOOK COMES', 'FROM THE LENS'),
    'mount': ('MADE FOR', 'YOUR MOUNT'),
    'caps':  ('CAPS', 'TO MATCH'),
    'film':  ('THREE FILM LOOKS', 'COME WITH IT'),
}


def words(text):
    """One line of words; returns rings (cap height centered on y = 0) and the width."""
    x, out = 0.0, []
    for w in text.split(' '):
        r, ww = line(w, HEAVY, track=TRACK)
        out += [[(px + x, py) for px, py in ring] for ring in r]
        x += ww + cap(HEAVY) * SPACE
    return out, x - cap(HEAVY) * SPACE


def lockup(top, bottom, W=3000.0):
    a, wa = words(top); b, wb = words(bottom)
    ka, kb = W / wa, W / wb; ha, hb = cap(HEAVY) * ka, cap(HEAVY) * kb
    g = TRACK * GAP * min(ka, kb) / 2 * 1.25
    a = [[(x * ka, y * ka + ha / 2) for x, y in r] for r in a]          # the top line stands on y = 0
    b = [[(x * kb, y * kb - hb / 2) for x, y in r] for r in b]          # the bottom line hangs from y = 0
    s = curve(PINCH)
    ra, _ = warp(a, W, s, squeeze=SQ); rb, _ = warp(b, W, s, squeeze=SQ)
    ra = level([[(x, y + g) for x, y in r] for r in ra], g, 1); rb = level([[(x, y - g) for x, y in r] for r in rb], -g, -1)
    return ra + rb


def svg(rings, color='#ffffff'):
    x0, y0, x1, y1 = bbox(rings); W, H = x1 - x0, y1 - y0
    d = ' '.join('M' + ' L'.join('%.0f %.0f' % (x - x0, -y - y0) for x, y in r) + 'Z' for r in rings)
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.0f %.0f" width="%d" height="%d"><path fill-rule="evenodd" d="%s" fill="%s"/></svg>' % (W, H, round(W / 4), round(H / 4), d, color), W, H


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); made = {}
    for name, (t, b) in HEADS.items():
        r = lockup(t, b); s, W, H = svg(r); made[name] = (r, W, H)
        open(os.path.join(OUT, name + '.svg'), 'w').write(s)
        print('%-6s %4.0f x %4.0f  ratio %.3f  %d KB' % (name, W, H, W / H, len(s) / 1024))
    if len(sys.argv) > 2:
        from PIL import Image, ImageDraw, ImageChops
        tw = 900; tiles = []
        for name, (r, W, H) in made.items():
            k = tw * 4 / W; th = int(H * k) + 1; x0, y0, _, _ = bbox(r)
            mask = Image.new('1', (tw * 4, th), 0)
            for ring in r:
                m = Image.new('1', (tw * 4, th), 0); ImageDraw.Draw(m).polygon([((x - x0) * k, (-y - y0) * k) for x, y in ring], fill=1); mask = ImageChops.logical_xor(mask, m)
            tiles.append(mask.convert('L').resize((tw, th // 4), Image.LANCZOS))
        cols = 2; rows = (len(tiles) + 1) // 2; ch = max(t.size[1] for t in tiles) + 80
        sheet = Image.new('RGB', (cols * (tw + 80) + 80, rows * ch + 80), '#000')
        for i, t in enumerate(tiles):
            sheet.paste(Image.new('RGB', t.size, '#f4ecd8'), (80 + (i % cols) * (tw + 80), 80 + (i // cols) * ch), t)
        sheet.save(sys.argv[2]); print('sheet', sheet.size)
