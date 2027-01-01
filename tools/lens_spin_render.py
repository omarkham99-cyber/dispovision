# Renders poses that carry their own lens color: assets/render_seq.py of the DV viewer as it is, with the color set before every picture. Same environment as lens_turn.sh.
# HOUSING and IRIS have to be MARK: every place that holds this color gets the picture's. Writes where.json beside the pictures, 11 numbers each, for the lens in true perspective: a point x, y on the front and z straight back (cm) is in the picture at
# (m + x X + y Y + z Z) / (1 + x Xw + y Yw + z Zw), as parts of the picture: m (2 numbers), X and Xw, Y and Yw, Z and Zw (3 each). WHERE=1: that alone.
import bpy, os, json
MARK = '#123457'; SEQDIR = os.environ['SEQ_SRC']
src = open(os.path.join(SEQDIR, 'render_seq.py')).read()
def once(s, a, b): assert s.count(a) == 1, a; return s.replace(a, b)
src = once(src, 'HERE = os.path.dirname(os.path.abspath(__file__))', 'HERE = %r' % SEQDIR)
src = once(src, 'for i in only:\n', '''
from bpy_extras.object_utils import world_to_camera_view as seen
_mark = hexcol(%r); _same = lambda v: len(v) >= 3 and all(abs(a - b) < 1e-5 for a, b in zip(v, _mark)); _at = []
for m in bpy.data.materials:
    if not m.node_tree: continue
    for n in m.node_tree.nodes:
        for s in n.inputs:
            if hasattr(s, "default_value") and hasattr(s.default_value, "__len__") and not isinstance(s.default_value, str) and _same(s.default_value): _at.append((s, "default_value")); print("COLOR", m.name, n.name, s.name)
        if n.type == "VALTORGB":
            for el in n.color_ramp.elements:
                if _same(el.color): _at.append((el, "color")); print("COLOR", m.name, n.name, "ramp")
assert len(_at) >= 3
_where = {}
for i in only:
''' % MARK)
src = once(src, '    sc.render.filepath = os.path.join(outdir, "f%03d.png" % i)\n', '''    for s, k in _at: setattr(s, k, (*f["color"], 1))
    bpy.context.view_layer.update()
    def _p(v):
        q = seen(sc, cam, W @ M @ mathutils.Vector(v)); r = sc.render
        return mathutils.Vector(((q.x - r.border_min_x) / (r.border_max_x - r.border_min_x), 1 - (q.y - r.border_min_y) / (r.border_max_y - r.border_min_y), 1)) * q.z
    _z = 9.7; _c, _x, _y, _b = _p((0, 0, _z)), _p((10, 0, _z)), _p((0, 10, _z)), _p((0, 0, _z - 10))
    _where[i] = [round(v, 5) for v in (*(_c / _c.z)[:2], *((_x - _c) / _c.z), *((_y - _c) / _c.z), *((_b - _c) / _c.z))]
    json.dump(_where, open(os.path.join(outdir, "where-%d.json" % min(only)), "w"))
    sc.render.filepath = os.path.join(outdir, "f%03d.png" % i)
    if os.environ.get("WHERE"): continue   # only where.json
''')
exec(compile(src, 'render_seq.py', 'exec'), globals())
