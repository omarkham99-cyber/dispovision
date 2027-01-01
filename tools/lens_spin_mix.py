# the three colors' pictures into one turn: mix.py <first> <last>
from PIL import Image
import numpy as np, lens_spin_move as move, sys, os
N=120;out='assets/home/';[os.makedirs(out+d,exist_ok=True) for d in ('spin1-l','spin1-s')]
for i in range(int(sys.argv[1]),int(sys.argv[2])+1):
    w=move.colors(i/(N-1));s=sum(c for c in w if c>.002);acc=None
    for n,c in zip(('blue','yellow','burnt'),w):
        if c<=.002: continue
        a=np.asarray(Image.open(f'f-{n}/f{i:03d}.png').convert('RGBA')).astype(float)/255;a[...,:3]*=a[...,3:];acc=a*c/s if acc is None else acc+a*c/s
    al=acc[...,3:];p=Image.fromarray((np.concatenate([np.where(al>0,acc[...,:3]/np.maximum(al,1e-4),0),al],2).clip(0,1)*255+.5).astype('uint8'),'RGBA')
    for d,z,q in (('spin1-l',760,76),('spin1-s',540,70)): p.resize((z,z),Image.LANCZOS).save(f'{out}{d}/{i:02d}.webp',quality=q,method=6)
