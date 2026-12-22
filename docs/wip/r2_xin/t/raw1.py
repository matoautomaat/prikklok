from low import *
r=np.load('xin_raw.npz'); V,G=r['V'],r['G']; q=np.load('xin_cls.npz'); C=q['C'].astype('f4')
import time; t=time.time()
o=[shot(V,G,col=C,yaw=y,mid=(0,.91,-.03),sz=.24,W=700,H=760) for y in (0,35,90,145,180,-90)]; print(time.time()-t)
sheet('raw_a.jpg',o,3)
o=[shot(V,G,yaw=y,mid=(0,.91,-.03),sz=.24,W=700,H=760,clay=True) for y in (0,35,90,145,180,-90)]
sheet('raw_b.jpg',o,3)
