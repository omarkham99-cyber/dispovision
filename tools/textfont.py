"""Builds the site's hosted text font, "DV Text", for devices that do not have Avenir Next Condensed (Windows, Android).

Apple devices keep using their own Avenir Next Condensed: the hosted files are only fetched where that font is missing.

Source: Nunito Sans (variable), SIL Open Font License 1.1, from github.com/google/fonts (ofl/nunitosans). The license is
copied to assets/fonts/OFL.txt and allows changing and hosting the font.

For each weight the site uses, this takes Nunito Sans at its narrowest width and scales the letters sideways so a line of
text is as wide as the same line in Avenir Next Condensed (measured on a Mac; the numbers are in TARGET below), so pages wrap
the same way on every device.

Run:  python tools/textfont.py <path to NunitoSans[YTLC,opsz,wdth,wght].ttf> <path to its OFL.txt>
"""
import os, shutil, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter, Options
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets', 'fonts')
SAMPLE = ("DispoVision is made by Color Precision, a small company based in Los Angeles dedicated to providing accessible "
          "filmic solutions for all kinds of photographers. 28mm f/10 Fixed focus")
# average letter advance (in ems) of SAMPLE in Avenir Next Condensed Regular / Medium / Demi Bold / Bold
TARGET = {400: 0.3508, 500: 0.3628, 600: 0.3783, 700: 0.4044}
UNICODES = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x180)) + list(range(0x2010, 0x2028)) + list(range(0x2030, 0x203B))
            + [0x20AC, 0x2122, 0x2212, 0x2190, 0x2192, 0x00D7])


def advance(font):
    upm, cmap, hm = font['head'].unitsPerEm, font.getBestCmap(), font['hmtx']
    return sum(hm[cmap[ord(c)]][0] for c in SAMPLE) / upm / len(SAMPLE)


def squeeze(font, s):
    """Scale every glyph, its advance, and the kerning sideways by s."""
    glyf, hmtx, order = font['glyf'], font['hmtx'], font.getGlyphOrder()
    gs = font.getGlyphSet()
    new = {}
    for name in order:
        pen = TTGlyphPen(None)                       # components are flattened, so nothing refers to an unscaled glyph
        gs[name].draw(TransformPen(_Decompose(pen, gs), (s, 0, 0, 1, 0, 0)))
        new[name] = pen.glyph()
    for name in order:
        glyf[name] = new[name]
        adv, _ = hmtx[name]
        glyf[name].recalcBounds(glyf)
        hmtx[name] = (round(adv * s), getattr(glyf[name], 'xMin', 0) or 0)
    if 'GPOS' in font:
        _scale_gpos(font['GPOS'].table, s)


class _Decompose:
    """A pen that turns components into plain outlines before they reach the glyph pen."""
    def __init__(self, pen, glyphset): self.pen, self.gs = pen, glyphset
    def moveTo(self, p): self.pen.moveTo(p)
    def lineTo(self, p): self.pen.lineTo(p)
    def qCurveTo(self, *p): self.pen.qCurveTo(*p)
    def curveTo(self, *p): self.pen.curveTo(*p)
    def closePath(self): self.pen.closePath()
    def endPath(self): self.pen.endPath()
    def addComponent(self, name, t):
        self.gs[name].draw(TransformPen(self, t))


def _scale_gpos(obj, s, seen=None):
    seen = seen if seen is not None else set()
    if id(obj) in seen: return
    seen.add(id(obj))
    if isinstance(obj, (list, tuple)):
        for o in obj: _scale_gpos(o, s, seen)
        return
    if not hasattr(obj, '__dict__'): return
    cls = type(obj).__name__
    if cls == 'ValueRecord':
        for k in ('XPlacement', 'XAdvance'):
            if getattr(obj, k, None): setattr(obj, k, round(getattr(obj, k) * s))
    elif cls == 'Anchor':
        obj.XCoordinate = round(obj.XCoordinate * s)
    for v in list(vars(obj).values()):
        if isinstance(v, (list, tuple)) or hasattr(v, '__dict__'): _scale_gpos(v, s, seen)


def main(src, ofl):
    os.makedirs(OUT, exist_ok=True)
    for wght, target in TARGET.items():
        f = instantiateVariableFont(TTFont(src), {'wdth': 75, 'wght': wght, 'opsz': 12, 'YTLC': 500})
        opt = Options(); opt.hinting = False; opt.layout_features = ['kern', 'liga', 'mark', 'mkmk', 'ccmp', 'locl']; opt.name_IDs = [1, 2, 4, 6]; opt.notdef_outline = True
        sub = Subsetter(opt); sub.populate(unicodes=UNICODES); sub.subset(f)
        s = target / advance(f)
        squeeze(f, s)
        for rec in f['name'].names:                  # its own name: this is a changed copy, not Nunito Sans itself
            if rec.nameID in (1, 4): rec.string = 'DV Text'
            if rec.nameID == 6: rec.string = 'DVText-%d' % wght
        f['OS/2'].usWeightClass = wght
        f.flavor = 'woff'
        out = os.path.join(OUT, 'dv-text-%d.woff' % wght)
        f.save(out)
        print(wght, 'scale %.3f' % s, 'advance %.4f (target %.4f)' % (advance(TTFont(out)), target), os.path.getsize(out), 'bytes')
    shutil.copyfile(ofl, os.path.join(OUT, 'OFL.txt'))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
