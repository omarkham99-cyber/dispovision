# the film lock's pictures: load_film.py <LoadFilm.tiff of the app> <the app's camera page with a lock on, from the simulator> <photo> <camera page to write> [<assets/home/lock1>]
# The app's own drawing of a roll being loaded (Owen's 102 drawings, then 5 pictures of the open shutter), and behind the shutter the app's camera: its viewfinder is white
# in a simulator, and the photo is laid into it (rows 348 to 2156). Prints data-box: the pictures are cut to what is in them, on a grid 300 wide and 650 high.
import sys,os
import numpy as np
from PIL import Image,ImageOps
tif,cam,photo,page=sys.argv[1:5]
c=Image.open(cam).convert('RGB');c.paste(ImageOps.fit(Image.open(photo).convert('RGB'),(c.width,2156-348),Image.LANCZOS),(0,348));c.save(page)
if len(sys.argv)>5:
    out=sys.argv[5];t=Image.open(tif);N=102;B=[]
    for d in 'ls': os.makedirs(f'{out}-{d}',exist_ok=True)
    for i in range(N):
        t.seek(i);f=np.repeat(np.asarray(t.convert('L'),'float32')[...,None],3,2)
        if i>=N-5: t.seek(i+5);m=np.asarray(t.convert('L'),'float32')[...,None]/255;f=np.maximum(f,0)*(1-m)+np.asarray(c.resize(t.size,Image.LANCZOS),'float32')*m
        im=Image.fromarray(f.astype('uint8'));g=np.asarray(im.convert('L').resize((60,130),Image.BOX))>0;y=np.flatnonzero(g.any(1));x=np.flatnonzero(g.any(0))   # (in steps of 5 of the grid, so both sizes cut on whole pixels)
        b=(x[0]*5,y[0]*5,(x[-1]-x[0]+1)*5,(y[-1]-y[0]+1)*5);B.append(','.join(map(str,b)))
        for d,w in (('l',600),('s',480)): k=w/300;im.resize((w,w*650//300),Image.LANCZOS).crop((int(b[0]*k),int(b[1]*k),int((b[0]+b[2])*k),int((b[1]+b[3])*k))).save(f'{out}-{d}/{i:02d}.webp',quality=78,method=6)
    print(';'.join(B))
