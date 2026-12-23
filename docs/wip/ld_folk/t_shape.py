import sys; sys.path[:0]=['/home/user/prikklok-lands/art/sky/folk_parts']; sys.dont_write_bytecode=True
import time; from folks import *
for n,f in dict(princess=princess,knight=knight,armour=armour,keeper=keeper,**{f'v{i}':(lambda lo,i=i: visitor(lo,i)) for i in range(4)}).items():
    t=time.time(); 
    try: P,r=f(False); Q,_=f(True); print(n,len(P['F']),len(P['V']),'light',len(Q['F']),'height',P['V'][:,1].max().round(2),P['V'][:,1].min().round(2),round(time.time()-t,1),flush=True)
    except Exception as e: import traceback; traceback.print_exc()
