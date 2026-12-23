"""Xin, step 2: head, hair, body and neck apart, in the pose of the skeleton, with weights; then the light shapes and their map.
    python xin_body.py            writes xin_rig.npz, xin_low.npz, xin_uv0.npz, xin_uv1.npz"""
import sys, time
import xin_raw
from low import *; import own, charts, xin_head as XH, xin_hair
from parts import fix
TOP=.835                                  # up to here the skin is neck and chest, above it a clean head takes over
def ring(lo=False):
    """the bracelet on his right wrist: thin links of silver"""
    a,b=np.array(B['hand_r'][2]),np.array(B['forearm_r'][2]); up=(b-a)/np.linalg.norm(b-a); q=np.load('xin_rig.npz'); V=q['body_V']; V=V[V[:,0]<-.3]; h=(V-a)@up; w=V[np.abs(h-.014)<.004]; o=w.mean(0); w=w-o; w=w-(w@up)[:,None]*up; r=np.linalg.norm(w,axis=1).mean()+.0035; n=3 if lo else 5; t=np.arange(n+1)/n*2*np.pi
    p=own.lathe([(r+.0034*np.cos(q),.0042*np.sin(q)) for q in t],o,up,9 if lo else 22,None); p['W']={'hand_r':np.full(len(p['V']),.6),'forearm_r':np.full(len(p['V']),.4)}; return p
OWN=dict(band=ring)
own.OWN['xin']=OWN
def wrists(V,F,E):
    """the raw shape wears a bracelet on both: the skin runs on below it, as a soap film between its two edges"""
    a,b=np.array(RAW['xin']['hand']),np.array(RAW['xin']['forearm']); u=(b-a)/np.linalg.norm(b-a); Q=np.c_[np.abs(V[:,0]),V[:,1:]]-a; t=Q@u; m=(np.abs(t-.006)<.0155)&(np.linalg.norm(Q-t[:,None]*u,axis=1)<.04); 
    for _ in range(500): V=np.where(m[:,None],blur(E,V,1,.95),V).astype('f4')
    return V
def parts():
    r=np.load('xin_raw.npz'); q=np.load('xin_cls.npz'); names=[str(n) for n in q['names']]; T=Tree(r['V'],r['G']); V,F=r['V'],r['G']
    if len(F)>190000: V,F=simplify(V,F,170000)
    V=wrists(V,F,edges(F))
    i,u,v,d=T.near(V); L=q['L'][T.F[i,np.array([1-u-v,u,v]).argmax(0)]].astype(int); big=len(F)>50000; L=fix(F,L,len(V),len(names),40 if big else 3); x,y,z=np.abs(V[:,0]),V[:,1],V[:,2]; c=lambda *n: np.isin(L,[names.index(k) for k in n])
    P=np.zeros(len(V),int); P[c('skin')&(y>.74)&(x<.095)]=3; P[c('skin')&(y>TOP)&(x<.095)]=1; P[(y>.88)&~c('hair')]=1; P[c('hair')&(y>.80)]=2; P[y>.9925]=9; P[P<9]=fix(F,np.minimum(P,3),len(V),4,60 if big else 3)[P<9]; a=P[F]; lab=np.where(a[:,1]==a[:,2],a[:,1],a[:,0]); out={}
    for k,n in ((0,'body'),(3,'neck')):
        f=F[lab==k]; g=comps(f,len(V)); m=np.bincount(g[f[:,0]],minlength=len(V)); f=f[m[g[f[:,0]]]>(150 if big else 4)]; j,h=np.unique(f,return_inverse=True); W0=V[j]; h=h.reshape(-1,3).astype('i4'); l=L[j]; print(n,len(h))
        W=weigh('xin',W0,h,l,names)
        X=carry('xin',W0,W)
        if n=='body': W=thumb(W,X)
        out.update({n+'_R':W0,n+'_V':X,n+'_F':h,n+'_W':W,n+'_L':l})
    p=XH.parts(); r_,x_,f_=p['hair']; out['hair_S']=p['locks'][2]; W=np.zeros((len(r_),len(NAMES)),'f4'); W[:,IX['head']]=1; out.update(hair_R=r_,hair_V=x_,hair_F=f_,hair_W=W,hair_L=np.full(len(r_),names.index('hair')))
    np.savez('xin_rig.npz',names=names,**out); return out
def light_():
    q=np.load('xin_rig.npz'); P={k:{s:q[f'{k}_{s}'] for s in 'VFRWL'} for k in ('body','hair','neck')}; out={}
    b=P['body']; k=1/(1+np.exp((b['V'][:,1]-.76)/.012))                                             # below the crotch a point belongs to its own leg only
    for sd,m in (('_r',b['V'][:,0]>0),('_l',b['V'][:,0]<0)):
        for n in ('thigh','shin','foot','toe'): j=IX[n+sd]; o=IX[n+('_l' if sd=='_r' else '_r')]; x=b['W'][:,j]*k*m; b['W'][:,o]+=x; b['W'][:,j]-=x
    np.savez('xin_fine.npz',**{f'{k}_{s}':a for k,p in P.items() for s,a in p.items()})
    p=XH.parts(); face,loft=XH.face(p),XH.loft(); far=XH.face(p,230); ear=p['ear']; H=P['hair']
    N=normals(b['V'],b['F']); T=Tree(b['V'],b['F']); ao=np.nan_to_num(T.open(b['V'],np.nan_to_num(N),24,.35,.002)); hands=b['W'][:,[IX[k+s] for k in ('hand','fingers','thumb') for s in ('_l','_r')]].sum(1); keep=np.clip(.12+1.1*ao,.05,1)*(1+6*hands)*np.where((b['V'][:,1]>1.12)&(np.abs(b['V'][:,0])<.11)&(b['V'][:,2]>0),2.5,1)
    cut=lambda p,n,w=None: simplify(p['V'],p['F'],n,w) if len(p['F'])>n else (p['V'],p['F'])
    out['body'],out['hair'],out['neck'],out['ear']=cut(b,8400,keep),p['locks'][:3],cut(P['neck'],300),simplify(ear[1],ear[2],500); hv,hf,hs=out['hair']; sv,sf=XH.strands(H['V'],H['F']); out['hair']=(f4(np.r_[hv,sv]),i4(np.r_[hf,sf+len(hv)]),f4(np.r_[hs,np.tile((*xin_hair.DARK,0),(len(sv),1))])); out['face'],out['loft'],out['face_lo'],out['loft_lo'],out['ear_lo']=face,loft,far,XH.loft(True),simplify(ear[1],ear[2],50)
    out['body_lo'],out['hair_lo'],out['neck_lo']=cut(b,1550,keep),xin_hair.make(p['raw_hair'],p['skin'][1:],True)[:3],cut(P['neck'],70); np.savez('xin_low.npz',**{f'{k}_{s}':a for k,x in out.items() for s,a in zip('VFS',x)}); print({k:len(x[1]) for k,x in out.items()})
def maps(lo,keep=False):
    z=np.load('xin_low.npz'); s='_lo' if lo else ''; o=[dict(k=k,V=z[f'{k}{s}_V'],F=z[f'{k}{s}_F'],S=z['hair'+s+'_S'] if k=='hair' else None) for k in ('body','hair')]+[(lambda p: dict(k=k,V=f4(p['V']),F=i4(p['F']),S=p['S']))(f(lo)) for k,f in OWN.items()]
    if lo: v,f,n,fn=(z[k] for k in ('face_lo_V','face_lo_F','loft_lo_V','loft_lo_F')); o+=[dict(k='head',V=f4(np.r_[v,n]),F=i4(np.r_[f,fn+len(v)]),S=None),dict(k='ear',V=z['ear_lo_V'],F=z['ear_lo_F'],S=None),dict(k='neck',V=z['neck_lo_V'],F=z['neck_lo_F'],S=None)]
    V,F,K,S,n=[],[],[],[],0
    for i,p in enumerate(o): V.append(p['V']);F.append(p['F']+n);K.append(np.full(len(p['F']),i));S.append(np.c_[p['S'],np.zeros((len(p['V']),3-p['S'].shape[1]))] if p['S'] is not None else np.zeros((len(p['V']),3)));n+=len(p['V'])
    V,F,K,S=map(np.concatenate,(V,F,K,S)); C=V[F].mean(1); N=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-20); ao=Tree(V,F).open(C,N,32,.25,.002)
    sc=np.clip(.30+.9*ao,.35,1.); sc[K==1]*=1.05; sc*=np.where((K==0)&(C[:,1]>.88)&(C[:,2]>0),1.15,1)
    m=np.flatnonzero(K!=1); u=np.asarray(xin_hair.uv(S)[F],'f4')
    if keep: q=np.load(f'xin_uv{lo}.npz'); q=q['u'][q['K']!=1]
    else: c=charts.segment(V,F[m],.42 if not lo else .3,14 if not lo else 6,K[m]); q=charts.unwrap(V,F[m],c,sc[m],.0022 if not lo else .006); q[...,0]*=1-xin_hair.STRIP
    u[m]=q; print('map',lo,len(F))      # the locks lie on their own strip
    np.savez(f'xin_uv{lo}.npz',V=V,F=F,K=K,S=S,u=u,keys=np.array([p['k'] for p in o]))
def hair_():
    """only the hair, the skin of the head and the ears again: the body keeps its shape, its weights, its map and its baked picture"""
    p=XH.parts(); r_,x_,f_=p['hair']; n=len(r_); a={k:v for k,v in np.load('xin_fine.npz').items()}; W=np.zeros((n,len(NAMES)),'f4'); W[:,IX['head']]=1; a.update(hair_R=r_,hair_V=x_,hair_F=f_,hair_W=W,hair_L=np.full(n,a['hair_L'][0])); np.savez('xin_fine.npz',**a)
    v,f,s=p['locks'][:3]; sv,sf=XH.strands(v,f); z={k:q for k,q in np.load('xin_low.npz').items()}; lo=xin_hair.make(p['raw_hair'],p['skin'][1:],True)[:3]; face=XH.face(p); z.update(hair_V=f4(np.r_[v,sv]),hair_F=i4(np.r_[f,sf+len(v)]),hair_S=f4(np.r_[s,np.tile((*xin_hair.DARK,0),(len(sv),1))]),hair_lo_V=lo[0],hair_lo_F=lo[1],hair_lo_S=lo[2],face_V=face[0],face_F=face[1]); np.savez('xin_low.npz',**z); print('hair',len(z['hair_F']),'far',len(lo[1])); maps(0,True); maps(1,True)
def look_():
    z=np.load('xin_low.npz'); L=[(z[k+'_V'],z[k+'_F']) for k in ('body','hair','neck','ear','face','loft')]+[(ring()['V'],ring()['F'])]; n=np.cumsum([0]+[len(v) for v,_ in L]); V=np.concatenate([v for v,_ in L]); G=np.concatenate([f+k for (_,f),k in zip(L,n)]); print(len(G),V.min(0),V.max(0))
    sheet('xin_body.jpg',[shot(V,G,yaw=y,mid=(0,.8,0),sz=1.7,W=560,H=900,clay=True,back=True) for y in (0,90,180)]+[shot(V,G,yaw=y,mid=(0,1.39,0),sz=.44,W=560,H=900,clay=True,back=True) for y in (0,35,90,150)],7)
if __name__=='__main__':
    t=time.time(); a=sys.argv[1:] or ['parts','light','maps']
    if 'hair' in a: hair_()
    if 'parts' in a: parts()
    if 'light' in a: light_(); look_()
    if 'maps' in a: maps(0); maps(1)
    print(round(time.time()-t),'s')
