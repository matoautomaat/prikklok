"""Asami, step 1: her shape, made in code only (no raw shape). On the skeleton of rig.py, metres, +Z = where she looks, +X = her left.
    skin    neck, breast, shoulders, arms and hands: soft sums of round forms, one skin round them
    dress   a bodice with a modest round neck and wide straps, a skirt to well below the knee, wide at the hem so that she can run and climb
    legs, shoes with a low broad heel, ears, golden hoops, a ring round her wrist
    hair    strands from a side parting to the hem: a shell of waves with separate locks over it (asami_hair.py)
Every part knows its place on the sheet (0..1, v down) and its weights. near() and far() give lists of parts for asami_skin.py."""
import os, sys, numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'..'),os.path.join(HERE,'..','crowd_parts')]
import rig
from kit import Tree, f4, i4, edges, blur, normals, at
from qem import simplify
A=lambda *a: np.array(a,'f8'); unit=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
ss=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x,'f8')-a)/(b-a),0,1))
smin=lambda a,b,k: np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
smax=lambda a,b,k: np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
D=A(*rig.D); SH,EL,WR,KNU=(A(*q) for q in (rig.SHOULDER,rig.ELBOW,rig.WRIST,rig.KNUCKLE)); HP,KN,AN=(A(*q) for q in (rig.HIP,rig.KNEE,rig.ANKLE))
RECT=dict(skirt=(.004,.004,.596,.410),bodice=(.004,.424,.596,.590),front=(.004,.604,.216,.760),back=(.226,.604,.438,.760),leg=(.448,.604,.596,.790),armf=(.004,.774,.438,.846),armb=(.004,.856,.438,.928),strap=(.004,.940,.200,.990),shoe=(.448,.804,.596,.930),
    ear=(.210,.940,.270,.996),gold=(.290,.945,.330,.985),lining=(.345,.945,.385,.985),sole=(.400,.945,.438,.985),shell=(.610,.004,.996,.560),lock0=(.612,.572,.704,.996),lock1=(.716,.572,.808,.996),lock2=(.820,.572,.912,.996),dark=(.925,.60,.990,.70),face=(.716,.572,.996,.996))
def put(r,u,v): x0,y0,x1,y1=RECT[r]; return np.stack([x0+(x1-x0)*np.clip(u,0,1),y0+(y1-y0)*np.clip(v,0,1)],-1)
def spot(r,n): return np.broadcast_to(put(r,.5,.5),(n,2)).copy()
def quads(h,w,wrap=False):
    n=w if wrap else w-1; i=(np.arange(h-1)[:,None]*w+np.arange(n)).ravel(); j=(np.arange(h-1)[:,None]*w+(np.arange(n)+1)%w).ravel(); return np.r_[np.c_[i,j,j+w],np.c_[i,j+w,i+w]]
def outward(V,F,c):
    """triangles look away from c (a point per triangle, or one)"""
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); return F if (n*(V[F].mean(1)-c)).sum()>0 else F[:,::-1]
# ------------------------------------------------------------------ the body as distances
#        height, half width, front, back, middle z
TORSO=A((.80,.120,.088,.098,-.004),(.86,.122,.088,.100,-.004),(.91,.106,.080,.086,-.003),(.955,.088,.073,.074,-.002),(.99,.086,.074,.072,-.002),(1.03,.092,.084,.074,-.003),(1.065,.098,.098,.076,-.004),(1.095,.099,.100,.077,-.005),(1.125,.097,.088,.076,-.007),(1.155,.092,.070,.070,-.010),(1.185,.070,.050,.056,-.013),(1.21,.042,.036,.040,-.014)).reshape(-1,5)
from scipy.interpolate import PchipInterpolator
_T=PchipInterpolator(TORSO[:,0],TORSO[:,1:]); torso=lambda y: _T(np.clip(y,.80,1.21))
def capsule(X,a,b,r0,r1,flat=None):
    d=b-a; t=np.clip(((X-a)@d)/(d@d),0,1); q=X-a-t[...,None]*d
    if flat is not None: n,k=flat; h=q@n; q=q+n*(h*(k-1))[...,None]                                    # thinner in direction n
    return np.linalg.norm(q,axis=-1)-(r0+(r1-r0)*t)
def body(X):
    """distance to her upper body, for x >= 0 (the other half is the same)"""
    X=np.asarray(X,'f8').copy(); X[...,0]=np.abs(X[...,0]); x,y,z=X[...,0],X[...,1],X[...,2]; w,f,b,c=np.moveaxis(torso(y),-1,0); q=((x/w)**2.2+(np.abs(z-c)/np.where(z>c,f,b))**2.2)**(1/2.2); r=np.hypot(x,z-c); d=np.where(q>1e-3,r*(1-1/np.maximum(q,.05)),-.05); d=smax(d*.96,y-1.200,.03); d=np.maximum(d,.80-y)
    d=smin(d,capsule(X,A(0,1.16,-.016),A(0,1.30,-.004),.0375,.0355),.030); d=smin(d,capsule(X,A(.020,1.176,-.014),A(.104,1.162,-.012),.026,.031),.030)
    s=SH+A(-.006,-.006,0); d=smin(d,capsule(X,s,s+D*.10,.0365,.0325),.034); d=smin(d,capsule(X,s+D*.10,EL,.0315,.0262),.02); d=smin(d,capsule(X,EL,EL+D*.075,.0262,.0262),.012); d=smin(d,capsule(X,EL+D*.075,WR,.0255,.0178,(A(0,0,1),1.06)),.012)
    return smin(d,hand(X),.010)
FING=[(.026,.0085,.070,0),(.0088,.0088,.078,1),(-.0088,.0085,.072,2),(-.0252,.0074,.056,3)]                             # place across (z, to her front +), thickness, length, number
PALM=unit(np.cross(D,A(0,0,1)))                                                                     # where the palm looks (inwards)
def hand(X):
    up=A(0,0,1); d=capsule(X,WR+D*.004,WR+D*.030,.0195,.0215,(PALM,1.45)); 
    for z,r,l,i in FING:
        k=WR+D*(.078-.10*abs(z-.004)*.6)+up*z; d=smin(d,capsule(X,WR+D*.020+up*z*.55,k,.0135,.0112,(PALM,1.18)),.012); m=k+D*l*.52+PALM*.0035+up*z*.10; e=k+D*l*.98+PALM*.0125+up*z*.12; f=np.minimum(capsule(X,k,m,r*1.02,r*.95),capsule(X,m,e,r*.95,r*.74)); d=smin(d,f,.0045)
    T=unit(D+A(0,0,.95)); a=WR+D*.018+up*.012; b=a+T*.036; c=b+unit(D+A(0,0,.45)+PALM*.25)*.036; return smin(d,smin(capsule(X,a,b,.0130,.0100),capsule(X,b,c,.0098,.0072),.004),.009)
_S={}
def skin_mesh():
    """the skin of the upper body, both halves, fine"""
    if 'skin' in _S: return _S['skin']
    f='asami_skin_fine.npz'
    import hashlib; key=hashlib.sha1(open(__file__).read().split('# ---- the dress')[0].encode()).hexdigest()
    if os.path.exists(f):
        q=np.load(f)
        if str(q['key'])==key: _S['skin']=(q['V'],q['F']); return _S['skin']
    from hair_volume import skin_of
    h=.0027; lo=A(-h/2,.66,-.125); hi=A(.545,1.302,.135); n=((hi-lo)/h).astype(int)+1; ax=[lo[k]+np.arange(n[k])*h for k in range(3)]; O=np.full(n,.05,'f4')
    for i in range(0,n[0],16):
        X=np.stack(np.meshgrid(ax[0][i:i+16],ax[1],ax[2],indexing='ij'),-1); O[i:i+16]=body(X)
    O[:,-2:]=.05                                                                                      # closed above, inside the head
    V,F=skin_of(O,lo,h); V=V.astype('f8'); mid=V[:,0]<h*.75; V[mid,0]=0; e=1e-4
    for _ in range(2): g=np.stack([(body(V+np.eye(3)[k]*e)-body(V-np.eye(3)[k]*e))/(2*e) for k in range(3)],1); g[mid,0]=0; V-=unit(g)*np.clip(body(V),-.002,.002)[:,None]
    F=F[~mid[F].all(1)]; F=outward(V,F,A(.10,1.10,-.005)) if False else F; n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); g=np.stack([(body(V+np.eye(3)[k]*e)-body(V-np.eye(3)[k]*e)) for k in range(3)],1)
    if (n*g[F].mean(1)).sum()<0: F=F[:,::-1]
    k=len(V); m=np.where(mid,np.arange(k),np.arange(k)+k); W=np.r_[V,V*A(-1,1,1)]; F=np.r_[F,m[F][:,::-1]]; j,g=np.unique(F,return_inverse=True); V,F=f4(W[j]),i4(g.reshape(-1,3)); np.savez(f,V=V,F=F,key=key); _S['skin']=(V,F); return V,F
# ------------------------------------------------------------------ weights
def arm_t(V):
    """how far along her arm; what is not near the arm is far before it"""
    q=np.c_[np.abs(V[:,0]),V[:,1:]]-SH; t=q@D; return np.where(np.abs(q@unit(np.cross(D,A(0,0,1))))<.062,t,np.minimum(t,-.05))
def w_upper(V):
    """bones of the upper body and the arms"""
    V=np.asarray(V,'f8'); W={}; y=V[:,1]; t=arm_t(V); x=np.abs(V[:,0]); s=V[:,0]>0; ua,fa,ha,fi=.222,.426,.504,.576
    arm=ss(-.028,.030,t)*ss(.085,.125,x); sho=ss(.035,.105,x)*(1-arm)*ss(1.09,1.15,y); core=1-arm-sho; el,wr,kn=ss(ua-.024,ua+.024,t),ss(fa-.016,fa+.014,t),ss(ha-.008,ha+.010,t)
    up=np.c_[np.abs(V[:,0]),V[:,1:]]; th=ss(.020,.034,up[:,2]-(WR[2]))*ss(fa+.012,fa+.030,t)*(up[:,2]-WR[2]>.030+.10*np.maximum(0,t-fa-.06)*0)
    T=unit(D+A(0,0,.95)); a=WR+D*.018+A(0,0,.012); th=np.where(t>fa+.008,np.exp(-(np.maximum(0,np.minimum(capsule(up,a+T*.012,a+T*.036,.0125,.0100),capsule(up,a+T*.036,a+T*.036+unit(D+A(0,0,.45)+PALM*.25)*.036,.0098,.0072))-.0004)/.0016)**2),0)*ss(fa+.018,fa+.036,t)
    for sd,m in (('l',s),('r',~s)):
        W['shoulder_'+sd]=sho*m; W['upperarm_'+sd]=arm*(1-el)*m; W['forearm_'+sd]=arm*el*(1-wr)*m; h=arm*wr*m; W['thumb_'+sd]=h*th; two=ss(.0006,-.0012,V[:,2])*ss(ha+.004,ha+.014,t)*(sd=='r'); W['fingers_'+sd]=h*(1-th)*kn*(1-two); W['x_two']=h*(1-th)*kn*two if sd=='r' else 0*h; W['hand_'+sd]=h*(1-th)*(1-kn)
    he=ss(1.225,1.275,y); ne=ss(1.175,1.215,y)*(1-he); ch=ss(1.03,1.08,y)*(1-he-ne); sp=ss(.935,.985,y)*(1-he-ne-ch); hi=1-he-ne-ch-sp
    for n,k in (('head',he),('neck',ne),('chest',ch),('spine',sp),('hips',hi)): W[n]=k*core
    return W
def w_leg(V,sd,shoe=False):
    y=V[:,1]; k=ss(.485,.430,y); f=ss(.108,.080,y)
    if shoe: t=ss(.066,.100,V[:,2]); return {f'shin_{sd}':1-f,f'foot_{sd}':f*(1-t),f'toe_{sd}':f*t}
    return {f'thigh_{sd}':1-k,f'shin_{sd}':k*(1-f),f'foot_{sd}':f}
# ---- the dress -----------------------------------------------------
def surface(a,y,off):
    """places on her body at an angle (0 = in front, + = her left) and a height, so far outside it"""
    a,y=np.broadcast_arrays(np.asarray(a,'f8'),np.asarray(y,'f8')); c=torso(y)[...,3]; r=np.full(a.shape,.03); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); O=np.stack([0*a,y,c],-1); lo,hi=np.full(a.shape,.02),np.full(a.shape,.22)
    # only the trunk: the arms do not count for the cloth
    def f(P): X=P.copy(); x,z=np.abs(P[...,0]),P[...,2]; w,ff,b,cc=np.moveaxis(torso(P[...,1]),-1,0); q=((x/w)**2.2+(np.abs(z-cc)/np.where(z>cc,ff,b))**2.2)**(1/2.2); r=np.hypot(x,z-cc); return r*(1-1/np.maximum(q,.05))*.96
    for _ in range(26): m=(lo+hi)/2; g=f(O+d*m[...,None])<off; lo=np.where(g,m,lo); hi=np.where(g,hi,m)
    return O+d*((lo+hi)/2)[...,None]
NECK=[(0,1.122),(18,1.124),(34,1.131),(46,1.138),(60,1.124),(78,1.104),(100,1.100),(125,1.108),(146,1.124),(160,1.118),(180,1.112)]                          # the edge of the bodice: angle, height
neck_y=lambda a: PchipInterpolator(*zip(*NECK))(np.abs(np.degrees(a)))
WAIST=.962
def bodice(lo=False):
    m,r=(20,5) if lo else (44,12); a=np.linspace(-np.pi,np.pi,m+1); a=a[:]; t=np.linspace(0,1,r); y=WAIST-.012+(neck_y(a)[None]-WAIST+.012)*t[:,None]; P=surface(a[None],y,.0055+.003*np.exp(-((y-1.09)/.03)**2)*(np.cos(a)[None]>0)); V=[P]; U=[put('bodice',np.broadcast_to(.5+a/(2*np.pi),y.shape),(1.142-y)/(1.142-WAIST+.012))]
    if not lo: e=surface(a[None],y[-1:]-.002,-.004); V.append(e); U.append(U[0][-1:])
    P=np.concatenate(V); V=P.reshape(-1,3); F=outward(V,quads(len(P),m+1),A(0,1.04,0)); return dict(k='bodice',V=V,F=F,U=np.concatenate(U).reshape(-1,2),W=w_trunk(V))
def w_trunk(V):
    y=V[:,1]; x=np.abs(V[:,0]); ch=ss(1.03,1.08,y); sp=ss(.935,.985,y)*(1-ch); sho=.35*ss(.060,.10,x)*ss(1.12,1.18,y); s=V[:,0]>0; return {'chest':ch*(1-sho),'spine':sp,'hips':1-ch-sp,'shoulder_l':ch*sho*s,'shoulder_r':ch*sho*~s}
def straps(lo=False):
    """a wide strap over each shoulder, laid on the skin"""
    V,F=skin_mesh(); T=Tree(V,F); o=[]; wd=.026; n=5 if lo else 10
    q=A((.060,1.118,.120),(.068,1.150,.100),(.074,1.180,.066),(.078,1.215,.020),(.078,1.230,-.014),(.077,1.215,-.052),(.074,1.178,-.090),(.066,1.140,-.112),(.056,1.104,-.120)).reshape(-1,3)
    from own import line_at
    for g in (1,-1):
        L=line_at(q*A(g,1,1),np.linspace(0,1,n)); c=A(0,1.12,-.012)*A(1,1,1); X=[]
        for s in ((-1,1) if lo else (-1.10,-1,0,1,1.10)):
            P=L+A(1,0,0)*s*wd; m=np.c_[np.full(n,g*.050),np.full(n,1.120),np.full(n,-.012)]; d=unit(P-m); h,i=T.rays(f4(P+d*.10),f4(-d),.4); p=P+d*.10-d*h[:,None]; X.append(p+d*(.0052 if abs(s)<=1 else -.002))
        X=np.stack(X,1); k=X.shape[1]; Q=X.reshape(-1,3); f=outward(Q,quads(n,k),A(g*.05,1.12,-.012)); u=np.tile(np.linspace(0,1,n)[:,None],(1,k)); v=np.tile(np.linspace(0,1,k)[None],(n,1)); W=w_upper(Q); s=Q[:,0]>0
        o.append(dict(k='strap',V=Q,F=f,U=put('strap',u,v).reshape(-1,2),W=w_trunk(Q)))
    return o
#        height, half width, front, back, middle z
SKIRT=A((.310,.205,.166,.186,-.012),(.40,.190,.152,.172,-.010),(.50,.174,.138,.156,-.008),(.60,.161,.126,.143,-.006),(.70,.151,.116,.132,-.005),(.79,.142,.106,.122,-.004),(.86,.130,.097,.110,-.004),(.91,.112,.086,.094,-.003),(.945,.0965,.0785,.0815,-.002),(.965,.0925,.0775,.0785,-.002)).reshape(-1,5); _K=PchipInterpolator(SKIRT[:,0],SKIRT[:,1:])
HEM,TOP=.310,.965
def skirt_at(a,y,off=0.):
    w,f,b,c=np.moveaxis(_K(y),-1,0); s,k=np.sin(a),np.cos(a); q=2/2.15; x=np.sign(s)*np.abs(s)**q*w; z=np.sign(k)*np.abs(k)**q; z=np.where(z>0,z*f,z*b); fold=ss(.90,.36,y); wv=1+fold*(.046*np.cos(a*8+.6)+.018*np.cos(a*5-1.1))+off/np.maximum(np.hypot(x,z),.05); return np.stack([x*wv,np.broadcast_to(y,x.shape)-0*x,z*wv+c],-1)
def skirt(lo=False):
    m,r=(24,6) if lo else (64,15); a=np.linspace(-np.pi,np.pi,m+1); t=np.linspace(0,1,r); y=TOP+(HEM-TOP)*t; Y,X=np.meshgrid(y,a,indexing='ij'); P=skirt_at(X,Y); U=put('skirt',.5+X/(2*np.pi),.01+.97*np.broadcast_to(t[:,None],X.shape)); L=[P]; Us=[U]
    if not lo: L.append(skirt_at(X[-1:],Y[-1:]+.004,-.007)); Us.append(U[-1:]+(0,.004))
    Q=np.concatenate(L); V=Q.reshape(-1,3); F=outward(V,quads(len(Q),m+1),A(0,.65,0)); o=[dict(k='skirt',V=V,F=F,U=np.concatenate(Us).reshape(-1,2),W=w_skirt(V))]
    m2,r2=(12,3) if lo else (32,7); a=np.linspace(-np.pi,np.pi,m2+1); y=np.linspace(HEM+.006,.70,r2); Y,X=np.meshgrid(y,a,indexing='ij'); P=skirt_at(X,Y,-.011).reshape(-1,3); F=outward(P,quads(r2,m2+1),A(0,.65,0))[:,::-1]; o.append(dict(k='lining',V=P,F=F,U=put('lining',.5+X/(2*np.pi),(Y-HEM)/.5).reshape(-1,2),W=w_skirt(P))); return o
FY,LY=.915,.480                                                                                      # where the panels of the skirt hang from, and where their lower halves begin
def panels():
    o=[]
    for i in range(6): a=i*np.pi/3; w,f,b,c=_K(FY); s,k=np.sin(a),np.cos(a); o.append((f'x_k{i}','hips',(w*.93*s,FY,c+k*(f if k>0 else b)*.93)))
    for i in range(6): a=i*np.pi/3; w,f,b,c=_K(LY); s,k=np.sin(a),np.cos(a); o.append((f'x_m{i}',f'x_k{i}',(w*.96*s,LY,c+k*(f if k>0 else b)*.96)))
    return o
def w_skirt(V):
    a=np.arctan2(V[:,0],V[:,2])/(np.pi/3)%6; j=np.floor(a).astype(int); f=a-j; f=f*f*(3-2*f); y=V[:,1]; g=ss(.925,.865,y); l=ss(.545,.425,y); W={'hips':(1-g)*(1-.45*ss(.935,.965,y)),'spine':(1-g)*.45*ss(.935,.965,y)}
    for i in range(6): s=np.where(j==i,1-f,0)+np.where((j+1)%6==i,f,0); W[f'x_k{i}']=g*s*(1-l); W[f'x_m{i}']=g*s*l
    return W
# ------------------------------------------------------------------ legs and shoes
LEG=A((.80,.079,-.002,.066,.066),(.70,.080,.000,.062,.060),(.58,.082,.005,.050,.052),(.50,.0835,.009,.0430,.0450),(.458,.084,.011,.0405,.0420),(.42,.0845,.008,.0385,.0410),(.36,.085,.000,.0385,.0430),(.29,.086,-.007,.0350,.0390),(.21,.087,-.012,.0275,.0295),(.14,.088,-.016,.0215,.0235),(.100,.088,-.018,.0215,.0250),(.070,.088,-.016,.0225,.0275)).reshape(-1,5)
def legs(lo=False):
    m=7 if lo else 12; T=LEG[[2,4,6,8,11]] if lo else LEG[1:]; a=np.linspace(0,2*np.pi,m+1); o=[]
    for sd,g in (('l',1),('r',-1)):
        P=np.array([[(x+w*np.sin(q))*g for q in a] for y,x,z,w,d in T]),np.array([[y]*(m+1) for y,*_ in T]),np.array([[z+d*np.cos(q)*(1 if np.cos(q)>0 else 1.08) for q in a] for y,x,z,w,d in T]); V=np.stack(P,-1).reshape(-1,3); F=quads(len(T),m+1); c=V[F].mean(1)*A(0,1,0)+A(g*.085,0,-.004); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if (n*(V[F].mean(1)-c)).sum()>0 else F[:,::-1]
        u=np.tile(a/(2*np.pi),(len(T),1)); v=(.72-P[1])/.66; o.append(dict(k='leg',V=V,F=F,U=put('leg',u,v).reshape(-1,2),W=w_leg(V,sd)))
    return o
#       along (z), middle x, half width, top, bottom
FOOT=A((-.0660,.0880,.0060,.066,.040),(-.0600,.0880,.0170,.078,.031),(-.0420,.0880,.0238,.086,.0290),(-.0150,.0880,.0258,.088,.0285),(.0100,.0885,.0262,.080,.0240),(.0350,.0900,.0290,.066,.0130),(.0600,.0910,.0330,.054,.0050),(.0850,.0915,.0345,.045,.0035),(.1080,.0910,.0305,.037,.0040),(.1280,.0900,.0215,.029,.0055),(.1420,.0890,.0090,.021,.0090)).reshape(-1,5)
def shoes(lo=False):
    """a closed black shoe with a low, broad heel; her instep is free"""
    m=6 if lo else 12; T=FOOT[[0,2,4,6,8,10]] if lo else FOOT; o=[]; a=np.linspace(-np.pi,np.pi,m+1)
    for sd,g in (('l',1),('r',-1)):
        X=[];U=[]
        for z,x,w,t,b in T:
            s,k=np.sin(a),np.cos(a); h=(t-b)/2; c=(t+b)/2; px=np.sign(s)*np.abs(s)**.86*w; py=np.where(k>0,np.abs(k)**1.05*h,-np.abs(k)**.62*h); X.append(np.stack([(x+px)*g,c+py,np.full(m+1,z)],-1)); U.append(put('shoe',(z+.066)/.208*np.ones(m+1),.5+a/(2*np.pi)))
        X=np.stack(X); V=X.reshape(-1,3); F=outward(V,quads(len(T),m+1),A(g*.0895,.04,.03)); o.append(dict(k='shoe',V=V,F=F,U=np.stack(U).reshape(-1,2),W=w_leg(V,sd,True)))
        n=5 if lo else 8; q=np.linspace(0,2*np.pi,n,endpoint=False); R=[]                              # the heel
        for y,r,dz in ((.036,.0205,.000),(.018,.0160,.001),(.0,.0150,.002)): R.append(np.stack([g*(.088+r*np.sin(q)),np.full(n,y),-.044+dz+r*np.cos(q)],-1))
        R.append(np.broadcast_to(A(g*.088,.0,-.042),(n,3))); V=np.concatenate(R); F=outward(V,quads(4,n,True),A(g*.088,.02,-.043)); o.append(dict(k='heel',V=V,F=F,U=spot('sole',len(V)),W={f'foot_{sd}':np.ones(len(V))}))
    return o
def torus(c,ax,up,R,r,n,k,bone,flat=1.):
    ax,up=unit(A(*ax)),unit(A(*up)); s=np.cross(ax,up); t=np.linspace(0,2*np.pi,n,endpoint=False); q=np.linspace(0,2*np.pi,k,endpoint=False); C=np.cos(t)[:,None]*up+np.sin(t)[:,None]*s; V=(np.asarray(c)+C[:,None]*(R+r*np.cos(q))[None,:,None]+ax*(r*flat*np.sin(q))[None,:,None]).reshape(-1,3); i,j=np.meshgrid(np.arange(n),np.arange(k),indexing='ij'); g=lambda a,b: (a%n)*k+b%k; F=np.r_[np.c_[g(i,j).ravel(),g(i+1,j).ravel(),g(i+1,j+1).ravel()],np.c_[g(i,j).ravel(),g(i+1,j+1).ravel(),g(i,j+1).ravel()]]
    N=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); m=(np.asarray(c)+C*R)[np.repeat(np.tile(np.arange(n),1),k)] if False else None; e=V[F].mean(1)-np.asarray(c); h=(e@ax)[:,None]*ax; o=unit(e-h)*R; F=F if (N*(e-o)).sum()>0 else F[:,::-1]; return dict(k='gold',V=V,F=F,U=spot('gold',len(V)),W=bone if isinstance(bone,dict) else {bone:np.ones(len(V))})
# ------------------------------------------------------------------ the skin: simple, on the map
def skin_part(n,hands=1.):
    """what the dress covers is left out; hands keep more triangles"""
    V,F=skin_mesh(); t=arm_t(V); a=np.arctan2(V[:,0],V[:,2]); x=np.abs(V[:,0]); trunk=(t<.03)|(x<.10); hide=trunk&(V[:,1]<neck_y(a)-.022)&(x<.125)&(V[:,1]<1.115); F=F[~hide[F].all(1)]; j,g=np.unique(F,return_inverse=True); V,F=V[j],i4(g.reshape(-1,3)); t=arm_t(V)
    w=1+hands*5.*ss(.44,.47,t)+1.0*(np.abs(V[:,1]-1.18)<.04)*(np.abs(V[:,0])<.12); V,F=simplify(V,F,n,f4(w)); e=1e-4; N=unit(np.stack([(body(V+np.eye(3)[k]*e)-body(V-np.eye(3)[k]*e)) for k in range(3)],1)); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); c=V[F].mean(1); arm=arm_t(c)>.012; arm&=np.abs(c[:,0])>.128; front=fn[:,2]>=0
    lab=np.where(arm,2,0)+np.where(front,0,1); key=np.c_[F.ravel(),np.repeat(lab,3)]; k,i=np.unique(key,axis=0,return_inverse=True); G=i.reshape(-1,3); P=V[k[:,0]]; q=np.c_[np.abs(P[:,0]),P[:,1:]]-SH; al=q@D; ac=q@unit(np.cross(D,A(0,0,1))); U=np.zeros((len(k),2))
    for l,r in ((0,'front'),(1,'back')): m=k[:,1]==l; U[m]=put(r,.5+P[m,0]/.36,(1.305-P[m,1])/.265)
    for l,r in ((2,'armf'),(3,'armb')): m=k[:,1]==l; U[m]=put(r,(al[m]+.03)/.64,.5+ac[m]/.106)
    return dict(k='skin',V=P,F=i4(G),U=U,W=w_upper(P),N=N[k[:,0]])
def near():
    import asami_hair as HA, asami_head as AH
    o=[skin_part(3300),bodice(),*straps(),*skirt(),*legs(),*shoes()]
    up=unit(WR-EL); s=A(-1,1,1); o.append(torus((WR-D*.012)*s,D*s,(0,0,1),.0235,.0021,22,5,{'hand_r':np.full(110,.4),'forearm_r':np.full(110,.6)})); return o+AH.ears()+AH.hoops()
def far():
    import asami_head as AH
    return [skin_part(420,.3),bodice(True),*straps(True),*skirt(True),*legs(True),*shoes(True),*AH.ears(True)]
def join(L):
    V,F,U,N,K,b=[],[],[],[],[],0
    for i,p in enumerate(L): V.append(p['V']);F.append(p['F']+b);U.append(p['U']);N.append(p['N'] if p.get('N') is not None else weld_normals(p['V'],p['F']));K.append(np.full(len(p['F']),i));b+=len(p['V'])
    return tuple(np.concatenate(q) for q in (V,F,U,N,K))
def weld_normals(V,F):
    k=np.unique(np.round(np.asarray(V)*20000).astype(int),axis=0,return_inverse=True)[1].ravel(); n=np.zeros((k.max()+1,3)); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n,k[F[:,i]],c) for i in range(3)]; return unit(n)[k]
