# The three together: join.py <mac.png> <pad.png> <site assets/home> <out.png> <layout> [mac width in px]
import sys
from PIL import Image,ImageDraw
mac,pad,home,out,lay=sys.argv[1:6];MW=int(sys.argv[6]) if len(sys.argv)>6 else 1160
cut=lambda f:(lambda i:i.crop(i.getbbox()))(Image.open(f).convert('RGBA'))
def fit(i,w): return i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
# the iPhone: the site's own 3D one, with the app on its screen, put together as assets/home.css does (.dvh-cloud__screen)
b=Image.open(home+'/phone.webp').convert('RGBA');n=b.width;w,h=n/2.5767,n/1.232;x,y=.7883*w,.116*h
K=4;s=Image.open(home+'/app/camera.webp').convert('RGBA');sw,sh=round(.9429*w),round(.9779*h);s=s.resize((sw,sh),Image.LANCZOS)
m=Image.new('L',(sw*K,sh*K),0);ImageDraw.Draw(m).rounded_rectangle((0,0,sw*K-1,sh*K-1),radius=.154*sw*K,fill=255);s.putalpha(m.resize((sw,sh),Image.LANCZOS))
b.alpha_composite(s,(round(x+.02865*w),round(y+.0098*h)));phone=b.crop(b.getbbox())
cm=MW/36.6   # the MacBook's front edge
L={'A':dict(pad=(-.075,20.6),phone=(.925,14.6)),'B':dict(pad=(.80,20.6),phone=(.06,14.6)),'C':dict(pad=(.745,20.6),phone=(1.10,14.6))}[lay]
M=fit(cut(mac),MW);P=cut(pad);P=fit(P,round(L['pad'][1]*cm*P.width/P.height));F=fit(phone,round(L['phone'][1]*cm*phone.width/phone.height))
W=MW*2;C=Image.new('RGBA',(W,MW*2),(0,0,0,0));ox,oy=MW//2,200;C.alpha_composite(M,(ox,oy));ground=oy+M.height
C.alpha_composite(P,(round(ox+L['pad'][0]*MW),ground+round(.6*cm)-P.height));C.alpha_composite(F,(round(ox+L['phone'][0]*MW)-(F.width//2 if lay!='C' else F.width//2),ground+round(1.1*cm)-F.height))
C=C.crop(C.getbbox());C.save(out);print(lay,C.size,round(C.width/C.height,3))
