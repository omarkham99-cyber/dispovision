# The home page's iPhone standing up, frame by frame: blender -b <iPhone model>.blend --python tools/iphone.py -- <args>. The model is not in this repository. args: outdir size samples N i,i,...|a-b[:step] [color]
# color: a name from phone_colors.py (its metal, and its softer light and light room, so that the last picture is phone-<color>.webp with the app on it). None: silver, in the dark room.
# On the page: phone8-x and phone8-l, January 1, 2027: 1500 64 100 0-99 burgundy, with shoot0.png (the app's camera page, 1206 x 2622) in the working folder. Each picture is cut to the phone on a 300 x 300 grid (data-box),
# saved as webp at 1500 (-x, quality 80) and at 1200 (-l, quality 78), method 6, alpha_quality 90. data-low: how far below the middle the phone reaches.
import bpy,sys,math,json,os
from mathutils import Matrix,Vector
out,size,samples,N,which,*color=sys.argv[sys.argv.index('--')+1:]; size=int(size);samples=int(samples);N=int(N)
if ',' in which or which.isdigit(): L=[int(x) for x in which.split(',')]
else: r,_,st=which.partition(':');a,b=r.split('-');L=list(range(int(a),int(b)+1,int(st or 1)))
D=bpy.data;S=bpy.context.scene;o=lambda n:D.objects[n]
root=o('Iphone 17 Pro Max');C=Vector((-.00005,-.0008,.0001))
# finish: silver aluminum, or the color asked for
FINISH=((.78,.785,.80),.3,(.5,.505,.52))
if color: exec(next(l for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'phone_colors.py')) if l.startswith('COLORS=')));FINISH=COLORS[color[0]]
def metal(m,col,met,ro):
    nt=m.node_tree;b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED')
    for k in('Base Color','Roughness'):
        for l in list(b.inputs[k].links): nt.links.remove(l)
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=ro
metal(D.materials['CosmicOrange_Kodak'],FINISH[0],1,FINISH[1]);metal(D.materials['CosmicOrange_Antenna'],FINISH[2],0,.45);metal(D.materials['ControlGlass'],FINISH[0],1,FINISH[1])
for n in ('Camera Rings',):
    nt=D.materials[n].node_tree;nt.nodes.clear();b=nt.nodes.new('ShaderNodeBsdfPrincipled');b.inputs['Base Color'].default_value=(.6,.6,.62,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=.3;q=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(b.outputs[0],q.inputs[0])
# display: the app, at its own exact colors
sc=o('Screen');me=sc.data;uv=me.uv_layers.new(name='app');me.uv_layers.active=uv
x0,x1,z0,z1=-.03655,.03647,-.0789,.07949
for l in me.loops:
    v=sc.matrix_world@me.vertices[l.vertex_index].co; uv.data[l.index].uv=((v.x-x0)/(x1-x0),(v.z-z0)/(z1-z0))
m=D.materials.new('App');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();t=nt.nodes.new('ShaderNodeTexImage');t.image=D.images.load(os.path.abspath('shoot0.png'));t.extension='EXTEND';u=nt.nodes.new('ShaderNodeUVMap');u.uv_map='app';e=nt.nodes.new('ShaderNodeEmission');q=nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(u.outputs[0],t.inputs[0]);nt.links.new(t.outputs[0],e.inputs[0]);nt.links.new(e.outputs[0],q.inputs[0]);sc.data.materials[0]=m
for s in sc.material_slots: s.material=m
def glass(m,base):   # base None: clear over the display; black: the bezel
    nt=m.node_tree;nt.nodes.clear();f=nt.nodes.new('ShaderNodeFresnel');f.inputs[0].default_value=1.42;g=nt.nodes.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.04
    a=nt.nodes.new('ShaderNodeBsdfTransparent') if base is None else nt.nodes.new('ShaderNodeBsdfDiffuse')
    if base is not None: a.inputs[0].default_value=(.001,.001,.001,1)
    x=nt.nodes.new('ShaderNodeMixShader');q=nt.nodes.new('ShaderNodeOutputMaterial');bk=nt.nodes.new('ShaderNodeNewGeometry');mu=nt.nodes.new('ShaderNodeMath');mu.operation='SUBTRACT';mu.inputs[0].default_value=1;nt.links.new(bk.outputs['Backfacing'],mu.inputs[1]);mv=nt.nodes.new('ShaderNodeMath');mv.operation='MULTIPLY';nt.links.new(f.outputs[0],mv.inputs[0]);nt.links.new(mu.outputs[0],mv.inputs[1]);mw=nt.nodes.new('ShaderNodeMath');mw.operation='MULTIPLY';mw.inputs[1].default_value=0;nt.links.new(mv.outputs[0],mw.inputs[0]);nt.links.new(mw.outputs[0],x.inputs[0]);nt.links.new(a.outputs[0],x.inputs[1]);nt.links.new(g.outputs[0],x.inputs[2]);nt.links.new(x.outputs[0],q.inputs[0])
glass(D.materials['Touch screen'],None);glass(D.materials['Screen black glossy part'],0)
def plain(n,col,met,ro):
    m=D.materials.new(n);m.use_nodes=True;b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(*col,1);b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=ro;return m
# front camera: nearly invisible in the black glass, no gray ring
for n in ('Circle.009','Sphere.007'): o(n).hide_render=True
lens=plain('front lens',(.002,.0025,.005),0,.12)
for q in o('Sphere.006').material_slots: q.material=lens
# USB-C: an open dark port with a thin tongue set back in it (the model had it filled)
hole=D.materials.new('hole');hole.use_nodes=True;hn=hole.node_tree;hn.nodes.clear();he=hn.nodes.new('ShaderNodeEmission');he.inputs[0].default_value=(0,0,0,1);hn.links.new(he.outputs[0],hn.nodes.new('ShaderNodeOutputMaterial').inputs[0])  # pure black, takes no light
tongue=plain('tongue',(.03,.03,.032),0,.45);cu=o('Cube');cu.material_slots[2].material=hole;cu.material_slots[3].material=tongue
me=cu.data;V={k for p in me.polygons if p.material_index==3 for k in p.vertices};W=cu.matrix_world;Wi=W.inverted();cs=[W@me.vertices[k].co for k in V];mid=(min(c.y for c in cs)+max(c.y for c in cs))/2;mx=(min(c.x for c in cs)+max(c.x for c in cs))/2;zf=min(c.z for c in cs)
for k in V:
    c=W@me.vertices[k].co; c.y=mid+(c.y-mid)*.42; c.x=mx+(c.x-mx)*.84; c.z=max(c.z,zf+.0008) if c.z<zf+.0009 else c.z; me.vertices[k].co=Wi@c
# camera button: one color all along (half of it carried the antenna's plastic)
for p in me.polygons:
    c=W@p.center
    if p.material_index==1 and c.x>.038 and -.045<c.z<-.005 and -.005<c.y<.001: p.material_index=4
# round speaker holes and the two screws beside the port
o('iphone 17 speakers').hide_render=True;screw=plain('screw',(.42,.42,.43),1,.35)
def disc(x,r,z,m):
    bpy.ops.mesh.primitive_circle_add(vertices=40,radius=r,fill_type='NGON',location=(x,-.0021,z));d=bpy.context.object;d.data.materials.append(m);mw_=d.matrix_world.copy();d.parent=root;d.matrix_parent_inverse=root.matrix_world.inverted()
bpy.context.view_layer.update()
for sgn in (-1,1):
    for k in range(-3,4): disc(-.0003+sgn*.0139+k*.00165,.00056,-.0816,hole)
    disc(-.0003+sgn*.0066,.00078,-.0816,screw);disc(-.0003+sgn*.0066,.00036,-.08162,hole)
# the port's outline: two straight sides and round ends, at the real size (8.34 x 2.56 mm). The model's own opening is bowed (smoothed from a few points) and
# smaller, so a black band laid on the metal covers it from this outline inward, and a fine metal edge runs around it.
def outline(w,h,n=24):
    a=w-h;return [(a+h*math.cos(t),h*math.sin(t)) for t in [math.pi/2-math.pi*i/n for i in range(n+1)]]+[(-a+h*math.cos(t),h*math.sin(t)) for t in [-math.pi/2-math.pi*i/n for i in range(n+1)]]
px,py=mx,mid;out_=outline(.00417,.00128);inn=outline(.0036,.00075);dg=bpy.context.evaluated_depsgraph_get()
def under(x,y):
    hit,loc,nor,idx,ob,mt=S.ray_cast(dg,Vector((x,y,-.2)),Vector((0,0,1)));return loc.z
oz=[under(px+x,py+y) for x,y in out_];print('PORT z',min(oz),max(oz),px,py)
bm=D.meshes.new('port');n=len(out_);bm.from_pydata([(px+x,py+y,z-.00002) for (x,y),z in zip(out_,oz)]+[(px+x,py+y,min(oz)-.00002) for x,y in inn],[],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
bm.materials.append(hole);pb=D.objects.new('port',bm);S.collection.objects.link(pb);pb.parent=root;pb.matrix_parent_inverse=root.matrix_world.inverted()
cv=D.curves.new('edge','CURVE');cv.dimensions='3D';cv.bevel_depth=.00005;cv.bevel_resolution=3;sp=cv.splines.new('POLY');sp.points.add(n-1);sp.use_cyclic_u=True
for q,(x,y),z in zip(sp.points,out_,oz): q.co=(px+x,py+y,z-.00001,1)
cv.materials.append(plain('port edge',(.7,.705,.72),1,.22));eb=D.objects.new('edge',cv);S.collection.objects.link(eb);eb.parent=root;eb.matrix_parent_inverse=root.matrix_world.inverted()
# Camera Control: on the real phone its face is level with the frame. The model sinks it .36 mm into a pocket, so a patch of the frame's own metal
# closes the pocket, level with the side, and a hairline seam draws the button on it.
R=(-.0396,-.0207,-.00405,-.00035)   # z from, z to, y from, y to: just past the pocket's sloped edge
def pill(g,n=28):
    r=(R[3]-R[2])/2-g;cy=(R[2]+R[3])/2;z0,z1=R[0]+g+r,R[1]-g-r
    return [(cy+r*math.cos(t),z1+r*math.sin(t)) for t in [math.pi*i/n for i in range(n+1)]]+[(cy+r*math.cos(t),z0+r*math.sin(t)) for t in [math.pi+math.pi*i/n for i in range(n+1)]]
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
def side(y,z): return S.ray_cast(dg,Vector((.2,y,z)),Vector((-1,0,0)))[1].x
ring=pill(0);fx=max(side(y,z) for y,z in ring);print('BUTTON face',fx,'edge',min(side(y,z) for y,z in ring))
inner=pill(.00006);n=len(ring);bt=D.meshes.new('cc');bt.from_pydata([(fx,y,z) for y,z in inner]+[(fx-.00008,y,z) for y,z in ring],[],[tuple(range(n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
bt.materials.append(D.materials['CosmicOrange_Kodak']);bo=D.objects.new('cc',bt);sm=D.curves.new('ccseam','CURVE');sm.dimensions='3D';sm.bevel_depth=.00004;sp=sm.splines.new('POLY');sp.points.add(n-1);sp.use_cyclic_u=True
for q,(y,z) in zip(sp.points,pill(.00034)): q.co=(fx,y,z,1)
sm.materials.append(plain('cc seam',(.05,.05,.052),0,.6))
for b in (bo,D.objects.new('ccseam',sm)): S.collection.objects.link(b);b.parent=root;b.matrix_parent_inverse=root.matrix_world.inverted()
# light: the room is dark gray like the page, long soft boxes above and at both sides
for x in D.objects:
    if x.type=='LIGHT' or x.name.startswith('Card'): x.hide_render=True
w=D.worlds.new('room');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.03,.032,1)
def box(loc,aim,sx,sy,power):
    l=D.lights.new('b','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=power;b=D.objects.new('b',l);S.collection.objects.link(b);b.location=loc;b.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
box((.55,-.25,.05),(0,0,0),.16,.7,3.2);box((-.55,-.2,.1),(0,0,0),.12,.7,2.4);box((0,.25,.62),(0,0,0),.8,.10,2.6);box((.6,.45,.12),(0,0,0),.5,.5,.8);box((0,-.35,-.6),(0,0,0),.5,.06,.8)
cd=D.cameras.new('c');cam=D.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;PH=.16334;dist=2.1*PH;SPAN=1.24*PH
cam.location=C+Vector((0,-dist,0));cam.rotation_euler=(math.pi/2,0,0);cd.sensor_width=36;cd.lens=36*dist/SPAN;cd.clip_start=.001
R=S.render;R.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=samples;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.02;S.cycles.use_denoising=True;S.cycles.transparent_max_bounces=16;S.cycles.max_bounces=6
R.resolution_x=R.resolution_y=size;R.resolution_percentage=100;R.film_transparent=True;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';S.view_settings.view_transform='Standard';S.view_settings.look='None';S.view_settings.exposure=0;S.view_settings.gamma=1;R.use_compositing=False;R.use_sequencer=False;R.use_persistent_data=True
R.use_motion_blur=False
for c in D.cameras: c.dof.use_dof=False
M0=root.matrix_world.copy();T=Matrix.Translation(C)
if color:   # as in phone_colors.py
    w.node_tree.nodes['Background'].inputs[0].default_value=(.46,.46,.46,1)
    for x in S.objects:
        if x.type=='LIGHT' and x.name.startswith('b'): x.data.energy*=.5
    next(x for x in lens.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value=.035   # the light room drew the front camera as a gray dot, which went out as the page laid the app over it
from bpy_extras.object_utils import world_to_camera_view as w2c
# one picture for every refresh of the screen (60 a second). The phone stands up (X), leans (Y), and swivels (Z) all at once, on the same curve the page
# lifts it with (assets/home.js: pose), so no part of the way in is a plain climb.
def pose(u): return 1-(1-u)**2
for i in L:
    lie=1-pose(i/(N-1)); turn=lambda deg,axis: Matrix.Rotation(math.radians(deg*lie),4,axis)
    root.matrix_world=T@turn(-35,'Z')@turn(-78,'X')@turn(40,'Y')@T.inverted()@M0
    bpy.context.view_layer.update()
    if i==N-1:
        p=lambda x,z,y=-.00589:(lambda v:(v.x,1-v.y))(w2c(S,cam,Vector((x,y,z))));json.dump({'disp':[p(x0,z1),p(x1,z0)],'body':[p(-.0391,.08177,-.003),p(.039,-.08157,-.003)],'island':[p(-.0113,.0766),p(.0113,.0699)]},open(out+'/rect.json','w'))
    R.filepath='%s/%03d.png'%(out,i);bpy.ops.render.render(write_still=True);print('DONE',i,flush=True)
