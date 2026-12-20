"""headlines.py : draws the home page's headline lines as SVG outlines (assets/home/h/<name>.svg).

The headlines are set in Futura Condensed ExtraBold capitals. That face ships with Apple devices only and cannot be put on
the site as a web font, so each line is a picture of its letters: straight, white, kerned with the font's own pairs, and the
same on every device. The words themselves stay in the page as text for screen readers and search (see src/home.html).
Run with a Python that has fontTools:  python tools/headlines.py
Each picture is as tall as the capitals (plus a hair for the round letters), so the page sizes it by cap height.
"""
import os
from fontTools.ttLib import TTCollection
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

LINES = {
    "hero-1": "DISPOSABLE LOOK.", "hero-2": "YOUR CAMERA.",
    "look": "PICK YOUR LOOK.",
    "in-1": "THE LOOK COMES", "in-2": "FROM THE LENS.",
    "mount-1": "MADE FOR", "mount-2": "YOUR MOUNT.",
    "caps": "CAPS TO MATCH.",
    "film-1": "THREE FILM LOOKS", "film-2": "COME WITH IT.",
}
TRACK = 0.012   # em, between letters
PAD = 0.02      # of the cap height, above and below, for the overshoot of round letters

font = next(f for f in TTCollection("/System/Library/Fonts/Supplemental/Futura.ttc").fonts if f["name"].getDebugName(6) == "Futura-CondensedExtraBold")
upm, cap = font["head"].unitsPerEm, font["OS/2"].sCapHeight
cmap, gs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
kern = font["kern"].kernTables[0].kernTable
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "home", "h")
os.makedirs(out, exist_ok=True)
pad = round(cap * PAD)
for name, text in LINES.items():
    x, d, prev = 0, [], None
    for ch in text:
        g = cmap[ord(ch)]
        if prev: x += kern.get((prev, g), 0)
        pen = SVGPathPen(gs, lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
        gs[g].draw(TransformPen(pen, (1, 0, 0, -1, x, cap + pad)))
        if pen.getCommands(): d.append(pen.getCommands())
        x += hmtx[g][0] + TRACK * upm; prev = g
    w = round(x - TRACK * upm); h = cap + 2 * pad
    with open(os.path.join(out, name + ".svg"), "w") as f:
        f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" fill="#fff"><path d="%s"/></svg>\n' % (w, h, "".join(d)))
    print(name, w, h, round(w / h, 3))
print("cap height / em:", round(cap / upm, 4), " picture height / em:", round((cap + 2 * pad) / upm, 4))
