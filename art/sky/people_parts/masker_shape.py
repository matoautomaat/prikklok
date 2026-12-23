"""De Maskerkoning, step 1: his shape, made in code only. On the skeleton of rig.py, metres, +Z = where he looks, +X = his left.
A proud king out of a story of our own: a lacquered mask, armour of black jade plates with bronze edges, shoulder pieces with corners that
turn up like the eaves of a temple, a long plum cloak with a high collar, a topknot with a bronze pin.
    plates  rows laid over each other like roof tiles; every row is a real edge, the single plates in it are painted
    cloak   hangs from both shoulders, three columns of bones; the sides stay behind his arms
Every part knows its place on the sheet (0..1, v down) and its weights. near() and far() give lists of parts for masker_skin.py.
The small tools (weights of an arm, sheets of triangles, one hand) come from asami_shape.py."""
import asami_shape as AS
from asami_shape import A, unit, ss, quads, outward, D, SH, EL, WR, KNU, PALM, arm_t, w_upper, w_leg, join, weld_normals, PchipInterpolator, simplify, f4, i4, np, os, sys, HERE, rig, body, capsule, hand
RECT=dict(cloak=(.004,.004,.500,.600),robe=(.510,.004,.996,.300),apron=(.510,.310,.700,.600),plate=(.710,.310,.996,.390),chest=(.710,.400,.996,.590),lining=(.004,.612,.300,.700),collar=(.310,.612,.700,.690),sleeve=(.310,.700,.700,.800),roof=(.710,.600,.996,.720),
    handf=(.004,.712,.150,.830),handb=(.156,.712,.300,.830),boot=(.310,.810,.600,.930),shoe=(.610,.810,.800,.930),hair=(.004,.840,.300,.996),disc=(.856,.730,.996,.870),sash=(.310,.940,.560,.990),knot=(.570,.940,.700,.990),bronze=(.810,.810,.846,.846),dark=(.810,.860,.846,.896),neck=(.710,.940,.850,.990),ear=(.710,.730,.790,.800),face=(.004,.612,.300,.830))
def put(r,u,v): x0,y0,x1,y1=RECT[r]; u,v=np.broadcast_arrays(u,v); return np.stack([x0+(x1-x0)*np.clip(u,0,1),y0+(y1-y0)*np.clip(v,0,1)],-1)
def spot(r,n): return np.broadcast_to(put(r,.5,.5),(n,2)).copy()
def part(k,V,F,U,W,**o): return dict(k=k,V=np.asarray(V,'f8'),F=F,U=U,W=W,**o)
def bone(b): return lambda V: {b:np.ones(len(V))}
def grid(k,P,U,W,c,flip=False,**o):
    """a sheet of points (rows, columns, 3) that looks away from c"""
    V=P.reshape(-1,3); F=outward(V,quads(*P.shape[:2]),c); return part(k,V,F[:,::-1] if flip else F,np.asarray(U).reshape(-1,2),W(V),**o)
# ------------------------------------------------------------------ the trunk
#        height, half width, front, back, middle z
TRUNK=A((.80,.122,.098,.104,-.004),(.88,.119,.096,.102,-.004),(.95,.108,.090,.092,-.003),(1.00,.112,.095,.094,-.003),(1.06,.122,.105,.098,-.004),(1.115,.129,.106,.098,-.007),(1.155,.122,.092,.092,-.010),(1.185,.098,.073,.078,-.012),(1.210,.070,.060,.066,-.012),(1.235,.058,.055,.060,-.010)).reshape(-1,5); _T=PchipInterpolator(TRUNK[:,0],TRUNK[:,1:])
def ring(T,a,y,off=0.,e=2.25):
    w,f,b,c=np.moveaxis(T(y),-1,0); s,k=np.sin(a),np.cos(a); q=2/e; x=np.sign(s)*np.abs(s)**q*(w+off); z=np.sign(k)*np.abs(k)**q; z=z*np.where(z>0,f+off,b+off); return np.stack([x,np.broadcast_to(y,x.shape)+0*x,z+c],-1)
def w_trunk(V):
    y=V[:,1]; ch=ss(1.03,1.08,y); sp=ss(.935,.985,y)*(1-ch); return {'chest':ch,'spine':sp,'hips':1-ch-sp}
def rows(T,ys,off,flare,m,W,a0=-np.pi,a1=np.pi,n=12,lo=False,k='plate',lip=.006):
    """rows of plates laid over each other: a row hangs over the top of the next one. n plates in a full round"""
    a=np.linspace(a0,a1,m+1); o=[]
    for i,(t,b) in enumerate(zip(ys[:-1],ys[1:])):
        b=b-.006; L=[(t,off,0.),(.5*(t+b),off+flare*.75,.5),(b,off+flare,.97)]+([] if lo else [(b-.0004,off+flare-lip,1.)]); L=L if not lo else [L[0],L[2]]; P=np.stack([ring(T,a,np.full(a.shape,y),f) for y,f,_ in L]); u=(a/(2*np.pi)*n+.5*(i%2))/12.; u=u-np.floor(u.min()*12)/12; U=np.stack([put('plate',u/2.2,np.full(a.shape,v)) for *_,v in L]); o.append(grid(k,P,U,W,A(0,.5*(t+b),0)))
    return o
def cuirass(lo=False):
    m=14 if lo else 34; a=np.linspace(-np.pi,np.pi,m+1); y=np.linspace(.965,1.222,4 if lo else 9); P=np.stack([ring(_T,a,np.full(a.shape,q),.004) for q in y]); U=put('chest',.5+a[None]/(2*np.pi),(1.222-y[:,None])/.257*np.ones_like(a)); o=[grid('chest',P,U,w_trunk,A(0,1.1,0))]
    return o+([] if lo else rows(_T,[1.052,1.010,.968],.007,.0065,28,w_trunk,n=13))
def mirror():
    """the round disc before his chest, jade with a bronze rim"""
    c=A(0,1.112,.0985); n=unit(A(0,.10,1)); up=unit(np.cross(n,A(1,0,0))); r=A(0,.024,.030,.036,.040,.040); h=A(.012,.0105,.0085,.0125,.0100,-.006); q=np.linspace(0,2*np.pi,21); P=np.stack([c+n*z+(np.sin(q)[:,None]*A(1,0,0)+np.cos(q)[:,None]*up)*s for s,z in zip(r,h)]); U=np.stack([put('disc',.5+.5*np.sin(q)*s/.040,.5-.5*np.cos(q)*s/.040) for s in r]); return [grid('disc',P,U,bone('chest'),c-n*.05)]
def sash(lo=False):
    m=14 if lo else 30; a=np.linspace(-np.pi,np.pi,m+1); L=[(.978,.006,0),(.970,.0165,.15),(.952,.0185,.5),(.934,.0170,.85),(.926,.007,1)]; L=L if not lo else L[1:4:2]; P=np.stack([ring(_T,a,np.full(a.shape,y),f) for y,f,_ in L]); U=np.stack([put('sash',.5+a/(2*np.pi),np.full(a.shape,v)) for *_,v in L]); o=[grid('sash',P,U,w_trunk,A(0,.95,0))]
    if not lo:
        c=A(0,.953,.1105); q=np.linspace(0,2*np.pi,13); P=np.stack([c+np.stack([np.sin(q)*s*1.25,np.cos(q)*s,0*q+z],-1) for s,z in ((0,.0095),(.012,.0085),(.0165,.0070),(.0205,.0060),(.0205,-.006))]); o.append(grid('buckle',P,np.stack([put('disc',.5+.5*np.sin(q)*s,.5-.5*np.cos(q)*s) for s in (0,.5,.75,1,1)]),w_trunk,c-A(0,0,.05)))
    return o
# ------------------------------------------------------------------ the robe and the plates over it
ROBE=A((.250,.196,.172,.186,-.010),(.34,.188,.162,.176,-.009),(.45,.176,.149,.163,-.008),(.56,.165,.138,.152,-.006),(.68,.154,.126,.140,-.005),(.79,.143,.115,.128,-.004),(.86,.133,.106,.117,-.004),(.91,.121,.097,.105,-.003),(.955,.110,.091,.094,-.002)).reshape(-1,5); _K=PchipInterpolator(ROBE[:,0],ROBE[:,1:]); HEM,TOP=.250,.955; FY,LY=.915,.470
def robe_at(a,y,off=0.):
    P=ring(_K,a,y,off,2.15); f=ss(.80,.30,y); w=1+f*(.040*np.cos(a*7+.5)+.016*np.cos(a*4-1.)); c=_K(y)[...,3]; P[...,0]*=w; P[...,2]=(P[...,2]-c)*w+c; return P
def w_robe(V):
    a=np.arctan2(V[:,0],V[:,2])/(np.pi/3)%6; j=np.floor(a).astype(int); f=a-j; f=f*f*(3-2*f); y=V[:,1]; g=ss(.925,.865,y); l=ss(.535,.415,y); W={'hips':(1-g)*(1-.45*ss(.935,.965,y)),'spine':(1-g)*.45*ss(.935,.965,y)}
    for i in range(6): s=np.where(j==i,1-f,0)+np.where((j+1)%6==i,f,0); W[f'x_k{i}']=g*s*(1-l); W[f'x_m{i}']=g*s*l
    return W
def panels():
    o=[]
    for y,n,p,k in ((FY,'x_k','hips',.93),(LY,'x_m','x_k',.96)):
        for i in range(6): a=i*np.pi/3; w,f,b,c=_K(y); s,q=np.sin(a),np.cos(a); o.append((f'{n}{i}',p if p=='hips' else f'{p}{i}',(w*k*s,y,c+q*(f if q>0 else b)*k)))
    return o
def robe(lo=False):
    m,r=(18,6) if lo else (48,12); a=np.linspace(-np.pi,np.pi,m+1); t=np.linspace(0,1,r); y=TOP+(HEM-TOP)*t; Y,X=np.meshgrid(y,a,indexing='ij'); o=[grid('robe',robe_at(X,Y),put('robe',.5+X/(2*np.pi),np.broadcast_to(t[:,None],X.shape)*.985),w_robe,A(0,.6,0))]
    m2,r2=(10,3) if lo else (24,6); a=np.linspace(-np.pi,np.pi,m2+1); y=np.linspace(HEM+.002,.66,r2); Y,X=np.meshgrid(y,a,indexing='ij'); o.append(grid('inside',robe_at(X,Y,-.010),spot('dark',X.size),w_robe,A(0,.6,0),True)); return o
def tassets(lo=False):
    """four rows of plates round his hips, open in front, where a strip of cloth hangs"""
    g=.36; T=_K; ys=[.928,.852,.774,.694] if not lo else [.928,.812,.694]; o=rows(T,ys,.007,.0085,12 if lo else 34,w_robe,g,2*np.pi-g,n=14,lo=lo)
    a=np.linspace(-.46,.46,3 if lo else 7); y=np.linspace(.935,.500,4 if lo else 9); Y,X=np.meshgrid(y,a,indexing='ij'); k=1-.10*ss(.94,.50,Y); P=robe_at(X*k,Y,.0175+.004*np.cos(X*9)*ss(.9,.6,Y)); P[...,1]-=.030*(1-np.abs(X/.46))*ss(.60,.50,Y); U=put('apron',.5+X/.92,(.935-Y)/.435*.985); o.append(grid('apron',P,U,w_robe,A(0,.7,0))); 
    if not lo: o.append(grid('apron',P-A(0,0,.004),spot('dark',X.size),w_robe,A(0,.7,0),True))
    return o
# ------------------------------------------------------------------ arms
SIDE=unit(np.cross(D,A(0,0,1))); FR=A(0,0,1.)                                                        # across the arm: outwards-up is -PALM
OUT=-PALM/np.linalg.norm(PALM)*np.sign((-PALM)[1])                                                   # from the arm up and outwards
def tube(k,T,g,m,W,R,a0=0,a1=2*np.pi,u0=0.,u1=1.):
    """rings round the left arm: (along, radius out/in, radius front/back, v); g = -1 the right one"""
    a=np.linspace(a0,a1,m+1); P=np.stack([SH+D*t+(np.cos(a)[:,None]*OUT*r+np.sin(a)[:,None]*FR*q) for t,r,q,v in T]); U=np.stack([put(R,u0+(u1-u0)*np.linspace(0,1,m+1),np.full(m+1,v)) for *_,v in T]) if R not in ('dark','bronze') else spot(R,P[...,0].size); P=P*A(g,1,1); mid=np.repeat(np.stack([SH+D*t for t,*_ in T])[:,None],m+1,1)*A(g,1,1); V=P.reshape(-1,3); F=quads(*P.shape[:2]); c=mid.reshape(-1,3)[F].mean(1); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if (n*(V[F].mean(1)-c)).sum()>0 else F[:,::-1]; return part(k,V,F,np.asarray(U).reshape(-1,2),W(V))
def w_arm(sd):
    """cloth and plates round one arm, without fingers"""
    g=1 if sd=='l' else -1
    def f(V): t=(V*A(g,1,1)-SH)@D; s=ss(-.045,.020,t); el=ss(.196,.248,t); wr=ss(.408,.436,t); return {'shoulder_'+sd:(1-s)*.8,'chest':(1-s)*.2,'upperarm_'+sd:s*(1-el),'forearm_'+sd:s*el*(1-wr),'hand_'+sd:s*el*wr}
    return f
def sleeves(lo=False):
    m=6 if lo else 12; o=[]
    for sd,g in (('l',1),('r',-1)):
        T=[(-.060,.040,.052,0),(-.020,.049,.055,.08),(.05,.049,.051,.25),(.12,.0455,.0465,.42),(.195,.0435,.0445,.60),(.222,.0430,.0455,.68),(.250,.0425,.0440,.76),(.285,.0385,.0395,.86)]; o.append(tube('sleeve',T if not lo else T[1::3]+[T[-1]],g,m,w_arm(sd),'sleeve'))
        B=[]; ts=[.268,.322,.374,.424]; 
        for i,(a,b) in enumerate(zip(ts[:-1],ts[1:])): r=.0385-.0048*i; b=b+.004; q=[(a,r,r*1.02,0.),(b,r+.0035-.004*(i>0)*0,r*1.02+.0035,.97),(b+.0004,r-.004,r-.003,1.)]; B.append(q)
        if lo: o.append(tube('bracer',[(.268,.040,.041,0.),(.428,.034,.035,1.)],g,m,w_arm(sd),'plate',u1=.27))
        else: o+= [tube('bracer',q,g,m,w_arm(sd),'plate',u0=.04*i,u1=.27+.04*i) for i,q in enumerate(B)]+[tube('cuff',[(.418,.026,.027,0),(.424,.0315,.0325,.5),(.432,.0315,.0325,.5),(.437,.0235,.0245,1)],g,m,w_arm(sd),'bronze')]
    return o
def roofs(lo=False):
    """shoulder pieces: three rows like a small temple roof, the front and back corners turn up"""
    o=[]; R=[(-.052,.060,.0655,.075),(.016,.112,.0635,.074),(.070,.158,.0600,.068)]; m=6 if lo else 14
    for sd,g in (('l',1),('r',-1)):
        for i,(t0,t1,r0,r1) in enumerate(R):
            a=np.linspace(-1.80,1.80,m+1); L=[(t0,r0-.004,0.),(.5*(t0+t1),(r0+r1)/2-.001,.5),(t1,r1,.95),(t1+.0006,r1-.0075,1.)]; L=[L[0],L[2]] if lo else L; P=[]
            for t,r,v in L:
                cor=ss(1.10,1.80,np.abs(a))*ss(0,1,v); up=cor*.012; tt=t+0*a+.007*np.cos(a*7)*0-up*.9; rr=r+up*.35+.004*(v>.4); P.append(SH+A(-.012,.006,0)+D*tt[:,None]+np.cos(a)[:,None]*OUT*rr[:,None]*.98+np.sin(a)[:,None]*FR*rr[:,None]*1.06)
            P=np.stack(P)*A(g,1,1); U=np.stack([put('roof',.5+a/3.9,np.full(a.shape,v)) for *_,v in L]); k=[.62,.38,.14][i]; W=lambda V,k=k: {'shoulder_'+sd:np.full(len(V),k),'upperarm_'+sd:np.full(len(V),1-k)}; o.append(grid('roof',P,U,W,(SH+D*.05)*A(g,1,1)))
            if not lo: k3=[0,3,6,9,12,14] if m==14 else range(m+1); Q=np.stack([P[0],P[2]])[:,list(k3)]; c=(SH+D*.05)*A(g,1,1); Q=Q-unit(Q-c)*.004; o.append(grid('roof',Q,spot('dark',Q[...,0].size),W,c,True))
        if not lo:                                                                                    # a bronze knob on top
            q=np.linspace(0,2*np.pi,9); c=SH+A(-.012,.006,0)+D*.004+OUT*.066; P=np.stack([c+OUT*h+(np.cos(q)[:,None]*D+np.sin(q)[:,None]*FR)*r for r,h in ((.014,-.004),(.0135,.004),(.008,.0085),(.0,.0100))])*A(g,1,1); o.append(grid('knob',P,spot('bronze',P[...,0].size),bone('shoulder_'+sd),(c-OUT*.03)*A(g,1,1)))
    return o
def hands(n=1500):
    """his bare hands: the shape of the shared hand, a little larger"""
    V,F=AS.skin_mesh(); t=arm_t(V); F=F[(t[F]>.392).all(1)]; j,g=np.unique(F,return_inverse=True); V,F=V[j].astype('f8'),i4(g.reshape(-1,3)); t=arm_t(V); W0=w_upper(V); s=np.where(V[:,0]>0,1.,-1.)[:,None]; c=WR*np.concatenate([s,1+0*s,1+0*s],1); V=c+(V-c)*1.10
    V,F=simplify(V,F,n,f4(1+0*t)) if n else (V,F); q=(np.asarray(V)*np.concatenate([np.where(V[:,:1]>0,1.,-1.),np.ones((len(V),2))],1)-WR); back=c0=V-0; u=.5+(q@A(0,0,1.))/.13; v=((q@D)+.04)/.24; X=V.astype('f8'); s=np.where(X[:,:1]>0,1.,-1.); cc=WR*np.concatenate([s,1+0*s,1+0*s],1); W=w_upper(cc+(X-cc)/1.10); face=((q@PALM)>0); fn=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); pal=(fn*(PALM*np.where(X[F].mean(1)[:,:1]>0,A(1,1,1)[None],A(-1,1,1)[None]))).sum(1)>0; key=np.c_[F.ravel(),np.repeat(pal,3)]; k,i=np.unique(key,axis=0,return_inverse=True); U=np.where(k[:,1:]>0,put('handf',u,v)[k[:,0]],put('handb',u,v)[k[:,0]]); N=weld_normals(X,F); W['fingers_r']=W['fingers_r']+W.pop('x_two'); return [part('hand',X[k[:,0]],i4(i.reshape(-1,3)),U,{b:w[k[:,0]] for b,w in W.items()},N=N[k[:,0]])]
def hands_far(): return [tube('hand',[(.425,.022,.023,0),(.470,.018,.034,.4),(.530,.014,.034,.7),(.590,.007,.020,1)],g,5,lambda V,sd=sd: {'hand_'+sd:np.ones(len(V))},'neck') for sd,g in (('l',1),('r',-1))]
# ------------------------------------------------------------------ boots
LEG=A((.70,.082,.000,.070,.068),(.58,.083,.004,.061,.063),(.470,.084,.010,.0540,.0560),(.440,.084,.009,.0560,.0580),(.40,.0845,.006,.0530,.0560),(.33,.0855,-.002,.0520,.0570),(.25,.0865,-.008,.0460,.0510),(.17,.0875,-.012,.0390,.0430),(.115,.088,-.014,.0375,.0420),(.075,.088,-.012,.0380,.0430)).reshape(-1,5)
FOOT=A((-.0720,.0880,.0100,.060,.004),(-.0640,.0880,.0260,.082,.0),(-.0420,.0880,.0350,.096,.0),(-.0100,.0880,.0380,.098,.0),(.0200,.0890,.0390,.088,.0),(.0500,.0905,.0425,.072,.0),(.0800,.0915,.0445,.060,.001),(.1080,.0915,.0420,.053,.003),(.1320,.0910,.0330,.049,.008),(.1500,.0900,.0190,.048,.017),(.1580,.0895,.0080,.046,.026)).reshape(-1,5)
def boots(lo=False):
    m=7 if lo else 14; T=LEG[[2,4,6,8,9]] if lo else LEG; S=FOOT[[0,2,4,6,8,10]] if lo else FOOT; a=np.linspace(-np.pi,np.pi,m+1); o=[]
    for sd,g in (('l',1),('r',-1)):
        P=np.stack([np.stack([(x+w*np.sin(a))*g,np.full(m+1,y),z+d*np.cos(a)],-1) for y,x,z,w,d in T]); U=np.stack([put('boot',.5+a/(2*np.pi),np.full(m+1,(.70-y)/.625)) for y,*_ in T]); o.append(grid('boot',P,U,lambda V,sd=sd: w_leg(V,sd),A(g*.085,.35,0)))
        X=[];U=[]
        for z,x,w,t,b in S: s,k=np.sin(a),np.cos(a); h=(t-b)/2; c=(t+b)/2; X.append(np.stack([(x+np.sign(s)*np.abs(s)**.80*w)*g,c+np.where(k>0,np.abs(k)**1.0*h,-np.abs(k)**.50*h),np.full(m+1,z)],-1)); U.append(put('shoe',(z+.072)/.230*np.ones(m+1),.5+a/(2*np.pi)))
        X=[X[0]*0+X[0].mean(0)]+X+[X[-1]*0+X[-1].mean(0)]; U=[U[0]]+U+[U[-1]]
        o.append(grid('shoe',np.stack(X),np.stack(U),lambda V,sd=sd: w_leg(V,sd,True),A(g*.0895,.045,.03)))
    return o
# ------------------------------------------------------------------ the cloak and its collar
CY=[1.205,1.180,1.130,1.060,.960,.840,.700,.560,.420,.290,.175]                                      # heights of its rows
#        height, half width, how far the edges come forward (z), z of the middle behind
CLO=A((1.205,.090,.012,-.092),(1.180,.158,.000,-.110),(1.130,.216,-.030,-.142),(1.060,.232,-.052,-.156),(.96,.236,-.062,-.164),(.84,.240,-.066,-.172),(.70,.248,-.068,-.184),(.56,.258,-.068,-.198),(.42,.270,-.066,-.212),(.29,.282,-.062,-.226),(.175,.292,-.058,-.238)).reshape(-1,4); _C=PchipInterpolator(CLO[::-1,0],CLO[::-1,1:])
CB=[('x_c{}1',1.105),('x_c{}2',.800),('x_c{}3',.480)]; COL=dict(l=.80,m=0.,r=-.80)
def cloak_at(u,y,off=0.):
    """u -1 (his right) .. 1 (his left)"""
    w,e,m=np.moveaxis(_C(y),-1,0); b=np.sqrt(np.maximum(0,1-np.abs(u)**2.3)); f=ss(1.12,.40,y); wave=f*(.016*np.cos(u*15.5+.4)+.007*np.cos(u*8.-1.)); x=np.sin(u*np.pi/2*.92)/np.sin(np.pi/2*.92)*w; z=e+(m-e)*b; P=np.stack([x,np.broadcast_to(y,x.shape)+0*x,z],-1); n=unit(np.stack([x*.9,0*x,z-.10],-1)); return P+n*(wave+off)[...,None]
def w_cloak(V):
    x,y=V[:,0],V[:,1]; w=_C(np.clip(y,.17,1.205))[:,0]; u=np.clip(x/w,-1,1); s=ss(.0,.80,np.abs(u)); g=ss(1.150,1.040,y); a=ss(.875,.720,y); b=ss(.560,.400,y); W={'chest':(1-g)*(1-.45*ss(.35,.9,np.abs(u))),'shoulder_l':(1-g)*.45*ss(.35,.9,u),'shoulder_r':(1-g)*.45*ss(.35,.9,-u)}
    for n,k in (('l',np.where(u>0,s,0)),('r',np.where(u<0,s,0)),('m',1-s)): W[f'x_c{n}1']=g*(1-a)*k; W[f'x_c{n}2']=g*a*(1-b)*k; W[f'x_c{n}3']=g*a*b*k
    return W
def cloak(lo=False):
    m=9 if lo else 30; ys=np.array(CY)[[0,2,4,6,8,10]] if lo else np.interp(np.linspace(0,10,17),np.arange(11),CY); u=np.linspace(-1,1,m+1); Y,X=np.meshgrid(ys,u,indexing='ij'); hem=lambda P: P; P=cloak_at(X,Y); v=(1.205-Y)/(1.205-.175); o=[grid('cloak',P,put('cloak',.5+.5*X,v),w_cloak,A(0,.7,.25))]; Q=cloak_at(X,Y,-.009); o.append(grid('inside',Q,put('lining',.5+.5*X,v),w_cloak,A(0,.7,.25),True))
    if not lo:                                                                                        # the edge closes: down one side, along the hem, up the other
        for a,b in ((P[:,0],Q[:,0]),(P[-1],Q[-1]),(P[:,-1],Q[:,-1])): G=np.stack([a,b]); o.append(grid('rim',G,spot('bronze',G[...,0].size),w_cloak,A(0,.70,-.12)))
    return o
def cloak_bones():
    o=[]
    for n,u in COL.items():
        p='chest'
        for b,y in CB: q=cloak_at(A(u),A(y))[0]; o.append((b.format(n),p,tuple(q))); p=b.format(n)
    return o
def collar(lo=False):
    """high and open before his throat; it stands off his neck and flares a little"""
    m=10 if lo else 26; a=np.linspace(-2.42,2.42,m+1); T=[(1.188,.088,0.),(1.225,.094,.25),(1.270,.108,.55),(1.318,.127,1.)] if not lo else [(1.188,.088,0.),(1.318,.127,1.)]; P=[]
    for y,r,v in T: d=np.abs(a)/2.42; yy=y+v*(.022*(1-d**2)-.034*d**4)-.012*(1-v)*0; P.append(np.stack([np.sin(a)*r*1.04,yy,-np.cos(a)*r*1.0-.018+.004*v],-1))
    P=np.stack(P); U=np.stack([put('collar',.5+a/4.84,np.full(a.shape,.5*(1-v))) for *_,v in T]); W=bone('chest'); c=A(0,1.25,-.018); o=[grid('collar',P,U,W,c)]; n=(P-c)*A(1,0,1); Q=P-unit(n)*.0065; o.append(grid('collar',Q,np.stack([put('collar',.5+a/4.84,np.full(a.shape,.5+.5*(1-v))) for *_,v in T]),W,c,True))
    if not lo:
        E=np.stack([P[-1],P[-1]*.5+Q[-1]*.5+A(0,.004,0),Q[-1]]); o.append(grid('rim',E,spot('bronze',E[...,0].size),W,A(0,1.2,0)))
        for i in (0,-1): E=np.stack([P[:,i],Q[:,i]]); o.append(grid('rim',E,spot('bronze',E[...,0].size),W,A(0,1.25,-.12)))
        for g in (1,-1):                                                                              # two clasps hold the cloak
            c2=A(g*.083,1.176,.066); q=np.linspace(0,2*np.pi,11); n=unit(A(g*.35,.45,1)); s=unit(np.cross(n,A(0,1,0))); t=np.cross(s,n); B=np.stack([c2+n*h+(np.cos(q)[:,None]*s+np.sin(q)[:,None]*t)*r for r,h in ((.0175,-.010),(.0175,.004),(.0125,.0075),(0,.0085))]); o.append(grid('clasp',B,np.stack([put('disc',.5+.5*np.cos(q)*r,.5+.5*np.sin(q)*r) for r in (1,.92,.6,0)]),W,c2-n*.05))
        c0,c1=A(-.083,1.176,.074),A(.083,1.176,.074); t=np.linspace(0,1,11); L=c0+(c1-c0)*t[:,None]+A(0,-1,0)*(.030*np.sin(np.pi*t))[:,None]+A(0,0,1)*(.026*np.sin(np.pi*t))[:,None]; q=np.linspace(0,2*np.pi,5); B=np.stack([L+(np.cos(k)*A(0,1,0)+np.sin(k)*A(0,0,1))*.0042 for k in q]); V=B.reshape(-1,3); F=quads(*B.shape[:2]); f=V[F].mean(1); cen=np.repeat(L[None],5,0).reshape(-1,3)[F].mean(1); nn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if (nn*(f-cen)).sum()>0 else F[:,::-1]; o.append(part('cord',V,F,spot('bronze',len(V)),W(V)))
    return o
def near():
    import masker_head as MH
    return cuirass()+mirror()+sash()+robe()+tassets()+sleeves()+roofs()+hands()+boots()+cloak()+collar()+MH.neck()+MH.ears()
def far():
    import masker_head as MH
    return cuirass(True)+sash(True)+robe(True)+tassets(True)+sleeves(True)+roofs(True)+hands_far()+boots(True)+cloak(True)+collar(True)+MH.neck(True)
