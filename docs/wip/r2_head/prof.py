import sys,time; sys.path[:0]=['/home/user/prikklok-r2/art/sky/crowd_parts']
import head as H, head_hair as HH, hair_volume as HV
w=sys.argv[1]; p=H.WHO[w]; h=HV.Vol(p,False); fin=HV.Vol.finish; HV.Vol.finish=lambda s,*a: None
t=time.time(); HH.STYLE[p['style']](h,p); print('style',time.time()-t, len(h.L)); t=time.time(); D,o,c=h.field(); print('field',D.shape,time.time()-t,flush=True); t=time.time(); V,F=HV.skin_of(D,o,c); print('skin_of',len(F),time.time()-t,flush=True); t=time.time(); V,F=h.skin(); print('skin',len(F),time.time()-t,flush=True); t=time.time(); a,b=HV.fewer(V,F,1000); print('fewer',len(b),time.time()-t,flush=True)
t=time.time(); fin(h,(V,F)); print('finish',time.time()-t)
