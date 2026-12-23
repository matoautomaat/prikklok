"""posed.py in.bin out.jpg yaw[,yaw] size midy cols W H : pictures of what dump.mjs made; every figure its own tile"""
import sys,json,numpy as np; sys.path.insert(0,'..'); import soft
from PIL import Image
b=open(sys.argv[1],'rb').read(); n=int(np.frombuffer(b,'<u4',1)[0]); H=json.loads(b[4:4+n]); o=4+n; A='/home/user/prikklok-giants/web/sky/assets/people/'
pal=sys.argv[9] if len(sys.argv)>9 else '0'; TX={}
def tex(w):
    if w not in TX:
        a=np.asarray(Image.open('masker_t.png' if w=='masker' and pal=='t' else f'{A}{w}_{pal if pal!="t" else 0}.webp').convert('RGB').resize((2048,2048))); f=np.zeros((2048,2048,3),'u1'); f[:1024]=np.asarray(Image.open('face_masker.png' if w=='masker' else f'{A}face_{w}.webp').convert('RGB').resize((2048,1024))); TX[w]=np.concatenate([a,f],1)
    return TX[w]
P={}
for h in H:
    V=np.frombuffer(b,'<f4',h['n']*3,o).reshape(-1,3); o+=h['n']*12; U=np.frombuffer(b,'<f4',h['n']*2,o).reshape(-1,2).copy(); o+=h['n']*8; F=np.frombuffer(b,'<u4',h['f']*3,o).reshape(-1,3).astype('i4'); o+=h['f']*12
    if h['part']=='head': c=h['cell']; U=(U*(.25,.25)+((c&3)*.25,.25*(c>3)))*(.5,1)+(.5,0)
    else: U=U*(.5,1)
    P.setdefault(h['i'],[]).append((V,U,F,h['who']))
yaws=[float(x) for x in sys.argv[3].split(',')]; size,my,cols,W,HH=float(sys.argv[4]),float(sys.argv[5]),*map(int,sys.argv[6:9]); T=[]
for i,L in P.items():
    k=0;V=[];U=[];F=[]
    for v,u,f,w in L: V.append(v);U.append(u);F.append(f+k);k+=len(v)
    V=np.concatenate(V);U=np.concatenate(U);F=np.concatenate(F); c=V[len(V)//2]*0; hip=np.median(V,0)
    for y in yaws: T.append(soft.shot(V,F,None,U,None,tex(L[0][3]),yaw=y,mid=(hip[0],my if my<9 else hip[1],hip[2]),size=size,W=W,H=HH,ss=2))
r=-(-len(T)//cols); I=Image.new('RGB',(cols*W,r*HH)); [I.paste(t,(k%cols*W,k//cols*HH)) for k,t in enumerate(T)]; I.save(sys.argv[2],quality=88)
