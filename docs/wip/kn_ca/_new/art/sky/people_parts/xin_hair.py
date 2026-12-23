"""Xin's hair as it is drawn on his sheet: a close cap and over it some fifty separate locks that run from the parting to a thin tip, each with its own
place on one painted strip (dark sides, a few fine lines, one warm band of light). The size of the whole head of hair is measured on the raw shape.
    python xin_hair.py            pictures of the head with the new hair (work folder)"""
from low import *
from scipy import ndimage as nd
H0=np.array([0,1.43,-.006]); STRIP=.075; DARK=(.5,-1.)                                         # the middle all angles are seen from; how much of the sheet belongs to the locks; the plain dark spot on it
rad=np.radians
def way(th,ph): th,ph=rad(th),rad(ph); return np.stack([np.sin(th)*np.cos(ph),np.sin(ph),np.cos(th)*np.cos(ph)],-1)
def angles(D): return np.degrees(np.arctan2(D[...,0],D[...,2])),np.degrees(np.arcsin(np.clip(D[...,1]/np.linalg.norm(D,axis=-1),-1,1)))
class Round:
    """a distance from the middle for every direction, both halves alike"""
    def __init__(s,T,fill,soft): 
        th,ph=np.arange(-180,180,3.),np.arange(-60,91,3.); TH,PH=np.meshgrid(th,ph); D=way(TH,PH).reshape(-1,3); d,h=T.rays(f4(H0+D*.4),f4(-D),.4); R=np.where(h>=0,.4-d,np.nan).reshape(TH.shape); m=lambda a: np.roll(a[:,::-1],1,1); n=np.isfinite(R)*1+np.isfinite(m(R)); ok=n>0; R=(np.nan_to_num(R)+np.nan_to_num(m(R)))/np.maximum(n,1); f=fill(np.abs(TH),PH); R=np.where(ok,R,f)
        s.R=nd.gaussian_filter(R,soft/3,mode=('nearest','wrap')); s.R[-1]=s.R[-1].mean()
    def __call__(s,D): return s.at(*angles(D))
    def at(s,th,ph): R=np.c_[s.R,s.R[:,:1]]; return nd.map_coordinates(R,[np.clip((ph+60)/3,0,50),np.mod(th+180,360)/3],order=1)*(1+.011*np.maximum(0,-50-ph))
# half of his head: tip (angle from the front, height), where on the parting it begins, half its width in mm, how far it stands off (root, belly, tip) in mm, which painted strip, how its tip swings (mm, to the front +)
MAIN=[(24,-3,27,15,(-7,7,2),0,6),(35,-15,36,19,(-6,6,1),0,5),(48,-22,45,20,(-5,4,-1),0,4),(63,-27,54,20,(-4,3,-2),0,2),(79,-19,63,21,(-3,3,1),1,-4),(97,-19,71,21,(-3,3,2),1,-6),(115,-33,78,21,(-3,3,0),1,-5),(133,-55,82,21,(-3,3,-1),1,-4),(152,-63,85,20,(-3,3,-1),1,-3),(170,-66,87,19,(-3,3,-1),1,-2)]
OVER=[(41,8,40,19,(-6,10,6),0,5),(60,-3,52,21,(-5,9,6),0,-4),(83,-5,64,22,(-5,8,9),0,-8),(108,-12,75,22,(-4,7,7),1,-8),(134,-20,82,22,(-4,7,5),1,-6),(161,-24,86,21,(-4,7,4),1,-3)]
UNDER=[(66,-37,30,7,(-6,-5,-8),2,3),(120,-52,30,13,(-6,-5,-9),2,-3),(141,-64,20,13,(-6,-5,-9),2,-2),(164,-69,20,13,(-6,-5,-9),2,0)]
THIN=[(17,-9,28,3.4,(3,10,3),0,8),(30,-18,38,3.8,(3,8,2),0,7),(43,-23,46,3.6,(3,7,1),0,5),(74,-12,60,5,(5,11,16),0,-9),(96,-16,72,5,(5,9,14),1,-10),(122,-25,80,5,(6,9,12),1,-9)]
RISE=[(3.5,12.6,40,8,(-6,-2,-2.5),2,0),(10,12.4,42,9,(-6,-2,-2.5),2,0),(17,11.0,44,9,(-6,-2,-2.5),2,0),(25,9.5,46,10,(-6,-2,-2.5),2,0)]                              # what rises from the edge of his forehead, under the parted locks
def bezier(a,m,b,t): t=t[:,None]; D=(1-t)**2*a+2*t*(1-t)*m+t*t*b; return D/np.linalg.norm(D,axis=1,keepdims=True)
def lock(vol,g,th,ph,root,w,off,kind,swing,rows,cols,seed,rise=False):
    """one lock: a strip with a round back that lies on the head, wide in the middle, thin at its tip; under it one line of points closes it"""
    r=np.random.default_rng(seed); j=lambda s: r.uniform(-s,s)*(.25 if rise else 1); th,ph=th+j(1.8),ph+j(1.8); flat=root<=31 and th>=60; a=way(g*(1.6+j(.8)),root); m=way(g*th*.74,min(root+5+12*ss_((50-root)/24),84)) if not flat else way(g*th*.98,ph*.5+16); b=way(g*th,ph)
    if flat: a=way(g*th*.95,root)                                                                    # the short ones under the others begin beside his head
    if rise: a,m=way(g*th*1.9,root),way(g*th*1.15,.5*(root+ph)+3)
    t=np.linspace(0,1,rows)**.96; D=bezier(a,m,b,t); o=np.interp(t,[0,.45,1],off)*.001; w=w*.001*(1+j(.10)); W=w*(1.22 if w>.010 else 1.)*(.20+.80*ss_((t+.03)/.36))*(1-np.clip((t-.56)/.44,0,1)**2.1); W[-1]=.0004; hgt=np.minimum(W*.42,.0052)
    P=H0+D*(vol(D)+o)[:,None]; T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); A=np.cross(T,D); A/=np.linalg.norm(A,axis=1,keepdims=True); s=np.linspace(-1,1,cols); front=np.array([0,0,1.])-D*D[:,2:]; front-=T*(front*T).sum(1)[:,None]; front/=np.maximum(np.linalg.norm(front,axis=1,keepdims=True),.2); bow=front*(swing*.001*(2.2*t**3-1.2*t**1.5)*2.2)[:,None]; lean=-np.sign((A*front).sum(1).mean() or 1)*.0022
    V=[];S=[]
    for q in s:
        X=P+bow+A*(W*q)[:,None]; e=X-H0; e/=np.linalg.norm(e,axis=1,keepdims=True); V.append(H0+e*(vol(e)+o+hgt*(1-q*q)-lean*q*np.minimum(W/.012,1))[:,None]); S.append(np.c_[np.full(rows,.5+.5*q),t])
    e=P+bow-H0; e/=np.linalg.norm(e,axis=1,keepdims=True); V.append(H0+e*(vol(e)+o-hgt*.9)[:,None]); S.append(np.c_[np.full(rows,-.02),t]); n=cols+1; F=[]
    for i in range(rows-1):
        for c in range(n): p0,p1=c*rows+i,(c+1)%n*rows+i; F+=[(p0,p1,p1+1),(p0,p1+1,p0+1)]
    V=np.concatenate(V); F=np.array(F); S=np.concatenate(S); c=V[F].mean(1); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); up=(F<cols*rows).all(1)
    if (fn*(c-H0)).sum(1)[up].sum()<0: F=F[:,::-1]
    return V,F,np.c_[S,np.full(len(S),kind)]
ss_=lambda x: np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def cap(vol,skull,seg,rows):
    """the dark cap close to his head: at its edge it lies on the skin, higher up just under the locks"""
    th=np.arange(seg)/seg*360-180; edge=np.interp(np.abs(th),[0,20,40,58,72,90,104,116,130,180],[13.3,10,7,1,-13,-13,-18,-37,-53,-64]); t=np.linspace(0,1,rows)**1.25; V=[]
    for q in t: ph=edge+(88-edge)*q; D=way(th,ph); a,b=skull(D)+.0013,vol(D)-(.0085 if rows<6 else .0055); k=ss_((ph-edge)/26); V.append(H0+D*(np.minimum(a,b)*(1-k)+b*k)[:,None])
    V.append(H0+np.array([[0,vol.R[-1,0]-.005,0]])); V=np.concatenate(V); i=np.arange(seg); j=(i+1)%seg; F=[]
    for r in range(rows-1): F+=[np.c_[r*seg+i,r*seg+j,(r+1)*seg+j],np.c_[r*seg+i,(r+1)*seg+j,(r+1)*seg+i]]
    F.append(np.c_[(rows-1)*seg+i,(rows-1)*seg+j,np.full(seg,rows*seg)]); F=np.concatenate(F); return V,F
def make(hair,skin,lo=False):
    """hair, skin: (points, triangles) of the raw shape. Back: points, triangles, place on the strip, and how many of them are cap"""
    vol=Round(Tree(*hair),lambda th,ph: np.interp(ph,[-60,-20,10,30,60,90],[.128,.128,.140,.146,.136,.119])*np.where(th<50,1,.80),9.); skull=Round(Tree(*skin),lambda th,ph: .10,3.); th,ph=np.meshgrid(np.arange(-180,180,3.),np.arange(-60,91,3.)); a=np.abs(th)
    side=np.exp(-((a-88)/34)**2)*ss_((48-ph)/40); vol.R=vol.R*(1-.085*side)                                         # a little closer to his head beside the temples and over the ears
    v,f=cap(vol,skull,18 if lo else 28,4 if lo else 7); L=[(v,f,np.c_[np.tile(DARK,(len(v),1)),np.where(np.arange(len(v))<(18 if lo else 28)*2,9,0)])]; nc=len(f); rows,cols=(5,3) if lo else (11,4); k=0
    for grp,(name,l) in enumerate((('main',MAIN),('over',OVER),('under',UNDER),('thin',THIN),('rise',RISE))):
        if lo and name in ('thin','under','rise'): continue
        for q in l:
            for g in (-1,1): k+=1; L.append(lock(vol,g,*q,rows if name in ('main','over') or lo else 6 if name=='rise' else 8,cols if name!='thin' else 3,k,name=='rise'))
    if True: L.append(lock(vol,1,180,-67,87,18,(1,3,0),1,0,rows,cols,99)); L.append(lock(vol,1,182,-27,88,19,(5,8,5),1,0,rows,cols,98))
    n=np.cumsum([0]+[len(v) for v,_,_ in L]); return f4(np.concatenate([v for v,_,_ in L])),i4(np.concatenate([f+b for (_,f,_),b in zip(L,n)])),f4(np.concatenate([s for _,_,s in L])),nc
def uv(S):
    """from the place on a lock to the place on the sheet"""
    s,t,k=S.T; dark=t<0; u=1-STRIP+STRIP*(.06+.88*np.clip(s,0,1)); v=(k+.03+.94*np.clip(t,0,1))*.31; return np.where(dark[:,None],(1-STRIP/2,.965),np.c_[u,v])
def picture(w,h):
    """the painted strips, one under another: front, side and back, under"""
    o=np.zeros((h,w,3),'f4'); o[:]=(23,17,18)
    for k,(base,glow,at,much) in enumerate((((37,29,29),(104,80,71),.36,.52),((35,27,28),(94,72,64),.30,.44),((28,21,22),(58,44,41),.45,.30))):
        n=int(h*.31); y0=int(k*h*.31); u=(np.arange(w)+.5)/w; t=(np.arange(n)+.5)/n; U,T=np.meshgrid(np.clip((u-.06)/.88,0,1),np.clip((t-.03)/.94,0,1)); r=np.random.default_rng(3+k); c=np.tile(np.array(base,'f4'),(n,w,1)); mix=lambda c,b,q: c+(np.array(b,'f4')-c)*np.clip(q,0,1)[...,None]
        x=2*U-1; wave=.05*np.sin(T*5+k); q=x+wave
        c=mix(c,(14,9,11),ss_((np.abs(x)-.70)/.28)*.80); c=mix(c,(18,12,13),ss_((.22-T)/.22)*.75); c=mix(c,(74,52,46),ss_((T-.62)/.38)*.40*(1-np.abs(x)))                                        # dark sides and root, a warmer tip
        hair=np.zeros((n,w),'f4')
        for i,p in enumerate((-.46,-.12,.30) if k<2 else (-.3,.25)): a,b=(.10,.28,.05)[i],(.93,.80,.97)[i]; d=np.abs(q-p*(1-.30*T)); e=(.034,.024,.040)[i]; hair=np.maximum(hair,ss_((e*1.7-d)/e)*ss_((T-a)/.16)*ss_((b-T)/.20)*(.8,.55,.9)[i])                 # three drawn lines
        lum=np.zeros((n,w),'f4')
        for p,e,m,z,g in ((-.30,.10,.02,.13,1.),(.08,.13,-.03,.15,.85),(.50,.07,.05,.10,.7),(-.62,.05,.07,.08,.5)): d=np.abs(q-p*(1-.30*T)); lum=np.maximum(lum,ss_((e*1.8-d)/e)*np.exp(-((T-at-m)/z)**2)*g)
        c=mix(c,glow,(lum*.75+.30*np.exp(-((T-at)/.16)**2)*(1-x*x))*much); c=mix(c,(15,10,12),hair*.55); o[y0:y0+n]=c
    return o
if __name__=='__main__':
    import time, xin_head as XH; t=time.time(); p=XH.parts(); e=p['ear']; V,F,S,nc=p['locks']; f,ff=XH.face(p); lo=make(p['raw_hair'],p['skin'][1:],True); print('locks',len(F),'far',len(lo[1]),'top',V[:,1].max(),'wide',np.abs(V[:,0]).max(),time.time()-t); im=picture(512,2048); im2=np.zeros((2048,2048,3),'f4')+np.array((250,196,154)); a=int(2048*(1-STRIP)); from bake import Image; im2[:,a:]=np.asarray(Image.fromarray(im.astype('u1')).resize((2048-a,2048)))
    U=lambda S: uv(S); o=[]; z,zf=XH.loft()
    for v,g,s in ((V,F,S),(lo[0],lo[1],lo[2])):
        X=np.concatenate([f,e[1],z,v]); G=np.concatenate([ff,e[2]+len(f),zf+len(f)+len(e[1]),g+len(f)+len(e[1])+len(z)]); UV=np.r_[np.full((len(f)+len(e[1])+len(z),2),.4),U(s)]; W=UV.astype('f4')
        for y in (0,-28,-90,180): o.append(shot(X.astype('f4'),G.astype('i4'),U=W,F=G.astype('i4'),im=im2,yaw=y,mid=(0,1.42,0),sz=.34,W=460,back=True)) if False else o.append(shot(X.astype('f4'),G.astype('i4'),yaw=y,mid=(0,1.42,0),sz=.34,W=460,clay=True,back=True))
    sheet('xin_hair.jpg',o,4)
