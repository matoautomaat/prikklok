"""How much light and shadow is painted in: python light.py body.glb bake.npz name 'x0<y..' ; per colour group, brightness (linear) of dark and light places of each baked mask."""
import sys,numpy as np; from glb import *; from scipy.cluster.vq import kmeans2
f,b=sys.argv[1:3]; Z=np.load(b); s=Z['wide'].shape[0]; V,N,U,F,im=read(f); tri,bar=texels(U,F,s); m=tri>=0
c=np.asarray(im.convert('RGB').resize((s,s),Image.BOX),float)[m]/255; lin=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); L=lin@[.2126,.7152,.0722]; ch=c/np.maximum(c.sum(1,keepdims=True),.08); v=c.max(1)
y=spread(V,F,tri,bar)[m][:,1]; n=unit(spread(N,F,tri,bar)[m]); np.random.seed(0); X=np.c_[ch*2.5,v*.6]; cen,_=kmeans2(X[np.random.choice(len(X),15000)],6,minit='++',seed=2); lab=((X[:,None]-cen)**2).sum(2).argmin(1)
M=dict(near=Z['near'][m],wide=Z['wide'][m],bevel=Z['bevel'][m],point=Z['point'][m],sky=Z['sky'][m],height=y,up=n[:,1],front=n[:,2])
print(f,'low/high fifth of each mask: brightness there / median of the material')
for k in range(6):
    g=lab==k
    if g.mean()<.03: continue
    l=L[g]; med=np.median(l); hx='#%02x%02x%02x'%tuple(int(q*255+.5) for q in np.median(c[g],0)); o=[]
    for q,a in M.items(): a=a[g].astype(float); lo,hi=np.quantile(a,(.12,.88)); o.append(f"{q} {np.median(l[a<=lo])/med:.2f}/{np.median(l[a>=hi])/med:.2f}")
    print(f'{hx} {g.mean():.2f} spread5-95 {np.quantile(l,.05)/med:.2f}-{np.quantile(l,.95)/med:.2f} |',' '.join(o))
