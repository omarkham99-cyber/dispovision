# the spin: one turn around the lens's own axis, leaning to the side and back; the pictures are evenly spaced in time. move.py N > json ; colors() says how much of each color a picture has
import json,math,sys
def soft(p): p=max(0.,min(1.,p)); return p*p*p*(p*(6*p-15)+10)
def ease(p): # a quick start, a long way out
    a=.34; return p*p*(3-2*p)*(1-a)+a*(1-(1-p)**3)*soft(p*2.2) if p<1 else 1.
def pose(p): e=ease(p); return dict(yaw=round(LEAN*math.sin(math.pi*e)**2,3),spin=round(-360*(1-e)*DIR,3))
LEAN,DIR=32,1
def colors(p): e=ease(p); b=soft((e-.16)/.22); c=soft((e-.58)/.22); return (1-b,b-c,c)
if __name__=='__main__':
    N=int(sys.argv[1]); print(json.dumps([pose(i/(N-1)) for i in range(N)]))
