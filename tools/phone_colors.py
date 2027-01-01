# The iPhone straight from the front in the iPhone 18 Pro's colors, for the Cloud and live album sections (Owen, January 1: "The phones should be the 3 different iPhone 18 pro colors").
# blender -b phone_ready.blend --python tools/phone_colors.py -- <full/path/tools/iphone.py> <outdir> <size> <samples> <color,color,...>
# phone_ready.blend: tools/software_phone.py. Same light, camera, and place as the last picture of iphone.py; only the metal changes. Apple gives no numbers for its colors: set by eye beside Apple's picture of all four.
import bpy,sys,os,math,json
from mathutils import Matrix,Vector
src,out,size,samples,names=sys.argv[sys.argv.index('--')+1:];size=int(size);samples=int(samples)
COLORS={'silver':((.80,.80,.79),.4,(.66,.66,.66)),'burgundy':((.27,.048,.070),.4,(.20,.036,.052)),'glacier':((.40,.53,.74),.4,(.33,.44,.62))}
D=bpy.data;S=bpy.context.scene;o=lambda n:D.objects[n]
for x in D.objects:
    if x.name not in S.objects: S.collection.objects.link(x)
root=o('Iphone 17 Pro Max');C=Vector((-.00005,-.0008,.0001));x0,x1,z0,z1=-.03655,.03647,-.0789,.07949
m=D.materials.get('App');e=next(n for n in m.node_tree.nodes if n.type=='EMISSION')   # the display is black: the page lays the screen over it
for l in list(e.inputs[0].links): m.node_tree.links.remove(l)
e.inputs[0].default_value=(0,0,0,1)
def paint(name):
    col,ro,line=COLORS[name]
    for n,c,me,r in (('CosmicOrange_Kodak',col,1,ro),('ControlGlass',col,1,ro),('CosmicOrange_Antenna',line,0,.45)):
        b=next(x for x in D.materials[n].node_tree.nodes if x.type=='BSDF_PRINCIPLED')
        for k in ('Base Color','Roughness'):
            for l in list(b.inputs[k].links): D.materials[n].node_tree.links.remove(l)
        b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=me;b.inputs['Roughness'].default_value=r
code=open(src).read();code=code[code.index('# light: the room'):code.index('M0=root')];exec(code)
# softer than there, and a light room: the thin edge shows the metal's own color instead of two white lines
w.node_tree.nodes['Background'].inputs[0].default_value=(.46,.46,.46,1)
for x in S.objects:
    if x.type=='LIGHT' and x.name.startswith('b'): x.data.energy*=.5
bpy.context.view_layer.update()
for n in names.split(','):
    paint(n);R.filepath=f'{out}/phone-{n}.png';bpy.ops.render.render(write_still=True);print('DONE',n,flush=True)
