import sys; sys.path[:0]=['/home/user/prikklok-lands/art/sky/folk_parts']; sys.dont_write_bytecode=True
import time; from spooks import *
for n in (sys.argv[1].split(',') if len(sys.argv)>1 else 'lantern lady imp butler follower dragon plait'.split()):
    t=time.time(); f=globals()[n]
    try: P,r=f(False); Q,_=f(True); print(n,len(P['F']),len(P['V']),'light',len(Q['F']),'height',P['V'][:,1].max().round(2),P['V'][:,1].min().round(2),'nan',np.isnan(P['V']).sum(),round(time.time()-t,1),flush=True)
    except Exception as e: import traceback; traceback.print_exc()
