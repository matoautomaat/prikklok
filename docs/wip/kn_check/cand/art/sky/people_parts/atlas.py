"""all pieces of one character on one map: uv for every corner"""
from low import *; import own, charts, sys, time
def pieces(who,lo):
    q=np.load(who+'_low.npz'); s='_lo' if lo else ''; o=[]
    for k in ('body','hair'): o.append(dict(k=k,V=q[f'{k}{s}_V'],F=q[f'{k}{s}_F'],S=np.zeros((len(q[f'{k}{s}_V']),2)),W=None))
    for k,f in own.OWN[who].items(): p=f(lo); o.append(dict(k=k,V=f4(p['V']),F=i4(p['F']),S=p['S'],W=p['W']))
    if lo: V,F,N,FN=make(who,True); o.append(dict(k='head',V=f4(np.r_[V,N]),F=i4(np.r_[F,FN if FN.min()>=len(V) else FN+len(V)]),S=np.zeros((len(V)+len(N),2)),W=None))
    return o
def weld(V,F):
    """the same place = the same point, just for finding neighbours"""
    _,i=np.unique(np.round(V*2e4).astype('i8'),axis=0,return_inverse=True); return i.ravel()[F]
if __name__=='__main__':
    for who in sys.argv[1].split(','):
        for lo in ([int(sys.argv[2])] if len(sys.argv)>2 else (0,1)):
            P=pieces(who,lo); V=[];F=[];K=[];S=[];n=0
            for i,p in enumerate(P): V.append(p['V']);F.append(p['F']+n);K.append(np.full(len(p['F']),i));S.append(p['S']);n+=len(p['V'])
            V=np.concatenate(V);F=np.concatenate(F);K=np.concatenate(K);S=np.concatenate(S); t0=time.time(); print(who,lo,len(V),len(F),{p['k']:len(p['F']) for p in P})
            C=(V[F].mean(1)); N=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-20); T=Tree(V,F); ao=T.open(C,N,32,.25,.002)
            sc=np.clip(.30+.9*ao,.35,1.); hair=K==1; sc[hair]*=.85; y=C[:,1]; sc*=np.where((np.abs(C[:,0])>.40),1.15,1); sc=sc*np.where((~hair)&(y>.95)&(C[:,2]>0),1.12,1.)
            w=weld(V,F); c=charts.segment(V[np.r_[0:len(V)]],w if 0 else F,.42 if not lo else .3,14 if not lo else 6,K)
            # own ribbons and lathes: the two faces apart
            print('pieces',c.max()+1,time.time()-t0); m=.0022 if not lo else .006; u=charts.unwrap(V,F,c,sc,m); print('uv',u.min(),u.max(),time.time()-t0)
            e=u[:,1:]-u[:,:1]; A=np.abs(e[:,0,0]*e[:,1,1]-e[:,0,1]*e[:,1,0]).sum()/2; neg=((e[:,0,0]*e[:,1,1]-e[:,0,1]*e[:,1,0])>0).mean(); print('used',A,'flipped',neg)
            np.savez(f'{who}_uv{lo}.npz',V=V,F=F,K=K,S=S,u=u,c=c,keys=np.array([p['k'] for p in P]))
            W=1400; im=Image.new('RGB',(W,W),(30,30,34)); from PIL import ImageDraw; d=ImageDraw.Draw(im); r=np.random.RandomState(3); col=r.randint(70,240,(c.max()+1,3))
            for f in range(len(F)): d.polygon([tuple(x) for x in u[f]*W],fill=tuple(int(q) for q in col[c[f]]))
            im.save(f'uv_{who}{lo}.png')
