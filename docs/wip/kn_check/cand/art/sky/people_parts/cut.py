"""loose pieces, and cutting them off"""
from look import *
def comps(G,n):
    """number of the piece every point belongs to"""
    p=np.arange(n); 
    while True:
        m=np.minimum(np.minimum(p[G[:,0]],p[G[:,1]]),p[G[:,2]]); o=p.copy()
        for k in range(3): np.minimum.at(p,G[:,k],m)
        while True:
            q=p[p]; 
            if (q==p).all(): break
            p=q
        if (o==p).all(): return p
if __name__=='__main__':
    o=[]
    for who in ('lan','bo'):
        r=np.load(f'{who}_raw.npz'); V=r['V'];G=r['G'];q=np.load(f'{who}_cls.npz'); L=q['L'];names=list(q['names']); N=np.load(f'{who}_vc.npz')['N']
        hair=np.isin(L,[names.index(n) for n in ('hair','bead','streak') if n in names]); hf=hair[G].sum(1)>=2
        c=np.array([SHOW[n] for n in names],'f4')[L] if 0 else None
        for m in (~hf,hf):
            for yaw in (0,60,180): o.append(shot(V,G[m],yaw=yaw,pitch=10,mid=(0,.84,0),sz=.36,W=480,clay=True,back=True))
    sheet('cut.jpg',o,6)
