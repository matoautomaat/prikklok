import sys; sys.path.insert(0,sys.path[0]); from glb import read; import numpy as np
A='/home/user/prikklok-kin/web/sky/assets/'
g={**read(A+'people.pack')[0],**read(A+'xin.pack')[0]}
def ray(q,cz=0.02):
    # largest radius from (0,cz) per height and direction
    V=q['V']; F=q['F']; t=np.random.RandomState(0).rand(60000,2); s=np.sqrt(t[:,0]); a=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1); f=F[np.random.RandomState(1).choice(len(F),60000,p=a/a.sum())]
    P=V[f[:,0]]*(1-s)[:,None]+V[f[:,1]]*(s*(1-t[:,1]))[:,None]+V[f[:,2]]*(s*t[:,1])[:,None]; return P
for w in('lan','bo','xin'):
    for k in('head','hair'):
        P=ray(g[f'{w}_{k}']); print(w,k,'   front  side  back  (max r) top',P[:,1].max().round(3))
        for y in np.arange(1.26,1.62,.03):
            q=P[abs(P[:,1]-y)<.012]; 
            if len(q)<9: continue
            r=np.hypot(q[:,0],q[:,2]-.02); th=np.degrees(np.arctan2(abs(q[:,0]),q[:,2]-.02)); f=lambda a,b: r[(th>=a)&(th<b)].max().round(3) if ((th>=a)&(th<b)).any() else '-'
            print('  %.2f'%y,f(0,25),f(65,115),f(155,181))
# backs: how far back the body goes per height, middle and sides
for w in('lan','bo','xin'):
    P=ray(g[f'{w}_body']); J=g[f'{w}_body']
    print(w,'back z:',[(round(y,2),[P[(abs(P[:,1]-y)<.015)&(abs(P[:,0]-x)<.03),2].min().round(3) if ((abs(P[:,1]-y)<.015)&(abs(P[:,0]-x)<.03)).any() else None for x in(-.1,0,.1)]) for y in np.arange(.8,1.3,.07)])
