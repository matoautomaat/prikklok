import sys; sys.path[:0]=['/home/user/prikklok-lands/art/sky/folk_parts']; sys.dont_write_bytecode=True
from body import *
p=Figure(); shoes(p,False,3,.9,tris=50,curl=.02); P=p.done(); print(P['V'].min(0),P['V'].max(0),len(P['F']))
V,F=nets(lambda P: ball(P,(.088,.05,.05),.04),(0,-.02,-.05),(.2,.15,.15),30); print(V.min(0),V.max(0))
