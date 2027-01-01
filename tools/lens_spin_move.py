# The spin at the end of the lens part, like a prize wheel (Owen, 1-1): two turns around the lens's own axis that only get slower, leaning to the side and back, through seven
# of the lens's colors. The color belongs to the ANGLE, so the fades slow down with the wheel. lens_spin_move.py > poses.json (for lens_spin_render.py); --page <where.json> > spin2.json (for home.js)
import json, math, sys
TURNS, SECONDS, LEAN = 2, 4.4, 32
# The parts of the lens from back to front, in centimeters: how deep each lies behind the front, and the circle it is seen in (radius, and the circle's own depth when it is another): the side in
# four slices (the grips reach 3.08), the front, the cone, the glass. Measured on the pictures with the renderer's own camera: the circles cover the lens exactly, at every angle.
LAYERS = [[1.4, 2.99], [1.15, 3.08], [.8, 3.08], [.45, 3.08], [.08, 2.99], [.5, 1.8, .2], [.3, .7, .3]]
COLORS = ['ac0300', 'fec4dd', '0f5ea0', '5fccb7', '04af47', 'f0c940', 'b7561f']   # red, pink, blue, teal, green, yellow, and the main one, burnt orange
M = 4400; v = [0.]
for i in range(M): u = (i + .5) / M; r = min(1, u / .07); v.append(v[-1] + r * r * (3 - 2 * r) * (1 - u) ** 1.25)   # one pull, then friction
E = [x / v[-1] for x in v]                                                            # how far around (0 to 1) at each moment
def gap(e): d = e * 360 * TURNS; rest = 360 * TURNS - d; return min(7.5, 1.5 + rest * 6 / 200)   # degrees to the next picture: close together at the end, where every step shows
def angles():
    a = [0.]
    while a[-1] < 360 * TURNS: a.append(a[-1] + gap(a[-1] / 360 / TURNS))
    k = 360 * TURNS / a[-1]; return [x * k for x in a]
def lin(c): return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def lab(h):
    r, g, b = (lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
    l, m, s = (x ** (1 / 3) for x in (.4122214708 * r + .5363325363 * g + .0514459929 * b, .2119034982 * r + .6806995451 * g + .1073969566 * b, .0883024619 * r + .2817188376 * g + .6299787005 * b))
    return (.2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s)
def rgb(o):
    L, a, b = o; l, m, s = (x ** 3 for x in (L + .3963377774 * a + .2158037573 * b, L - .1055613458 * a - .0638541728 * b, L - .0894841775 * a - 1.2914855480 * b))
    return [max(0., min(1., x)) for x in (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s)]
def color(e):   # linear light; a short rest on every color, and the last one is whole a little before the wheel stands still
    x = min(1, e / .98) * (len(COLORS) - 1); i = min(len(COLORS) - 2, int(x)); f = max(0, min(1, (x - i - .1) / .8)); f = f * f * (3 - 2 * f)
    p, q = lab(COLORS[i]), lab(COLORS[i + 1]); return rgb([s + (t - s) * f for s, t in zip(p, q)])
def pose(a): e = a / 360 / TURNS; return dict(yaw=round(LEAN * math.sin(math.pi * e) ** 2, 4), spin=round(a - 360 * TURNS, 4), color=[round(c, 5) for c in color(e)])
if __name__ == '__main__':
    P = [pose(a) for a in angles()]
    if len(sys.argv) > 2:   # for each picture: its angle, and the lens in perspective (the 11 numbers of lens_spin_render.py)
        w = json.load(open(sys.argv[2])); print(json.dumps(dict(ms=round(SECONDS * 1000), layers=LAYERS, turn=[round(E[i * M // 200] * 360 * TURNS, 2) for i in range(201)], at=[[round(a, 2)] + w[str(i)] for i, a in enumerate(angles())]), separators=(',', ':')))
    else: print(json.dumps(P))
