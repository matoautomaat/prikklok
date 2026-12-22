import numpy as np, sys; from PIL import Image
S='/tmp/claude-0/s/315604982439/scratchpad/cast'
IDS='g02 g03 g04 g05 g07 g08 g09 g10 g11 g12 g13 g14 g15 g16 g17 g18 g19'.split()
def mask(g,v):
    a=np.asarray(Image.open(f'{S}/{g}/{v}.png').convert('RGB')).astype(int); m=(255-a.min(2))>14; return a,m
def prof(g,v):
    a,m=mask(g,v); ys=np.flatnonzero(m.sum(1)>3); y0,y1=ys[0],ys[-1]; H=y1-y0; cx=np.median(np.flatnonzero(m[y0+H//2-40:y0+H//2+40].any(0))); return a,m,y0,y1,H,cx
if __name__=='__main__':
    fr=np.r_[.86:.0:-.04]
    print('frac  '+' '.join(f'{f:5.2f}' for f in fr))
    for g in (sys.argv[1].split(',') if len(sys.argv)>1 else IDS):
        for v in ('v000','v090','v270'):
            a,m,y0,y1,H,cx=prof(g,v); 
            # runs near middle
            hy=y0+H*.10; hh=m[int(y0+H*.03):int(y0+H*.12)]; hx=np.flatnonzero(hh.any(0)); mid=(hx[0]+hx[-1])/2
            r=[]
            for f in fr:
                row=np.flatnonzero(m[int(y1-H*f)-2:int(y1-H*f)+3].mean(0)>.5); r.append((round((row[0]-mid)/H*162),round((row[-1]-mid)/H*162)) if len(row) else (0,0))
            print(g,v,H,' '.join(f'{p:3d}/{q:2d}' for p,q in r))
