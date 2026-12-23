"""parts with a shape of their own: ribbons, bell, gourd, cord, wok lid, the loose lock of hair. Every point knows its place on the part (s, t), so that it can be painted"""
import numpy as np
A=lambda *a: np.array(a,'f8')
def line_at(P,t):
    """a smooth line through points, at 0..1"""
    P=np.asarray(P,'f8'); n=len(P)-1; x=np.clip(np.asarray(t)*n,0,n-1e-6); i=x.astype(int); f=(x-i)[:,None]; g=lambda k: P[np.clip(k,0,n)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
def lattice(h,w,wrap=False,flip=False):
    m=w if wrap else w-1; i=(np.arange(h-1)[:,None]*w+np.arange(m)[None]).ravel(); j=(np.arange(h-1)[:,None]*w+((np.arange(m)+1)%w)[None]).ravel(); F=np.r_[np.c_[i,j,j+w],np.c_[i,j+w,i+w]]; return F[:,::-1] if flip else F
def chain(t,n):
    """how much of every link moves a point at 0..1 along the chain; the first bit belongs to the body"""
    x=np.asarray(t)*n-.12; W=np.zeros((len(x),n+1)); i=np.clip(np.floor(x+.5).astype(int),0,n); f=np.clip(x+.5-i,0,1); f=f*f*(3-2*f)
    for k in range(len(x)): W[k,i[k]]+=1-(f[k] if i[k]<n else 0); 
    for k in range(len(x)):
        if i[k]<n: W[k,i[k]+1]+=f[k]
    return W
def ribbon(line,width,side,rows,cols,thick=.0022,cut=None,bend=0.,bones=(),root='hips'):
    """a strip with two faces. cut(s): how much further the end runs at s, in shares of the length"""
    t=np.linspace(0,1,rows); s=np.linspace(0,1,cols); V=[];ST=[]
    for r in range(rows):
        for c in range(cols):
            tt=t[r]*(1+(cut(s[c]) if cut else 0)*t[r]**4); C=line_at(line,[min(tt,1.)])[0]; 
            if tt>1: d=line_at(line,[1.])[0]-line_at(line,[.97])[0]; C=C+d/np.linalg.norm(d)*(tt-1)*np.linalg.norm(np.diff(line,axis=0),axis=1).sum()
            w=np.interp(t[r],np.linspace(0,1,len(width)),width); S=line_at(side,[t[r]])[0]; S/=np.linalg.norm(S); D=line_at(line,[min(t[r]+.02,1)])[0]-line_at(line,[max(t[r]-.02,0)])[0]; D/=np.linalg.norm(D); N=np.cross(S,D); N/=np.linalg.norm(N)
            V.append(C+S*w*(s[c]-.5)+N*bend*np.sin(s[c]*2*np.pi)*t[r]); ST.append((s[c],t[r]))
    V=np.array(V);ST=np.array(ST); n=len(V); F=lattice(rows,cols); e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.stack([np.bincount(F.ravel(),np.repeat(e[:,k],3),n) for k in range(3)],1); N/=np.linalg.norm(N,axis=1,keepdims=True)
    V2=np.r_[V+N*thick/2,V-N*thick/2]; G=[F,F[:,::-1]+n]; b=np.r_[np.arange(cols),np.arange(1,rows)*cols+cols-1,(rows-1)*cols+np.arange(cols-2,-1,-1),np.arange(rows-2,0,-1)*cols]; b2=np.roll(b,-1); G.append(np.c_[b2,b,b+n]); G.append(np.c_[b2,b+n,b2+n])
    W=chain(ST[:,1],len(bones)); W=np.r_[W,W]; return dict(V=V2,F=np.concatenate(G),S=np.r_[ST,ST+A(2,0)],W={k:W[:,i] for i,k in enumerate((root,)+tuple(bones))})
def lathe(prof,o,up,seg,W,squash=1.,start=0.):
    """a turned shape: (radius, height) pairs from bottom to top; t runs along the outline"""
    prof=np.array(prof,'f8'); up=np.array(up,'f8'); up/=np.linalg.norm(up); a=np.cross(up,A(0,0,1)) if abs(up[2])<.9 else np.cross(up,A(0,1,0)); a/=np.linalg.norm(a); b=np.cross(a,up); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]; L/=L[-1]
    th=start+np.arange(seg+1)/seg*2*np.pi; V=[];S=[]
    for (r,h),l in zip(prof,L):
        for q in th: V.append(np.asarray(o)+up*h+(a*np.cos(q)+b*np.sin(q)*squash)*r); S.append(((q-start)/(2*np.pi),l))
    F=lattice(len(prof),seg+1); V=np.array(V); k=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)>1e-10; return dict(V=V,F=F[k][:,::-1],S=np.array(S),W=W(V) if callable(W) else W)
def tube(line,rad,seg,rows,W,flat=1.):
    t=np.linspace(0,1,rows); C=line_at(line,t); V=[];S=[]; u=A(0,0,1)
    for r in range(rows):
        d=line_at(line,[min(t[r]+.02,1)])[0]-line_at(line,[max(t[r]-.02,0)])[0]; d/=np.linalg.norm(d); a=np.cross(d,u); a/=np.linalg.norm(a); b=np.cross(a,d); w=np.interp(t[r],np.linspace(0,1,len(rad)),rad)
        for k in range(seg+1): q=k/seg*2*np.pi; V.append(C[r]+(a*np.cos(q)+b*np.sin(q)*flat)*w); S.append((k/seg,t[r]))
    return dict(V=np.array(V),F=lattice(rows,seg+1,flip=True),S=np.array(S),W=W(np.array(S)[:,1]) if callable(W) else W)
def join(*p):
    V=np.concatenate([q['V'] for q in p]); F=[];n=0
    for q in p: F.append(q['F']+n); n+=len(q['V'])
    ks=sorted({k for q in p for k in q['W']}); W={k:np.concatenate([np.broadcast_to(q['W'].get(k,0.),len(q['V'])) for q in p]) for k in ks}; return dict(V=V,F=np.concatenate(F),S=np.concatenate([q['S'] for q in p]),W=W)
def one(b): return {b:1.}
LID=dict(c=A(.016,1.128,-.055),R=.168,tilt=A(0,.05,-1.))
def lid(lo):
    """the lid of a wok: round, with a rolled rim, a ring in the middle and a wooden grip"""
    R=LID['R']; c=LID['c']; seg=10 if lo else 24; dome=lambda r: .098*(1-(r/R)**2)**.62*1.0
    pr=[(0,.012),(R*.6,.010),(R*.965,.002),(R*1.01,-.004),(R*1.03,.004),(R*1.0,.010),(R*.955,.012)]+[(R*q,.010+.088*np.sqrt(max(0,1-(q/.985)**2))**1.15) for q in ((.8,.5) if lo else (.86,.72,.56,.38))]+([(R*.2,.105),(0,.108)] if lo else [(R*.27,.093),(R*.265,.108),(R*.225,.113),(R*.185,.110),(R*.17,.100),(R*.06,.099),(R*.05,.108),(0,.111)])
    a=lathe(pr,c,LID['tilt'],seg,one('x_lid')); a['S'][:,1]=np.repeat(np.array(pr)[:,0]/R,seg+1); a['S'][:,1]=np.where(np.repeat(np.arange(len(pr)),seg+1)<3,2+a['S'][:,1],a['S'][:,1])     # t = distance from the middle; +2 inside
    d=A(.62,.785,0); d/=np.linalg.norm(d); p=c+d*R*.90+A(0,0,-.022); q=6 if lo else 8
    g=tube([p,p+d*.05,p+d*.155],[.0135,.0125,.014] if lo else [.017,.0125,.0125,.0115,.0118,.0135,.0145,.0140,.009],q,3 if lo else 9,one('x_lid'),.72); g['S'][:,0]+=4
    e=len(g['V']); g['V']=np.r_[g['V'],[p+d*.158]]; g['S']=np.r_[g['S'],[(4,1.)]]; k=np.arange(q); m=(3 if lo else 9)-1; g['F']=np.r_[g['F'],np.c_[m*(q+1)+k+1,m*(q+1)+k,np.full(q,e)]]; out=[a,g]
    if not lo:                                                                                                       # the loop to hang it by
        u=LID['tilt']/np.linalg.norm(LID['tilt']); o=c+u*.108; h=[o+A(0,.030,0),o+A(0,.030,0)+u*.018,o+u*.026,o+A(0,-.030,0)+u*.018,o+A(0,-.030,0)]; l=tube(h,[.0046]*3,4,7,one('x_lid')); l['S'][:,0]+=6; out.append(l)
    return join(*out)
def bell(lo):
    c=A(.129,.901,.0745); r=.0305; up=A(-.36,.90,-.24); seg=7 if lo else 14; 
    pr=[(0,-r),(.72*r,-.70*r),(r,0),(.7*r,.72*r),(0,r)] if lo else [(0,-r),(.42*r,-.91*r),(.78*r,-.63*r),(.97*r,-.22*r),(1.0*r,-.07*r),(1.10*r,-.045*r),(1.10*r,.09*r),(1.0*r,.12*r),(.86*r,.52*r),(.55*r,.84*r),(.24*r,.98*r),(.20*r,1.12*r),(.24*r,1.22*r),(0,1.26*r)]
    b=lathe(pr,c,up,seg,one('x_bell')); u=up/np.linalg.norm(up); t=c+u*r*1.15; k=tube([t,t+u*.012,A(.108,.956,.056),A(.104,.968,.052)],[.0045,.0075,.0055,.0065],4 if lo else 6,3 if lo else 6,lambda s: {'x_bell':1-np.clip(s*1.6-.6,0,1),'hips':np.clip(s*1.6-.6,0,1)}); k['S'][:,0]+=2; return join(b,k)
def gourd(lo):
    a=A(-.168,.836,.071); b=A(-.143,.905,.064); u=b-a; L=np.linalg.norm(u); u/=L; r1,r2=.0425,.0265; seg=8 if lo else 14
    pr=[(0,-r1),(.70*r1,-.72*r1),(r1,-.02),(.90*r1,.018),(.0195,.043),(.024,.058),(r2,L),(.018,L+.019),(.008,L+.034),(0,L+.040)] if lo else [(0,-r1),(.40*r1,-.93*r1),(.76*r1,-.66*r1),(.97*r1,-.25*r1),(.985*r1,.16*r1),(.80*r1,.58*r1),(.55*r1,.82*r1),(.0185,.0405),(.0235,.0425),(.0235,.0475),(.0180,.0495),(.0225,.058),(r2,L-.004),(r2*.93,L+.009),(.017,L+.021),(.0095,L+.027),(.0075,L+.033),(.0095,L+.035),(.0095,L+.046),(0,L+.048)]
    return lathe(pr,a,u,seg,one('x_gourd'))
def cord(lo):
    """the end of the rope with a tassel, beside the gourd"""
    line=[A(-.137,.862,.030),A(-.147,.80,.030),A(-.151,.735,.031),A(-.149,.672,.033)]; w=lambda s: dict(zip(('hips','x_cord1','x_cord2'),chain(s,2).T)); a=tube(line,[.0048,.0050,.0048],3 if lo else 5,3 if lo else 6,w); s=5 if lo else 8
    t=lathe([(0,.012),(.0085,.006),(.0085,-.003),(.0062,-.007),(.0085,-.015),(.0118,-.040),(0,-.038)] if not lo else [(0,.012),(.008,-.008),(.011,-.040),(0,-.038)],line[-1],A(.03,1,.02),s,one('x_cord2')); t['F']=t['F'][:,::-1]; t['S'][:,0]+=2; return join(a,t)
def ahoge(lo):
    line=[A(.004,1.496,.030),A(.012,1.528,.034),A(-.004,1.553,.040),A(-.030,1.557,.050),A(-.052,1.545,.062)]; s=tube(line,[.0085,.0075,.0062,.0042,.0006],3 if lo else 5,4 if lo else 8,lambda t: {'head':1-np.clip(t*2.2-.1,0,1),'x_ahoge':np.clip(t*2.2-.1,0,1)},.55); return s
def sashes(lo):
    r,c=(5,2) if lo else (9,3); cut=lambda s: .13*(1-s); o=[]
    for m,l,b in ((1,1.,('x_sl1','x_sl2','x_sl3')),(-1,.84,('x_sr1','x_sr2','x_sr3'))):
        line=[A(m*.024,.918,-.092),A(m*.031,.918-.075*l,-.113),A(m*.037,.918-.155*l,-.141),A(m*.042,.918-.225*l,-.166),A(m*.043,.918-.295*l,-.187)]; side=[A(1,.05*m,.18*m),A(1,.05*m,.05*m),A(1,0,-.22*m),A(1,0,-.10*m)]
        o.append(ribbon(line,[.026,.034,.042,.047,.047],side,r,c,cut=(lambda s,m=m: .16*((1-s) if m>0 else s)),bend=.004,bones=b))
    return join(*o)
def scarf(lo):
    r,c=(5,3) if lo else (10,5); line=[A(.128,1.012,-.088),A(.150,.945,-.116),A(.176,.880,-.142),A(.212,.822,-.166),A(.250,.772,-.182)]; side=[A(1,.35,.1),A(1,.42,.05),A(1,.55,-.1),A(1,.62,-.18)]
    return ribbon(line,[.040,.050,.068,.088,.104],side,r,c,thick=.003,cut=lambda s: .16*np.abs(s-.5)*2+.10*s-.05,bend=.011,bones=('x_sb1','x_sb2','x_sb3'),root='chest')
OWN=dict(lan=dict(sash=sashes,bell=bell,ahoge=ahoge),bo=dict(scarf=scarf,gourd=gourd,cord=cord,lid=lid))
if __name__=='__main__':
    from low import *
    o=[]
    for w in ('lan','bo'):
        q=np.load(w+'_low.npz')
        for lo in (0,1):
            p={k:f(lo) for k,f in OWN[w].items()}; print(w,lo,{k:len(x['F']) for k,x in p.items()}); V=q['body'+'_lo'*lo+'_V'];F=q['body'+'_lo'*lo+'_F']; HV=q['hair'+'_lo'*lo+'_V'];HF=q['hair'+'_lo'*lo+'_F']; Vs,Fs=[V,HV],[F,HF+len(V)]; n=len(V)+len(HV)
            for x in p.values(): Vs.append(x['V']);Fs.append(x['F']+n);n+=len(x['V'])
            X=np.concatenate(Vs);Y=np.concatenate(Fs)
            for yaw in (0,60,120,180,270): o.append(shot(f4(X),i4(Y),yaw=yaw,mid=(0,1.03,0),sz=1.1,W=520,clay=True,back=True))
    sheet('own.jpg',o,5)
