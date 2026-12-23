import sys; H='/tmp/claude-0/s/315604982439/scratchpad/gi_high'; sys.path[:0]=[H+'/py','/home/user/prikklok-giants/art/sky/beasts']
import numpy as np, _raw; o=_raw.pack
def pk(uv,F,isl,k,gap=.006):
    a=np.array([np.ptp(uv[isl==i].reshape(-1,2),axis=0).max() for i in range(k)]); c=np.bincount(isl); print('islands',k,'biggest',np.sort(a)[-6:],'nan',np.isnan(a).sum(),'tris of them',c[np.argsort(a)[-6:]],'small',(c<4).sum()); return o(uv,F,isl,k,gap)
_raw.pack=pk; import donderwiek
