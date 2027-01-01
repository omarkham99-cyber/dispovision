# The SOFTWARE picture on the home page: a MacBook Pro, an iPad Pro, and an iPhone in one room, under one light. blender -b --python tools/software_pick.py -- <folder> </full/path/out.png> <width> <samples> ['<layout json>']
# The folder holds the two models (not in this repository; tools/editor-shots.md says whose they are), phone_ready.blend (tools/software_phone.py makes it), and the two screens, macw5.png and pad5.png (tools/editor-shots.md says how).
import bpy,sys,math,os,json
from mathutils import Matrix,Vector
a=sys.argv[sys.argv.index('--')+1:];src,out,W,samples=a[0],a[1],int(a[2]),int(a[3]);L=json.loads(a[4] if len(a)>4 else '{"macimg":"macw5.png","padimg":"pad5.png","light":[[45,-20,75,0,0,5,60,60,80000]],"mac":[0,0,0,0,0,0],"phone":[-14.5,-15.5,0,26.73,4.683,0.02],"pad":[16.4,-19,0,-28,4,0],"cam":[12,0,190,18.4],"aim":[0,0,9],"padsize":76,"phonesize":88,"sky":[[0.8,-0.3,0.7,4,0.8],[-0.8,-0.2,0.5,6,0.8],[0,1,0.6,5,1],[0.8,0.56,0.35,7,1.6],[-0.8,0.56,0.35,7,1.6]],"room":0.08,"glow":2,"edge":[0.6,0.5],"macmetal":[0.1,0.5],"phonemetal":[0.15,0.043,0.077,0.4],"phonespin":8,"glass":0.02,"shine":{"mac":[62,0.75,0.15,1.0,0.4],"pad":[62,0.5,0.15,1.6,0.4],"phone":[62,0.18,0.15,1.9,0.38]}}')   # each: x, y, z, turn, lean back, roll
bpy.ops.wm.read_factory_settings(use_empty=True);D=bpy.data;S=bpy.context.scene;rad=math.radians
def bring(f):
    was=set(D.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(src,f));bpy.context.view_layer.update();return [o for o in D.objects if o not in was]
def under(objs,name):
    h=D.objects.new(name,None);S.collection.objects.link(h)
    for o in objs:
        if o.parent is None: o.parent=h
    return h
def nodes(name):
    m=D.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();return m,nt,nt.nodes.new('ShaderNodeOutputMaterial')
def cover(nt,e,q):   # glass: what lights up, and over it the room's soft light, as much as real glass sends back
    if not L.get('glass'): nt.links.new(e.outputs[0],q.inputs[0]);return
    f=nt.nodes.new('ShaderNodeFresnel');f.inputs[0].default_value=1.45;g=nt.nodes.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=L['glass'];x=nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(f.outputs[0],x.inputs[0]);nt.links.new(e.outputs[0],x.inputs[1]);nt.links.new(g.outputs[0],x.inputs[2]);nt.links.new(x.outputs[0],q.inputs[0])
def screen(img,corners,name):
    me=D.meshes.new(name);me.from_pydata(corners,[],[(0,1,2,3)]);uv=me.uv_layers.new();[setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]
    m,nt,q=nodes(name);t=nt.nodes.new('ShaderNodeTexImage');t.image=D.images.load(os.path.join(src,img));t.extension='EXTEND';e=nt.nodes.new('ShaderNodeEmission')
    nt.links.new(t.outputs[0],e.inputs[0]);p=nt.nodes.new('ShaderNodeLightPath');r=nt.nodes.new('ShaderNodeMapRange');r.inputs[3].default_value=L.get('glow',1);r.inputs[4].default_value=1;nt.links.new(p.outputs['Is Camera Ray'],r.inputs[0]);nt.links.new(r.outputs[0],e.inputs[1]);cover(nt,e,q);me.materials.append(m);o=D.objects.new(name,me);S.collection.objects.link(o);return o
def black(name):
    m,nt,q=nodes(name);e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(0,0,0,1);cover(nt,e,q);return m
def metal(name,col,ro):
    m,nt,q=nodes(name);b=nt.nodes.new('ShaderNodeBsdfPrincipled');b.inputs['Base Color'].default_value=(*col,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=ro;nt.links.new(b.outputs[0],q.inputs[0]);return m
def place(h,p,pivot=Vector((0,0,0)),scale=1,stand=False):   # p: x,y,z of the bottom's middle, turn, lean back, roll
    x,y,z,turn,lean,roll=p;h.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(rad(turn),4,'Z')@Matrix.Rotation(rad(-lean),4,'X')@Matrix.Rotation(rad(roll),4,'Y')@(Matrix.Rotation(rad(90),4,'X') if stand else Matrix())@Matrix.Scale(scale,4)@Matrix.Translation(-pivot)
SILVER=(.80,.805,.82)
# ---- MacBook Pro (centimeters)
mb=bring('macbook_pro_m3_16_inch_2024.glb')
for o in mb:
    if o.name.startswith('Object_125'): o.hide_render=True
dis=next(o for o in mb if o.name.startswith('Object_123'));V=[dis.matrix_world@v.co for v in dis.data.vertices]
lo=min(V,key=lambda p:p.z);hi=max(V,key=lambda p:p.z);up=(Vector((0,hi.y-lo.y,hi.z-lo.z))).normalized();nor=Vector((0,-up.z,up.y));x0=min(p.x for p in V);x1=max(p.x for p in V);h=(hi-lo).dot(up);w=x1-x0
base=Vector((0,lo.y,lo.z))+nor*.03;tall=min(h,w/1.6)
c=lambda x,k:tuple(base+up*k+Vector((x,0,0)));ms=screen(L.get('macimg','mac.png'),[c(x0,0),c(x1,0),c(x1,tall),c(x0,tall)],'mac window')
bk=D.meshes.new('strip');b2=lambda x,k:tuple(base-nor*.005+up*k+Vector((x,0,0)));bk.from_pydata([b2(x0,0),b2(x1,0),b2(x1,h),b2(x0,h)],[],[(0,1,2,3)]);bk.materials.append(black('strip'));bo=D.objects.new('strip',bk);S.collection.objects.link(bo)
B=[o.matrix_world@Vector(v) for o in mb if o.type=='MESH' for v in o.bound_box];mz=min(p.z for p in B);print('MAC',[(round(min(p[i] for p in B),2),round(max(p[i] for p in B),2)) for i in range(3)])
mac=under(mb+[ms,bo],'mac');off=L.get('off',[])
place(mac,L.get('mac',[0,0,0,0,0,0]),Vector((0,0,mz)),L.get('macsize',1))
if 'macmetal' in L:
    col,ro=L['macmetal']
    for m in {q.material for o in mb if o.type=='MESH' for q in o.material_slots if q.material}:
        b=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if b and not b.inputs['Base Color'].is_linked and .6<b.inputs['Base Color'].default_value[0]<.9:
            for k,v in (('Metallic',1),('Roughness',ro)):
                for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
                b.inputs[k].default_value=v
            b.inputs['Base Color'].default_value=(col,col*1.005,col*1.02,1)
# ---- iPad Pro (meters), without its Pencil
ip=bring('apple_pencil__ipad_pro.glb');n=lambda o:int(o.name.split('_')[1]) if o.type=='MESH' and '_' in o.name and o.name.split('_')[1].isdigit() else 0
glass,al=black('pad glass'),metal('pad metal',SILVER,.28)
for o in ip:
    k=n(o)
    if 122<=k<=135: o.hide_render=True
    if k in (11,13,15,16):
        for q in o.material_slots: q.material=glass
    elif k in (14,120,6,1,7,8,9,10,114): 
        for q in o.material_slots: q.material=al
g=next(o for o in ip if n(o)==13);P=[g.matrix_world@v.co for v in g.data.vertices];px0,px1=min(p.x for p in P),max(p.x for p in P);py0,py1=min(p.y for p in P),max(p.y for p in P);pz=max(p.z for p in P)+.0002
ps=screen(L.get('padimg','pad.png'),[(px0,py0,pz),(px1,py0,pz),(px1,py1,pz),(px0,py1,pz)],'pad window')
pad=under(ip+[ps],'pad');place(pad,L.get('pad',[17,-15,0,0,0,0]),Vector(((.4289+.6428)/2,-.3188,-.1155)),L.get('padsize',84),True)
# ---- iPhone (meters): the site's own (tools/iphone.py), with the camera on its screen
with D.libraries.load(os.path.join(src,'phone_ready.blend')) as (f,t): t.objects=f.objects
for o in t.objects:
    if o: S.collection.objects.link(o)
bpy.context.view_layer.update();hd=D.objects.new('phone',None);S.collection.objects.link(hd)
for o in t.objects:
    if o and o.parent is None: o.parent=hd
if 'phonemetal' in L:   # the iPhone's color: Burgundy, as on the iPhone 18 Pro
    r,g,bl,ro=L['phonemetal']
    for m in [D.materials.get(x) for x in ('CosmicOrange_Kodak','ControlGlass')]:
        q=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
        for s in ('Base Color','Roughness'):
            for l in list(q.inputs[s].links): m.node_tree.links.remove(l)
        q.inputs['Base Color'].default_value=(r,g,bl,1);q.inputs['Roughness'].default_value=ro
    q=next(x for x in D.materials['CosmicOrange_Antenna'].node_tree.nodes if x.type=='BSDF_PRINCIPLED');q.inputs['Base Color'].default_value=(r*.17,g*.17,bl*.17,1)   # its antenna lines are nearly the same color
if 'edge' in L:   # the metal rims of the iPad and the iPhone: how light, how rough
    col,ro=L['edge']
    for m in {al}|({D.materials.get(x) for x in ('CosmicOrange_Kodak','ControlGlass')}-{None} if 'phonemetal' not in L else set()):
        b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
        for l in list(b.inputs['Roughness'].links): m.node_tree.links.remove(l)
        b.inputs['Base Color'].default_value=(col,col*1.005,col*1.02,1);b.inputs['Roughness'].default_value=ro
place(hd,L.get('phone',[30,-22,0,0,0,0]),Vector((0,-.0005,-.082)),L.get('phonesize',94))
bpy.context.view_layer.update();B=[o.matrix_world@Vector(v) for o in t.objects if o and o.type=='MESH' for v in o.bound_box];print('PHONE',[(round(min(p[i] for p in B),1),round(max(p[i] for p in B),1)) for i in range(3)],[(o.name,o.type) for o in t.objects if o and o.parent is None][:6])
# ---- light
wd=D.worlds.new('room');S.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(*[L.get('room',.05)]*3,1)
nt=wd.node_tree;tc=nt.nodes.new('ShaderNodeTexCoord');last=None   # the room: soft round lights far away, each: x, y, z of where it is, how narrow, how bright
def math2(op,a,b):
    m=nt.nodes.new('ShaderNodeMath');m.operation=op
    for i,v in enumerate((a,b)):
        if isinstance(v,(int,float)): m.inputs[i].default_value=v
        else: nt.links.new(v,m.inputs[i])
    return m.outputs[0]
for x,y,z,narrow,bright in L.get('sky',[]):
    d=nt.nodes.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';nt.links.new(tc.outputs['Generated'],d.inputs[0]);d.inputs[1].default_value=Vector((x,y,z)).normalized()
    v=math2('MULTIPLY',math2('POWER',math2('MAXIMUM',d.outputs['Value'],0.),narrow),bright);last=v if last is None else math2('ADD',last,v)
if last is not None:
    g=wd.node_tree.nodes['Background'];g.inputs[0].default_value=(1,1,1,1);nt.links.new(math2('ADD',last,L.get('room',.05)),g.inputs[1])
def box(loc,aim,sx,sy,power):
    l=D.lights.new('b','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=power;b=D.objects.new('b',l);S.collection.objects.link(b);b.location=loc;b.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
for b in L.get('light',[[0,-5,80,0,0,0,90,50,32000],[-80,-20,35,0,0,8,16,70,26000],[80,-20,35,0,0,8,16,70,26000],[0,-90,45,0,0,5,80,20,9000]]): box(b[:3],b[3:6],*b[6:])
# ---- camera
el,az,dist,fov=L.get('cam',[13,0,95,34]);aim=Vector(L.get('aim',[4,0,10]));cd=D.cameras.new('c');cam=D.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam
cam.location=aim+Vector((math.sin(rad(az))*math.cos(rad(el)),-math.cos(rad(az))*math.cos(rad(el)),math.sin(rad(el))))*dist;cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler();cd.angle=rad(fov);cd.clip_end=1000;cd.clip_start=.1
R=S.render;R.engine='CYCLES'
from bpy_extras.object_utils import world_to_camera_view as see
R.resolution_x=W;R.resolution_y=round(W*.72);bpy.context.view_layer.update()
def mid():
    bpy.context.view_layer.update();p=hd.matrix_world@Vector((0,-.0005,0));return p,see(S,cam,p)
if 'phonespin' in L:   # the phone as placed, then only rotated in the picture, around the line from the camera through its middle (degrees, + leans its top to the left)
    bpy.context.view_layer.update();p=hd.matrix_world@Vector((0,-.0005,0));hd.matrix_world=Matrix.Translation(p)@Matrix.Rotation(rad(L['phonespin']),4,(cam.location-p).normalized())@Matrix.Translation(-p)@hd.matrix_world
if 'phoneat' in L:   # the middle of the phone, in the picture: from the left, from the top (0 to 1)
    for _ in range(4):
        p,q=mid();h=2*math.tan(cd.angle/2)*q.z;X,Y,_z=[cam.matrix_world.to_3x3().col[i] for i in range(3)]
        hd.matrix_world=Matrix.Translation(X*((L['phoneat'][0]-q.x)*h)+Y*(((1-L['phoneat'][1])-q.y)*h*.72))@hd.matrix_world
print('PHONE mid',[round(v,4) for v in mid()[1]],[round(v,1) for v in mid()[0]])
B=[o.matrix_world@v.co for o in mac.children_recursive if o.type=='MESH' and not o.hide_render for v in o.data.vertices];print('PHONE mac',[(round(min(p[i] for p in B),1),round(max(p[i] for p in B),1)) for i in range(3)])
try:
    pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='METAL';pr.get_devices();[setattr(d,'use',d.type=='METAL') for d in pr.devices];S.cycles.device='GPU'
except Exception as e: print('CPU',e)
if L.get('shine'):   # every display mirrors a lamp of its own, all in this one room (tools/shine.py); each: which way, where its edge crosses, how soft, how bright, how much is left at the corner
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from shine import lamp,glass_on
    glass_on(lambda k:next(o for o in t.objects if o and o.name.split('.0')[0]==k.split('.0')[0] and o.name==k));bpy.context.view_layer.update();eye=cam.location.copy();sc=next(o for o in t.objects if o and o.name=='Screen')
    for who,cs in (('mac',[ms.matrix_world@ms.data.vertices[i].co for i in (3,2,0)]),('pad',[ps.matrix_world@ps.data.vertices[i].co for i in (3,2,0)]),('phone',[hd.matrix_world@Vector(v) for v in ((-.0359,-.00589,.0798),(.0359,-.00589,.0798),(-.0359,-.00589,-.0798))])):
        if who in L['shine'] and who not in L.get('off',[]): lamp(*cs,eye,60,**dict(zip(('ang','at','soft','power','far'),L['shine'][who])),size=45)
S.cycles.samples=samples;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.02;S.cycles.use_denoising=True;S.cycles.max_bounces=8;S.cycles.transparent_max_bounces=16
R.resolution_x=W;R.resolution_y=round(W*.72);R.resolution_percentage=100;R.film_transparent=True;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';S.view_settings.view_transform='Standard';S.view_settings.look='None';R.filepath=out
[setattr(o,'hide_render',True) for k,h in (('mac',mac),('pad',pad),('phone',hd)) if k in off for o in h.children_recursive]
bpy.ops.render.render(write_still=True);print('DONE')
