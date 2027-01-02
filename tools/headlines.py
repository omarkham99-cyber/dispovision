"""headlines.py : draws the home page's headline lines and button words as SVG outlines (assets/home/h/<name>.svg).

The headlines use the DispoVision logo's own lettering: Avenir Next Heavy capitals, each letter narrowed to 60% of its width, as in the
logo, but set straight (only the logo itself is ever bent). That face ships with Apple devices only and cannot be put on the site as a
web font, so each line is a picture of its letters: kerned with the font's own pairs, and the same on every device. The words themselves
stay in the page as text for screen readers and search (see src/home.html).
Run with a Python that has fontTools:  python tools/headlines.py
Each picture is as tall as the capitals (plus a hair for the round letters), so the page sizes it by cap height.
"""
import os, json, hashlib
from fontTools.ttLib import TTCollection, TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

LINES = {
    "hero-1": "DISPOSABLE LOOK.", "hero-2": "YOUR CAMERA.",
    "look": "PICK YOUR LOOK.",
    "in-1": "REAL DISPOSABLE", "in-2": "LENS INSIDE.",
    "mount-1": "MADE FOR", "mount-2": "YOUR MOUNT.",
    "caps": "CAPS TO MATCH.",
    "film-1": "FILM LOOK.", "film-2": "ANY PHOTO.",
    "pick-1": "LENS", "pick-2": "SOFTWARE",      # the two things to buy, at the top of the home page
    "app-1": "DISPOSABLE.", "app-2": "ON YOUR PHONE.", "app-soon": "COMING SOON",
    "cloud-1": "EVERY PHOTO.", "cloud-2": "EVERY DEVICE.",
    "album-1": "ONE ALBUM.", "album-2": "ALL YOUR FRIENDS.",
    "lock-1": "FILM LOCK.", "lock-2": "LIVE IN THE MOMENT.",
    "btn-editor": "GET EDITOR", "btn-software": "GET SOFTWARE", "btn-app-store": "APP STORE", "btn-pre-order": "PRE-ORDER", "btn-cart": "CART", "btn-info": "INFO",     # the buttons' words, in black
    "nav-about": "ABOUT", "nav-contact": "CONTACT",       # the bar's links, in white
    # the other pages' titles, and their buttons' words (black)
    "pg-lens": "DISPOVISION LENS", "pg-app": "MOBILE APP", "pg-editor": "DESKTOP EDITOR", "pg-cart": "YOUR CART.", "pg-about": "ABOUT DISPOVISION.", "pg-contact": "CONTACT US.",
    "pg-returns": "RETURN POLICY.", "pg-terms": "TERMS OF USE.", "pg-privacy": "PRIVACY POLICY.",
    "pg-missing": "PAGE NOT FOUND.",                       # 404.html: an address the site does not have
    "btn-upload": "UPLOAD", "btn-send": "SEND", "btn-check-out": "CHECK OUT", "btn-shop-now": "SHOP NOW", "btn-continue": "CONTINUE SHOPPING", "btn-add": "ADD",
    "ft-info": "INFO",                                     # the footer's list title, in white
}
XS = 0.6        # each letter's width, as in the logo
TRACK = 0.036   # em, between letters
SPACE = 0.2     # em, a word space (the font's own, narrowed, is too tight between heavy words)
PAD = 0.037     # of the cap height, above and below: round letters (C, G, O, S) reach 20 units past the 708 unit capitals, and .02 cut their tops and bottoms off

font = next(f for f in TTCollection("/System/Library/Fonts/Avenir Next.ttc").fonts if f["name"].getDebugName(6) == "AvenirNext-Heavy")
upm, cap = font["head"].unitsPerEm, font["OS/2"].sCapHeight
cmap, gs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
kern = font["kern"].kernTables[0].kernTable
text700 = TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "fonts", "dv-text-700.woff"))   # see "cells" below
tcmap, tadv, tupm = text700.getBestCmap(), text700["hmtx"], text700["head"].unitsPerEm
PICK = .646 / .817     # the see-through letters' size, of the picture's height (home.css .dvh-pick)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "home", "h")
os.makedirs(out, exist_ok=True)
pad = round(cap * PAD)
sizes = {}
for name, text in LINES.items():
    x, d, prev, starts = 0, [], None, []
    for ch in text:
        starts.append(x)
        if ch == " ": x += SPACE * upm; prev = None; continue
        g = cmap[ord(ch)]
        if prev: x += kern.get((prev, g), 0) * XS
        pen = SVGPathPen(gs, lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
        gs[g].draw(TransformPen(pen, (XS, 0, 0, -1, x, cap + pad)))
        if pen.getCommands(): d.append(pen.getCommands())
        x += hmtx[g][0] * XS + TRACK * upm; prev = g
    w = round(x - TRACK * upm); h = cap + 2 * pad
    fill = "#000" if name.startswith("btn-") else "#fff"
    with open(os.path.join(out, name + ".svg"), "w") as f:
        f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" fill="%s"><path d="%s"/></svg>\n' % (w, h, fill, "".join(d)))
    sizes[name] = [round(w / h * 100), hashlib.sha1(open(os.path.join(out, name + ".svg"), "rb").read()).hexdigest()[:6]]
    # cells: under each headline picture the page has the same words as see-through letters, so a pointer can select them one by one (a picture
    # can only be selected whole). Each letter gets the letter-spacing that makes it exactly as wide as the letter above it.
    if not name.startswith(("btn-", "nav-", "ft-")):
        starts[0] = 0
        sizes[name].append([[ch, round((b - a) / h / PICK - tadv[tcmap[ord(ch)]][0] / tupm, 3)] for ch, a, b in zip(text, starts, starts[1:] + [w])])
    print(name, w, h, "width at height 100:", sizes[name][0])
# build.mjs reads this for the pages it writes itself: each picture's width at height 100, and a short code that changes with the picture
json.dump(sizes, open(os.path.join(out, "sizes.json"), "w"), indent=0, sort_keys=True, separators=(',', ':'))
print("cap height / em:", round(cap / upm, 4))
