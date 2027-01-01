# today's camera on the saved iPhone's screen: blender -b phone_ready.blend --python swap.py -- <camera.png> <out.blend>
import bpy,sys
pic,out=sys.argv[sys.argv.index('--')+1:];m=bpy.data.materials['App'];t=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE');old=t.image
new=bpy.data.images.load(pic);new.colorspace_settings.name=old.colorspace_settings.name;new.alpha_mode=old.alpha_mode;print('WAS',tuple(old.size),old.colorspace_settings.name,'NOW',tuple(new.size));new.pack();t.image=new;bpy.data.images.remove(old);new.name='shoot0.png'
for n in m.node_tree.nodes: print('NODE',n.type,[(i.name,round(i.default_value,3)) for i in n.inputs if hasattr(i,'default_value') and isinstance(i.default_value,float)][:6])
for l in m.node_tree.links: print('LINK',l.from_node.type,l.from_socket.name,'->',l.to_node.type,l.to_socket.name)
bpy.ops.wm.save_as_mainfile(filepath=out,copy=True);print('SAVED')
