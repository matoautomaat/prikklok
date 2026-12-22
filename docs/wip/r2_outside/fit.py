# the camera of the 360 picture and the real sizes of the front, from its own lines. px, py of the 6000 x 3000 picture
import numpy as np
from scipy.optimize import least_squares
W,H=6000,3000; lon=lambda px:(px/W-.5)*2*np.pi; lat=lambda py:(.5-py/H)*np.pi
# upright lines of the front: px, eave underside (white board under the gutter) py, bottom of the windows (top of the sill) py, ground py   (None = hidden)
L=[('south end',1625,1442,1535+0,None),('s7',1690,None,None,None),('door S',2118,1427,1553,None),('door N',2262,1412,1563+0,None),('n1',2392,1411,1566,None),('n3 post',2520,None,1567,None),('north end',2985,1395,None,None)]
def f(p):
    w,xc,zc,hc,ys,ye=p[:6]; z=p[6:]; r=[]
    for (n,px,pe,ps,pg),zz in zip(L,z):
        dx,dz=xc,zc-zz; a=w+np.arctan2(dz,dx); r.append((a-lon(px))*1); d=np.hypot(dx,dz)
        if pe: r.append(np.arctan2(ye-hc,d)-lat(pe))
        if ps: r.append(np.arctan2(ys-hc,d)-lat(ps))
    return r+[(z[0]-8.7)*.05,(ys-1.0)*.2,(z[-1]+8.7)*.05]
best=None
for x in (6,9,12):
  for zc in (-8,-3,2):
    for w in (-1.2,-.6,0):
      r=least_squares(f,[w,x,zc,1.7,1.0,2.85,8.7,7.7,2,.4,-1.4,-3,-8.7]); best=r if best is None or r.cost<best.cost else best
print('cost',best.cost); print('w xc zc hc sill eave',best.x[:6].round(3)); print({l[0]:round(z,2) for l,z in zip(L,best.x[6:])}); print(np.round(np.degrees(best.fun),2))
