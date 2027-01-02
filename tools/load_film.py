# the film lock's pictures: load_film.py <LoadFilm.tiff of the app> <the app's camera page with a lock on, from the simulator> <photo> <camera page to write> [<assets/home/lock1> [<across>]]
# The app's own drawing of a roll being loaded (Owen's 102 drawings, then 5 pictures of the open shutter), and behind the shutter the app's camera: its viewfinder is white
# in a simulator, and the photo is laid into it, as Owen shot it, nothing edited (rows 348 to 2156, both included: one row less left a white line under it). across: which part of a wide photo, 0 left to 1 right (boats: .4). A .heic is made a .png first: sips -s format png.
# THE SHUTTER OPENS IN THE VIEWFINDER ALONE (Owen, 2027-01-02). The drawing zooms in until its frame fills the whole display; here it is pressed flatter on the way (from drawing 80 to 95),
# so that the frame ends on the edge of the viewfinder, and the buttons above and below come up while the shutter opens, as in the app.
# Prints data-box: the pictures are cut to what is in them, on a grid 300 wide and 650 high.
import sys,os,io
import numpy as np
from PIL import Image,ImageOps,ImageCms
tif,cam,photo,page=sys.argv[1:5];TOP,END=348,2157
p=ImageOps.exif_transpose(Image.open(photo));icc=p.info.get('icc_profile');p=p.convert('RGB')
if icc: p=ImageCms.profileToProfile(p,ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'),renderingIntent=1,outputMode='RGB')   # an iPhone's photo is in wide color: taken as it is, it lost some
c=Image.open(cam).convert('RGB');c.paste(ImageOps.fit(p,(c.width,END-TOP),Image.LANCZOS,centering=(float(sys.argv[6]) if len(sys.argv)>6 else .5,.5)),(0,TOP));c.save(page)
if len(sys.argv)>5:
    out=sys.argv[5];t=Image.open(tif);N=102;B=[];W,H=t.size;camera=np.asarray(c.resize((W,H),Image.LANCZOS),'float32');a,b=round(TOP/c.height*H),round(END/c.height*H);rest=np.ones((H,1,1),'float32');rest[a:b]=0
    def drawn(n,i):   # picture n as it lies on the display at drawing i
        t.seek(n);u=min(1,max(0,(i-80)/15));u=u*u*(3-2*u);top,low=a*u,H+(b-H)*u;f=Image.new('L',(W,H));f.paste(t.convert('L').resize((W,round(low)-round(top)),Image.LANCZOS),(0,round(top)));return np.asarray(f,'float32')[...,None]
    for d in 'ls': os.makedirs(f'{out}-{d}',exist_ok=True)
    for i in range(N):
        f=np.repeat(drawn(i,i),3,2)
        if i>=N-5: m=drawn(i+5,i)/255;f=f*(1-m)+camera*m;f=f*(1-rest)+camera*rest*(i-N+6)/5
        im=Image.fromarray(f.clip(0,255).astype('uint8'));g=np.asarray(im.convert('L').resize((60,130),Image.BOX))>0;y=np.flatnonzero(g.any(1));x=np.flatnonzero(g.any(0))   # (in steps of 5 of the grid, so both sizes cut on whole pixels)
        q=(x[0]*5,y[0]*5,(x[-1]-x[0]+1)*5,(y[-1]-y[0]+1)*5);B.append(','.join(map(str,q)))
        for d,w in (('l',600),('s',480)): k=w/300;im.resize((w,w*650//300),Image.LANCZOS).crop((int(q[0]*k),int(q[1]*k),int((q[0]+q[2])*k),int((q[1]+q[3])*k))).save(f'{out}-{d}/{i:02d}.webp',quality=78,method=6)
    print(';'.join(B))
