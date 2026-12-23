from low import *; import xin_head as XH, time
from scipy import ndimage as nd
t=time.time(); p=XH.parts(); V,F=p['hair'][1:]; T=Tree(V,F); H0=np.array([0,1.43,-.006])
th=np.radians(np.arange(-180,180,3.)); ph=np.radians(np.arange(-60,91,3.)); TH,PH=np.meshgrid(th,ph); D=np.stack([np.sin(TH)*np.cos(PH),np.sin(PH),np.cos(TH)*np.cos(PH)],-1).reshape(-1,3)
d,h=T.rays(f4(H0+D*.4),f4(-D),.4); R=np.where(h>=0,.4-d,np.nan).reshape(TH.shape); np.savez('t_vol.npz',R=R)
np.set_printoptions(linewidth=250,precision=0,suppress=True)
print('az',np.degrees(th)[60::5]); 
for i in range(0,len(ph),3): print(int(np.degrees(ph[i])),(R[i,60::5]*1000), (R[i,55::-10]*1000))
s,f=p['skin'][1:]; print(s.min(0),s.max(0)); e=p['ear'][1]; print('ear',e.min(0),e.max(0)); 
fV,fF=XH.dense(p['skin'][1],p['skin'][2]); T2=Tree(fV,fF); d,h=T2.rays(f4(H0+D*.4),f4(-D),.4); R2=np.where(h>=0,.4-d,np.nan).reshape(TH.shape); print('skull')
for i in range(0,len(ph),3): print(int(np.degrees(ph[i])),(R2[i,60::5]*1000))
print(time.time()-t)
