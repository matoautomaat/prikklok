import sys; sys.path.insert(0,'/home/user/prikklok-kin/art/sky/beasts'); sys.dont_write_bytecode=True
import numpy as np, _raw, lotil, inspect
K=[c for n,c in inspect.getmembers(_raw,inspect.isclass) if hasattr(c,'eyeball')][0]
unit=_raw.unit
MADE={}
def openings(fn, at, r, look):
    if fn not in MADE: MADE[fn]=K('t') if len(inspect.signature(K.__init__).parameters)>1 else K(); fn(MADE[fn])
    b=MADE[fn]; at=np.array(at,float); n=unit(np.array(look,float)); side=unit(np.cross([0,1,0],n)); up=np.cross(n,side); w=[]
    for ax in (side,up,-side,-up):
        t=np.radians(np.arange(4,140,2)); p=at+r*(np.cos(t)[:,None]*n+np.sin(t)[:,None]*ax); i=np.nonzero(b.field(p)<0)[0]; w.append(int(np.degrees(t[i[0]])) if len(i) else 999)
    return w
print('outer up inner down')
for a in [((.070,.512,.484),.117,(.60,.02,1)),((.078,.512,.478),.117,(.60,.02,1)),((.082,.512,.474),.117,(.72,.02,1)),((.086,.512,.476),.110,(.66,.02,1)),((.090,.512,.478),.106,(.70,.02,1)),((.094,.514,.480),.102,(.75,.03,1))]: print('young',a,openings(lotil.young,*a))
for a in [((.092,.434,.594),.108,(.58,0,1)),((.098,.434,.588),.106,(.66,0,1)),((.100,.436,.590),.102,(.70,0,1))]: print('grown',a,openings(lotil.grown,*a))
