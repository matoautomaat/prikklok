"""Xin, step 4: weights, loose bones, normals; writes assets/xin.pack (people.js fetches it when somebody wears him)"""
import os
import xin_body, xin_face, xin_head as XH
from skin import *
BIG,PIV=1.065,np.array([0,1.262,-.004])                                                          # his head is made at his true size and set on his shoulders a little larger, in the family of Lan and Bo
grow=lambda V,k: V+(V-PIV)*((BIG-1)*np.asarray(k)[:,None])
LOOSE=[('x_hl','head',(.050,1.500,.095)),('x_hr','head',(-.050,1.500,.095)),('x_hb','head',(0,1.370,-.110)),('x_top','head',(0,1.540,.010))]
BX=RB+[(n,p,np.array(q,'f8')+(np.array(q)-PIV)*(BIG-1)) for n,p,q in LOOSE]; ix={b[0]:i for i,b in enumerate(BX)}
def weight(part,V,P,W0=None):
    n=len(V); W=np.zeros((n,len(BX)))
    if W0 is not None:
        for b,w in W0.items(): W[:,ix[b]]=w
        return W
    if part in ('head','ear'): W[:,ix['head']]=1; return W
    p=P[part]; i,u,v,d=p['T'].near(V); W[:,:25]=at(p['W'],p['F'],i,u,v)[:,[IX[b[0]] for b in RB]]
    if part=='hair':                                                                                 # the ends of the locks on the forehead, the nape and the crown give way a little
        x,y,z=V.T; mid=sm(-.02,.02,x); fr=sm(1.490,1.415,y)*sm(.050,.085,z)*.8; bk=sm(1.360,1.300,y)*sm(-.02,-.07,z)*.3; top=sm(1.545,1.585,y)*.4; put(W,ix,np.arange(n),{'x_hl':fr*mid,'x_hr':fr*(1-mid),'x_hb':bk,'x_top':top})
    return W
def smooth(part,V,F,P):
    p=P[part]
    if 'SN' not in p:
        n=blur(edges(p['F']),p['N'],6 if part=='body' else 9,.5)
        if part=='hair': c=np.array([0,1.41,.0]); r=p['V']-c; r/=np.linalg.norm(r,axis=1,keepdims=True); n=n*.45+r*.55
        p['SN']=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    lo=normals(V,F); i,u,v,d=p['T'].near(V,lo,.15,.03); bad=i<0; i=np.maximum(i,0); n=at(p['SN'],p['F'],i,u,v); bad|=(n*lo).sum(1)<-.1; n[bad]=lo[bad]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def split_at(v,f,t,n,d):
    """cut the triangles where d goes through zero; low: what lies under it"""
    v,t,n=list(v),list(t),list(n); d=list(d); o=[]; new={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in new: q=d[a]/(d[a]-d[b]); new[k]=len(v); v.append(v[a]+(v[b]-v[a])*q); t.append(t[a]+(t[b]-t[a])*q); n.append(n[a]+(n[b]-n[a])*q); d.append(0.)
        return new[k]
    for a,b,c in f:
        s=[d[a]<0,d[b]<0,d[c]<0]
        if sum(s) in (0,3): o.append((a,b,c,s[0])); continue
        while s.count(s[0])!=1: a,b,c=b,c,a; s=s[1:]+s[:1]
        p,q=cut(a,b),cut(a,c); o+=[(a,p,q,s[0]),(p,b,c,s[1]),(p,c,q,s[1])]
    o=np.array(o); return np.array(v),o[:,:3].astype('i4'),np.array(t),np.array(n),o[:,3]>0
if __name__=='__main__':
    q=np.load('xin_fine.npz'); P={k:{s:q[f'{k}_{s}'] for s in 'VFRWL'} for k in ('body','hair','neck')}; nm=[b[0] for b in BX]; parts=[]
    for p in P.values(): p['T']=Tree(p['V'],p['F']) if len(p['F']) else None; p['N']=f4(normals(p['V'],p['F']))
    for lo in (0,1):
        z=np.load(f'xin_uv{lo}.npz'); V,F,K,u,keys=z['V'].astype('f8'),z['F'],z['K'],z['u'],[str(k) for k in z['keys']]; W=np.zeros((len(V),len(BX))); N=np.zeros((len(V),3)); a=0
        for i,k in enumerate(keys):
            f=F[K==i]
            if not len(f): continue
            b=f.max()+1; v=V[a:b]; W[a:b]=weight(k,v,P,xin_body.OWN[k](lo)['W'] if k in xin_body.OWN else None); N[a:b]=smooth(k,v,f-a,P) if k in P else soft(v,f-a)
            if k=='hair': e=(z['S'][a:b][:,1]<0)&(v[:,1]<1.495)&(v[:,2]>.05); N[a:b][e]+=(0,-1.6,0); N[a:b]/=np.linalg.norm(N[a:b],axis=1,keepdims=True)      # the edge of the cap on his forehead looks down: no light on it
            a=b
        he=np.isin(np.arange(len(V)),F[np.isin(K,[keys.index(k) for k in ('hair','head','ear') if k in keys])]); V=grow(V,he.astype('f8'))
        if lo: parts.append(dict(name='xin_far',**split(V,N,W,F,u)))
        else: h=K==keys.index('hair'); parts+=[dict(name='xin_body',**split(V,N,W,F[~h],u[~h])),dict(name='xin_hair',**split(V,N,W,F[h],u[h]))]
    # the head: face, neck, the skin in the open collar, ears. All of it takes its colour from the sheet with the faces
    q=np.load('xin_low.npz'); V,F,N1,F1=(q[k] for k in ('face_V','face_F','loft_V','loft_F')); N0=soft(V,F); c=V[F].mean(1); d=c-XH.C; d/=np.linalg.norm(d,axis=1,keepdims=True); hit=P['hair']['T'].rays(c,d,.10)[1]>=0; top=(V[F][:,:,1].min(1)>1.470)|(hit&(c[:,2]<.035)&(c[:,1]>1.34))   # what the hair covers is dark
    a,ia=np.unique(F[~top],return_inverse=True); b_,ib=np.unique(F[top],return_inverse=True); V,N0,F,U0=np.r_[V[a],V[b_]],np.r_[N0[a],N0[b_]],np.r_[ia.reshape(-1,3),ib.reshape(-1,3)+len(a)].astype('i4'),np.r_[XH.uv(V[a]),np.full((len(b_),2),.018)]
    dusk=lambda v: np.c_[np.full(len(v),.978),np.interp(v[:,1],[1.17,1.225,1.268,1.29],[.003,.005,.017,.023])]                                  # the neck: light in the collar, dark under his jaw
    L=[(V,F,U0,'head',N0),(N1,F1,dusk(N1),'loft',None),(q['ear_V'],q['ear_F'],XH.ear_uv(XH.back(q['ear_V']),None,1),'ear',None),(q['neck_V'],q['neck_F'],dusk(q['neck_V']),'neck',None)]; X=[];G=[];U=[];W=[];N=[];b=0
    for v,f,t,k,n in L:
        if not len(f): continue
        if k in ('neck','loft'):                                                                       # below the edge of his open collar there is shirt, not skin
            n=n if n is not None else (smooth('neck',v,f,P) if k=='neck' else soft(v,f)); v,f,t,n,low=split_at(v,f,t,n,np.where(v[:,2]>-.01,v[:,1]-1.186-np.abs(v[:,0])*.90,1.)); i0,f0=np.unique(f[~low],return_inverse=True); i1,f1=np.unique(f[low],return_inverse=True); f=np.r_[f0.reshape(-1,3),f1.reshape(-1,3)+len(i0)]; t=np.r_[t[i0],np.full((len(i1),2),.018)]; j=np.r_[i0,i1]; v,n=v[j],n[j]
        w=np.zeros((len(v),len(BX)))
        if k in ('head','ear'): w[:,ix['head']]=1
        elif k=='loft': g=sm(1.215,1.285,v[:,1]); w[:,ix['head']]=g; w[:,ix['neck']]=(1-g)*sm(1.165,1.21,v[:,1]); w[:,ix['chest']]=(1-g)*(1-sm(1.165,1.21,v[:,1]))
        else: w=weight('neck',v,P)
        X.append(v);G.append(f+b);U.append(t);W.append(w);N.append(n if n is not None else (smooth('neck',v,f,P) if k=='neck' else soft(v,f)));b+=len(v)
    j,w=four(np.concatenate(W)); parts.append(dict(name='xin_head',V=grow(np.concatenate(X),np.concatenate(W)[:,ix['head']]),N=np.concatenate(N),U=np.concatenate(U),J=j,W=w,F=np.concatenate(G)))
    pack(parts,dict(xin=dict(bones=[[n,nm.index(p) if p else -1,*[round(float(c),5) for c in q]] for n,p,q in BX])),os.environ.get('PEOPLE_OUT',REPO+'/web/sky/assets')+'/xin.pack')
    for p in parts: print(p['name'],len(p['V']),len(p['F']))
