"""Which stuff is where, on a body that is one lump: you point at a few spots ("here is skin, there is leather") and every spot spreads over the shape until it meets a crease.
Random walk over the triangles; an edge is easy to cross when flat, hard when it is a fold or a rim. A body that is built from own parts does not need this: there every part knows its stuff."""
from glb import *; import scipy.sparse as sp; from scipy.sparse.linalg import splu; from scipy.sparse.csgraph import connected_components; from sight import AX
def loose(FW,n):
    e=np.r_[FW[:,:2],FW[:,1:]]; return connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False)[1][FW[:,0]]
def pick(C,Nf,FP,view,x,y):
    """the triangle you see at (x, y) from that side"""
    a,s,d,t=AX[view]; A,B,Q=(FP[:,i][:,[a,1]] for i in range(3)); p=np.array([x,y]); cr=lambda u,v:u[:,0]*v[:,1]-u[:,1]*v[:,0]; D=cr(B-A,Q-A); D=np.where(abs(D)<1e-12,1e-12,D); u=cr(p-A,Q-A)/D; v=cr(B-A,p-A)/D; ok=np.nonzero((u>=0)&(v>=0)&(u+v<=1))[0]
    if not len(ok): return None
    z=(FP[ok,0,d]*(1-u[ok]-v[ok])+FP[ok,1,d]*u[ok]+FP[ok,2,d]*v[ok])*t; return ok[np.argmax(z)]
def spread_stuff(V,F,seeds,names,whole={},beta=5.,mirror=True):
    """seeds: (name, view, x, y). whole: {number of a loose piece: name}. -> number of the stuff per triangle"""
    P,W=weld(V); FW=W[F]; FP=P[FW]; Nf=unit(np.cross(FP[:,1]-FP[:,0],FP[:,2]-FP[:,0])); C=FP.mean(1); of=loose(FW,len(P)); n=len(F); lab=np.full(n,-1)
    for k,m in whole.items(): lab[of==k]=names.index(m)
    fixed=lab>=0
    for m,v,x,y,*one in seeds:
        for s in ((1,-1) if mirror and not one and abs(x)>.004 else (1,)):
            vv={'left':'right','right':'left'}.get(v,v) if s<0 else v; q=pick(C,Nf,FP,vv,x*(s if v in('front','back') else 1),y)
            if q is not None and not fixed[q]: lab[q]=names.index(m)
    e=np.sort(np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]],1); f=np.tile(np.arange(n),3); key=e[:,0].astype(np.int64)*len(P)+e[:,1]; o=np.argsort(key,kind='stable'); same=key[o][1:]==key[o][:-1]; a,b=f[o][:-1][same],f[o][1:][same]; E=e[o][:-1][same]
    ang=np.arccos(np.clip((Nf[a]*Nf[b]).sum(1),-1,1)); hollow=((C[b]-C[a])*Nf[a]).sum(1)>0; L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1); g=np.exp(-beta*ang*(1.3*hollow+.7))*L/np.maximum(np.linalg.norm(C[a]-C[b],axis=1),1e-5)+1e-7
    A=sp.coo_matrix((np.r_[g,g],(np.r_[a,b],np.r_[b,a])),(n,n)).tocsr(); D=sp.diags(np.asarray(A.sum(1)).ravel()+1e-9)-A; k=lab>=0; un=np.nonzero(~k)[0]; kn=np.nonzero(k)[0]; S=splu(D[un][:,un].tocsc()); X=S.solve(-(D[un][:,kn]@np.eye(len(names))[lab[kn]])); lab[un]=X.argmax(1); return lab
