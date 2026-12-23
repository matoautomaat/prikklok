import sys, numpy as np; sys.path.insert(0,'/home/user/prikklok-kin/art/sky/beasts'); import _raw
_raw.raw=lambda *a,**k:None; _raw.make=lambda *a,**k:None; _raw.part=lambda *a,**k:(lambda p,c:np.zeros(len(p)))
import oeli
for n,f in (('oeli_a',oeli.young),('oeli_b',oeli.grown)):
    b=_raw.Beast(n,.016); f(b); V,F=b.surface(); print(n,'flesh',len(F),'parts',len(b.parts),'tri',sum(len(p['F']) for p in b.parts), V.min(0).round(3), V.max(0).round(3)); A=np.concatenate([p['V'] for p in b.parts]); print('  parts box',A.min(0).round(3),A.max(0).round(3))
    for e in b.eyes: b.eyeball(e); print('  eye',e['at'].round(3),'open',round(e['w'],3),round(e['h'],3),'r',e['r'])
    N=b.slope(V)
    for i,op in enumerate(b.ops):
        if op[0]=='patch':
            _,fn,col,on,much=op; P=V if on in('flesh',None) else np.concatenate([p['V'] for p in b.parts if p['name'] in (on if isinstance(on,list) else [on])]); Q=np.zeros((len(V),2)) if on in('flesh',None) else np.concatenate([p['Q'] for p in b.parts if p['name'] in (on if isinstance(on,list) else [on])]); M=N if on in('flesh',None) else np.tile([0,0,1.],(len(P),1)); k=np.clip(fn(P,M,Q),0,1); print('  patch',i,on if isinstance(on,str) else on[0],'share %.2f'%k.mean(), 'nan!' if np.isnan(k).any() else '')
