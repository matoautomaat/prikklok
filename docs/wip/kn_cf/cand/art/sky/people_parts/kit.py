"""meeting a shape with rays, nearest places, pictures of it: the fast half is kit.c"""
import ctypes, numpy as np, os
from numpy.ctypeslib import ndpointer
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.abspath(HERE+'/../../..'); L=ctypes.CDLL(os.path.abspath('kit.so')); p=lambda a: a.ctypes.data_as(ctypes.c_void_p); I=ctypes.c_int; Fl=ctypes.c_float
L.tree.restype=ctypes.c_void_p
f4=lambda a: np.ascontiguousarray(a,'<f4'); i4=lambda a: np.ascontiguousarray(a,'<i4')
def raster(P,F,W,H):
    P=f4(P);F=i4(F); id=np.full(W*H,-1,'<i4');u=np.zeros(W*H,'<f4');v=np.zeros(W*H,'<f4');z=np.full(W*H,-1e30,'<f4')
    L.raster(p(P),p(F),I(len(F)),I(W),I(H),p(id),p(u),p(v),p(z)); s=(H,W); return id.reshape(s),u.reshape(s),v.reshape(s),z.reshape(s)
class Tree:
    def __init__(s,V,F):
        s.V=f4(V);s.F=i4(F);s.t=ctypes.c_void_p(L.tree(p(s.V),p(s.F),I(len(s.F)))); e=np.cross(s.V[s.F[:,1]]-s.V[s.F[:,0]],s.V[s.F[:,2]]-s.V[s.F[:,0]]); s.fn=f4(e/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-20))
    def near(s,Q,n=None,lim=0.,maxd=10.):
        Q=f4(Q);k=len(Q);id=np.zeros(k,'<i4');u=np.zeros(k,'<f4');v=np.zeros(k,'<f4');d=np.zeros(k,'<f4'); n=None if n is None else f4(n)
        L.nearest(s.t,p(Q),None if n is None else p(n),p(s.fn),Fl(lim),I(k),Fl(maxd),p(id),p(u),p(v),p(d)); return id,u,v,d
    def rays(s,O,D,maxd=10.):
        O=f4(O);D=f4(D);o=np.zeros(len(O),'<f4');h=np.zeros(len(O),'<i4'); L.rays(s.t,p(O),p(D),I(len(O)),Fl(maxd),p(o),p(h)); return o,h
    def open(s,P,N,m=48,maxd=.2,eps=1e-3):
        k=np.arange(m)+.5; r=np.sqrt(k/m); a=k*2.399963; d=f4(np.c_[r*np.cos(a),r*np.sin(a),np.sqrt(1-r*r)]); P=f4(P);N=f4(N);o=np.zeros(len(P),'<f4'); L.open_(s.t,p(P),p(N),I(len(P)),p(d),I(m),Fl(maxd),Fl(eps),p(o)); return o
    def __del__(s): L.untree(s.t)
def edges(F): e=np.sort(np.r_[F[:,:2],F[:,1:],F[:,[2,0]]],1); return i4(np.unique(e,axis=0))
def blur(E,X,it,k=.5):
    X=f4(X).copy(); c=1 if X.ndim==1 else X.shape[1]; L.blur(p(i4(E)),I(len(E)),I(len(X)),I(c),p(X),I(it),Fl(k)); return X
def at(A,F,id,u,v):
    """values of the corners, at places on triangles"""
    a,b,c=(A[F[id,k]] for k in range(3)); 
    if a.ndim>u.ndim: u=u[...,None];v=v[...,None]
    return a*(1-u-v)+b*u+c*v
def normals(V,F):
    e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n=np.stack([np.bincount(F.ravel(),np.repeat(e[:,k],3),len(V)) for k in range(3)],1); return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-20)
def sample(im,uv):
    """a picture (h, w, c), looked up between its dots; v runs down as in glTF"""
    h,w=im.shape[:2]; x=np.clip(uv[...,0]*w-.5,0,w-1.001);y=np.clip(uv[...,1]*h-.5,0,h-1.001);i=x.astype(int);j=y.astype(int);a=(x-i)[...,None];b=(y-j)[...,None]
    g=lambda j,i: im[j,i].astype('f4'); return (g(j,i)*(1-a)+g(j,i+1)*a)*(1-b)+(g(j+1,i)*(1-a)+g(j+1,i+1)*a)*b
def view(V,F,yaw=0.,pitch=0.,mid=(0,.8,0),size=1.8,W=600,H=600):
    """straight on, no perspective. yaw 0 = the camera stands in front (+z)"""
    a,b=np.radians(yaw),np.radians(pitch); f=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]); r=np.array([np.cos(a),0,-np.sin(a)]); up=np.cross(f,r); Q=V-np.asarray(mid); s=H/size
    return np.c_[Q@r*s+W/2,H/2-Q@up*s,Q@f],f,r,up
