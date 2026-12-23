# light check of one hair shape, no bake
import sys; sys.path[:0]=['/home/user/prikklok-lands/art/sky','/home/user/prikklok-lands/art/sky/folk_parts']
import folks as m, numpy as np, time
t=time.time(); fn=[f for f in ('visitor2','visitor','visitors') if hasattr(m,f)]; print(fn, [n for n in dir(m) if 'visit' in n])
