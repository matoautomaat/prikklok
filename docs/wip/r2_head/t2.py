import sys; sys.path[:0]=['/home/user/prikklok-r2/art/sky/crowd_parts','/home/user/prikklok-r2/art/sky/people_parts']
from soft import *; import importlib; import head_shape as S
base=dict(wide=1.,jaw=1.,point=1.,long=0.,chin=0.,nose=1.,nosey=0.,nosew=1.,cheek=.003,brow=0.,eye=(.047,1.3455,.027,.0185),neck=.038,ears=1.)
man=dict(base,jaw=1.1,point=.4,long=.006,brow=.004,nose=1.15,eye=(.046,1.352,.026,.014),neck=.047)
ims=[]
for p in(base,man):
    V,N,F=S.head_mesh(p); A=[(V,N,F),S.neck_mesh(p)]; e=S.ear(p); A.append(e[:3]); A.append((e[0]*[-1,1,1],e[1]*[-1,1,1],e[2][:,::-1])); o=0; vv,nn,ff=[],[],[]
    for v,n,f in A: vv.append(v);nn.append(n);ff.append(f+o);o+=len(v)
    v,n,f=map(np.concatenate,(vv,nn,ff)); print(len(f)); C=np.c_[np.tile([.75,.55,.42],(len(v),1)),np.full(len(v),.6)]
    ims+=[shot(v,f,n,C=C,yaw=y,W=420,size=.40) for y in(0,35,70,90)]
    v,n,f=S.head_mesh(p,True); print(len(f)); ims.append(shot(v,f,n,C=np.c_[np.tile([.75,.55,.42],(len(v),1)),np.full(len(v),.6)],yaw=35,W=420,size=.40))
grid(ims,5).save('t2.jpg')
