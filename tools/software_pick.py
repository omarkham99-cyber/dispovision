# The SOFTWARE pick on the home page: a MacBook Pro and an iPad Pro with the editor on their screens, one a run. blender -b --python tools/software_pick.py -- <folder> </full/path/out.png> <width> <samples> mac|pad
# The folder holds the two models (not in this repository; tools/editor-shots.md says whose they are) and mac.png, pad.png, the editor's own windows. tools/software_join.py puts them together with the iPhone.
import bpy,sys,math,os
from mathutils import Matrix,Vector
a=sys.argv[sys.argv.index('--')+1:];src,out,W,samples=a[0],a[1],int(a[2]),int(a[3]);WHAT=a[4];EL=10
bpy.ops.wm.read_factory_settings(use_empty=True);D=bpy.data;S=bpy.context.scene
def bring(f):
    was=set(D.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(src,f));bpy.context.view_layer.update();return [o for o in D.objects if o not in was]
def under(objs,name):   # everything of one model under one handle
    h=D.objects.new(name,None);S.collection.objects.link(h)
    for o in objs:
        if o.parent is None: o.parent=h
    return h
def screen(img,corners,name):   # the editor's window, at its own exact colors, on a sheet just in front of the display
    me=D.meshes.new(name);me.from_pydata(corners,[],[(0,1,2,3)]);uv=me.uv_layers.new();[setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]
    m=D.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();t=nt.nodes.new('ShaderNodeTexImage');t.image=D.images.load(os.path.join(src,img));t.extension='EXTEND';e=nt.nodes.new('ShaderNodeEmission');q=nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(t.outputs[0],e.inputs[0]);nt.links.new(e.outputs[0],q.inputs[0]);me.materials.append(m);o=D.objects.new(name,me);S.collection.objects.link(o);return o
def black(name):
    m=D.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(0,0,0,1);q=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],q.inputs[0]);return m
if WHAT=='mac':
    # ---- MacBook Pro (centimeters): the display leans back; its sheet is the 16:10 window under a black strip where the notch is
    mb=bring('macbook_pro_m3_16_inch_2024.glb')
    for o in mb:
        if o.name.startswith(('Object_125',)): o.hide_render=True   # the lettering on the model's own wallpaper
    dis=next(o for o in mb if o.name.startswith('Object_123'));V=[dis.matrix_world@v.co for v in dis.data.vertices]
    lo=min(V,key=lambda p:p.z);hi=max(V,key=lambda p:p.z);up=(Vector((0,hi.y-lo.y,hi.z-lo.z))).normalized();nor=Vector((0,-up.z,up.y));x0=min(p.x for p in V);x1=max(p.x for p in V);h=(hi-lo).dot(up);w=x1-x0
    base=Vector((0,lo.y,lo.z))+nor*.03;tall=min(h,w/1.6);print('DISPLAY',round(w,2),round(h,2),'strip',round(h-tall,3),'lean',round(math.degrees(math.atan2(up.y,up.z)),1))
    c=lambda x,k:tuple(base+up*k+Vector((x,0,0)));ms=screen('mac.png',[c(x0,0),c(x1,0),c(x1,tall),c(x0,tall)],'mac window')
    bk=D.meshes.new('strip');b2=lambda x,k:tuple(base-nor*.005+up*k+Vector((x,0,0)));bk.from_pydata([b2(x0,0),b2(x1,0),b2(x1,h),b2(x0,h)],[],[(0,1,2,3)]);bk.materials.append(black('strip'));bo=D.objects.new('strip',bk);S.collection.objects.link(bo)
    mac=under(mb+[ms,bo],'mac')
    # ---- light: a dark room, long soft boxes above and at both sides
    wd=D.worlds.new('room');S.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];bg.inputs[0].default_value=(.06,.06,.064,1)
    def box(loc,aim,sx,sy,power):
        l=D.lights.new('b','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=power;b=D.objects.new('b',l);S.collection.objects.link(b);b.location=loc;b.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    box((0,-10,75),(0,0,0),80,40,26000);box((-70,-30,30),(0,0,8),20,60,14000);box((70,-30,30),(0,0,8),20,60,14000);box((0,-80,40),(0,0,4),70,20,9000);
    # ---- camera
    el=math.radians(EL);aim=Vector((2.95,0,9.55));dist=150;cd=D.cameras.new('c');cam=D.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam
    cam.location=aim+Vector((0,-math.cos(el)*dist,math.sin(el)*dist));cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler();cd.sensor_width=36;cd.lens=36*dist/52.5;cd.clip_end=1000
    ASPECT=.6
else:
    # ---- iPad Pro (the model is in meters), without its Pencil, from straight in front: black glass, and its metal edge as one even line, so no lamp shows in it
    ip=bring('apple_pencil__ipad_pro.glb');glass=black('glass');edge=D.materials.new('edge');edge.use_nodes=True;nt=edge.node_tree;nt.nodes.clear();e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(.36,.36,.37,1);nt.links.new(e.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    n=lambda o:int(o.name.split('_')[1]) if o.type=='MESH' and o.name.split('_')[1].isdigit() else 0
    for o in ip:
        if o.type!='MESH': continue
        if n(o) not in (11,13,14,15,16,120): o.hide_render=True; continue
        for q in o.material_slots: q.material=edge if n(o) in (14,120) else glass
    g=next(o for o in ip if n(o)==13);P=[g.matrix_world@v.co for v in g.data.vertices];px0,px1=min(p.x for p in P),max(p.x for p in P);py0,py1=min(p.y for p in P),max(p.y for p in P);pz=max(p.z for p in P)+.0004
    screen('pad.png',[(px0,py0,pz),(px1,py0,pz),(px1,py1,pz),(px0,py1,pz)],'pad window')
    wd=D.worlds.new('room');S.world=wd;cd=D.cameras.new('c');cam=D.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;cd.type='ORTHO';cd.ortho_scale=.285;cam.location=((px0+px1)/2,(-.3188-.0389)/2,1);ASPECT=1/.77
R=S.render;R.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=samples;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.02;S.cycles.use_denoising=True;S.cycles.max_bounces=6
R.resolution_x=W;R.resolution_y=round(W*ASPECT);R.resolution_percentage=100;R.film_transparent=True;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';S.view_settings.view_transform='Standard';S.view_settings.look='None';R.filepath=out
bpy.ops.render.render(write_still=True);print('DONE')
