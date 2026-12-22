"""bones, weights and normals; writes people.pack"""
from atlas import *; import rig, own; from hem import coat
from pack3d import pack
RB=[(n,p,np.array(h,'f8')) for n,p,h,t in rig.BONES]; PLACE={n:h for n,_,h in RB}
sm=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def at_line(line,t): return own.line_at(np.array(line,'f8'),[t])[0]
def hems(r,y,z0,rz): return [(f'x_k{i}','hips',(r*np.sin(a),y,z0+rz*np.cos(a))) for i,a in enumerate(np.arange(6)*np.pi/3)]
def loose(who):
    """the bones that hang: (name, parent, place)"""
    if who=='lan':
        o=[('x_hl','head',(.108,1.375,.000)),('x_hr','head',(-.108,1.375,.000)),('x_hbl','head',(.066,1.350,-.095)),('x_hbr','head',(-.066,1.350,-.095)),('x_ahoge','head',(.006,1.500,.031)),
           ('x_b1','head',(.092,1.250,-.004)),('x_b2','x_b1',(.113,1.195,.047)),('x_b3','x_b2',(.117,1.138,.083)),('x_b4','x_b3',(.110,1.090,.074))]
        for m,s,l in ((1,'l',1.),(-1,'r',.84)):
            line=[(m*.024,.918,-.092),(m*.031,.918-.075*l,-.113),(m*.037,.918-.155*l,-.141),(m*.042,.918-.225*l,-.166),(m*.043,.918-.295*l,-.187)]
            for i in range(3): o.append((f'x_s{s}{i+1}',f'x_s{s}{i}' if i else 'hips',tuple(at_line(line,(i+.12)/3))))
        return o+[('x_bell','hips',(.107,.957,.056))]+hems(.095,.880,.006,.085)
    o=[('x_hl','head',(.092,1.350,-.010)),('x_hr','head',(-.092,1.350,-.010)),('x_hb','head',(0,1.340,-.095)),('x_bun','head',(0,1.528,-.040))]; line=[(.128,1.012,-.088),(.150,.945,-.116),(.176,.880,-.142),(.212,.822,-.166),(.250,.772,-.182)]
    for i in range(3): o.append((f'x_sb{i+1}',f'x_sb{i}' if i else 'chest',tuple(at_line(line,(i+.12)/3))))
    c=[(-.137,.862,.030),(-.147,.80,.030),(-.151,.735,.031),(-.149,.672,.033)]
    for i in range(2): o.append((f'x_cord{i+1}',f'x_cord{i}' if i else 'hips',tuple(at_line(c,(i+.12)/2))))
    return o+[('x_gourd','hips',(-.140,.948,.060)),('x_lid','chest',(.016,1.215,-.058))]+hems(.100,.868,.004,.088)
def bones(who): return RB+[(n,p,np.array(q,'f8')) for n,p,q in loose(who)]
def put(W,ix,m,add):
    """part of the weight of these points goes to loose bones. add: {bone: 0..1}"""
    k=sum(add.values()); W[m]*=(1-np.clip(k,0,1))[:,None]
    for b,w in add.items(): W[m,ix[b]]+=w
def cloth(who,P):
    """0..1 on the fine body: how much a point belongs to the hanging part of the coat"""
    p=P['body']; V,F,L=p['V'],p['F'],p['L']; nm=[str(n) for n in np.load(who+'_rig.npz')['names']]; arm=p['W'][:,[i for i,n in enumerate(NAMES) if n.split('_')[0] in ('shoulder','upperarm','forearm','hand','fingers','thumb')]].sum(1)
    top=.900 if who=='lan' else .885; on=np.isin(L,[nm.index(n) for n in (('cream','green','white','boot','gold') if who=='lan' else ('blue','cream','gold','rope','boot','sash','wood'))])&(V[:,1]>.655)&(V[:,1]<top)&(arm<.05)
    if who=='bo': # the colours are wrong round the gourd and under the edge: look at the shape there
        c=coat(P,V); mid=(np.abs(V[:,0])<.100)&(V[:,2]>.03); on=np.where(mid,on&c,c)&(V[:,1]>.655)&(V[:,1]<top)&(arm<.05)
    f=F[on[F].all(1)&(V[F][:,:,1].max(1)<top)]; i,u,v,d=Tree(V,f).near(V); q=on|((d<.0085)&(V[:,1]<top-.02)&(arm<.05)); return blur(edges(F),q.astype('f4'),4)
def weights(who,V,part,P,cl,S=None,W0=None):
    B=bones(who); ix={b[0]:i for i,b in enumerate(B)}; n=len(V); W=np.zeros((n,len(B)))
    if W0 is not None:
        for b,w in W0.items(): W[:,ix[b]]=w
        return W
    if part=='head': y=V[:,1]; k=sm(1.20,1.262,y); W[:,ix['head']]=k; W[:,ix['neck']]=1-k; return W
    p=P[part]; i,u,v,d=p['T'].near(V); w=at(p['W'],p['F'],i,u,v); W[:,:25]=w[:,[IX[b[0]] for b in RB]]
    if part=='body':
        k=at(cl,p['F'],i,u,v); top=.885 if who=='lan' else .872; m=np.flatnonzero((k>.02)&(V[:,1]<top)); a=np.arctan2(V[m,0],V[m,2])/(np.pi/3)%6; j=np.floor(a).astype(int); f=a-j; f=f*f*(3-2*f); g=k[m]*sm(top,top-.075,V[m,1])
        # what is coat hangs from the hips, not from the legs
        c=k[m]; h=W[m]*(1-c)[:,None]; h[:,ix['hips']]+=c; W[m]=h; A={}
        for s in range(6): A[f'x_k{s}']=g*(np.where(j==s,1-f,0)+np.where((j+1)%6==s,f,0))
        put(W,ix,m,A)
        if who=='lan': pass
    if part=='hair':
        y,x,z=V[:,1],V[:,0],V[:,2]
        if who=='lan':
            t=np.array([PLACE_(who,b) for b in ('x_b1','x_b2','x_b3','x_b4')]+[(.100,1.030,.044)]); seg=t[1:]-t[:-1]; best=np.full(n,9.); par=np.zeros(n)
            for s in range(4): q=np.clip(((V-t[s])@seg[s])/(seg[s]@seg[s]),0,1); dd=np.linalg.norm(V-t[s]-q[:,None]*seg[s],axis=1); r=dd<best; best=np.where(r,dd,best); par=np.where(r,s+q,par)
            br=(best<.034)&(y<1.262)&(x>.05); m=np.flatnonzero(br); C=own.chain((par[m]+.12)/4.12,4); add={f'x_b{s+1}':C[:,s+1]*sm(1.262,1.225,y[m]) for s in range(4)}; put(W,ix,m,add); r=~br
            dn=sm(1.385,1.262,y)**1.15*.92*r; back=sm(.015,-.075,z); side=np.where(x>0,1,0.); mid=sm(-.03,.03,x); fr=1-sm(.05,.115,z)*.75
            put(W,ix,np.arange(n),{'x_hl':dn*(1-back)*mid*fr,'x_hr':dn*(1-back)*(1-mid)*fr,'x_hbl':dn*back*mid,'x_hbr':dn*back*(1-mid)})
        else:
            up=sm(1.525,1.550,y)*(z<.06)*sm(.075,.045,np.abs(x)); put(W,ix,np.arange(n),{'x_bun':up}); dn=sm(1.375,1.262,y)*.9; back=sm(-.03,-.085,z); mid=sm(-.03,.03,x); fr=1-sm(.03,.09,z)*.8; put(W,ix,np.arange(n),{'x_hb':dn*back,'x_hl':dn*(1-back)*mid*fr,'x_hr':dn*(1-back)*(1-mid)*fr})
    return W
def PLACE_(who,b): return np.array(next(q for n,_,q in loose(who) if n==b))
def four(W): j=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,j,1); w[w<.012]=0; w/=np.maximum(w.sum(1,keepdims=True),1e-9); return np.where(w>0,j,0),w
def soft(V,F):
    """normals over the seams of a map"""
    _,i=np.unique(np.round(V*2e4).astype('i8'),axis=0,return_inverse=True); i=i.ravel(); G=i[F]; e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n=np.stack([np.bincount(G.ravel(),np.repeat(e[:,k],3),i.max()+1) for k in range(3)],1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-20); return n[i]
def part_normals(who,part,V,F,P):
    if part in ('body','hair'):
        p=P[part]; 
        if 'SN' not in p: 
            n=blur(edges(p['F']),p['N'],7 if part=='body' else 10,.5)
            if part=='hair': c=np.array([0,1.37,-.005]); r=p['V']-c; r[:,1]*=.75; r/=np.linalg.norm(r,axis=1,keepdims=True); hang=sm(1.26,1.30,p['V'][:,1])[:,None]; n=n*(1-.45*hang)+r*.45*hang
            p['SN']=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        lo=normals(V,F); i,u,v,d=p['T'].near(V,lo,.15,.03); n=at(p['SN'],p['F'],i,u,v); bad=(n*lo).sum(1)<-.1; n[bad]=lo[bad]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    return soft(V,F)
def split(V,N,W,F,u):
    """points on a seam of the map become two"""
    q=np.c_[F.reshape(-1),np.round(u.reshape(-1,2)*65535).astype('i8')]; r,i=np.unique(q,axis=0,return_inverse=True); k=r[:,0]; j,w=four(W[k]); return dict(V=V[k],N=N[k],U=r[:,1:]/65535,J=j,W=w,F=i.reshape(-1,3))
def umbrella():
    """folded as it is stored; 'open' is how far every point goes. +y = along the stick to the point; 0 = where the hand holds it"""
    A=np.array; R=.56; C=.645; seg=32; rings=[(.03,.05),(.30,.55),(R,1.)]; V0=[];V1=[];N0=[];N1=[];U=[];F=[]
    def add(v0,v1,uv,f):
        b=sum(len(x) for x in V0); v0,v1,f=A(v0,'f8'),A(v1,'f8'),A(f); V0.append(v0);V1.append(v1);U.append(A(uv,'f8'));F.append(f+b);N0.append(soft(v0,f));N1.append(soft(v1,f))
    for under in (0,1):
        v0=[(0,C+.004,0)];v1=[(0,C+.004,0)];uv=[(.25+.5*under,.5)]; d=-.004*under
        for ri,(l,q) in enumerate(rings):
            for s in range(seg+1):
                a=s/seg*2*np.pi; rib=s%2==0; r1=l*(1 if rib else .985); y1=C-.165*(l/R)**1.35-(0 if rib else .010*q)+d; r0=(.010+.030*q if rib else .010+.014*q)+d*.5; 
                v1.append((r1*np.sin(a),y1,r1*np.cos(a))); v0.append((r0*np.sin(a),C-l*.985,r0*np.cos(a))); uv.append((.25+.5*under+np.sin(a)*l/R*.243,.5+np.cos(a)*l/R*.486))
        f=[(0,1+s,2+s) for s in range(seg)]+[t for k in range(len(rings)-1) for s in range(seg) for t in ((1+k*(seg+1)+s,1+(k+1)*(seg+1)+s,1+(k+1)*(seg+1)+s+1),(1+k*(seg+1)+s,1+(k+1)*(seg+1)+s+1,1+k*(seg+1)+s+1))]
        f=A(f); add(v0,v1,uv,f if not under else f[:,::-1])
    patch=lambda k: {'dark':(.012,.02),'gold':(.436,.02),'cane':(.012,.86),'cane2':(.512,.86),'fold':(.4295,.859),'thread':(.936,.02)}[k]
    def turn(pr0,pr1,k,sg=8):
        s=np.arange(sg+1); o=[]; 
        for pr in (pr0,pr1): o.append([(r*np.sin(2*np.pi*q/sg),y,r*np.cos(2*np.pi*q/sg)) for r,y in pr for q in s])
        x,y=patch(k); m=len(pr0); uv=[(x+.052*q/sg,y+.115*j/(m-1)) for j in range(m) for q in s]; add(o[0],o[1],uv,own.lattice(m,sg+1)[:,::-1])
    st=lambda pr,k,sg=8: turn(pr,pr,k,sg)
    st([(0,-.105),(.0125,-.102),(.0145,-.085),(.0118,-.070),(.0122,.045),(.0142,.055),(.0105,.062)],'dark'); st([(.0085,.060),(.0085,C)],'cane',6); st([(.015,C-.012),(.021,C+.004),(.015,C+.020),(.011,C+.024)],'gold'); st([(.0125,C+.020),(.0135,C+.050),(.007,C+.066),(0,C+.070)],'dark')
    turn([(.0105,.195),(.0165,.200),(.0165,.225),(.0105,.230)],[(.0105,.395),(.0165,.400),(.0165,.425),(.0105,.430)],'dark')                                          # the runner
    # the closed paper as you see it on the back: twelve clean folds over the real one; it goes into the stick when the umbrella opens
    n=12; xs=np.arange(2*n+1); L=[(.030,.017,.0145),(.20,.0305,.0265),(.40,.0445,.0385),(.548,.0560,.0470),(.560,.0565,.0475)]; v0=[];uv=[]; x,y=patch('fold')
    for l,ro,ri in L:
        for s in xs: a=s/n*np.pi; r=ri if s%2 else ro; v0.append((r*np.sin(a),C-l-(0 if s%2 else .004*(l>.5)),r*np.cos(a))); uv.append((x+.066*(s%2),y+.126*l/.560))
    m=2*n+1; f=own.lattice(len(L),m)[:,::-1].tolist(); b=len(v0); inner=[]
    for s in xs: a=s/n*np.pi; r=.030 if s%2 else .040; v0.append((r*np.sin(a),C-.542,r*np.cos(a))); uv.append((x+.066*(s%2),y+.123)); inner.append(((r)*np.sin(a),0,0))
    e=len(v0)-2*m; f+=[(e+s,e+s+1,e+m+s+1) for s in range(2*n)]+[(e+s,e+m+s+1,e+m+s) for s in range(2*n)]; v0.append((0,C-.535,0)); uv.append((.03,.05)); f+=[(e+m+s,e+m+s+1,len(v0)-1) for s in range(2*n)]
    v0=A(v0); in_=lambda p,q: p*A([q,.12,q])+A([0,(C-.03)*.88,0]); v1=in_(v0,.10); add(v0,v1,uv,f)
    for s in range(n): # the ends of the ribs
        a=s*2/n*np.pi; o=[]; d=A([np.sin(a),0,np.cos(a)]); t=A([np.cos(a),0,-np.sin(a)])
        for w,l,r in ((.0042,.545,.0535),(.0036,.580,.0555)): c0=A([0,C-l,0])+d*r; o+=[c0+d*w,c0-d*w*.6+t*w,c0-d*w*.6-t*w]
        o=A(o); x,y=patch('dark'); add(o,in_(o,.06),[(x+.02*(j%3),y+.05*(j//3)) for j in range(6)],[(0,3,1),(1,3,4),(1,4,2),(2,4,5),(2,5,0),(0,5,3),(3,5,4)])
    turn([(.0485,C-.425),(.0530,C-.420),(.0520,C-.392),(.0470,C-.387)],[(.007,C-.31),(.007,C-.309),(.007,C-.301),(.007,C-.30)],'gold',16)                                 # the band round the folded paper
    for s in range(16):                                                                                               # the bamboo that pushes the paper up
        a=s/16*2*np.pi; d=A([np.sin(a),0,np.cos(a)]); e=A([np.cos(a),0,-np.sin(a)])*.0038; g=lambda y,r: A([0,y,0])+d*r; o=[]
        for (y0,r0),(y1,r1) in (((.215,.015),(C-.30*.985,.024)),((.413,.016),(C-.165*(.30/R)**1.35-.007,.298))): p,q=g(y0,r0),g(y1,r1); o.append([p-e,p+e,q+e,q-e])
        x,y=patch('cane2'); add(o[0]+o[0],o[1]+o[1],[(x,y),(x+.05,y),(x+.05,y+.1),(x,y+.1)]*2,[(0,1,2),(0,2,3),(4,6,5),(4,7,6)])
    V0,V1,N0,N1,U,F=[np.concatenate(x) for x in (V0,V1,N0,N1,U,F)]; k=np.linalg.norm(np.cross(V1[F[:,1]]-V1[F[:,0]],V1[F[:,2]]-V1[F[:,0]]),axis=1)+np.linalg.norm(np.cross(V0[F[:,1]]-V0[F[:,0]],V0[F[:,2]]-V0[F[:,0]]),axis=1)>1e-9
    print('umbrella',len(V0),k.sum()); return dict(name='umbrella',V=V0,N=N0,U=U,F=F[k],M={'open':(V1-V0,N1-N0)})
if __name__=='__main__':
    parts=[];sk={}
    for who in ('lan','bo'):
        P=fine(who)
        for k in ('body','hair'): p=P[k]; p['T']=Tree(p['V'],p['F']); p['N']=f4(normals(p['V'],p['F']))
        cl=cloth(who,P); B=bones(who); nm=[b[0] for b in B]; sk[who]=dict(bones=[[n,nm.index(p) if p else -1,*[round(float(c),5) for c in q]] for n,p,q in B])
        for lo in (0,1):
            z=np.load(f'{who}_uv{lo}.npz'); V,F,K,u,keys=z['V'].astype('f8'),z['F'],z['K'],z['u'],[str(k) for k in z['keys']]; own_={k:f(lo) for k,f in own.OWN[who].items()}; W=np.zeros((len(V),len(B))); N=np.zeros((len(V),3))
            for i,k in enumerate(keys):
                f=F[K==i]; a,b=f.min(),f.max()+1; a=0 if i==0 else F[K==i-1].max()+1; v=V[a:b]; W[a:b]=weights(who,v,k,P,cl,W0=own_[k]['W'] if k in own_ else None); N[a:b]=part_normals(who,k,v,f-a,P)
            if lo: parts.append(dict(name=who+'_far',**split(V,N,W,F,u)))
            else:
                h=np.isin(K,[keys.index('hair')]+([keys.index('ahoge')] if 'ahoge' in keys else [])); parts.append(dict(name=who+'_body',**split(V,N,W,F[~h],u[~h]))); parts.append(dict(name=who+'_hair',**split(V,N,W,F[h],u[h])))
        # the head: face, neck, ears
        V,F,N1,F1=make(who); q=np.load(who+'_low.npz'); ev,ef=q['ear_V'],q['ear_F']; F1=F1-(len(V) if F1.min()>=len(V) else 0); X=np.r_[V,N1,ev]; G=np.r_[F,F1+len(V),ef+len(V)+len(N1)]
        nh=normals(V,F); nn=normals(N1,F1); ne=normals(ev,ef); U=np.r_[uv(who,V),uv(who,N1,True),np.c_[np.full(len(ev),.985),np.interp(ev[:,1],[1.29,1.40],[.985,.93])]]
        W=weights(who,X,'head',P,cl); W[len(V)+len(N1):]=0; W[len(V)+len(N1):,nm.index('head')]=1; W[:len(V)]=0; W[:len(V),nm.index('head')]=1; j,w=four(W); parts.append(dict(name=who+'_head',V=X,N=np.r_[nh,nn,ne],U=U,J=j,W=w,F=G))
    parts.append(umbrella()); pack(parts,sk,os.environ.get('PEOPLE_OUT',REPO+'/web/sky/assets')+'/people.pack')
    for p in parts: print(p['name'],len(p['V']),len(p['F']))
