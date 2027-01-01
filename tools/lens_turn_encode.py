# turn frames -> two sizes of webp, side by side on 6 cores
import sys,os
from concurrent.futures import ProcessPoolExecutor as P
from PIL import Image
src,rest,out=sys.argv[1:4]
JOBS=[('hero4-l',1000,40),('hero4-s',720,55)]
def one(n):
    im=Image.open(f'{src}/f{n:03d}.png').convert('RGBA'); r=[]
    for d,w,q in JOBS:
        p=f'{out}/{d}/{n}.webp'; im.resize((w,w),Image.LANCZOS).save(p,quality=q,method=6); r.append(os.path.getsize(p))
    return r
if __name__=='__main__':
    for d,_,_ in JOBS: os.makedirs(f'{out}/{d}',exist_ok=True)
    with P(6) as p: r=list(p.map(one,range(40,96)))
    print('KB',[sum(x)//1024 for x in zip(*r)],'frames',len(r))
    Image.open(rest).convert('RGBA').resize((1200,1200),Image.LANCZOS).save(f'{out}/hero-rest3.webp',quality=86,method=6); print('rest KB',os.path.getsize(f'{out}/hero-rest3.webp')//1024)
