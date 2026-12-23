import numpy as np; from low import *; from PIL import Image
z=np.load('xin_uv0.npz'); V,F,K,u,keys=z['V'],z['F'],z['K'],z['u'],[str(k) for k in z['keys']]; im=np.asarray(Image.open(REPO+'/web/sky/assets/people/xin_0.webp').convert('RGBA')).astype(int); print(im.shape,keys)
c=V[F].mean(1); m=np.flatnonzero((c[:,1]>1.235)&(np.abs(c[:,0])<.08)&(K==keys.index('body'))); uc=u[m].mean(1); px=im[np.clip((uc[:,1]*2048).astype(int),0,2047),np.clip((uc[:,0]*2048).astype(int),0,2047)]
for a in np.argsort(-px[:,:3].sum(1))[:14]: print(c[m[a]].round(3),px[a],(u[m[a]].max(0)-u[m[a]].min(0))*2048)
d=np.load('xin_bake0.npz'); names=[str(x) for x in d['names']]; X=d['X']; q=(X[:,1]>1.24)&(np.abs(X[:,0])<.08)&(d['k']==0)&(X[:,2]<0); mt=d['mat'].astype('f4')[q]; print(names,mt.mean(0).round(3)); w=mt.argmax(1); print(np.bincount(w,minlength=len(names)))
