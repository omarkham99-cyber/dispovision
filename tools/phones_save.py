# the device pictures of the home page, from what tools/phones.py saved: phones_save.py <its folder> <assets/home> still|turn|lturn|rise [first last]. Prints what goes into src/home.html (data-box, data-quads).
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from phones_finish import over,put,image,Image
src,out,what=sys.argv[1:4];U=300
def web(im,f,w,q): im.resize((w,round(w*im.height/im.width)),Image.LANCZOS).save(f'{out}/{f}',quality=q,method=6)
def box(im):   # what is in the picture, on a grid of 300 x 300
    k=im.width/U;b=im.getchannel('A').point(lambda v:255*(v>2)).getbbox();x,y=int(b[0]/k),int(b[1]/k);return x,y,min(U,-int(-b[2]//k))-x,min(U,-int(-b[3]//k))-y
def cut(im,b,f,side,q): z=side//U;i=im.resize((side,side),Image.LANCZOS);i.crop((b[0]*z,b[1]*z,(b[0]+b[2])*z,(b[1]+b[3])*z)).save(f'{out}/{f}',quality=q,alpha_quality=75,method=6)   # (the soft light is see-through: saved without loss, that alone was two thirds of each file)
if what=='still':
    for n,f,make in (('front','phone-burgundy',over),('cloud','phone-turned',over)): web(image(make(f'{src}/{n}')),f+'.webp',1800,88)
    for f,make in (('lock-phone',put),('lock-glass',over)): i=image(make(f'{src}/lock'));web(i,f+'.webp',1700,88);web(i,f+'-s.webp',900,84)
    for n,f,w,s in (('cloud','cloud-phone',1400,640),('left','live-left',1500,760),('right','live-right',1500,760),('pad','cloud-ipad',1600,720)):
        i=image(put(f'{src}/{n}'));web(i,f+'.webp',w,88);web(i,f+'-s.webp',s,84)
else:
    a,b=map(int,sys.argv[4:6]);N={'turn':('turn2',(('l',1200,84),('s',600,78)),over),'lturn':('turn3',(('l',1200,84),('s',600,78)),over),'rise':('phone10',(('x',1500,82),('l',1200,80)),put)}[what];B={}
    for d,_,_ in N[1]: os.makedirs(f'{out}/{N[0]}-{d}',exist_ok=True)
    for i in range(a,b+1):
        im=image(N[2](f'{src}/{what}{i:02d}'));bx=box(im);B[i]=bx
        for d,side,q in N[1]: cut(im,bx,f'{N[0]}-{d}/{i:02d}.webp',side,q)
    json.dump(B,open(f'{src}/box-{what}-{a:02d}.json','w'))
