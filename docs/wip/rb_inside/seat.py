# is the chair a closed shape? every edge must have two triangles (points on the same place count as one)
import re,sys,numpy as np
s=open('/home/user/prikklok/art/sky/resto_in.py').read()
i=s.index('def round_('); src=s[i:s.index('\ndef ',i+5)]
class P:
    def add(self,V,N,U,F,a): self.V,self.F=np.asarray(V),np.asarray(F)
A3=lambda *a: np.array(a,float); env=dict(np=np,A3=A3,uvs=lambda r,a,b:np.stack([a,b],1)); exec(src,env)
for om in ((),):
    p=P(); env['round_'](p,(0,0,0),(.23,.05,.22),.02,'x',omit=om); k=np.unique(p.V.round(5),axis=0,return_inverse=True)[1].ravel()[p.F]; e={}
    for t in k:
        for a,b in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): e[tuple(sorted((a,b)))]=e.get(tuple(sorted((a,b))),0)+1
    n=np.cross(p.V[p.F[:,1]]-p.V[p.F[:,0]],p.V[p.F[:,2]]-p.V[p.F[:,0]]); m=p.V[p.F].mean(1); print('triangles',len(k),'open edges',sum(v!=2 for v in e.values()),'inside out',int(((n*m).sum(1)<=0).sum()))
