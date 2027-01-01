# Every iPhone on the site, in one studio light: blender -b phone_ready.blend --python tools/phones.py -- <full/path/tools> <jobs.json>      (phone_ready.blend: tools/software_phone.py)
# A job: {"out": name without ending, "size": 1500, "samples": 64, "color": "burgundy", "pose": {...}, "parts": "body,screen", "screen": "/path/page.png"}. tools/phones_finish.py makes the webp pictures from what this saves.
#   pose: yaw (+ looks to the right of the picture), up (seen from above), lean (back), roll (+ top to the left), dist (the camera's distance, in iPhones); "rise": the entrance of iphone.py, 1 lying to 0 standing
#   body: the iPhone with a see-through display: metal, black border, and over the display only what its glass reflects (nothing, unless a shine is asked for). screen: the display alone, lit by the app's page.
import bpy,sys,os,math,json
from mathutils import Matrix,Vector
tools,jobs=sys.argv[sys.argv.index('--')+1:];jobs=json.load(open(jobs));size=jobs[0]['size'];samples=64;names='burgundy'
src=open(os.path.join(tools,'phone_colors.py')).read();exec(src[src.index('COLORS='):src.index('code=open(src)')])
COLORS={'silver':((.46,.46,.455),.34,(.37,.37,.37)),'burgundy':((.235,.036,.055),.34,(.17,.028,.042)),'glacier':((.27,.37,.53),.34,(.22,.30,.43))}
code=open(os.path.join(tools,'iphone.py')).read();exec(code[code.index('cd=D.cameras.new'):code.index('M0=root')]);M0=root.matrix_world.copy();T=Matrix.Translation(C);PH=.16334;SPAN=1.24*PH
# ---- the studio: a dark room, one large soft light from the upper right, a weaker one from the left. They light the metal; the glass shows none of it (tools/devices.md).
ST=json.loads(os.environ.get('STUDIO','{}'));K={'room':.04,'sky':[[.85,-.25,.8,7,2.6],[-.95,-.05,.25,9,1.4],[.80,.56,.35,14,5.0],[-.80,.56,.35,14,4.2],[.2,.4,-1,5,.3]],'shine':None};K.update(ST)   # shine: None, or how a window of light lies on the glass, as in shine() below
for x in list(S.objects):
    if x.type=='LIGHT' or x.name.startswith('Card'): x.hide_render=True
w=D.worlds.new('studio');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');bg.inputs[0].default_value=(1,1,1,1)
def m2(op,a,b):
    q=nt.nodes.new('ShaderNodeMath');q.operation=op
    for i,v in enumerate((a,b)):
        if isinstance(v,(int,float)): q.inputs[i].default_value=v
        else: nt.links.new(v,q.inputs[i])
    return q.outputs[0]
last=K['room']
for x,y,z,narrow,bright in K['sky']:
    d=nt.nodes.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';nt.links.new(tc.outputs['Generated'],d.inputs[0]);d.inputs[1].default_value=Vector((x,y,z)).normalized()
    last=m2('ADD',m2('MULTIPLY',m2('POWER',m2('MAXIMUM',d.outputs['Value'],0.),narrow),bright),last)
nt.links.new(last,bg.inputs[1])
def shine(mv,cam_at,half,ang,at,soft,low,power,far):
    """A large lamp standing exactly where this glass mirrors it. mv: how the device is turned; half: half its height (m). In the picture: ang, which way it gets brighter (0 right, 90 up); at, where the
    shine's edge crosses (0 the middle of the display, 1 half its height away from it); soft, how wide that edge is; power, how bright it is right behind the edge (times low); far, how much of that is left at the far corner."""
    R3=mv.to_3x3().normalized();n=(R3@Vector((0,-1,0))).normalized();X=(R3@Vector((1,0,0))).normalized();Z=(R3@Vector((0,0,1))).normalized();o0=mv@Vector((0,-.00589,0))+Vector((0,0,0))
    def hit(u,v):   # the ray through this point of the glass, mirrored, where it meets the lamp's plane
        g=o0+X*u*half+Z*v*half;d=(g-cam_at).normalized();r=d-2*d.dot(n)*n
        return g,r
    g0,r0=hit(0,0);c=g0+r0*1.1;pn=-r0
    def on(u,v): g,r=hit(u,v);return g+r*((c-g).dot(pn)/r.dot(pn))-c
    a=(on(.5,0)-on(-.5,0));b=(on(0,.5)-on(0,-.5));G=Matrix(((a.dot(a),a.dot(b)),(a.dot(b),b.dot(b)))).inverted();du=a*G[0][0]+b*G[0][1];dv_=a*G[1][0]+b*G[1][1]   # u = du . (place on the lamp)
    w=du*math.cos(math.radians(ang))+dv_*math.sin(math.radians(ang));h=1.0;ea=a.normalized();eb=(b-ea*b.dot(ea)).normalized()
    me=D.meshes.new('sheet');me.from_pydata([tuple(c+ea*p*h+eb*q*h) for p,q in ((-1,-1),(1,-1),(1,1),(-1,1))],[],[(0,1,2,3)]);ob=D.objects.new('sheet',me);S.collection.objects.link(ob)
    q=D.materials.new('sheet');q.use_nodes=True;t=q.node_tree;t.nodes.clear();N=t.nodes.new;g=N('ShaderNodeNewGeometry');s=N('ShaderNodeVectorMath');s.operation='SUBTRACT';s.inputs[1].default_value=c;t.links.new(g.outputs['Position'],s.inputs[0])
    dv=N('ShaderNodeVectorMath');dv.operation='DOT_PRODUCT';dv.inputs[1].default_value=w;t.links.new(s.outputs[0],dv.inputs[0])
    def ramp(a0,a1,b0,b1,kind='SMOOTHERSTEP'):
        m_=N('ShaderNodeMapRange');m_.interpolation_type=kind
        for i,v in ((1,a0),(2,a1),(3,b0),(4,b1)): m_.inputs[i].default_value=v
        t.links.new(dv.outputs['Value'],m_.inputs[0]);return m_.outputs[0]
    mu=N('ShaderNodeMath');mu.operation='MULTIPLY';t.links.new(ramp(at-soft/2,at+soft/2,0,1),mu.inputs[0]);t.links.new(ramp(at,at+1.15,low*power,far*power,'LINEAR'),mu.inputs[1])
    em=N('ShaderNodeEmission');t.links.new(mu.outputs[0],em.inputs[1]);t.links.new(em.outputs[0],N('ShaderNodeOutputMaterial').inputs[0]);me.materials.append(q);ob.visible_camera=False
    ob.visible_diffuse=False;return ob
LAMPS=[]
# ---- the glass: it reflects only where a shine is asked for (Owen, January 1: "No glare on screens"); otherwise the display shows the page alone, and the light is on the metal
for n in ('Touch screen','Screen black glossy part') if K['shine'] else ():
    for q in D.materials[n].node_tree.nodes:
        if q.type=='MATH' and q.operation=='MULTIPLY' and not q.inputs[1].is_linked and q.inputs[1].default_value==0: q.inputs[1].default_value=1
for n in ('Touch screen','Screen black glossy part'):   # both the same smooth sheet
    t_=D.materials[n].node_tree;mx=next(q for q in t_.nodes if q.type=='MIX_SHADER');lk=mx.inputs[0].links[0];src_=lk.from_socket;lp=t_.nodes.new('ShaderNodeLightPath');sb=t_.nodes.new('ShaderNodeMath');sb.operation='SUBTRACT';sb.use_clamp=True;sb.inputs[0].default_value=1;t_.links.new(lp.outputs['Transparent Depth'],sb.inputs[1])
    mu_=t_.nodes.new('ShaderNodeMath');mu_.operation='MULTIPLY';t_.links.new(src_,mu_.inputs[0]);t_.links.new(sb.outputs[0],mu_.inputs[1]);t_.links.new(mu_.outputs[0],mx.inputs[0])   # only the first layer the eye meets reflects: near its edge the glass has two
    for q in D.materials[n].node_tree.nodes:
        if q.type=='BSDF_GLOSSY': q.inputs['Roughness'].default_value=.02;q.inputs['Color'].default_value=(1,1,1,1)
        if q.type=='BSDF_DIFFUSE': q.inputs['Color'].default_value=(0,0,0,1)
jb=D.materials['matte jet black'];next(x for x in jb.node_tree.nodes if x.type=='OUTPUT_MATERIAL') ;JB=[(x.type,x.name) for x in jb.node_tree.nodes];print('JET',JB)
for x in jb.node_tree.nodes:
    if x.type=='BSDF_PRINCIPLED': x.inputs['Specular IOR Level'].default_value=0;x.inputs['Base Color'].default_value=(.002,.002,.002,1)
for n in ('Sphere.006','Touch Panel.001'): o(n).hide_render=True   # the front camera and the island: black under the glass, as with a dark page
ln=next((x.material for x in o('Sphere.006').material_slots),None)
if ln: next(x for x in ln.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value=.1
an=m.node_tree;outp=next(x for x in an.nodes if x.type=='OUTPUT_MATERIAL');em=next(x for x in an.nodes if x.type=='EMISSION');tex=next(x for x in an.nodes if x.type=='TEX_IMAGE');hold=an.nodes.new('ShaderNodeHoldout')
hs=D.materials.new('hold all');hs.use_nodes=True;hs.node_tree.nodes.clear();hs.node_tree.links.new(hs.node_tree.nodes.new('ShaderNodeHoldout').outputs[0],hs.node_tree.nodes.new('ShaderNodeOutputMaterial').inputs[0])
clear=D.materials.new('clear');clear.use_nodes=True;clear.node_tree.nodes.clear();clear.node_tree.links.new(clear.node_tree.nodes.new('ShaderNodeBsdfTransparent').outputs[0],clear.node_tree.nodes.new('ShaderNodeOutputMaterial').inputs[0])
pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='METAL';pr.get_devices();[setattr(d,'use',d.type=='METAL') for d in pr.devices];S.cycles.device='GPU';R.use_persistent_data=False
S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
R.image_settings.file_format='OPEN_EXR';R.image_settings.color_mode='RGBA';R.image_settings.color_depth='16'
rot=lambda deg,axis: Matrix.Rotation(math.radians(deg),4,axis)
from bpy_extras.object_utils import world_to_camera_view as w2c
body=[x for x in S.objects if x.type=='MESH' and not x.hide_render and x not in LAMPS and x.name!='Screen'];scr=o('Screen');panel=[x for x in body if any(q.material and q.material.name in ('Touch screen',) for q in x.material_slots)]
PAD=None;PHONE=[x for x in S.objects if x.type in ('MESH','CURVE','FONT','SURFACE','META') and not x.hide_render]
def ipad(file):   # the iPad Pro of tools/software_pick.py, without its Pencil, in its real size (28.2 cm tall), its middle where the iPhone's is
    was=set(D.objects);bpy.ops.import_scene.gltf(filepath=file);bpy.context.view_layer.update();ob=[x for x in D.objects if x not in was];n=lambda x:int(x.name.split('_')[1]) if x.type=='MESH' and '_' in x.name and x.name.split('_')[1].isdigit() else 0
    gl=D.materials['Screen black glossy part'];al=D.materials.new('pad metal');al.use_nodes=True;q=next(x for x in al.node_tree.nodes if x.type=='BSDF_PRINCIPLED');q.inputs['Base Color'].default_value=(.42,.425,.435,1);q.inputs['Metallic'].default_value=1;q.inputs['Roughness'].default_value=.33
    for x in ob:
        k=n(x)
        if k>=122 or x.type=='MESH' and max((x.matrix_world@Vector(v)).z for v in x.bound_box)>-.1122: x.hide_render=True;print('OFF',x.name)   # the Pencil
        for z in x.material_slots:
            if k in (11,12,13,15,16): z.material=gl
            elif k in (14,120,6,1,7,8,9,10,114): z.material=al
    g=next(x for x in ob if n(x)==13);V=[g.matrix_world@v.co for v in g.data.vertices];a0,a1=min(v.x for v in V),max(v.x for v in V);b0,b1=min(v.y for v in V),max(v.y for v in V);top=max(v.z for v in V);print('PADGLASS',a0,a1,b0,b1,top)
    me=D.meshes.new('pad page');me.from_pydata([(a0,b0,top+.0002),(a1,b0,top+.0002),(a1,b1,top+.0002),(a0,b1,top+.0002)],[],[(0,1,2,3)]);uv=me.uv_layers.new(name='app');[setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))];me.materials.append(m);pg=D.objects.new('pad page',me);S.collection.objects.link(pg)
    me2=D.meshes.new('pad glass');e_=.0025;me2.from_pydata([(a0-e_,b0-e_,top+.0006),(a1+e_,b0-e_,top+.0006),(a1+e_,b1+e_,top+.0006),(a0-e_,b1+e_,top+.0006)],[],[(0,1,2,3)]);me2.materials.append(D.materials['Touch screen']);gg=D.objects.new('pad glass',me2);S.collection.objects.link(gg)
    h_=D.objects.new('pad',None);S.collection.objects.link(h_)
    for x in ob+[pg,gg]:
        if x.parent is None: x.parent=h_
    B=[x.matrix_world@Vector(v) for x in ob if x.type=='MESH' and not x.hide_render for v in x.bound_box];lo=Vector([min(v[i] for v in B) for i in range(3)]);hi=Vector([max(v[i] for v in B) for i in range(3)]);k=.2816/(hi.y-lo.y);c=(lo+hi)/2
    base=T@Matrix.Rotation(math.radians(90),4,'X')@Matrix.Scale(k,4)@Matrix.Translation(-c);return dict(h=h_,base=base,body=[x for x in ob+[gg] if x.type=='MESH' and not x.hide_render],scr=pg,panel=[gg],corners=[(a0,b1,top),(a1,b1,top),(a1,b0,top),(a0,b0,top)])
quads={};now=None
def keepnumbers(f):   # premultiplied, linear, as numpy: no other program here reads EXR
    import numpy as np
    i=D.images.load(f);i.colorspace_settings.name='Non-Color';x=np.empty(len(i.pixels),'float32');i.pixels.foreach_get(x);np.save(f[:-4]+'.npy',x.reshape(i.size[1],i.size[0],4)[::-1].astype('float16'));D.images.remove(i);os.remove(f)
for j in jobs:
    p=j.get('pose',{});size=j.get('size',size);R.resolution_x=R.resolution_y=size
    if j.get('color','burgundy')!=now: now=j.get('color','burgundy');paint(now)
    p=dict(p);p.setdefault('dist',2.1);dist=p['dist']*PH;cam.location=C+Vector((0,-dist,0));cd.lens=36*dist/(SPAN*p.get('wide',1));cd.clip_end=100
    isp=j.get('device')=='ipad'
    if isp and PAD is None: PAD=ipad(j['model'])
    if PAD:
        for x in PHONE: x.hide_render=isp
        for x in PAD['body']+[PAD['scr']]: x.hide_render=not isp
    if isp:
        SPAN_=1.24*.2816;cam.location=C+Vector((0,-p['dist']*.2816,0));cd.lens=36*p['dist']*.2816/SPAN_;PAD['h'].matrix_world=T@rot(-p.get('roll',0),'Y')@rot(p.get('up',0),'X')@rot(p.get('yaw',0),'Z')@rot(-p.get('lean',0),'X')@T.inverted()@PAD['base']
    elif 'rise' in p: l=p['rise'];root.matrix_world=T@rot(-35*l,'Z')@rot(-78*l,'X')@rot(40*l,'Y')@T.inverted()@M0
    else: root.matrix_world=T@rot(-p.get('roll',0),'Y')@rot(p.get('up',0),'X')@rot(p.get('yaw',0),'Z')@rot(-p.get('lean',0),'X')@T.inverted()@M0
    bpy.context.view_layer.update();mv=root.matrix_world@M0.inverted()
    for x in LAMPS: D.objects.remove(x,do_unlink=True)
    LAMPS.clear();half=(.1408 if isp else .0817)
    for q in j.get('shines',[p]) if K['shine'] else []:
        if 'rise' in q: mq=(lambda l:T@rot(-35*l,'Z')@rot(-78*l,'X')@rot(40*l,'Y')@T.inverted())(q['rise'])
        else: mq=T@rot(-q.get('roll',0),'Y')@rot(q.get('up',0),'X')@rot(q.get('yaw',0),'Z')@rot(-q.get('lean',0),'X')@T.inverted()
        LAMPS.append(shine(mq,C+Vector((0,-q.get('dist',2.1)*(.2816 if isp else PH),0)),half,**{**K['shine'],**j.get('shine',{})}))
    BODY,SCR,PANEL=(PAD['body'],PAD['scr'],PAD['panel']) if isp else (body,scr,panel)
    f=lambda x,z,y=-.00589:(lambda v:[round(v.x,5),round(1-v.y,5)])(w2c(S,cam,mv@Vector((x,y,z))));quads[j['out'].split('/')[-1]]=[f(x0,z1),f(x1,z1),f(x1,z0),f(x0,z0)]
    for part in j.get('parts','body').split(','):
        for l in list(outp.inputs[0].links): an.links.remove(l)
        if part=='body': an.links.new(hold.outputs[0],outp.inputs[0]);S.cycles.samples=j.get('samples',64);S.cycles.use_denoising=True
        else:   # the display alone: the glass is away, everything else holds its place
            if j.get('screen'):
                im=D.images.load(j['screen'],check_existing=True);im.colorspace_settings.name='sRGB';tex.image=im
            for l in list(em.inputs[0].links): an.links.remove(l)
            an.links.new(tex.outputs[0],em.inputs[0]);an.links.new(em.outputs[0],outp.inputs[0]);S.cycles.samples=24;S.cycles.use_denoising=False
        keep=[]
        if part=='screen':
            for x in BODY:
                if x is SCR: continue
                keep.append((x,[q.material for q in x.material_slots]))
                for q in x.material_slots: q.material=clear if x in PANEL and q.material==D.materials['Touch screen'] else hs   # the glass is clear, and the border keeps its place
        R.filepath=f"{j['out']}-{part}.exr";bpy.ops.render.render(write_still=True);keepnumbers(R.filepath);print('DONE',R.filepath,flush=True)
        for x,ms in keep:
            for q,k in zip(x.material_slots,ms): q.material=k
if jobs: json.dump(quads,open(os.path.dirname(jobs[0]['out'])+'/quads.json','w'))
