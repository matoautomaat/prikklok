"""De Maskerkoning, step 3: bones, weights, normals; writes assets/masker.pack (people.js fetches it when somebody wears him or meets him)"""
from masker_shape import *
import masker_shape as MS, masker_head as MH
from skin import RB, four
from pack3d import pack
BX=RB+[(n,p,A(*q)) for n,p,q in MS.panels()+MS.cloak_bones()+MH.RB_]; ix={b[0]:i for i,b in enumerate(BX)}
def one(name,L):
    """parts to one mesh; points that are the same become one, in the order of use: that packs smaller"""
    V,F,U,N,_=join(L); W=np.zeros((len(V),len(BX))); a=0
    for p in L:
        for b,w in p['W'].items(): W[a:a+len(p['V']),ix[b]]=w
        a+=len(p['V'])
    W=np.maximum(W,0); W/=np.maximum(W.sum(1,keepdims=True),1e-9); key=np.c_[np.round(V*16384),np.round(U*8192),np.round(N*24)].astype(int); _,i,j=np.unique(key,axis=0,return_index=True,return_inverse=True); F=j.ravel()[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; e=np.cross(V[i][F[:,1]]-V[i][F[:,0]],V[i][F[:,2]]-V[i][F[:,0]]); F=F[np.linalg.norm(e,axis=1)>1e-10]
    first=np.full(len(i),1<<30); np.minimum.at(first,F.ravel(),np.arange(F.size)); q=np.argsort(first,kind='stable'); q=q[first[q]<(1<<30)]; back=np.zeros(len(i),int); back[q]=np.arange(len(q)); i=i[q]; F=back[F]; J,w=four(W[i]); return dict(name=name,V=V[i],N=N[i],U=U[i],J=J,W=w,F=i4(F))
def near_head(): return [MH.face(),MH.mask()]
def far_head():
    """seen from afar the mask lies on the big sheet too"""
    m=MH.mask(True); m['U']=put('face',m['U'][:,0],m['U'][:,1]); f=MH.face(True); v=f['V']; k=1-.09*np.clip((v[:,1]-1.375)/.03,0,1)*(v[:,2]>-.02); v[:,::2]=v[:,::2]*k[:,None]; v[:,1]-=.012*(k<.95); f['U']=spot('neck',len(v)); return [f,m]
if __name__=='__main__':
    P=[one('masker_body',MS.near()),one('masker_hair',MH.hair()),one('masker_head',near_head()),one('masker_far',MS.far()+MH.hair(True)+far_head())]
    pack(P,dict(masker=dict(bones=[[n,[b[0] for b in BX].index(p) if p else -1,*[round(float(c),5) for c in q]] for n,p,q in BX])),os.environ.get('PEOPLE_OUT',os.path.join(HERE,'..','..','..','web','sky','assets'))+'/masker.pack')
    print(len(BX),'bones',[(p['name'],len(p['V']),len(p['F'])) for p in P])
