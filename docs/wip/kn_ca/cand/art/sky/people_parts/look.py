"""quick stills on the processor, to look at every step"""
import sys,numpy as np
from PIL import Image
from kit import *
def shot(V,G,col=None,U=None,F=None,im=None,yaw=0,pitch=0,mid=(0,.5,0),sz=1.,W=500,H=None,N=None,clay=False,back=False,bg=200):
    H=H or W
    S,f,rr,up=view(V,G,yaw,pitch,mid,sz,W,H); id,u,v,z=raster(S,G,W,H); k=np.maximum(id,0)
    if clay:
        N=normals(V,G) if N is None else N; n=at(N,G,k,u,v); d=n@np.array(f); 
        l=np.clip(n@(np.array(f)*.7+rr*-.4+up*.6),0,1)[...,None]*200+40; c=np.repeat(l,3,2)
        if back: c[d<0]=[200,60,60]
    elif im is not None: c=sample(im,at(U,F,k,u,v))
    else: c=at(col,G,k,u,v)
    c=c.copy(); c[id<0]=bg; return c.astype('u1')
def sheet(name,ims,cols): 
    rows=[np.concatenate(ims[i:i+cols],1) for i in range(0,len(ims),cols)]; w=max(r.shape[1] for r in rows); rows=[np.pad(r,((0,0),(0,w-r.shape[1]),(0,0))) for r in rows]; Image.fromarray(np.concatenate(rows)).save(name,quality=88)
