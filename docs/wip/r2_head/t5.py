import sys; sys.path[:0]=['/home/user/prikklok-r2/art/sky/crowd_parts']
import head as H, head_hair as HH, hair_volume as HV, numpy as np
p=H.WHO['g07']; h=HV.Vol(p,True); fin=HV.Vol.finish; HV.Vol.finish=lambda s,*a: None; HH.STYLE[p['style']](h,p); V,F=h.skin(); print(len(F))
for n in (1000,400,190):
    a,b=HV.fewer(V,F,n); print(n,len(b)); 
    for k in range(3): a,b=HV.fewer(a,b,n); print('  again',len(b))
