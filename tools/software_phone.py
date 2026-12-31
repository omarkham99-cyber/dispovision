# The site's iPhone, saved for tools/software_pick.py: blender -b <iPhone model>.blend --python tools/software_phone.py -- </full/path/tools/iphone.py> <folder with shoot0.png, the app's camera at 1206 x 2622>
# iphone.py as it is, up to its lights; then only the phone is saved
import bpy,sys,os
os.chdir(sys.argv[-1]);src=open(sys.argv[-2]).read();src=src[:src.index('# light: the room')]
sys.argv=['x','--','.','100','1','1','0'];exec(src)
for x in list(D.objects):
    if x.type in('LIGHT','CAMERA') or x.name.startswith('Card'): D.objects.remove(x)
[D.images.remove(i) for i in list(D.images) if i.source=='FILE' and not i.packed_file and not os.path.exists(bpy.path.abspath(i.filepath))];[i.pack() for i in D.images if i.source=='FILE' and not i.packed_file];bpy.ops.wm.save_as_mainfile(filepath=os.getcwd()+'/phone_ready.blend',copy=True);print('SAVED')
