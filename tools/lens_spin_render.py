# Renders poses that carry their own lens color: assets/render_seq.py of the DV viewer as it is, with the color set before every picture. Same environment as lens_turn.sh.
# HOUSING and IRIS have to be MARK: every place that holds this color gets the picture's. Writes where.json beside the pictures, 11 numbers each, for the lens in true perspective: a point x, y on the front and z straight back (cm) is in the picture at
# (m + x X + y Y + z Z) / (1 + x Xw + y Yw + z Zw), as parts of the picture: m (2 numbers), X and Xw, Y and Yw, Z and Zw (3 each). WHERE=1: that alone.
import bpy, os, json
MARK = '#123457'; SEQDIR = os.environ['SEQ_SRC']
src = open(os.path.join(SEQDIR, 'render_seq.py')).read()
def once(s, a, b): assert s.count(a) == 1, a; return s.replace(a, b)
src = once(src, 'HERE = os.path.dirname(os.path.abspath(__file__))', 'HERE = %r' % SEQDIR)
# The glass must not mirror the big light when the lens is seen from the side (Owen, 1-1: "why does it look like a white circle is being drawn around the iris"): the flat rim around it lit up as a white ring, and its
# back washed out the black pupil. The rim is matte black, and the back of the glass is what lies behind it: the black floor, and the hole in it, pure black.
FIX = '''
_rim, _rb = principled("Matte black rim", 0.006, 0.75, 0.05)
lo.data.materials.append(_rim); _zs = [v.co.z for v in lo.data.vertices]; _back = min(_zs); _n = 0
for _f in lo.data.polygons:
    _r = min(math.hypot(lo.data.vertices[i].co.x, lo.data.vertices[i].co.y) for i in _f.vertices); _z = min(lo.data.vertices[i].co.z for i in _f.vertices)
    if _r > 4.95 and _z > _back + .5: _f.material_index = 1; _n += 1
print("RIM FACES", _n)
_top = max(v.co.z for v in floor_obj.data.vertices); _hole = min(math.hypot(v.co.x, v.co.y) for v in floor_obj.data.vertices if v.co.z > _top - .02); print("HOLE", _hole, "GLASS BACK", _back)
_bk, _bb = principled("Glass back: the black floor, and the hole", 0.014, 0.28, 0.5); _t = _bk.node_tree; _N = _t.nodes; _K = _t.links.new
_tc = _N.new("ShaderNodeTexCoord"); _se = _N.new("ShaderNodeSeparateXYZ"); _co = _N.new("ShaderNodeCombineXYZ"); _ln = _N.new("ShaderNodeVectorMath"); _ln.operation = "LENGTH"
_K(_tc.outputs["Object"], _se.inputs[0]); _K(_se.outputs["X"], _co.inputs["X"]); _K(_se.outputs["Y"], _co.inputs["Y"]); _K(_co.outputs[0], _ln.inputs[0])
_gt = _N.new("ShaderNodeMath"); _gt.operation = "GREATER_THAN"; _gt.inputs[1].default_value = _hole; _K(_ln.outputs["Value"], _gt.inputs[0])
_di = _N.new("ShaderNodeBsdfDiffuse"); _di.inputs["Color"].default_value = (0, 0, 0, 1); _mx = _N.new("ShaderNodeMixShader"); _K(_gt.outputs[0], _mx.inputs[0]); _K(_di.outputs[0], _mx.inputs[1]); _K(_bb.outputs[0], _mx.inputs[2])
_out = [n for n in _N if n.type == "OUTPUT_MATERIAL"][0]; _K(_mx.outputs[0], _out.inputs["Surface"]); lo.data.materials.append(_bk)
for _f in lo.data.polygons:
    if all(lo.data.vertices[i].co.z < _back + .02 for i in _f.vertices): _f.material_index = 2
'''
src = 'FIX = %r\n' % FIX + once(src, 'before = set(bpy.data.objects)\n', 'before = set(bpy.data.objects)\nhead += FIX\n')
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
