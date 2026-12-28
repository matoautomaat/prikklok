"""PAINT: a painted picture for a body of our own, dot by dot on the body itself (never flat on the picture, so no seam shows).
   B = Body('bare.npz', 'bake.npz', 2048)         places, directions and the baked light of every dot
   ramp(v, dark, mid, light)                      a value 0..1 -> the three colours of one stuff
   B.fbm / B.cells / B.scan                       clouds, cells, a CC0 scan laid on from three sides
   B.edge / B.fold / B.border(mask)               how far to a sharp rim, to a fold, to where another stuff begins (part of the height)
   B.strokes(colour, size)                        breaks the colour into brush strokes that lie on the shape
   B.veins([...])                                 glowing cracks that grow over the skin like roots
   B.curls(...)                                   flame and cloud scrolls for a plate, as a height; B.relief paints light and shadow on them
   B.studs / B.dash                               rivets and stitches along a border
   B.save(colour)                                 fills up between the islands, writes the picture
All lengths are parts of the height of the body. Needs numpy, scipy, pillow."""
from glb import *; from scipy import ndimage as nd; from scipy.spatial import cKDTree as Tree
hexa=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)])/255
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def mix(a,b,t): t=np.asarray(t); return a+(b-a)*(t[...,None] if t.ndim else t)   # colours a and b, t: one value per dot
def ramp(v,*cols):
    c=np.array([hexa(k) if isinstance(k,str) else k for k in cols]); x=np.clip(v,0,1)*(len(c)-1); i=np.minimum(x.astype(int),len(c)-2); t=(x-i); return c[i]+(c[i+1]-c[i])*t[:,None]
def hashes(i,seed): # whole places -> 3 chances
    i=i.astype(np.uint32); h=(i[:,0]*np.uint32(374761393))^(i[:,1]*np.uint32(668265263))^(i[:,2]*np.uint32(2147483647))^np.uint32(seed*1274126177&0xffffffff); out=[]
    for k in range(3): h=(h^(h>>np.uint32(13)))*np.uint32(1274126177); h^=h>>np.uint32(16); out.append((h&np.uint32(0xffffff))/16777216.)
    return out
def noise(P,f,seed=0):
    q=P*f+100; i=np.floor(q).astype(np.int64); t=q-i; t=t*t*(3-2*t); o=0
    for a in range(8): d=np.array([a&1,a>>1&1,a>>2&1]); o=o+np.prod(np.where(d,t,1-t),1)*hashes(i+d,seed)[0]
    return o
class Body:
    def __init__(s,bare,bake,size=1024,stuff=None):
        z=np.load(bare); s.V,s.N,s.U,s.F=(z[k] for k in 'VNUF'); s.V=s.V.astype(float); s.h=np.ptp(s.V[:,1]); s.S=size; s.tri,bar=texels(s.U,s.F,size); s.m=s.tri>=0; s.P=(spread(s.V,s.F,s.tri,bar)[s.m]/s.h).astype(float)
        Pl,W=weld(s.V); FW=W[s.F]; Pl=Pl/s.h; fn=np.cross(Pl[FW[:,1]]-Pl[FW[:,0]],Pl[FW[:,2]]-Pl[FW[:,0]]); s.n0=unit(fn)[s.tri[s.m]]; nn=np.zeros_like(Pl); [np.add.at(nn,FW[:,i],fn) for i in range(3)]; s.n=unit(spread(unit(nn),FW,s.tri,bar)[s.m]).astype(float); s.of=s.tri[s.m]
        b=np.load(bake); near=nd.distance_transform_edt(texels(s.U,s.F,b['near'].shape[0])[0]<0,return_distances=False,return_indices=True)
        for k in b.files: a=b[k].astype('f4')[tuple(near)]; a=nd.gaussian_filter(a,.6); setattr(s,k,nd.map_coordinates(a,[(np.nonzero(s.m)[i]+.5)*a.shape[0]/size-.5 for i in (0,1)],order=1,mode='nearest').astype(float))
        s.stuff=None if stuff is None else np.asarray(stuff)[s.of]; s.tree=Tree(s.P); s.gap=1/np.sqrt(max(1,len(s.P)))
        # rims and folds of the shape, as rows of points
        e=np.sort(np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]],1); f=np.tile(np.arange(len(FW)),3); key=e[:,0].astype(np.int64)*len(Pl)+e[:,1]; o=np.argsort(key,kind='stable'); same=np.nonzero(key[o][1:]==key[o][:-1])[0]; a,c=f[o][same],f[o][same+1]; E=e[o][same]; n=unit(fn); C=Pl[FW].mean(1)
        ang=np.degrees(np.arccos(np.clip((n[a]*n[c]).sum(1),-1,1))); hol=((C[c]-C[a])*n[a]).sum(1)>0
        def row(E): L=np.linalg.norm(Pl[E[:,0]]-Pl[E[:,1]],axis=1); k=np.maximum(1,np.ceil(L/.0015).astype(int)); i=np.repeat(np.arange(len(E)),k); t=(np.arange(len(i))-np.repeat(np.cumsum(k)-k,k)+.5)/k[i]; return Pl[E[i,0]]*(1-t)[:,None]+Pl[E[i,1]]*t[:,None],unit(Pl[E[i,1]]-Pl[E[i,0]])
        s.rim,s.rimd=row(E[(ang>42)&~hol]); s.valley,_=row(E[(ang>28)&hol]); s.rimof=f[o][same][(ang>42)&~hol]; s.rimof=np.repeat(s.rimof,np.maximum(1,np.ceil(np.linalg.norm(Pl[E[(ang>42)&~hol][:,0]]-Pl[E[(ang>42)&~hol][:,1]],axis=1)/.0015).astype(int)))
        s.link=(a,c,E,row); s.edge=Tree(s.rim).query(s.P,distance_upper_bound=.2)[0]; s.fold=Tree(s.valley).query(s.P,distance_upper_bound=.2)[0]
    def fbm(s,f,seed=0,oct=4,P=None,m=None):
        P=(s.P if m is None else s.P[m]) if P is None else P; o=0; a=.5
        for k in range(oct): o=o+a*noise(P+k*3.7,f*2**k,seed+k); a/=2
        return o/(1-.5**oct)                                                    # 0..1, mostly .3..7
    def scan(s,file,wide,seed=0,power=6,m=slice(None)): # a tile of `wide` (part of the height) laid on from three sides -> grey, 0 in the middle, about -1..1
        t=np.asarray(Image.open(file).convert('L'),float); t-=nd.gaussian_filter(t,60,mode='wrap'); t/=t.std()*2+1e-6; q=s.P[m]/wide*t.shape[0]+seed*77; w=np.abs(s.n[m])**power; w/=w.sum(1,keepdims=True); o=0
        for a,(i,j) in enumerate(((1,2),(2,0),(1,0))): o=o+w[:,a]*nd.map_coordinates(t,[-q[:,i],q[:,j]],order=1,mode='grid-wrap')
        return np.clip(o,-1.5,1.5)
    def seam(s,tris): # tris: true for the triangles of one plate or strap -> how far each of its dots is from its own rim or from where it touches something else on the shape (what only lies close by does not count); also the rows of points
        a,c,E,row=s.link; e=E[tris[a]!=tris[c]]; q,d=row(e) if len(e) else (np.zeros((0,3)),)*2; k=tris[s.rimof]; q=np.r_[q,s.rim[k]]; d=np.r_[d,s.rimd[k]]; t=Tree(q if len(q) else np.full((1,3),9.)); m=tris[s.of]; r=np.full(len(s.P),.2); r[m]=np.minimum(t.query(s.P[m],distance_upper_bound=.2)[0],.2); return r,t,d
    def border(s,mask,step=1): # for the dots in `mask`: how far to the nearest dot that is not in it, along the body only roughly
        d=np.full(len(s.P),.2); o=s.P[~mask]; d[mask]=np.minimum(Tree(o[::step]).query(s.P[mask],distance_upper_bound=.2)[0],.2); return d
    def spots(s,mask,apart,seed=0): # dots of `mask`, evenly strewn, at least `apart`
        r=np.random.default_rng(seed); i=np.nonzero(mask)[0]; i=r.permutation(i)[:60000]; c=np.floor(s.P[i]/(apart*.5)).astype(int); _,u=np.unique(c,axis=0,return_index=True); i=r.permutation(i[u]); t=Tree(s.P[i]); live=np.ones(len(i),bool); keep=[]
        for k in range(len(i)):
            if live[k]: keep.append(i[k]); live[t.query_ball_point(s.P[i[k]],apart)]=False
        return np.array(keep,int)
    def strokes(s,col,size=.012,long=2.6,much=.6,along=None,seed=0,mask=None,wobble=.05): # brush strokes: every dot takes the colour of the middle of the stroke that lies on it
        r=np.random.default_rng(seed+5); i=np.nonzero(mask)[0] if mask is not None else np.arange(len(s.P)); per=s.spots(mask if mask is not None else np.ones(len(s.P),bool),size*.8,seed) if size>.02 else i[r.permutation(len(i))[:int(min(len(i)/6,s.area(mask)/(size*size*.5)))]]
        a=along if along is not None else np.stack([s.fbm(5,seed+k,2)-.5 for k in range(3)],1)+[0,-.10,0]; d=a[per]; d=unit(d-(d*s.n[per]).sum(1,keepdims=True)*s.n[per]); k=min(10,len(per)); D,J=Tree(s.P[per]).query(s.P[i],k=k); pri=r.random(len(per))*.7; best=np.full(len(i),9e9); who=np.zeros(len(i),int)
        jag=(noise(s.P[i],1/size*2.2,seed+9)-.5)*.5
        for q in range(k): j=J[:,q]; v=s.P[i]-s.P[per[j]]; t=(v*d[j]).sum(1); c=np.sqrt(np.maximum((v*v).sum(1)-t*t,0)); e=np.hypot(t/(size*long),c/size)+pri[j]+jag+2*((s.n[i]*s.n[per[j]]).sum(1)<.35); g=e<best; best[g]=e[g]; who[g]=j[g]
        got=col[per[who]]*(1+wobble*(r.random((len(per),1))-.5)*2)[who]; out=col.copy(); out[i]=mix(col[i],got,much*ss(1.6,.9,best)); return out
    def area(s,mask=None): # skin in (height)^2
        return (len(s.P) if mask is None else mask.sum())*s.dot()**2
    def dot(s): # how wide one dot is on the body
        if not hasattr(s,'_dot'): i=np.random.default_rng(0).integers(0,len(s.P),4000); s._dot=float(np.median(s.tree.query(s.P[i],k=2)[0][:,1]))
        return s._dot
    def veins(s,starts,mask,length=.12,step=.004,turn=.30,fork=.10,wide=.0022,seed=0,pull=(0,0,0)):
        """cracks that run from `starts` (places) over the skin, fork and get thin -> closeness 0..1 of the crack (1 = its middle), distance, heat along it"""
        r=np.random.default_rng(seed); go=[(np.array(p,float),k*2.094+r.random()*.9,(1,.85,.6)[k],length*(1,.75,.42)[k]*(.75+.5*r.random()),0) for p in starts for k in range(3)]; idx=np.nonzero(mask)[0]; tree=Tree(s.P[idx]); pts,wid=[],[]
        while go and len(pts)<200000:
            p,d,w,L,lev=go.pop(0); q=idx[tree.query(p)[1]]; p=s.P[q]; n=s.n[q]; d=(lambda a:unit(np.cross(n,[.3,1,.2]))*np.cos(a)+unit(np.cross(n,np.cross(n,[.3,1,.2])))*np.sin(a))(d) if np.ndim(d)==0 else d; bend=0
            for k in range(int(L/step)):
                d=d-n*(d@n); d/=np.linalg.norm(d)+1e-9; bend=-.35*bend+r.normal()*turn+(r.choice([-1,1])*1.1 if r.random()<.22 else 0); c,z=np.cos(bend*.5),np.sin(bend*.5); d=d*c+np.cross(n,d)*z; d0=d if k==0 else d0; d=d+.10*d0+np.array(pull)*.06
                t,j=tree.query(p+d*step); j=idx[j]
                if t>step*1.5 or np.linalg.norm(s.P[j]-p)<step*.25: break
                a=1-k*step/L; pts+=[p*(1-u)+s.P[j]*u for u in np.arange(8)/8]; wid+=[w*a**.6]*8; p=s.P[j]; n=s.n[j]
                if lev<3 and r.random()<fork: go.append((p,d*.6+np.cross(n,d)*r.choice([-1,1])*.9,w*a**.6*.72,L*a*.62,lev+1))
        D,J=Tree(np.array(pts)).query(s.P,distance_upper_bound=.08); ok=np.isfinite(D); W=np.zeros(len(D)); W[ok]=np.array(wid)[J[ok]]; D[~ok]=.08; w=wide*np.maximum(W,1e-3)*(.7+.6*noise(s.P,300,seed)); f=np.maximum(w,1.25*s.dot()); return np.where(mask,np.clip(1-D/f,0,1)*np.clip(w/f+.25,0,1),0),D,W
    def frame(s,mask,face,up=(0,1,0)): # a flat sheet in front of a plate: u, v with 0 in its middle, in parts of the height
        f=unit(np.array(face,float)); r=unit(np.cross(up,f)); w=np.cross(f,r); q=s.P[mask]; u,v=q@r,q@w; c=[(np.quantile(k,.01)+np.quantile(k,.99))/2 for k in (u,v)]; return u-c[0],v-c[1]
    def curls(s,u,v,free,size=.03,lane=.006,seed=0,mirror=True,rise=1.2):
        """flames and curling clouds that fill a plate -> a function (u, v) -> height 0..1. free: how far each dot is from the border of the plate. Every curl is a line that rolls up at its end; round it lie two or three lines more."""
        r=np.random.default_rng(seed); X=np.abs(u) if mirror else u; T=Tree(np.c_[u,v]); have=np.zeros((0,2)); lines,wide=[],[]
        for tries in range(900):
            k=r.integers(len(u)); p=np.array([X[k] if mirror else u[k],v[k]]); L=size*(2.2+2.2*r.random())*(1 if tries<200 else .62 if tries<500 else .36); g=1 if r.random()<.5 else -1; th=np.pi/2+g*-.5+r.normal()*.35; n=26; t=np.linspace(0,1,n); cur=g*(-1.5*np.sin(np.minimum(t*1.9,1)*np.pi)+rise*np.exp(2.9*t)/5.2)*7.5/n; a=th+np.cumsum(cur); st=L/n*(1.25-.75*t); C=p+np.c_[np.cumsum(np.cos(a)*st),np.cumsum(np.sin(a)*st)]
            w=lane*(.55+2.3*np.sin(np.minimum(t/.32,1)*np.pi/2)*(1-t)**.8)*(1 if tries<200 else .75 if tries<500 else .5)
            if mirror and (C[:,0]<lane*.4).any(): continue
            d,j=T.query(C); 
            if (d>.004).any() or (free[j]<lane*1.7).any(): continue
            if len(have) and (Tree(have).query(C)[0]<w*1.35+lane*.55).any(): continue
            have=np.r_[have,C]; lines.append(C); wide.append(w)
        if not lines: return lambda u,v:np.zeros(len(u))
        fine=[np.c_[np.interp(np.linspace(0,25,140),np.arange(26),c[:,0]),np.interp(np.linspace(0,25,140),np.arange(26),c[:,1])] for c in lines]; W=np.concatenate([np.interp(np.linspace(0,25,140),np.arange(26),w) for w in wide]); T2=Tree(np.concatenate(fine))
        def high(u,v): d,j=T2.query(np.c_[np.abs(u) if mirror else u,v]); q=d/W[j]; return np.where(q<1.25,(.5+.5*np.cos(q*np.pi*2*1.2))*ss(1.25,1.0,q)*(1-.25*q)+.0,0)
        return high
    def relief(s,high,u,v,e=.0011): h=high(u,v); return h,np.clip((high(u-e*.6,v+e)-h)*-1.6,-1,1)  # height, and how much light from above left falls on its slope
    def studs(s,mask,dist,at,apart,size,seed=0): # rivets on the line at distance `at` from a border -> 1 on the rivet, its light (-1..1), a dark ring
        line=mask&(np.abs(dist-at)<s.dot()*1.2); k=s.spots(line,apart,seed); n=len(s.P)
        if not len(k): return np.zeros(n),np.zeros(n),np.zeros(n)
        D,J=Tree(s.P[k]).query(s.P,distance_upper_bound=size*3); ok=np.isfinite(D)&mask; D=np.where(ok,D,9); J=np.where(ok,J,0); up=np.array([-.4,.8,.45]); l=((s.P-s.P[k[J]])*up).sum(1)/size; return ss(1.05,.85,D/size),np.clip(l,-1,1)*(D<size*1.1),ss(1.9,1.0,D/size)*(D<9)
    def dash(s,mask,dist,at,apart,long,thin,tree_of,dirs,seed=0): # stitches: short strokes that run along the border
        line=mask&(np.abs(dist-at)<s.dot()*1.2); k=s.spots(line,apart,seed); n=len(s.P)
        if not len(k): return np.zeros(n)
        d=dirs[tree_of.query(s.P[k])[1]]; D,J=Tree(s.P[k]).query(s.P,distance_upper_bound=long*1.5); ok=np.isfinite(D)&mask; J=np.where(ok,J,0); w=s.P-s.P[k[J]]; t=(w*d[J]).sum(1); c=np.sqrt(np.maximum((w*w).sum(1)-t*t,0)); return np.where(ok,ss(1.1,.8,np.hypot((np.abs(t)/long)**2,c/thin)),0)
    def save(s,col,file=None,size=None):
        im=np.zeros((s.S,s.S,3),'f4'); im[s.m]=np.clip(col,0,1); i=nd.distance_transform_edt(~s.m,return_distances=False,return_indices=True); im=Image.fromarray((im[tuple(i)]*255+.5).astype('u1')); im=im.resize((size,size),Image.LANCZOS) if size else im
        if file: im.save(file)
        return im
