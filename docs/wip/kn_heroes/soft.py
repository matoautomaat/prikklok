"""my own quick picture maker: parts (V,F,N,U,C,texture) -> picture, light about as in the game"""
import sys,os,ctypes,numpy as np
from numpy.linalg import norm
from PIL import Image
L=ctypes.CDLL('/tmp/claude-0/s/315604982439/scratchpad/r2_head/kit.so'); p=lambda a: a.ctypes.data_as(ctypes.c_void_p); I=ctypes.c_int
def raster(P,F,W,H):
    P=np.ascontiguousarray(P,'<f4');F=np.ascontiguousarray(F,'<i4'); id=np.full(W*H,-1,'<i4');u=np.zeros(W*H,'<f4');v=np.zeros(W*H,'<f4');z=np.full(W*H,-1e30,'<f4')
    L.raster(p(P),p(F),I(len(F)),I(W),I(H),p(id),p(u),p(v),p(z)); s=(H,W); return id.reshape(s),u.reshape(s),v.reshape(s),z.reshape(s)
def normals(V,F):
    e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n=np.stack([np.bincount(F.ravel(),np.repeat(e[:,k],3),len(V)) for k in range(3)],1); return n/np.maximum(norm(n,axis=1,keepdims=True),1e-20)
def shot(V,F,N=None,U=None,C=None,tex=None,yaw=0,pitch=4,mid=(0,1.38,0),size=.42,W=400,H=None,ss=2,bg=(.74,.80,.88),line=True,flat=False,cull=True):
    H=H or W; W0,H0=W,H; W*=ss;H*=ss; a,b=np.radians(yaw),np.radians(pitch); f=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]); r=np.array([np.cos(a),0,-np.sin(a)]); up=np.cross(f,r); Q=V-np.asarray(mid); s=H/size
    P=np.c_[Q@r*s+W/2,H/2-Q@up*s,Q@f]
    N=normals(V,F) if N is None else N
    if cull:
        e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])@f; F=F[e>0]
    id,u,v,z=raster(P,F,W,H); m=id>=0; G=lambda A: A[F[id,0]]*(1-u-v)[...,None]+A[F[id,1]]*u[...,None]+A[F[id,2]]*v[...,None]
    n=G(N); n/=np.maximum(norm(n,axis=-1,keepdims=True),1e-9); Ld=np.array([np.sin(a+.6)*.7,.62,np.cos(a+.6)*.7]); Ld/=norm(Ld)
    col=np.ones((H,W,3)); made=np.ones((H,W))
    if tex is not None:
        T=np.asarray(tex).astype('f4')/255; q=G(U); x=np.clip(q[...,0]*T.shape[1]-.5,0,T.shape[1]-1.001); y=np.clip(q[...,1]*T.shape[0]-.5,0,T.shape[0]-1.001); i=x.astype(int);j=y.astype(int);fx=(x-i)[...,None];fy=(y-j)[...,None]; col=(T[j,i]*(1-fx)+T[j,i+1]*fx)*(1-fy)+(T[j+1,i]*(1-fx)+T[j+1,i+1]*fx)*fy; col=col**2.2
    if C is not None: c=G(C); col=col*c[...,:3]; made=c[...,3]
    d=n@Ld*.5+.5; k=np.clip((d-.47)/.12,0,1); k=k*k*(3-2*k); sk=(made<.7)[...,None]
    shade=np.where(sk,np.array([.80,.62,.60]),np.array([.55,.55,.68])); o=col*(shade*(1-k[...,None])+np.array([1.04,1.0,.95])*k[...,None])
    h=Ld+f; h/=norm(h); sp=np.clip(n@h,0,1)**38; o+=((np.abs(made-.8)<.05)*sp*.25)[...,None]; rim=np.clip(1-n@f,0,1)**4; o+=(rim*.16*np.clip(n[...,1]*.5+.6,0,1))[...,None]*np.array([1,.95,.85])
    if flat: o=col
    o=np.where(m[...,None],o,np.array(bg)**2.2)
    if line:
        zz=np.where(m,z,-1.); e=np.zeros((H,W),bool); t=.012
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): e|=(np.roll(zz,(dy,dx),(0,1))-zz>t) 
        o=np.where(e[...,None],np.array([.05,.03,.035]),o)
    o=np.clip(o,0,1)**(1/2.2); return Image.fromarray((o*255).astype('u1')).resize((W0,H0),Image.LANCZOS)
def grid(ims,cols):
    w,h=ims[0].size; o=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)),'white'); [o.paste(i,(k%cols*w,k//cols*h)) for k,i in enumerate(ims)]; return o
