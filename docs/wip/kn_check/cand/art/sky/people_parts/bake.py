"""the colours: the painting of the raw mesh without its light, cleaned per material, on the map of the light mesh"""
from low import *; from hem import mend; import sys,time
BASE=dict(lan=dict(hair=(170,80,44),skin=(250,214,190),white=(242,240,238),green=(100,166,140),cream=(235,218,188),gold=(204,158,82),pants=(50,72,70),boot=(104,64,48),bead=(40,186,110)),
          bo=dict(hair=(46,43,52),streak=(238,240,246),skin=(214,148,110),red=(202,56,40),cream=(230,216,190),blue=(60,91,120),khaki=(180,153,112),gold=(210,168,88),wrap=(62,59,62),boot=(98,66,50),rope=(156,117,80),glove=(66,53,50),lid=(82,76,78),wood=(134,86,52),sash=(60,52,62)))
ss=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def chunked(f,n,k=400000): r=[f(slice(i,min(n,i+k))) for i in range(0,n,k)]; return [np.concatenate(x) for x in zip(*r)] if isinstance(r[0],tuple) else np.concatenate(r)
class Raw:
    """colour and material at any place on the raw mesh"""
    def __init__(s,who):
        r=np.load(who+'_raw.npz'); s.V,s.G,s.F,s.U,s.im=r['V'],r['G'],r['F'],r['U'],r['im']; c=np.load(who+'_cls.npz'); s.names=[str(n) for n in c['names']]; s.L=c['L'].astype(int); s.T=Tree(s.V,s.G); s.N=f4(normals(s.V,s.G)); s.E=edges(s.G)
        s.M=blur(s.E,np.eye(len(s.names),dtype='f4')[s.L],5,.5); s.lin=s.im
    def look(s,P,N):
        def one(P,N):
            i,u,v,d=s.T.near(P,N,.1,.05); bad=d>.03; 
            if bad.any(): i2,u2,v2,_=s.T.near(P); i=np.where(bad,i2,i);u=np.where(bad,u2,u);v=np.where(bad,v2,v)
            return sample(s.im,at(s.U,s.F,i,u,v)),at(s.M,s.G,i,u,v),at(s.N,s.G,i,u,v)
        def go(k):
            p,n=P[k],N[k]; c,m,rn=one(p,n); q=ss(-.22,-.50,-(-rn[:,0]) if 0 else rn[:,0]*1.)*(p[:,0]<.02); q=ss(.22,.50,-rn[:,0])*(p[:,0]<.02); j=q>0
            if j.any():
                f=np.array([-1,1,1]); c2,m2,_=one(p[j]*f,n[j]*f); _c0=c2; same=(m[j]*m2).sum(1)/np.maximum(m[j].max(1),1e-6); flat=s.med[m[j].argmax(1)]; c2=c2*ss(.4,.7,same)[:,None]+flat*(1-ss(.4,.7,same))[:,None]; legs=(p[j][:,1]<.19)[:,None]; c2=np.where(legs,_c0,c2); m[j]=np.where(legs,m[j]*(1-q[j,None])+m2*q[j,None],m[j]); c[j]=c[j]*(1-q[j,None])+c2*q[j,None]
            return c,m,rn
        return chunked(go,len(P))
    def medians(s,V,N,m):
        """what colour a material usually has, seen from the front, the back and the good side"""
        s.med=np.zeros((len(s.names),3)); good=(N[:,0]>-.15); i,u,v,d=s.T.near(V,N,.1,.05); c=sample(s.im,at(s.U,s.F,i,u,v)); k=at(s.M,s.G,i,u,v)
        for q in range(len(s.names)): w=(k[:,q]>.8)&good; s.med[q]=np.median(c[w],0) if w.sum()>20 else 128
def fill(c,a):
    """empty dots take the colour of their surroundings"""
    c=c.astype('f4');a=a.astype('f4'); L=[(c*a[...,None],a)]
    while L[-1][0].shape[0]>4: x,w=L[-1]; h=x.shape[0]//2; L.append((x.reshape(h,2,h,2,-1).sum((1,3)),w.reshape(h,2,h,2).sum((1,3))))
    out=L[-1][0]/np.maximum(L[-1][1],1e-6)[...,None]
    for x,w in L[-2::-1]: up=out.repeat(2,0).repeat(2,1); k=np.minimum(w,1)[...,None]; out=np.where(k>0,x/np.maximum(w,1e-6)[...,None],up)
    return out
def bake(who,lo,S,raw,P,ssn=1):
    """per dot: colour without light, how much of every material, soft shade, embroidery"""
    z=np.load(f'{who}_uv{lo}.npz'); V,F,K,S_,u,keys=z['V'],z['F'],z['K'],z['S'],z['u'],[str(k) for k in z['keys']]; R=S*ssn; pu=u.reshape(-1,2)*R; id,b,g,_=raster(np.c_[pu,np.zeros(len(pu))],np.arange(len(pu)).reshape(-1,3),R,R); on=id>=0; j=id[on]; b=b[on];g=g[on]
    N=normals(V,F); X=at(V,F,j,b,g); XN=at(N,F,j,b,g); XN/=np.maximum(np.linalg.norm(XN,axis=1,keepdims=True),1e-9); st=at(S_,F,j,b,g); k=K[j]; n=len(j); col=np.zeros((n,3),'f4'); mat=np.zeros((n,len(raw.names)),'f4'); low=np.zeros(n,'f4'); ao=np.ones(n,'f4'); rn=np.zeros((n,3),'f4')
    for part in ('body','hair'):
        p=P[part]; m=np.flatnonzero(k==keys.index(part)); T=p['T']; i,a,c,d=T.near(X[m],XN[m],-.1,.06); q=at(p['R'],p['F'],i,a,c); qn=at(p['RN'],p['F'],i,a,c); col[m],mat[m],rn[m]=raw.look(f4(q),f4(qn)); low[m]=at(p['low'],p['F'],i,a,c); ao[m]=at(p['ao'],p['F'],i,a,c)
        def rig(x,n):
            # the first thing seen from the side, so that a boot does not find the trousers in it
            o=x.copy(); o[:,0]=.205; far,hit=T.rays(f4(o),np.tile([-1.,0,0],(len(x),1)),.4); y=o.copy(); y[:,0]-=far; ok=(hit>=0)&(np.abs(y[:,0]-x[:,0])<.035); x=np.where(ok[:,None],y,x); i,a,c,d=T.near(x,n,-.2,.05); q=raw.look(f4(at(p['R'],p['F'],i,a,c)),f4(at(p['RN'],p['F'],i,a,c))); return q[0],q[1],at(p['low'],p['F'],i,a,c)
        c_,m_,l_=col[m],mat[m],low[m]; mend(who,P,raw,part,X[m],XN[m],c_,m_,l_,rig); col[m],mat[m],low[m]=c_,m_,l_
    return dict(on=on,k=k,keys=keys,X=X,N=XN,st=st,col=col,mat=mat,low=low,ao=ao,rn=rn,R=R,V=V,F=F,u=u)
def prepare(who):
    raw=Raw(who); P=fine(who); 
    for part in ('body','hair'):
        p=P[part]; V,F,RR=p['V'],p['F'],p['R']; p['T']=Tree(V,F); p['RN']=f4(normals(RR,F)); p['N']=f4(normals(V,F)); p['ao']=blur(edges(F),p['T'].open(V,p['N'],48,.10,.0015),3)
    raw.medians(P['body']['R'],P['body']['RN'],None); b=raw.med.copy(); raw.medians(P['hair']['R'],P['hair']['RN'],None); 
    for i,n in enumerate(raw.names): 
        if n not in ('hair','streak'): raw.med[i]=b[i]
    for part in ('body','hair'):
        p=P[part]; F=p['F']; c,m,_=raw.look(f4(p['R']),p['RN']); L=m.argmax(1); Y=np.log(np.maximum(c@np.array([.3,.59,.11]),6)); E=edges(F); E=E[L[E[:,0]]==L[E[:,1]]]; lm=np.log(np.maximum(raw.med@np.array([.3,.59,.11]),6)); p['low']=np.clip(blur(E,Y-lm[L],70 if part=='body' else 40,.6),-1.2,.9)
    return raw,P
if __name__=='__main__':
    for who in sys.argv[1].split(','):
        t=time.time(); raw,P=prepare(who); print({n:m.round().astype(int).tolist() for n,m in zip(raw.names,raw.med)},time.time()-t)
        import pickle
        for lo,S,k in ((0,2048,int(sys.argv[2]) if len(sys.argv)>2 else 1),(1,512,2)):
            d=bake(who,lo,S,raw,P,k); print(lo,d['R'],len(d['k']),time.time()-t); np.savez(f'{who}_bake{lo}.npz',**{q:(d[q].astype('f2') if q in ('st','low','ao','rn','N','mat') else d[q]) for q in d if q!='keys'},keys=np.array(d['keys']),names=np.array(raw.names),med=raw.med)
