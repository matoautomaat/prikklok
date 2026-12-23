"""Asami's hair, as on her sheet: a side parting high over her left eye, a full crown, long soft waves; on her right side it falls beside her
face, on her left it goes behind the ear. A strand is a line in space from the parting to the hem, for every angle round her head (0 = in front,
+ = her left). The shell is made of strands side by side, the locks are strips along a strand a little outside it, each with a thin tip."""
from asami_shape import *
from scipy.interpolate import Akima1DInterpolator
LEV=[0.,.10,.22,.36,.50,.66,.83,1.]
#  angle: places on the way (from the shoulder of the crown to the tip); her right side is written with x > 0 and mirrored
RIGHT={16:[(.002,1.488,.124),(.046,1.450,.130),(.084,1.392,.104),(.103,1.318,.078),(.106,1.240,.078),(.094,1.152,.103),(.080,1.066,.111)],
  40:[(.024,1.516,.102),(.078,1.468,.100),(.103,1.400,.060),(.111,1.318,.050),(.113,1.236,.062),(.106,1.150,.092),(.093,1.072,.100)],
  66:[(.050,1.534,.054),(.099,1.480,.042),(.112,1.400,.024),(.117,1.318,.016),(.121,1.238,.026),(.121,1.164,.054),(.114,1.102,.062)],
  92:[(.062,1.540,.008),(.106,1.482,-.008),(.115,1.400,-.018),(.119,1.318,-.034),(.120,1.236,-.060),(.110,1.145,-.092),(.097,1.052,-.104)],
  118:[(.054,1.540,-.036),(.096,1.482,-.058),(.106,1.400,-.070),(.110,1.318,-.080),(.108,1.232,-.094),(.099,1.138,-.112),(.088,1.034,-.116)],
  148:[(.030,1.538,-.066),(.060,1.482,-.102),(.067,1.400,-.116),(.069,1.318,-.121),(.067,1.228,-.125),(.061,1.130,-.128),(.054,1.018,-.126)],
  180:[(.000,1.536,-.076),(.000,1.480,-.120),(.000,1.400,-.134),(.000,1.318,-.136),(.000,1.228,-.136),(.000,1.130,-.134),(.000,1.006,-.130)]}
LEFT={16:[(.056,1.488,.116),(.084,1.446,.104),(.104,1.388,.062),(.110,1.316,.034),(.108,1.240,.046),(.101,1.152,.090),(.087,1.076,.103)],
  40:[(.060,1.516,.092),(.096,1.466,.078),(.104,1.402,.016),(.110,1.320,.006),(.114,1.238,.034),(.109,1.152,.078),(.097,1.084,.090)],
  66:[(.066,1.534,.046),(.101,1.478,.030),(.110,1.400,-.002),(.115,1.318,-.006),(.121,1.238,.012),(.121,1.166,.048),(.113,1.110,.058)],
  92:[(.066,1.540,.006),(.105,1.482,-.010),(.113,1.400,-.024),(.118,1.318,-.036),(.119,1.236,-.060),(.109,1.145,-.092),(.096,1.054,-.104)],
  118:RIGHT[118],148:RIGHT[148],180:RIGHT[180]}
PART=[(0,(.031,1.470,.124)),(16,(.031,1.486,.116)),(66,(.028,1.530,.060)),(110,(.021,1.549,.005)),(180,(.006,1.553,-.030))]                    # where a strand leaves the parting
KEYS=list(RIGHT); _P=[PchipInterpolator(KEYS,A(*[RIGHT[k] for k in KEYS]).reshape(len(KEYS),7,3)),PchipInterpolator(KEYS,A(*[LEFT[k] for k in KEYS]).reshape(len(KEYS),7,3))]; _R=PchipInterpolator([k for k,_ in PART],[q for _,q in PART])
def clear(P,off):
    """out of her body, shoulders and arms"""
    P=P.copy(); e=1e-3
    for _ in range(5):
        d=body(P); m=(d<off)&(P[...,1]<1.29)
        if not m.any(): break
        X=P[m]; g=np.stack([(body(X+np.eye(3)[k]*e)-body(X-np.eye(3)[k]*e)) for k in range(3)],-1); P[m]=X+unit(g)*(off-d[m])[...,None]
    return P
def strand(a,t,out=0.,wave=1.,ph=None,push=1.,long=0.,safe=.010):
    """points at t (0 root .. 1 tip) for one angle in degrees"""
    a=(a+180)%360-180; sd=0 if a<0 else 1; K=np.r_[_R(abs(a))[None],_P[sd](max(abs(a),16.)) *(A(-1,1,1) if a<0 else 1)]; f=Akima1DInterpolator(LEV,K); t=np.asarray(t,'f8'); P=f(np.clip(t,0,1)); 
    P[:,1]=np.where(P[:,1]>1.42,1.42+(P[:,1]-1.42)*1.02,P[:,1]); y=P[:,1]; full=ss(1.47,1.34,y)*ss(1.03,1.16,y); P[:,0]*=1+.17*full; P[:,2]-=.010*full*ss(70,120,abs(a))      # a low crown, full waves beside her neck
    if long: P=P+np.clip(t-.55,0,1)[:,None]**2*A(0,-1,0)*long*4.9
    mid=A(0,1.40,-.012); o=P-np.stack([0*t,np.where(P[:,1]>1.42,1.42,P[:,1]),0*t-.012],1); o=unit(o*A(1,1,1)); T=unit(np.gradient(P,axis=0)); s=unit(np.cross(T,o)); ph=a/34. if ph is None else ph
    g=ss(.20,.55,t)*wave; k=2*np.pi*(2.35*t)+ph; P=P+s*(np.sin(k)*.0270*g)[:,None]+o*((np.cos(k+.5)*.0175*g)+out*ss(-.02,.16,t)*push)[:,None]; return clear(P,safe+max(out,0)*.5),o,s
def shell(lo=False):
    ang=np.r_[np.linspace(-180,-8,10),np.linspace(8,180,10)] if lo else np.r_[np.linspace(-180,-6,25),np.linspace(6,180,25)]; n=len(ang)//2; r=8 if lo else 20; t=np.r_[np.linspace(0,.22,3 if lo else 6)[:-1],np.linspace(.22,1,r-2 if lo else r-5)]; r=len(t); o=[]
    for h in (ang[:n],ang[n:]):
        G=[]
        for i,a in enumerate(h): z=((i*.618)%1); G.append(strand(a,t,-.003 if not lo else .002,long=-.012+.020*z*(not lo))[0])
        G=np.stack(G,1); V=G.reshape(-1,3); F=quads(r,n); F=outward(V,F,A(0,1.36,-.01)); c=np.abs(np.tile(h,r)); tt=np.repeat(t,n); cut=(np.abs(c[F].mean(1)-79)<(12 if lo else 13.5))&(tt[F].max(1)>.645); F=F[~cut]            # over the shoulder it parts: in front and behind
        u=np.abs(np.tile(h,r))/180.; o.append(dict(k='shell',V=V,F=F,U=put('shell',u,tt),t=tt,a=np.tile(h,r)))
        if not lo:                                                                                     # the inside, dark
            J=G[4::3,::2]; r2,n2=J.shape[:2]; W=J.reshape(-1,3); W=W+unit(A(0,0,-.012)-W*A(1,0,1))*.008; f=outward(W,quads(r2,n2),A(0,1.36,-.01))[:,::-1]; c=np.tile(np.abs(h[::2]),r2); q=np.repeat(t[4::3],n2); f=f[~((np.abs(c[f].mean(1)-79)<13.5)&(q[f].max(1)>.645))]; o.append(dict(k='inner',V=W,F=f,U=spot('dark',len(W)),t=q,a=np.tile(h[::2],r2)))
    return o
#  angle, how far outside, half width, picture, longer, turn of the wave
LOCKS=[(-9,.005,.0125,1,-.006,1.0),(-17,.006,.0140,0,.012,.2),(-24,.010,.0170,1,-.010,.9),(-34,.007,.0170,0,.026,1.8),(-45,.012,.0165,1,.004,2.6),(-56,.008,.0150,0,.020,3.2),(17,.005,.0130,1,.004,.6),(25,.009,.0165,0,.020,1.4),(36,.007,.0160,1,-.004,2.3),(48,.011,.0155,0,.022,3.1),(60,.007,.0130,1,.012,3.9),
  (-98,.007,.0170,1,.010,.3),(-112,.011,.0185,0,.026,1.2),(-127,.007,.0190,2,-.006,2.0),(-142,.011,.0190,1,.024,2.9),(-157,.008,.0190,0,.004,3.7),(-171,.012,.0190,2,.030,4.4),(174,.008,.0190,1,.010,5.2),(160,.012,.0190,0,.022,.1),(145,.007,.0190,2,-.002,.8),(130,.011,.0190,1,.028,1.7),(114,.007,.0185,0,.006,2.5),(99,.010,.0165,2,.020,3.3)]
#  short ones at the crown: angle, from, to, outside, half width, picture
CROWN=[(-20,.0,.40,.008,.017,1),(-38,.0,.44,.011,.019,0),(-62,.0,.46,.008,.020,1),(-88,.0,.46,.011,.021,0),(-116,.0,.44,.008,.021,2),(22,.0,.38,.007,.015,0),(44,.0,.42,.010,.018,1),(70,.0,.44,.007,.020,0),(98,.0,.44,.010,.021,1),(126,.0,.44,.008,.021,2),(-146,.0,.46,.011,.021,1),(154,.0,.46,.010,.021,0),(178,.0,.46,.012,.021,1)]
def strip(a,t,out,w,pic,long,ph,cols=4,tipr=2.0,t0=0.):
    P,o,s=strand(a,t,out,ph=a/34.+.25*np.sin(ph*2.1),long=long,safe=.013); n=len(t); T=unit(np.gradient(P,axis=0)); s=unit(np.cross(T,o)); q=(t-t[0])/(t[-1]-t[0]); W=w*(.28+.72*ss(0,.30,q))*(1-np.clip((q-.55)/.45,0,1)**tipr); W[-1]=.0005; hgt=np.minimum(W*.42,.0062)
    c=np.linspace(-1,1,cols); V=np.stack([P+s*(W*x)[:,None]+o*(hgt*(1-x*x)-.0012)[:,None] for x in c]+[P-o*(hgt*.75+.001)[:,None]],1); m=cols+1; V=V.reshape(-1,3); F=[]
    for i in range(n-1):
        for k in range(m): p,r=i*m+k,i*m+(k+1)%m; F+=[(p,r,r+m),(p,r+m,p+m)]
    F=np.array(F); mid=P[np.minimum(F.min(1)//m,n-1)]; e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if (e*(V[F].mean(1)-mid)).sum()>0 else F[:,::-1]
    U=put(f'lock{pic}',np.tile(np.r_[.5+.5*c,.0],(n,1)),np.tile((t0+(1-t0)*q)[:,None],(1,m))).reshape(-1,2); return dict(k='lock',V=V,F=F,U=U,t=np.repeat(t,m),a=np.full(n*m,a))
def locks(lo=False):
    o=[]
    if lo: return [strip(a,np.linspace(0,1,6),out,w*1.5,0,l,h,3) for a,out,w,p,l,h in LOCKS[1:10:2]]
    for a,out,w,p,l,h in LOCKS: o.append(strip(a,np.linspace(.02,1,17),out,w,p,l,h,3))
    for i,(a,t0,t1,out,w,p) in enumerate(CROWN): o.append(strip(a,np.linspace(t0,t1,9),out,w,p,0,i*.9,3,1.6,.0))
    return o
def fly():
    """a few loose hairs, as drawn"""
    L=[(-30,.05,.60,.013),(-140,.05,.58,.014),(95,.04,.58,.013),(-22,.34,1.03,.013),(28,.36,1.03,.013),(170,.45,1.03,.015)]; o=[]
    for i,(a,t0,t1,out) in enumerate(L):
        t=np.linspace(t0,t1,10); q=np.linspace(0,1,10); P,u,s=strand(a,t,0.,ph=i*1.3); P=P+u*(out*np.sin(np.pi*np.clip(q*.80+.06,0,1))+.004)[:,None]; T=unit(np.gradient(P,axis=0)); s=unit(np.cross(T,u)); r=.0012*np.sin(np.pi*(.08+.90*q))+.0002; V=np.concatenate([(P+(s*np.cos(k)+u*np.sin(k))*r[:,None])[:,None] for k in (0,2.094,4.189)],1).reshape(-1,3); F=[]
        for j in range(9):
            for k in range(3): a0,b0=j*3+k,j*3+(k+1)%3; F+=[(a0,b0,b0+3),(a0,b0+3,a0+3)]
        o.append(dict(k='fly',V=V,F=outward(V,np.array(F),V.mean(0)),U=spot('dark',len(V)),t=np.repeat(t,3),a=np.full(30,float(a))))
    return o
#  the bones that let it swing: (name, parent, place)
BONES=[('x_fl1','head',(.116,1.320,.016)),('x_fl2','x_fl1',(.118,1.200,.062)),('x_fr1','head',(-.120,1.330,.050)),('x_fr2','x_fr1',(-.116,1.200,.078)),('x_bl1','head',(.092,1.330,-.092)),('x_bl2','x_bl1',(.088,1.190,-.108)),('x_br1','head',(-.092,1.330,-.092)),('x_br2','x_br1',(-.088,1.190,-.108)),('x_bm1','head',(0,1.330,-.132)),('x_bm2','x_bm1',(0,1.185,-.130))]
def weight(p):
    a=np.asarray(p['a'],'f8'); y=p['V'][:,1]; g=ss(1.375,1.255,y); l=ss(1.245,1.130,y); s=np.abs(a); fr=ss(97,64,s); c=ss(168,128,s)*(1-fr); m=1-fr-c; L=a>0; W={'head':1-g}
    for n,k in (('fl',fr*L),('fr',fr*~L),('bl',c*L),('br',c*~L),('bm',m)): W[f'x_{n}1']=g*(1-l)*k; W[f'x_{n}2']=g*l*k
    return W
def parts(lo=False):
    o=shell(lo)+locks(lo)+([] if lo else fly())
    for p in o:
        p['V']=np.asarray(p['V'],'f8'); p['W']=weight(p); n=weld_normals(p['V'],p['F']); y=p['V'][:,1]; r=unit(p['V']-np.stack([0*y,np.where(y>1.40,1.40,y),0*y-.012],1)); p['N']=unit(n*.45+r*.55) if p['k']!='inner' else unit(A(0,-1,0)+0*n)
    return o
