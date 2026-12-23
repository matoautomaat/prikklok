"""De Maskerkoning's head: a skull of sums (crowd_parts/head_shape.py), a lacquered mask that is its own shell over the face, hair drawn up
into a topknot with a bronze crown and pin, two ribbons. What is on the mask is painted (masker_face.py) and lies on it from the front."""
from masker_shape import *
import head_shape as HS
from asami_shape import Tree, normals, at
P_=dict(wide=.985,jaw=1.03,point=.40,long=.001,chin=.0030,cheek=.0040,nose=.95,nosew=1.0,nosey=.0,brow=.002,eye=(.0425,1.3460),my=1.2650,neck=.047,ears=1.0)
CELL=(-.126,1.204,.252,.264); EX,EY=.0425,1.3450; MID=A(0,1.335)
EDGE=[(0,1.2080),(.022,1.2110),(.048,1.2220),(.070,1.2440),(.084,1.2780),(.0905,1.3180),(.0920,1.3520),(.0980,1.3880),(.1090,1.4200),(.1205,1.4520),(.0980,1.4320),(.0760,1.4230),(.0560,1.4270),(.0360,1.4380),(.0170,1.4500),(0,1.4650)]   # its outline, his left half
def outline(n=60):
    """radius of the mask round MID for an angle from straight down (0) to straight up (pi)"""
    from own import line_at
    q=A(*EDGE).reshape(-1,2); d=q-MID; a=np.arctan2(d[:,0],-d[:,1]); return a,np.hypot(*d.T)
_a,_r=outline(); reach=lambda a: np.interp(np.abs(a),_a,_r)
def dense(rows=46,turns=34):
    R=HS.RINGS; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R[:,[0,1]],axis=0),axis=1))]; R2=PchipInterpolator(s/s[-1],R)(np.linspace(0,1,rows)); tn=np.radians(180*np.linspace(0,1,turns)**1.35); H=HS.surface(P_,R2,tn); M=H[:,::-1]*A(-1,1,1); return np.concatenate([M[:,:-1],H],1)
_H={}
def head_full():
    if 'h' in _H: return _H['h']
    G=dense(); h,w=G.shape[:2]; V=G.reshape(-1,3); F=quads(h,w); r=(h-1)*w+np.arange(w-1); q=np.arange(w-1); F=np.r_[F,np.c_[r,r+1,np.full(w-1,len(V))],np.c_[q+1,q,np.full(w-1,len(V)+1)]]; V=np.r_[V,[G[-1].mean(0)+A(0,.004,0),G[0].mean(0)]]; k=np.unique(np.round(V*1e5).astype(int),axis=0,return_index=True,return_inverse=True); V=V[k[1]]; F=k[2].ravel()[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; F=outward(V,F,A(0,1.36,0)); _H['h']=(V,F); return V,F
def face(lo=False):
    """the skull beside and behind the mask; what lies under the mask or the hair is left out"""
    V,F=head_full(); N=normals(f4(V),i4(F)); d=V[:,:2]-MID; a=np.arctan2(np.abs(d[:,0]),-d[:,1]); under=(np.hypot(*d.T)<reach(a)-.010-.026*ss(1.355,1.395,V[:,1])+.022*ss(1.300,1.262,V[:,1]))&(V[:,2]>.02); el=np.arctan2(V[:,1]-CEN[1],np.hypot(V[:,0],V[:,2]-CEN[2])); hair=el>line(np.arctan2(V[:,0],V[:,2]-CEN[2]))+.42; F=F[~(under[F].all(1)|hair[F].all(1))]; v,f=simplify(V,F,150 if lo else 620); T=Tree(f4(V),i4(head_full()[1])); i,p,q,_=T.near(v); x=np.where(v[:,0]<0,.008,.992); U=np.c_[x,np.clip(1-(v[:,1]-CELL[1])/CELL[3],.03,.97)]; return part('face',v,f,U,{'head':np.ones(len(v))},N=unit(at(N,T.F,i,p,q)))
def relief(x,y):
    """what makes it a mask and not a face: a strong brow that sweeps up, high cheeks, a long straight nose, closed lips, a short pointed chin"""
    g=HS.gauss; x=np.abs(x); br=np.interp(x,[0,.012,.050,.092,.122],[1.352,1.362,1.386,1.414,1.452]); r=.0072*np.exp(-((y-br)/.0075)**2)*ss(.004,.016,x)
    r=r-.0070*np.exp(-(((x-EX)/.026)**2+((y-EY-.10*(x-EX)-.001)/.0125)**2)**1.6); r=r+.0062*g(x-.058,.017)*g(y-1.303-.25*(x-.058),.013); r=r+.0055*g(x,.0085)*ss(1.292,1.302,y)*ss(1.385,1.350,y); r=r+.0030*g(x,.013)*g(y-1.299,.0055)
    r=r+.0042*g(x,.019)*g(y-1.2705,.0045)+.0046*g(x,.016)*g(y-1.2590,.0050)-.0030*g(x,.024)*g(y-1.2650,.0016)-.0030*g(x,.020)*g(y-1.2480,.0045)+.0060*g(x,.017)*g(y-1.2260,.0100); r=r+.0060*g(x,.010)*ss(1.400,1.450,y); return r
def mask(lo=False):
    m,n=(14,3) if lo else (56,15); V,F=head_full(); T=Tree(f4(V),i4(F)); a=np.linspace(-np.pi,np.pi,m+1); t=np.linspace(0,1,n)**(1. if lo else .92); R=t[:,None]*reach(a)[None]; X=MID[0]+R*np.sin(a); Y=MID[1]-R*np.cos(a)
    def z(X,Y):
        x=np.clip(X,-.080,.080)+.0003; y=np.clip(Y,1.2265,1.455); O=np.stack([x,y,0*x+.4],-1).reshape(-1,3); h,i=T.rays(f4(O),f4(np.broadcast_to(A(0,0,-1),O.shape)),1.); q=(.4-h).reshape(X.shape); s=np.abs(X)-np.abs(x); return q-s*1.15*ss(0,.012,s)*(1-.70*ss(1.385,1.42,Y))-np.maximum(0,Y-y)*.9-np.maximum(0,y-Y)*.5
    Z=z(X,Y); Z=np.maximum(Z,0); off=.0095; P=np.stack([X,Y,Z+off+relief(X,Y)*(1 if not lo else .6)],-1); uv=lambda X,Y: np.stack([(X-CELL[0])/CELL[2],1-(Y-CELL[1])/CELL[3]],-1); L=[P]; U=[uv(X,Y)]
    if not lo: e=P[-1:].copy(); e[...,2]-=.0045; e[...,:2]*=1; L.append(e); U.append(uv(X[-1:]*.985,MID[1]+(Y[-1:]-MID[1])*.985)); e2=P[-1:].copy(); e2[...,2]-=.013+.045*ss(1.255,1.228,e2[...,1]); e2[...,0]*=.965; e2[...,1]=MID[1]+(e2[...,1]-MID[1])*.965; L.append(e2); U.append(uv(X[-1:]*.975,MID[1]+(Y[-1:]-MID[1])*.975))
    P=np.concatenate(L); U=np.clip(np.concatenate(U),.004,.996); q=P.reshape(-1,3); f=quads(len(P),m+1); nn=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]); f=f if nn[:,2].sum()>0 else f[:,::-1]; return part('mask',q,f,U.reshape(-1,2),{'head':np.ones(len(q))})
# ------------------------------------------------------------------ hair
CEN=A(0,1.400,-.006); LINE=[(0,1.432),(16,1.424),(34,1.410),(54,1.404),(66,1.380),(77,1.338),(86,1.338),(98,1.378),(108,1.372),(122,1.318),(140,1.278),(160,1.262),(180,1.258)]
_l=PchipInterpolator(*zip(*LINE)); line=lambda a: np.arctan2(_l(np.abs(np.degrees(a)))-CEN[1],np.interp(np.abs(np.degrees(a)),[0,60,90,180],[.142,.118,.103,.100]))
def cap(lo=False):
    m,n=(12,4) if lo else (44,10); a=np.linspace(-np.pi,np.pi,m+1); t=np.linspace(0,1,n); V,F=head_full(); T=Tree(f4(V),i4(F)); L=line(a); f=L[None]+(1.50-L[None])*t[:,None]; d=np.stack([np.sin(a)*np.cos(f),np.sin(f),np.cos(a)*np.cos(f)],-1).reshape(-1,3); h,i=T.rays(f4(CEN+d*.4+A(.0004,0,.0002)),f4(-d),.4); r=(.4-h).reshape(f.shape); off=.0025+.0085*ss(0,.28,t)[:,None]+.0008*np.cos(a*22)*ss(.1,.4,t)[:,None]*(not lo); P=CEN+d.reshape(*f.shape,3)*(r+off)[...,None]; return grid('hair',P,put('hair',.5+a[None]/(2*np.pi)+0*f,1-.92*np.broadcast_to(t[:,None],f.shape)),bone('head'),CEN)
def lathe(k,c,T,m,U,ax=A(0,1,0),flat=(1,1),mod=None):
    ax=unit(ax); s=unit(np.cross(ax,A(0,0,1.) if abs(ax[2])<.9 else A(0,1.,0))); f=np.cross(s,ax); q=np.linspace(0,2*np.pi,m+1); P=np.stack([c+ax*(h+(mod(q)*z if mod else 0*q))[:,None]+(np.sin(q)[:,None]*s*flat[0]+np.cos(q)[:,None]*f*flat[1])*r for h,r,z in T]); V=P.reshape(-1,3); F=quads(*P.shape[:2]); cc=np.repeat(np.stack([c+ax*h for h,_,_ in T])[:,None],m+1,1).reshape(-1,3); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if (n*(V[F].mean(1)-cc[F].mean(1))).sum()>0 else F[:,::-1]; u=spot(U,len(V)) if U in ('bronze','dark') else np.stack([put(U,q/(2*np.pi),np.full(m+1,(i+.5)/len(T))) for i in range(len(T))]).reshape(-1,2); return part(k,V,F,u,{'head':np.ones(len(V))})
TOPK=A(0,1.505,-.024); UPK=unit(A(0,1,-.16))
def knot(lo=False):
    if lo: return [lathe('knot',TOPK,[(.0,.026,0),(.030,.036,0),(.060,.032,0),(.080,.004,0)],6,'dark',UPK)]
    o=[lathe('knot',TOPK,[(.012,.026,0),(.026,.0335,0),(.042,.0370,0),(.058,.0340,0),(.071,.0235,0),(.078,.0085,0),(.079,.001,0)],16,'knot',UPK)]
    o.append(lathe('crown',TOPK,[(-.012,.0385,0),(-.004,.0400,0),(.010,.0365,0),(.020,.0395,1),(.0195,.0370,1),(.008,.0340,0)],30,'bronze',UPK,mod=lambda q: .010*np.abs(np.cos(q*2.5))**3+.010*np.exp(-(np.minimum(q,2*np.pi-q)/.30)**2)))
    c=TOPK+UPK*.044; X=A(1,.10,0); o.append(lathe('pin',c,[(-.092,.0008,0),(-.080,.0026,0),(.066,.0032,0),(.074,.0032,0)],6,'bronze',X))
    o.append(lathe('pin',c+unit(X)*.080,[(-.008,.003,0),(-.004,.0085,0),(.004,.0095,0),(.012,.0060,0),(.020,.0010,0)],8,'bronze',X)); return o
def ribbons():
    o=[]
    for g in (1,-1):
        L=A((g*.010,1.512,-.062),(g*.020,1.490,-.098),(g*.030,1.440,-.128),(g*.036,1.385,-.146),(g*.040,1.335,-.158)).reshape(-1,3); from own import line_at; L=line_at(L,np.linspace(0,1,9)); w=np.linspace(.0050,.0115,9); s=unit(A(1,0,-.25*g)); P=np.stack([L-s*w[:,None],L+s*w[:,None]],1); P[-1,0 if g>0 else 1,1]+=.012
        for flip in (False,True): q=P-A(0,0,.0012)*(1 if not flip else -1); y=q[...,1]; o.append(grid('ribbon',q,np.stack([put('sash',.5+0*y,.5+0*y)],0)[0],lambda V: (lambda k,b: {'head':1-k,'x_t1':k*(1-b),'x_t2':k*b})(ss(1.512,1.480,V[:,1]),ss(1.445,1.395,V[:,1])),A(0,1.42,0),flip))
    return o
RB_=[('x_t1','head',(0,1.500,-.072)),('x_t2','x_t1',(0,1.425,-.133))]
def neck(lo=False):
    m=7 if lo else 16; a=np.linspace(0,2*np.pi,m+1); T=[(1.195,1.08,-.014),(1.235,1.0,-.010),(1.300,.95,.002)]; P=np.stack([np.stack([np.sin(a)*P_['neck']*q,np.full(m+1,y),np.cos(a)*P_['neck']*1.10*q+d],-1) for y,q,d in T]); return [grid('neck',P,np.stack([put('neck',a/(2*np.pi),np.full(m+1,v)) for v in (1,.6,.1)]),lambda V: (lambda k: {'head':k,'neck':1-k})(ss(1.225,1.285,V[:,1])),A(0,1.24,-.01))]
def ears():
    V,N,F,sh=HS.ear(P_); o=[]
    for g in (1,-1): v=V*A(g,1,1); z=(V[:,2]-V[:,2].min())/np.ptp(V[:,2]); y=(V[:,1].max()-V[:,1])/np.ptp(V[:,1]); o.append(part('ear',v,i4(F if g>0 else F[:,::-1]),put('ear',z,y),{'head':np.ones(len(v))}))
    return o
def hair(lo=False): return [cap(lo)]+knot(lo)+([] if lo else ribbons())
