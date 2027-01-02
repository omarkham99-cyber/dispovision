# The spin at the end of the lens part, like a prize wheel (Owen, 1-1): two turns around the lens's own axis, leaning to the side and back, through eight of the lens's colors, to rest on black
# ("it should end on black"). It is spinning already when the lens comes into view, so the two turns also close into a loop: the last fade goes either to black (`end`) or back to red (`loop`, a few
# pictures of its own). home.js goes around the loop at full speed until the lens is well in view, and then takes the way to the end, slower and slower. The color belongs to the ANGLE, so the fades
# slow down with the wheel. lens_spin_move.py > poses.json (for lens_spin_render.py); --page <where.json> > spin4.json (for home.js)
import json, math, sys
TURNS, SECONDS, LEAN = 2, 4.4, 32   # SECONDS: from full speed to rest, over the two turns
# The parts of the lens from back to front, in centimeters: how deep each lies behind the front, and the circle it is seen in (radius, and the circle's own depth when it is another): the side in
# four slices (the grips reach 3.1), the front, the cone, the glass's rim, and the glass (1: it doesn't turn, the light in it stands still; what is behind it is round). Measured on the pictures with the renderer's own camera: the circles cover the lens exactly, at every angle.
LAYERS = [[1.4, 3.03], [1.15, 3.12], [.8, 3.12], [.45, 3.12], [0, 3.03], [.5, 1.8, .2], [.3, .7, .3], [.3, .6, .3, 1]]
COLORS = ['ac0300', 'fec4dd', '0f5ea0', '5fccb7', '04af47', 'f0c940', 'b7561f', '1f1f1f']   # red, pink, blue, teal, green, yellow, burnt orange, black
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
REST, LAST = .98, len(COLORS) - 1                                                      # the last color is whole a little before the wheel stands still
def color(e, loop=False):   # linear light; a short rest on every color. loop: from the one before the last back to the first
    x = min(1, e / REST) * LAST; i = min(LAST - 1, int(x)); f = max(0, min(1, (x - i - .1) / .8)); f = f * f * (3 - 2 * f)
    p, q = lab(COLORS[i]), lab(COLORS[0 if loop and i == LAST - 1 else i + 1]); return rgb([s + (t - s) * f for s, t in zip(p, q)])
def pose(a, loop=False): e = a / 360 / TURNS; return dict(yaw=round(LEAN * math.sin(math.pi * e) ** 2, 4), spin=round(a - 360 * TURNS, 4), color=[round(c, 5) for c in color(e, loop)])
def ways():   # every rendered picture's angle, and the two ways through them: [angle, picture]
    A = angles(); k = max(i for i, a in enumerate(A) if a / 360 / TURNS <= REST * (LAST - .9) / LAST); n = math.ceil((360 * TURNS - A[k]) / 7.5)
    B = [A[k] + (360 * TURNS - A[k]) * i / n for i in range(1, n)]   # the very last one is the first picture again
    return A, B, dict(end=[[round(a, 2), i] for i, a in enumerate(A)], loop=[[round(a, 2), i] for i, a in enumerate(A[:k + 1])] + [[round(a, 2), len(A) + i] for i, a in enumerate(B)] + [[360 * TURNS, 0]])
FAST, SLOW, SHARP = 14.9, 5, 520   # the page gets fewer pictures than were rendered (less to load): at least this many degrees apart up to SHARP, and after it; only the ones after SHARP also in the large size
def ship():   # the rendered pictures the page gets, in its own order (small ones first), how many of them come only small, and the ways through them
    A, B, W = ways(); k = W['loop'][-len(B) - 2][1]; keep = [0]
    for i, a in enumerate(A[1:], 1):
        if a - A[keep[-1]] >= (FAST if a <= SHARP else SLOW) or i in (k, len(A) - 1): keep.append(i)
    more = [len(A) + i for i in range(1, len(B), 2)]; small = [i for i in keep if A[i] <= SHARP] + more; order = small + [i for i in keep if A[i] > SHARP]; at = {p: n for n, p in enumerate(order)}
    return order, len(small), {w: [[a, at[p]] for a, p in v if p in at] for w, v in W.items()}
if __name__ == '__main__':
    A, B, W = ways(); P = [pose(a) for a in A] + [pose(a, True) for a in B]
    if len(sys.argv) > 2:   # the lens in perspective in each picture (the 11 numbers of lens_spin_render.py)
        w = json.load(open(sys.argv[2])); O, _, W = ship(); print(json.dumps(dict(ms=round(SECONDS * 1000), layers=LAYERS, ways=W, at=[[0] + w[str(i)] for i in O]), separators=(',', ':')))
    else: print(json.dumps(P))
