"""quick.py <id> [tall] : a fast look at the raw shape (no unwrapping): perspective from the player, 3/4, side, back, and black against the light."""
import sys, os, runpy, numpy as np, time
W='/tmp/claude-0/s/315604982439/scratchpad/gi_deep/w/art/sky/beasts'; sys.path.insert(0, W); os.chdir(W)
import _raw, kit
from PIL import Image
got={}; _raw.raw=lambda name, build, **k: got.update({name: build}); _raw.make=lambda *a, **k: None; kit.make=lambda *a, **k: None; _raw.part=lambda *a, **k: (lambda p,c: np.zeros(len(p)))
runpy.run_path(f'{W}/{sys.argv[1]}.py'); t0=time.time(); (name, build), = got.items(); b=_raw.Beast(name, .011); build(b); u=_raw.unit
V,F=b.surface(); parts=[('flesh',V,F,None,None)]
for e in b.eyes: b.eyeball(e); print('eye', np.round(e['at'],3), 'open', round(e['w'],3), round(e['h'],3), 'r', e['r'])
tri=len(F)
for p in b.parts: parts.append((p['name'],p['V'],p['F'],p['Q'],p['skin'])); tri+=len(p['F'])
P,N,C,E=[],[],[],[]; names=list(b.skins); base=np.array([b.skins[k]['base'] for k in names]); deep=np.array([b.skins[k]['deep'] for k in names])
for nm,V,F,Q,sk in parts:
    a,c,d=(V[F[:,i]] for i in range(3)); nn=u(np.cross(c-a,d-a)); ar=np.linalg.norm(np.cross(c-a,d-a),axis=1)/2; k=np.maximum(1,np.ceil(ar/(.0032**2)*1.6)).astype(int); f=np.repeat(np.arange(len(F)),k); R=np.random.default_rng(1).random((len(f),2)); m=R.sum(1)>1; R[m]=1-R[m]; w=np.c_[1-R.sum(1),R]; p=(V[F[f]]*w[...,None]).sum(1); n=nn[f]; q=(Q[F[f]]*w[...,None]).sum(1) if Q is not None else np.zeros((len(p),2))
    if sk is None: _,K=b.field(p,True); col=K@base
    elif sk=='eye': col=np.where((np.hypot(q[:,0]/.36,q[:,1])<.55)[:,None],[.1,.03,.03],[.5,1,.7] if 'krakel' in sys.argv[1] else [1,.65,.2]) if nm=='eye' else 0
    else: col=np.repeat(base[names.index(sk)][None],len(p),0)
    if sk!='eye':
        for op in b.ops:
            if op[0]=='patch' and (op[3] is None or nm in (op[3] if isinstance(op[3],(list,tuple)) else [op[3]])): g=np.clip(op[1](p,n,q),0,1)*op[4]; col=col+(op[2]-col)*g[:,None]
    P.append(p);N.append(n);C.append(col)
P,N,C=map(np.concatenate,(P,N,C)); lo,hi=P.min(0),P.max(0); tall=float(sys.argv[2]) if len(sys.argv)>2 else 6.5; k=tall/hi[1]; print('size m', np.round((hi-lo)*k,1), 'triangles raw', tri, 'z', np.round(lo[2]*k,1), np.round(hi[2]*k,1), f'{time.time()-t0:.0f}s')
P=P*k; man=np.random.default_rng(2).random((60000,3)); h=man[:,0]*1.75; a=man[:,1]*6.283; r=np.where(h>1.45,.15,np.where(h>.8,.24,.17)); M=np.c_[np.cos(a)*r,h,np.sin(a)*r]; Mn=np.c_[np.cos(a),a*0,np.sin(a)]
def view(yaw,dist,eye,aim,fov=40,S=460,black=False,at=(2.6,4)):
    c,s=np.cos(yaw),np.sin(yaw); rot=lambda p: np.c_[p[:,0]*c+p[:,2]*s,p[:,1],p[:,2]*c-p[:,0]*s]; X=np.r_[rot(P),M+[at[0],0,at[1]]]; n=np.r_[rot(N),Mn]; col=np.r_[C,np.repeat([[.7,.2,.15]],len(M),0)]
    d=u(np.array([0,aim-eye,-dist],float)); up=u(np.cross(np.cross(d,[0,1,0]),d)); rt=np.cross(d,up); q=X-[0,eye,dist]; z=q@d; f=S/2/np.tan(np.radians(fov/2)); x=(q@rt/z*f+S/2).astype(int); y=(S/2-q@up/z*f).astype(int); im=np.full((S,S,3),.80 if black else .74); ok=(x>=1)&(x<S-1)&(y>=1)&(y<S-1)&(z>.3); 
    li=.35+.65*np.clip(n@u(np.array([-.5,.8,.5])),0,1)+.12*np.clip(n@[.8,0,-.5],0,1); hot=np.clip((col[:,0]-col[:,2]-.35)*3,0,1); li=np.maximum(li,hot); sh=col*li[:,None]*1.1 if not black else np.where((hot>.5)[:,None],col,.04)
    o=np.nonzero(ok)[0]; o=o[np.argsort(-z[o])]
    for dx,dy in ((1,0),(0,1),(1,1),(0,0)): im[y[o]+dy-0,x[o]+dx]=np.clip(sh[o],0,1)
    return (im*255).astype('u1')
ims=[view(.55,14,1.7,3),view(1.57,15,1.7,2.8),view(0,11,1.7,3.1),view(.35,6.5,2.2,3.2,40,at=(1.8,2.6)),view(3.7,15,2.5,2.8),view(.6,15,1.0,3,black=True)]
Image.fromarray(np.vstack([np.hstack(ims[:3]),np.hstack(ims[3:])])).save(f'/tmp/claude-0/s/315604982439/scratchpad/gi_deep/out/{sys.argv[1]}_quick.jpg',quality=86)
