# what tools/phones.py saved -> pictures (straight alpha, sRGB). Needs PIL and numpy.
# A pixel on the edge of the display is part border, part display, and the two parts add up to one: put together any other way, the page shines through as a thin line.
import numpy as np
from PIL import Image
def raw(n): return np.load(n+'.npy').astype('float32')
def enc(x): x=np.clip(x,0,1);return np.where(x<=.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def near(x,known,steps=7):   # fills what is not known from its known neighbors, ring by ring
    x=np.where(known[...,None],x,0).astype('float32');k=known.astype('float32')
    for _ in range(steps):
        sx=np.zeros_like(x);sk=np.zeros_like(k)
        for dy in (-1,0,1):
            for dx in (-1,0,1): sx+=np.roll(x*k[...,None],(dy,dx),(0,1));sk+=np.roll(k,(dy,dx),(0,1))
        new=(k==0)&(sk>0);x[new]=sx[new]/sk[new][:,None];k[new]=1
    return x
def grow(m,n):
    for _ in range(n): m=m|np.roll(m,1,0)|np.roll(m,-1,0)|np.roll(m,1,1)|np.roll(m,-1,1)
    return m
def parts(name):   # (big: the display itself; through the gap around a button the pass can see it too)
    a=raw(name+'-body');s=raw(name+'-screen');P=a[...,:3];al=np.clip(a[...,3:],0,1);sa=np.clip(s[...,3:],0,1);big=grow(~grow(~(sa[...,0]>.999),6),14);sa=np.where(big[...,None],sa,0);inner=sa[...,0]>.999;F=float(np.median(al[...,0][inner])) if inner.any() else 0
    b=np.clip(al-F*sa,0,1);g=enc(P);solid=enc(P/np.maximum(al,1e-4))
    seam=grow((sa[...,0]>.001)&(sa[...,0]<.999),2)   # display and border are one sheet of glass: its shine runs on over the seam
    if seam.any():
        f=near(g,inner&~seam);g=np.where(seam[...,None],f,g);solid=np.where(seam[...,None],f,solid);b=np.where(seam[...,None],1-sa,b)
    return P,al,sa,b,g,s,solid
def over(name):
    """the device with a see-through display, to lie over the app's page: on the display only the reflection, as white light"""
    P,al,sa,b,g,s,solid=parts(name);ga=g.max(2,keepdims=True);A=b+sa*ga*(b<.999);col=(solid*b+sa*g)/np.maximum(A,1e-4);return np.concatenate([np.clip(col,0,1),np.clip(A,0,1)],2)
def put(name):
    """the same with the app's page on the display: pixel for pixel what the page shows when over() lies on it"""
    P,al,sa,b,g,s,solid=parts(name);c=enc(s[...,:3]/np.maximum(sa,1e-4));A=np.clip(b+sa,0,1);col=(solid*b+sa*(c+(1-c)*g))/np.maximum(A,1e-4);return np.concatenate([np.clip(col,0,1),A],2)
def image(x): return Image.fromarray((np.clip(x,0,1)*255+.5).astype('uint8'),'RGBA')
