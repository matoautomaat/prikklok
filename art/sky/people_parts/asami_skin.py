"""Asami, step 3: bones, weights, normals; writes assets/asami.pack (people.js fetches it when somebody wears her or meets her)"""
from asami_shape import *
import asami_shape as SH_, asami_hair as HA, asami_head as AH
from skin import RB, four
from pack3d import pack
BX=RB+[(n,p,A(*q)) for n,p,q in SH_.panels()+HA.BONES+[('x_two','fingers_r',tuple(A(-1,1,1)*(KNU+A(0,-.001,-.016))))]]; ix={b[0]:i for i,b in enumerate(BX)}
def one(name,L):
    """parts to one mesh; points that are the same become one"""
    V,F,U,N,_=join(L); W=np.zeros((len(V),len(BX))); a=0
    for p in L:
        for b,w in p['W'].items(): W[a:a+len(p['V']),ix[b]]=w
        a+=len(p['V'])
    W=np.maximum(W,0); W/=np.maximum(W.sum(1,keepdims=True),1e-9); key=np.c_[np.round(V*16384),np.round(U*8192),np.round(N*24)].astype(int); _,i,j=np.unique(key,axis=0,return_index=True,return_inverse=True); F=j.ravel()[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; o=np.argsort(np.argsort(F.ravel().astype(int),kind='stable'),kind='stable')
    first=np.full(len(i),1<<30); np.minimum.at(first,F.ravel(),np.arange(F.size)); q=np.argsort(first,kind='stable'); q=q[first[q]<(1<<30)]; back=np.zeros(len(i),int); back[q]=np.arange(len(q)); i=i[q]; F=back[F]; J,w=four(W[i]); return dict(name=name,V=V[i],N=N[i],U=U[i],J=J,W=w,F=i4(F))          # in the order of use: that packs smaller
def head(lo=False): v,f,n=AH.face(1500,lo); return dict(k='face',V=v.astype('f8'),F=f,U=AH.uv(v),N=n,W={'head':np.ones(len(v))})
if __name__=='__main__':
    H=HA.parts(); h=head(True); h['U']=put('face',h['U'][:,0],h['U'][:,1]); f=head()
    P=[one('asami_body',SH_.near()),one('asami_hair',H),one('asami_head',[f]),one('asami_far',SH_.far()+HA.parts(True)+[h])]
    pack(P,dict(asami=dict(bones=[[n,[b[0] for b in BX].index(p) if p else -1,*[round(float(c),5) for c in q]] for n,p,q in BX])),os.environ.get('PEOPLE_OUT',os.path.join(HERE,'..','..','..','web','sky','assets'))+'/asami.pack')
    np.savez('asami_pack.npz',**{f"{p['name']}_{k}":p[k] for p in P for k in 'VNUJWF'}); print(len(BX),'bones',[(p['name'],len(p['V']),len(p['F'])) for p in P])
