"""the colours that are most used in a raw mesh: a picture to choose the classes of cls.py from"""
from look import *; from col import *; from PIL import ImageDraw
rng=np.random.default_rng(1)
for who in ('lan','bo'):
    r=np.load(f'{who}_raw.npz'); V=r['V'];G=r['G'];F=r['F']; N=normals(V,G)
    uvw=np.zeros((len(V),2),'f4'); uvw[G.ravel()]=r['U'][F.ravel()]; C=sample(r['im'],uvw); np.savez(f'{who}_vc.npz',C=C.astype('u1'),N=N)
    ok=(np.abs(N[:,2])>.5)|(N[:,0]>.5); X=lab(C[ok]); X=X[rng.choice(len(X),60000,False)]*[.6,1.6,1.6]; K=X[rng.choice(len(X),28,False)]
    for i in range(25):
        d=((X[:,None]-K[None])**2).sum(2); a=d.argmin(1); K=np.array([X[a==k].mean(0) if (a==k).any() else X[rng.integers(len(X))] for k in range(28)])
    n=np.bincount(a,minlength=28); o=np.argsort(-n); rgb=unlab(K/[.6,1.6,1.6]); im=Image.new('RGB',(28*70,60)); d=ImageDraw.Draw(im)
    for i,k in enumerate(o): d.rectangle([i*70,0,i*70+69,59],fill=tuple(int(x) for x in rgb[k])); d.text((i*70+2,2),'%d,%d,%d\n%d'%(*rgb[k],n[k]//6),fill='white' if rgb[k].sum()<350 else 'black')
    im.save(f'km_{who}.png')
