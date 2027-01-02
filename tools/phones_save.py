# the device pictures of the home page, from what tools/phones.py saved: phones_save.py <its folder> <assets/home> still|moves. moves: the few pictures each movement of the iPhone is drawn from (home.js: Phone); prints their data-box for src/home.html.
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from phones_finish import over,put,image,Image
src,out,what=sys.argv[1:4]
RISE=(0,10,20,32,46,62,80,99);TURN=('lturn00','turn13','turn26','turn39','lturn13','lturn26','lturn39')   # of 99, and of 39 each way: data-keys in src/home.html, 0 to 1. The jobs' poses: way() in home.js
def web(im,f,w,q): im.resize((w,round(w*im.height/im.width)),Image.LANCZOS).save(f'{out}/{f}',quality=q,method=6)
def cut(name,make,f,side,q):   # cut to what is in it: left, top, width, height, 0 to 1
    im=image(make(f'{src}/{name}'));im=im if im.width==side else im.convert('RGBa').resize((side,side),Image.LANCZOS).convert('RGBA');b=im.getchannel('A').point(lambda v:255*(v>1)).getbbox();b=(max(0,b[0]-2),max(0,b[1]-2),min(side,b[2]+2),min(side,b[3]+2))
    im.crop(b).save(f'{out}/{f}',quality=q,alpha_quality=90,method=6);return ','.join(f'{v/side:.5f}'.rstrip('0') for v in (b[0],b[1],b[2]-b[0],b[3]-b[1]))
if what=='still':
    for n,f,make in (('front','phone-burgundy',over),('cloud','phone-turned',over)): web(image(make(f'{src}/{n}')),f+'.webp',1800,88)
    for f,make in (('lock-phone',put),('lock-glass',over)): i=image(make(f'{src}/lock'));web(i,f+'.webp',1700,88);web(i,f+'-s.webp',900,84)
    for n,f,w,s in (('cloud','cloud-phone',1400,640),('left','live-left',1500,760),('right','live-right',1500,760),('pad','cloud-ipad',1600,720)):
        i=image(put(f'{src}/{n}'));web(i,f+'.webp',w,88);web(i,f+'-s.webp',s,84)
else:
    for d,names,make,side,q in (('iphone-rise',[f'rise{i:02d}' for i in RISE],put,1500,82),('iphone-turn',TURN,over,1400,84)):
        os.makedirs(f'{out}/{d}',exist_ok=True);print(d,'data-box="'+';'.join(cut(n,make,f'{d}/{i:02d}.webp',side,q) for i,n in enumerate(names))+'"')
