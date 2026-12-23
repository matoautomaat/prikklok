import sys; sys.path[:0]=['/home/user/prikklok-lands/art/sky/folk_parts']; sys.dont_write_bytecode=True
import folks, spooks, inspect, kit
import body, numpy as np
from kit import Figure
seen=[]
orig=Figure.add
def add(self,V,F,*a,**k):
    fr=inspect.stack(); n=[f for f in fr if f.filename.endswith(('folks.py','spooks.py')) and f.function not in('side','<lambda>')]; fn=[f.function for f in fr[1:5]]
    seen.append((n[0].lineno if n else 0, fn[-1] if 0 else [x for x in fn if x not in('side','both','<listcomp>','<lambda>')][0], len(F))); return orig(self,V,F,*a,**k)
Figure.add=add
folks.finish=lambda p,*a,**k: p
try: spooks.finish=lambda p,*a,**k: p
except Exception: pass
for who in sys.argv[1].split(','):
    for lo in ((0,1) if len(sys.argv)<3 else (int(sys.argv[2]),)):
        seen.clear(); f=getattr(folks,who.rstrip('0123'),None) or getattr(spooks,who); 
        try: f(lo,int(who[-1])) if who[-1].isdigit() else f(lo)
        except Exception as e: print('E',e)
        t={}
        for l,fn,n in seen: t[(l,fn)]=t.get((l,fn),0)+n
        print(who,'lo' if lo else 'near',sum(t.values()),' '.join(f'{l}:{fn}={n}' for (l,fn),n in t.items()))
