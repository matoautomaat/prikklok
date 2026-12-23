"""see.py out.jpg ids.. : everybody made so far: front, three quarter, back, light"""
import sys, os; sys.path[:0]=['/home/user/prikklok-kin/art/sky/crowd_parts','/tmp/claude-0/s/315604982439/scratchpad/r2_head']
os.chdir('/tmp/crowd_kit')
from soft import *; import numpy as np
from PIL import Image
R=np.load('/tmp/crowd_kit/village.npy',allow_pickle=True).item(); out=sys.argv[1]; ids=sys.argv[2:] or list(R); W=230; ims=[]
def view(q,T,yaw):
    F=q['F']; hide=np.zeros(len(q['V']),bool)
    from body_kit import IX
    for b in ('joy','talk'): hide|=q['W'][:,IX[b]]>.5
    F=F[~hide[F].any(1)]; s=1
    return shot(q['V'],F,q['N'],q['U'],q['C'],T,yaw=yaw,W=W,size=1.72,mid=(0,.80,0),pitch=4)
for w in ids:
    a,b,c=R[w]; T=Image.fromarray((np.clip(c,0,1)*255).astype('u1'))
    r=[view(a,T,0),view(a,T,-38),view(a,T,180),view(b,T,30)]; r=[i.crop((45,0,185,W)) for i in r]; o=Image.new('RGB',(140*4,W)); [o.paste(i,(140*k,0)) for k,i in enumerate(r)]; ims.append(o)
per=2 if len(ims)>3 else 1; n=-(-len(ims)//per); o=Image.new('RGB',(560*per,W*n))
for i,m in enumerate(ims): o.paste(m,((i%per)*560,(i//per)*W))
o.save(out,quality=88); print(o.size)
