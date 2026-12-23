import sys, numpy as np
src=open('/home/user/prikklok-giants/art/sky/peak.py').read().split("GOL = [np")[0]
import re
src=src.split("hang = {}; plants")[0] if "hang = {}; plants" in src else src
src=src.replace("os.path.abspath(__file__)","'/home/user/prikklok-giants/art/sky/peak.py'"); sys.argv=['x']; g={}
src2=src.split("OUT = {}; H0, H1")[0]; exec(src2,g)
q=g['ROOM']['quarry']; V,T,_=g['skin'](g['rockface'],[q['x']-22,q['x']+22,38,62,q['z']-22,q['z']+22],1.6)
e=np.hypot(V[:,0]-q['x'],V[:,2]-q['z']); m=(e<q['r']-1.5)&(V[:,1]<50); print('quarry skin y', V[m,1].min(), np.median(V[m,1]), V[m,1].max(), m.sum())
