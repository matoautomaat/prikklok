"""Xin, step 2: head, hair, body and neck apart, in the pose of the skeleton, with weights; then the light shapes and their map.
    python xin_body.py            writes xin_rig.npz, xin_low.npz, xin_uv0.npz, xin_uv1.npz"""
import sys, time
import xin_face, xin_raw
from low import *; import own, charts, head as H_
from parts import fix
H_.FACE['xin']=xin_face.F
raw_head=H_.head
def head(who):
    """his nose as small as those of the others: a part of what sticks out goes"""
    th,ph,r,C,T=raw_head(who); TH,PH=np.meshgrid(th,ph); n=np.exp(-(TH/.30)**2-((PH+.27)/.24)**2); return th,ph,r*(1-.36*n)+H_.smooth2(r,11)*.36*n,C,T
H_.head=head
TOP=.835                                  # up to here the skin is neck and chest, above it a clean head takes over
def ring(lo=False):
    """the bracelet on his right wrist: thin links of silver"""
    a,b=np.array(B['hand_r'][2]),np.array(B['forearm_r'][2]); up=(b-a)/np.linalg.norm(b-a); q=np.load('xin_rig.npz'); V=q['body_V']; V=V[V[:,0]<-.3]; h=(V-a)@up; w=V[np.abs(h-.014)<.004]; o=w.mean(0); w=w-o; w=w-(w@up)[:,None]*up; r=np.linalg.norm(w,axis=1).mean()+.0035; n=3 if lo else 5; t=np.arange(n+1)/n*2*np.pi
    p=own.lathe([(r+.0034*np.cos(q),.0042*np.sin(q)) for q in t],o,up,9 if lo else 22,None); p['W']={'hand_r':np.full(len(p['V']),.6),'forearm_r':np.full(len(p['V']),.4)}; return p
OWN=dict(band=ring)
own.OWN['xin']=OWN
def tall(V):
    """the raw head is that of a grown man in life: ours has its eyes lower and more room above them"""
    y=lambda r: B['head'][2][1]+(r-RAW['xin']['head'][1])*RAD['xin']['head']; h=np.linspace(1.0,1.8,400); t=np.interp(h,[y(.70),y(.855),y(.919),y(.992),y(1.1)],[y(.70)-y(.855)+1.229,1.229,1.356,1.553,1.553+(y(1.1)-y(.992))*1.35]); k=np.exp(-(np.arange(-14,15)/5.)**2); t=np.convolve(np.pad(t,14,'reflect',reflect_type='odd'),k/k.sum(),'valid'); V=V.copy(); V[:,1]=np.interp(V[:,1],h,t); return V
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
    for k,n in enumerate(('body','head','hair','neck')):
        f=F[lab==k]; g=comps(f,len(V)); m=np.bincount(g[f[:,0]],minlength=len(V)); f=f[m[g[f[:,0]]]>(150 if big else 4)]; j,h=np.unique(f,return_inverse=True); W0=V[j]; h=h.reshape(-1,3).astype('i4'); l=L[j]; print(n,len(h))
        if n in ('body','neck'): W=weigh('xin',W0,h,l,names)
        else: W=np.zeros((len(W0),len(NAMES)),'f4'); W[:,IX['head']]=1
        X=carry('xin',W0,W)
        if n in ('head','hair'): X=tall(X)
        if n=='body': W=thumb(W,X)
        out.update({n+'_R':W0,n+'_V':X,n+'_F':h,n+'_W':W,n+'_L':l})
    np.savez('xin_rig.npz',names=names,**out); return out
def light_():
    q=np.load('xin_rig.npz'); P={k:{s:q[f'{k}_{s}'] for s in 'VFRWL'} for k in ('body','hair','neck')}; out={}
    b=P['body']; k=1/(1+np.exp((b['V'][:,1]-.76)/.012))                                             # below the crotch a point belongs to its own leg only
    for sd,m in (('_r',b['V'][:,0]>0),('_l',b['V'][:,0]<0)):
        for n in ('thigh','shin','foot','toe'): j=IX[n+sd]; o=IX[n+('_l' if sd=='_r' else '_r')]; x=b['W'][:,j]*k*m; b['W'][:,o]+=x; b['W'][:,j]-=x
    v,f,_,_=make('xin'); T=Tree(v,f); vn=normals(v,f); h=P['hair']; X=h['V']; m=np.flatnonzero((X[:,1]<1.425)&(X[:,1]>1.27)&(X[:,2]>-.02)&(X[:,2]<.10)&(np.abs(X[:,0])>.05))   # the hair before his ears lies on the clean head, not half in it
    i,u,w,d=T.near(X[m]); o=at(v,f,i,u,w); n=at(vn,f,i,u,w); n/=np.linalg.norm(n,axis=1,keepdims=True); d=((X[m]-o)*n).sum(1); X[m]+=(n*np.where(d>-.022,np.clip(.0042-d,0,None)*np.clip((1.425-X[m][:,1])/.02,0,1),0)[:,None]).astype('f4')
    c=X[h['F']].mean(1); h['F']=h['F'][~((c[:,1]<1.360)&(c[:,1]>1.27)&(c[:,2]>-.012)&(c[:,2]<.09)&(np.abs(c[:,0])>.05))]                                                           # no crumbs before his ears
    np.savez('xin_fine.npz',**{f'{k}_{s}':a for k,p in P.items() for s,a in p.items()})
    e=dict(V=q['head_V'],F=q['head_F']); V=e['V']; C=np.array(xin_face.F['c']); m=(np.abs(V[:,0])>.078)&(V[:,2]<C[2]+.018)&(V[:,1]>1.28)&(V[:,1]<1.42); i,u,w,d=T.near(V); m&=((V-at(v,f,i,u,w))*at(vn,f,i,u,w)).sum(1)>-.0035; f=e['F'][m[e['F']].all(1)]; g=comps(f,len(V)); n=np.bincount(g[f[:,0]],minlength=len(V)); f=f[n[g[f[:,0]]]>(60 if len(V)>9000 else 3)]; j,g=np.unique(f,return_inverse=True); ear=(V[j],g.reshape(-1,3).astype('i4'))
    N=normals(b['V'],b['F']); T=Tree(b['V'],b['F']); ao=np.nan_to_num(T.open(b['V'],np.nan_to_num(N),24,.35,.002)); hands=b['W'][:,[IX[k+s] for k in ('hand','fingers','thumb') for s in ('_l','_r')]].sum(1); keep=np.clip(.12+1.1*ao,.05,1)*(1+6*hands)*np.where((b['V'][:,1]>1.12)&(np.abs(b['V'][:,0])<.11)&(b['V'][:,2]>0),2.5,1)
    cut=lambda p,n,w=None: simplify(p['V'],p['F'],n,w) if len(p['F'])>n else (p['V'],p['F'])
    out['body'],out['hair'],out['neck'],out['ear']=cut(b,9400,keep),cut(P['hair'],3300),cut(P['neck'],360),simplify(*ear,200) if len(ear[1])>200 else ear
    out['body_lo'],out['hair_lo'],out['neck_lo']=cut(b,1550,keep),cut(P['hair'],620),cut(P['neck'],70); np.savez('xin_low.npz',**{f'{k}_{s}':a for k,x in out.items() for s,a in zip('VF',x)}); print({k:len(f) for k,(v,f) in out.items()})
def maps(lo):
    z=np.load('xin_low.npz'); s='_lo' if lo else ''; o=[dict(k=k,V=z[f'{k}{s}_V'],F=z[f'{k}{s}_F'],S=None) for k in ('body','hair')]+[(lambda p: dict(k=k,V=f4(p['V']),F=i4(p['F']),S=p['S']))(f(lo)) for k,f in OWN.items()]
    if lo: v,f,n,fn=make('xin',True); o+=[dict(k='head',V=f4(np.r_[v,n]),F=i4(np.r_[f,fn]),S=None),dict(k='neck',V=z['neck_lo_V'],F=z['neck_lo_F'],S=None)]
    V,F,K,S,n=[],[],[],[],0
    for i,p in enumerate(o): V.append(p['V']);F.append(p['F']+n);K.append(np.full(len(p['F']),i));S.append(p['S'] if p['S'] is not None else np.zeros((len(p['V']),2)));n+=len(p['V'])
    V,F,K,S=map(np.concatenate,(V,F,K,S)); C=V[F].mean(1); N=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-20); ao=Tree(V,F).open(C,N,32,.25,.002)
    sc=np.clip(.30+.9*ao,.35,1.); sc[K==1]*=.80; sc*=np.where((K==0)&(C[:,1]>.88)&(C[:,2]>0),1.15,1)
    c=charts.segment(V,F,.42 if not lo else .3,14 if not lo else 6,K); u=charts.unwrap(V,F,c,sc,.0022 if not lo else .006); print('map',lo,len(F),'pieces',c.max()+1); np.savez(f'xin_uv{lo}.npz',V=V,F=F,K=K,S=S,u=u,c=c,keys=np.array([p['k'] for p in o]))
def look_():
    q=np.load('xin_rig.npz'); z=np.load('xin_low.npz'); v,f,n,fn=make('xin'); o=[]
    for s in (0,1):
        Vs,Fs,b=[],[],0
        L=[(q[k+'_V'],q[k+'_F']) for k in ('body','hair','head','neck')] if s==0 else [(z[k+'_V'],z[k+'_F']) for k in ('body','hair','neck','ear')]+[(v,f),(n,fn-len(v))]+[(ring()['V'],ring()['F'])]
        for a,g in L: Vs.append(a);Fs.append(g+b);b+=len(a)
        V,G=np.concatenate(Vs),np.concatenate(Fs); print(len(G),V.min(0),V.max(0)); o+=[shot(V,G,yaw=y,mid=(0,.8,0),sz=1.7,W=560,H=900,clay=True,back=True) for y in (0,90,180)]+[shot(V,G,yaw=y,mid=(0,1.36,0),sz=.5,W=560,H=900,clay=True,back=True) for y in (0,35,90,150)]
    sheet('xin_body.jpg',[o[i] for i in (7,8,9,3,4,5,6,10,11,12,13)],4)
if __name__=='__main__':
    t=time.time(); a=sys.argv[1:] or ['parts','light','maps']
    if 'parts' in a: parts()
    if 'light' in a: light_(); look_()
    if 'maps' in a: maps(0); maps(1)
    print(round(time.time()-t),'s')
