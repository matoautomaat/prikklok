"""Xin, step 4: weights, loose bones, normals; writes assets/xin.pack (people.js fetches it when somebody wears him)"""
import os
import xin_body, xin_face
from skin import *
LOOSE=[('x_hl','head',(.050,1.500,.095)),('x_hr','head',(-.050,1.500,.095)),('x_hb','head',(0,1.360,-.110)),('x_top','head',(0,1.560,.020))]
BX=RB+[(n,p,np.array(q,'f8')) for n,p,q in LOOSE]; ix={b[0]:i for i,b in enumerate(BX)}
def weight(part,V,P,W0=None):
    n=len(V); W=np.zeros((n,len(BX)))
    if W0 is not None:
        for b,w in W0.items(): W[:,ix[b]]=w
        return W
    if part=='head': k=sm(1.205,1.262,V[:,1]); W[:,ix['head']]=k; W[:,ix['neck']]=1-k; return W
    p=P[part]; i,u,v,d=p['T'].near(V); W[:,:25]=at(p['W'],p['F'],i,u,v)[:,[IX[b[0]] for b in RB]]
    if part=='hair':                                                                                 # the ends of the locks on the forehead, the nape and the crown give way a little
        x,y,z=V.T; mid=sm(-.02,.02,x); fr=sm(1.490,1.405,y)*sm(.055,.090,z)*.8; bk=sm(1.350,1.275,y)*sm(-.02,-.07,z)*.6; top=sm(1.590,1.625,y)*.6; put(W,ix,np.arange(n),{'x_hl':fr*mid,'x_hr':fr*(1-mid),'x_hb':bk,'x_top':top})
    return W
def smooth(part,V,F,P):
    p=P[part]
    if 'SN' not in p:
        n=blur(edges(p['F']),p['N'],6 if part=='body' else 9,.5)
        if part=='hair': c=np.array([0,1.42,.0]); r=p['V']-c; r/=np.linalg.norm(r,axis=1,keepdims=True); n=n*.7+r*.3
        p['SN']=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    lo=normals(V,F); i,u,v,d=p['T'].near(V,lo,.15,.03); bad=i<0; i=np.maximum(i,0); n=at(p['SN'],p['F'],i,u,v); bad|=(n*lo).sum(1)<-.1; n[bad]=lo[bad]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
if __name__=='__main__':
    q=np.load('xin_fine.npz'); P={k:{s:q[f'{k}_{s}'] for s in 'VFRWL'} for k in ('body','hair','neck')}; nm=[b[0] for b in BX]; parts=[]
    for p in P.values(): p['T']=Tree(p['V'],p['F']) if len(p['F']) else None; p['N']=f4(normals(p['V'],p['F']))
    for lo in (0,1):
        z=np.load(f'xin_uv{lo}.npz'); V,F,K,u,keys=z['V'].astype('f8'),z['F'],z['K'],z['u'],[str(k) for k in z['keys']]; W=np.zeros((len(V),len(BX))); N=np.zeros((len(V),3)); a=0
        for i,k in enumerate(keys):
            f=F[K==i]
            if not len(f): continue
            b=f.max()+1; v=V[a:b]; W[a:b]=weight(k,v,P,xin_body.OWN[k](lo)['W'] if k in xin_body.OWN else None); N[a:b]=smooth(k,v,f-a,P) if k in P else soft(v,f-a); a=b
        if lo: parts.append(dict(name='xin_far',**split(V,N,W,F,u)))
        else: h=K==keys.index('hair'); parts+=[dict(name='xin_body',**split(V,N,W,F[~h],u[~h])),dict(name='xin_hair',**split(V,N,W,F[h],u[h]))]
    # the head: face, neck, the skin in the open collar, ears. All of it takes its colour from the sheet with the faces
    V,F,N1,F1=make('xin'); q=np.load('xin_low.npz'); c=V[F].mean(1); C=np.array(xin_face.F['c']); d=c-C; d/=np.linalg.norm(d,axis=1,keepdims=True); hit,_=(lambda t,i: (i>=0,t))(*P['hair']['T'].rays(c,d,.10)); top=(c[:,1]>1.478)|(hit&(c[:,2]<.05)&(c[:,1]>1.30))
    N0=normals(V,F); a,ia=np.unique(F[~top],return_inverse=True); b_,ib=np.unique(F[top],return_inverse=True); V,N0,F,U0=np.r_[V[a],V[b_]],np.r_[N0[a],N0[b_]],np.r_[ia.reshape(-1,3),ib.reshape(-1,3)+len(a)].astype('i4'),np.r_[uv('xin',V[a]),np.full((len(b_),2),.018)]; F1=F1-F1.min()
    L=[(V,F,U0,'head',N0),(N1,F1,uv('xin',N1,True),'head',None),(q['ear_V'],q['ear_F'],None,'ear',None),(q['neck_V'],q['neck_F'],None,'neck',None)]; X=[];G=[];U=[];W=[];N=[];b=0
    for v,f,t,k,n in L:
        if not len(f): continue
        if t is None: t=np.c_[np.full(len(v),.985),np.interp(v[:,1],[1.0,1.40],[.985,.93])]
        if k=='ear': o=Tree(v,f).open(v,normals(v,f),32,.03,.0008); t=np.c_[np.full(len(v),.978),.004+.036*np.clip(1.35-1.35*np.nan_to_num(o,nan=1.),0,1)]
        w=weight('head' if k!='neck' else 'neck',v,P)
        if k=='ear' or t is L[0][2]: w[:]=0; w[:,ix['head']]=1
        X.append(v);G.append(f+b);U.append(t);W.append(w);N.append(n if n is not None else (smooth('neck',v,f,P) if k=='neck' else soft(v,f)));b+=len(v)
    j,w=four(np.concatenate(W)); parts.append(dict(name='xin_head',V=np.concatenate(X),N=np.concatenate(N),U=np.concatenate(U),J=j,W=w,F=np.concatenate(G)))
    pack(parts,dict(xin=dict(bones=[[n,nm.index(p) if p else -1,*[round(float(c),5) for c in q]] for n,p,q in BX])),os.environ.get('PEOPLE_OUT',REPO+'/web/sky/assets')+'/xin.pack')
    for p in parts: print(p['name'],len(p['V']),len(p['F']))
