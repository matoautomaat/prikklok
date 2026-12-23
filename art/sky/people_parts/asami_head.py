"""Asami's head: rings of sums (crowd_parts/head_shape.py) laid close together, so that nose, lips and chin are round; ears and golden hoops.
Her face itself is painted (asami_face.py) and lies on it from the front."""
from asami_shape import *
import head_shape as HS
from asami_face import CELL, HS_, PIV, P_
fit=lambda V: PIV+(np.asarray(V,'f8')-PIV)*HS_
def dense(rows=46,turns=34):
    """the whole head as a fine lattice, both halves"""
    R=HS.RINGS; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R[:,[0,1]],axis=0),axis=1))]; t=np.linspace(0,1,rows); R2=PchipInterpolator(s/s[-1],R)(t); tn=np.radians(180*np.linspace(0,1,turns)**1.35); H=HS.surface(P_,R2,tn)
    x,y,z=H[...,0],H[...,1],H[...,2]; f=(np.cos(tn)>0)[None]; my=P_['my']; g=HS.gauss                                     # soft lips, a dent under them, a small dent over the chin
    z=z+f*(.0034*g(x,.0135)*g(y-my-.0050,.0032)+.0040*g(x,.0125)*g(y-my+.0050,.0036)-.0014*g(x,.012)*g(y-my,.0014)-.0026*g(x,.016)*g(y-my+.0150,.0040)); x=x*(1+.075*g(y-1.258,.022)-.030*g(y-1.40,.05)); H=np.stack([x,y,z],-1); M=H[:,::-1]*A(-1,1,1); return fit(np.concatenate([M[:,:-1],H],1))
def face(n=1700,lo=False):
    G=dense(); h,w=G.shape[:2]; V=G.reshape(-1,3); F=quads(h,w); top=G[-1].mean(0)+A(0,.004,0); r=(h-1)*w+np.arange(w-1); F=np.r_[F,np.c_[r,r+1,np.full(w-1,len(V))]]; bt=G[0].mean(0); q=np.arange(w-1); F=np.r_[F,np.c_[q+1,q,np.full(w-1,len(V)+1)]]; V=np.r_[V,[top,bt]]
    k=np.unique(np.round(V*1e5).astype(int),axis=0,return_index=True,return_inverse=True); V=V[k[1]]; F=k[2].ravel()[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; F=outward(V,F,A(0,1.36,0)); N=normals(f4(V),i4(F)); x,y,z=V.T; front=ss(.02,.07,z); nose=np.exp(-(x/.022)**2-((y-1.302)/.030)**2)*front; lip=np.exp(-(x/.026)**2-((y-fit([0,P_['my'],0])[1])/.016)**2)*front; keep=.05+.55*front*ss(1.50,1.42,y)+2.2*nose+1.6*lip
    T=Tree(f4(V),i4(F)); v,f=simplify(V,F,n if not lo else 230,f4(keep)); i,a,b,d=T.near(v); return v,f,unit(at(N,T.F,i,a,b))
def uv(V):
    """on her sheet of faces: straight from the front; the sides of her head take the plain skin at the edge of the picture"""
    x,y,w,h=CELL; u=(V[:,0]-x)/w; v=1-(V[:,1]-y)/h; b=ss(.040,-.004,V[:,2]); s=np.where(V[:,0]<0,.014,.986); return np.clip(np.c_[u*(1-b)+s*b,v],.004,.996)
def ears(lo=False):
    V,N,F,sh=HS.ear(P_,lo); o=[]
    for g in (1,-1):
        v=fit(V)*A(g,1,1); f=F if g>0 else F[:,::-1]; z=(v[:,2]-v[:,2].min())/np.ptp(v[:,2]); y=(v[:,1].max()-v[:,1])/np.ptp(v[:,1]); o.append(dict(k='ear',V=v,F=i4(f),U=put('ear',z,y),W={'head':np.ones(len(v))}))
    return o
def hoops():
    V=HS.ear(P_)[0]; v=fit(V); c=v[v[:,1].argmin()]; return [torus((g*(abs(c[0])+.0075),c[1]-.0190,c[2]+.007),(g*.55,0,.83),(0,1,0),.0200,.0019,18,4,'head') for g in (1,-1)]
