import sys; sys.path.insert(0,'/home/user/prikklok-r2/art/sky/people_parts')
from low import *; import xin_head as XH, time
t=time.time(); p=XH.parts(); V,F=p['hair'][1:]; print(len(V),len(F),np.linalg.norm(V[F[:,0]]-V[F[:,1]],axis=1).mean(),time.time()-t); h=simplify(V,F,4800)
f,ff=XH.face(p); L=[(f,ff),(V,F)]; o=[]
for q in ((V,F),h):
    X=np.concatenate([f,q[0]]); G=np.concatenate([ff,q[1]+len(f)]); o+=[shot(X,G,yaw=y,mid=(0,1.42,0),sz=.34,W=620,clay=True,back=True) for y in (0,-30,-90)]
sheet('comb.jpg',o,3)
