# The shine on a display: a large lamp standing exactly where that glass mirrors it, so where it lies is said in the picture itself. Used by phones.py and software_pick.py.
import bpy,math
from mathutils import Vector,Matrix
def lamp(tl,tr,bl,eye,far_away,ang=62,at=.18,soft=.15,power=1.9,far=.38,size=1.0,only=None):
    """tl, tr, bl: corners of the display in the room; eye: where the camera is; far_away: how far behind the camera's side the lamp stands.
    ang: which way the shine lies in the picture (0 right, 90 up); at: where its edge crosses (0 the middle, 1 half the display's height away); soft: how wide the edge is;
    power: how bright it is right behind the edge; far: how much of that is left at the far corner."""
    tl,tr,bl=map(Vector,(tl,tr,bl));X=(tr-tl).normalized();Z=(tl-bl).normalized();o=(tr+bl)/2;half=(tl-bl).length/2;n=X.cross(Z).normalized();n=n if n.dot(eye-o)>0 else -n
    def hit(u,v): g=o+X*u*half+Z*v*half;d=(g-eye).normalized();return g,d-2*d.dot(n)*n
    g0,r0=hit(0,0);c=g0+r0*far_away
    def on(u,v): g,r=hit(u,v);return g+r*((c-g).dot(-r0)/r.dot(-r0))-c
    a=on(.5,0)-on(-.5,0);b=on(0,.5)-on(0,-.5);G=Matrix(((a.dot(a),a.dot(b)),(a.dot(b),b.dot(b)))).inverted();du=a*G[0][0]+b*G[0][1];dv=a*G[1][0]+b*G[1][1]
    w=du*math.cos(math.radians(ang))+dv*math.sin(math.radians(ang));ea=a.normalized();eb=(b-ea*b.dot(ea)).normalized();h=size
    D=bpy.data;me=D.meshes.new('shine');me.from_pydata([tuple(c+ea*p*h+eb*q*h) for p,q in ((-1,-1),(1,-1),(1,1),(-1,1))],[],[(0,1,2,3)]);ob=D.objects.new('shine',me);bpy.context.scene.collection.objects.link(ob)
    m=D.materials.new('shine');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;g=N('ShaderNodeNewGeometry');s=N('ShaderNodeVectorMath');s.operation='SUBTRACT';s.inputs[1].default_value=c;t.links.new(g.outputs['Position'],s.inputs[0])
    d=N('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';d.inputs[1].default_value=w;t.links.new(s.outputs[0],d.inputs[0])
    def ramp(a0,a1,b0,b1,kind='SMOOTHERSTEP'):
        r=N('ShaderNodeMapRange');r.interpolation_type=kind
        for i,v in ((1,a0),(2,a1),(3,b0),(4,b1)): r.inputs[i].default_value=v
        t.links.new(d.outputs['Value'],r.inputs[0]);return r.outputs[0]
    k=N('ShaderNodeMath');k.operation='MULTIPLY';t.links.new(ramp(at-soft/2,at+soft/2,0,1),k.inputs[0]);t.links.new(ramp(at,at+1.15,power,far*power,'LINEAR'),k.inputs[1])
    mask=None   # as large as its own display's mirror image and no larger: the other displays don't see it, and its own sees nothing of the room behind it
    for axis,lim in ((du,(tr-tl).length/2/half*1.14),(dv,1.14)):
        q=N('ShaderNodeVectorMath');q.operation='DOT_PRODUCT';q.inputs[1].default_value=axis;t.links.new(s.outputs[0],q.inputs[0]);ab=N('ShaderNodeMath');ab.operation='ABSOLUTE';t.links.new(q.outputs['Value'],ab.inputs[0])
        le=N('ShaderNodeMath');le.operation='LESS_THAN';le.inputs[1].default_value=lim;t.links.new(ab.outputs[0],le.inputs[0])
        if mask is None: mask=le.outputs[0]
        else: mu=N('ShaderNodeMath');mu.operation='MULTIPLY';t.links.new(mask,mu.inputs[0]);t.links.new(le.outputs[0],mu.inputs[1]);mask=mu.outputs[0]
    e=N('ShaderNodeEmission');t.links.new(k.outputs[0],e.inputs[1]);mx=N('ShaderNodeMixShader');t.links.new(mask,mx.inputs[0]);t.links.new(N('ShaderNodeBsdfTransparent').outputs[0],mx.inputs[1]);t.links.new(e.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],N('ShaderNodeOutputMaterial').inputs[0])
    me.materials.append(m);ob.visible_camera=False;ob.visible_diffuse=False;return ob
def glass_on(o):
    """The saved iPhone's glass reflects again: one smooth sheet over display and border, and nothing of the island shows, as with a dark page."""
    D=bpy.data
    for n in ('Touch screen','Screen black glossy part'):
        t=D.materials[n].node_tree
        for q in t.nodes:
            if q.type=='MATH' and q.operation=='MULTIPLY' and not q.inputs[1].is_linked and q.inputs[1].default_value==0: q.inputs[1].default_value=1
            if q.type=='BSDF_GLOSSY': q.inputs['Roughness'].default_value=.02;q.inputs['Color'].default_value=(1,1,1,1)
            if q.type=='BSDF_DIFFUSE': q.inputs['Color'].default_value=(0,0,0,1)
        x=next(q for q in t.nodes if q.type=='MIX_SHADER');src=x.inputs[0].links[0].from_socket;lp=t.nodes.new('ShaderNodeLightPath');s=t.nodes.new('ShaderNodeMath');s.operation='SUBTRACT';s.use_clamp=True;s.inputs[0].default_value=1;t.links.new(lp.outputs['Transparent Depth'],s.inputs[1])
        k=t.nodes.new('ShaderNodeMath');k.operation='MULTIPLY';t.links.new(src,k.inputs[0]);t.links.new(s.outputs[0],k.inputs[1]);t.links.new(k.outputs[0],x.inputs[0])   # only the first layer the eye meets reflects: near its edge the glass has two
    for q in D.materials['matte jet black'].node_tree.nodes:
        if q.type=='BSDF_PRINCIPLED': q.inputs['Specular IOR Level'].default_value=0;q.inputs['Base Color'].default_value=(.002,.002,.002,1)
    for n in ('Sphere.006','Touch Panel.001'): o(n).hide_render=True
