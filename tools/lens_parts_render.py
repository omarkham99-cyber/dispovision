# The lens coming apart, one picture for each of its parts (tools/lens-parts.md): assets/render_seq.py of the DV viewer as it is, with every pose rendered once for each layer. Environment: lens_turn.sh, plus
#   LAYERS="all,housing,insert,inner,glass"   all: the whole picture, for comparing. housing / insert: that part alone. inner: insert and glass. glass: where the glass is (white on clear).
# What is left out is only hidden from the camera: its shadow and its reflections stay. WHERE=1: no pictures, only where.json (see lens_spin_render.py), for the lens as if it were whole; the parts are moved by home.js.
import bpy, os, json
SEQDIR = os.environ['SEQ_SRC']; src = open(os.path.join(SEQDIR, 'render_seq.py')).read()
def once(s, a, b): assert s.count(a) == 1, a; return s.replace(a, b)
src = once(src, 'HERE = os.path.dirname(os.path.abspath(__file__))', 'HERE = %r' % SEQDIR)
src = once(src, 'for i in only:\n', '''
from bpy_extras.object_utils import world_to_camera_view as seen
_where = {}; _layers = os.environ.get("LAYERS", "all").split(",")
_white = bpy.data.materials.new("white"); _white.use_nodes = True; _t = _white.node_tree; _t.nodes.clear(); _e = _t.nodes.new("ShaderNodeEmission"); _o = _t.nodes.new("ShaderNodeOutputMaterial"); _t.links.new(_e.outputs[0], _o.inputs[0])
if os.environ.get("WHERE"):
    import numpy as _np
    for o, (p, L) in parts.items():
        if o.type != "MESH": continue
        v = _np.array([tuple(L @ q.co) for q in o.data.vertices]); r = _np.hypot(v[:, 0], v[:, 1]); print("SHAPE", p, o.name, "z", v[:, 2].min().round(2), v[:, 2].max().round(2), "r", r.min().round(2), r.max().round(2))
        if os.environ.get("FINE") and "Printed" in o.name:
            f_ = _np.array([tuple(L @ q.co) for q in o.data.vertices]); rr = _np.hypot(f_[:, 0], f_[:, 1]); s_ = []
            for z in _np.arange(f_[:, 2].min(), f_[:, 2].max() + .2, .2): w = abs(f_[:, 2] - z) <= .1; w.any() and s_.append("%.1f:%.2f-%.2f" % (z, rr[w].min(), rr[w].max()))
            print("FINE", o.name, " ".join(s_))
        for z in _np.linspace(v[:, 2].min(), v[:, 2].max(), 12): w = abs(v[:, 2] - z) < .35; w.any() and print("   z %.1f  r %.2f to %.2f" % (z, r[w].min(), r[w].max()))
for i in only:
''')
a = src.index('    sc.render.filepath = os.path.join(outdir, "f%03d.png" % i)\n'); b = src.index('print("SEQDONE")')
src = src[:a] + '''    bpy.context.view_layer.update()
    def _p(v):
        q = seen(sc, cam, W @ M @ mathutils.Vector(v)); r = sc.render
        return mathutils.Vector(((q.x - r.border_min_x) / (r.border_max_x - r.border_min_x), 1 - (q.y - r.border_min_y) / (r.border_max_y - r.border_min_y), 1)) * q.z
    _z = 9.7; _c, _x, _y, _b = _p((0, 0, _z)), _p((10, 0, _z)), _p((0, 10, _z)), _p((0, 0, _z - 10))
    _where[i] = [round(v, 6) for v in (*(_c / _c.z)[:2], *((_x - _c) / _c.z), *((_y - _c) / _c.z), *((_b - _c) / _c.z))]
    json.dump(_where, open(os.path.join(outdir, "where-%d.json" % min(only)), "w"))
    if os.environ.get("WHERE"): continue
    for _l in _layers:
        for o, (p, L) in parts.items(): o.visible_camera = {"all": True, "housing": p == "housing", "insert": p == "insert", "inner": p != "housing", "glass": p == "lens"}[_l]
        _keep = [s.material for s in lo.material_slots]; _n = cy.samples; _d = cy.use_denoising
        if _l == "glass":
            for s in lo.material_slots: s.material = _white
            cy.samples = 32; cy.use_denoising = False
        sc.render.filepath = os.path.join(outdir, "%s-%03d.png" % (_l, i)); bpy.ops.render.render(write_still=True)
        for s, m in zip(lo.material_slots, _keep): s.material = m
        cy.samples = _n; cy.use_denoising = _d
''' + src[b:]
exec(compile(src, 'render_seq.py', 'exec'), globals())
