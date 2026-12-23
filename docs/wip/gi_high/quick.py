"""quick.py <id>: the shape without unwrapping or paint, in some seconds: front, side, three quarters, face"""
import sys, os, time; H='/tmp/claude-0/s/315604982439/scratchpad/gi_high'; sys.path[:0]=[H+'/py','/home/user/prikklok-giants/art/sky/beasts']
import numpy as np, _raw; from PIL import Image, ImageDraw
got={}; _raw.raw=lambda n,f,**k: got.update({n:f}); _raw.make=lambda *a,**k: None; __import__(sys.argv[1]); u=_raw.unit
for n,f in got.items():
    b=_raw.Beast(n,.014); f(b); Vs,Fs,Cs=[],[],[]; o=0
    def add(V,F,c):
        global o; Vs.append(V); Fs.append(F+o); Cs.append(np.broadcast_to(c,(len(F),3)) if np.ndim(c)<2 else c); o+=len(V)
    if b.masses: V,F=b.surface(); _,W=b.field(V[F].mean(1),True); add(V,F,W@np.array([k['base'] for k in b.skins.values()])); print('flesh',len(F))
    for e in b.eyes: b.eyeball(e); print('eye w h',round(e['w'],3),round(e['h'],3))
    num={}
    for p in b.parts: add(p['V'],p['F'],np.array([1,.9,.5]) if p['skin']=='eye' else b.skins[p['skin']]['base']); num[p['name']]=num.get(p['name'],0)+len(p['F'])
    print(num,'hard',sum(num.values()))
    V=np.concatenate(Vs); F=np.concatenate(Fs); C=np.concatenate(Cs); lo,hi=V.min(0),V.max(0); print('from',lo.round(2),'to',hi.round(2))
    fn=u(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])); lit=(C.max(1)>.95)&(C.min(1)<.62)|((C>.8).all(1))
    def view(yaw,pitch,mid,w,S=620,Hh=560):
        a,p=np.radians([yaw,pitch]); r=np.array([np.cos(a),0,-np.sin(a)]); d=np.array([np.sin(a)*np.cos(p),np.sin(p),np.cos(a)*np.cos(p)]); up=np.cross(d,r); k=S/w; X=np.c_[(V-mid)@r*k+S/2,Hh/2-(V-mid)@up*k]; z=(V@d)[F].mean(1); ok=np.nonzero(fn@d>0)[0]; ok=ok[np.argsort(z[ok])]
        im=Image.new('RGB',(S,Hh),(150,160,180)); D=ImageDraw.Draw(im); l=.75+1.3*np.clip(fn@u(d+np.array([.3,.9,0])+r*.4),0,1)**2; c=np.where(lit[:,None],C,C*l[:,None]*1.25); c=(np.clip(c,0,1)*255).astype(int)
        for i in ok: D.polygon([tuple(X[j]) for j in F[i]],fill=tuple(c[i]))
        D.text((4,4),f'{yaw} {pitch}',fill=(0,0,0)); return im
    m=(lo+hi)/2; w=(hi-lo).max()*1.05; head=np.array(b.eyes[0]['at'])*[0,1,1] if b.eyes else np.array([0,.9*hi[1],.1]); ims=[view(0,0,m,w),view(90,0,m,min(w,1.6)),view(35,-8,m,w*.8),view(25,-12,head,.7),view(0,-20,head-[0,.05,0],.9),view(180,5,m,w)]
    out=Image.new('RGB',(620*3,1120)); [out.paste(i,((j%3)*620,j//3*560)) for j,i in enumerate(ims)]; out.save(f'{H}/shots/{n}_quick.jpg',quality=85)
