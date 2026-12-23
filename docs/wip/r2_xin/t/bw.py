import numpy as np
z=np.load('xin_low.npz'); V=z['body_V']
for y in (.96,.92,.90,.88,.86,.84,.80,.76): 
    m=(np.abs(V[:,1]-y)<.008)&(np.abs(V[:,0])<.2); s=V[m]; f=s[np.abs(s[:,0])>.07]; print(y,'x',s[:,0].max().round(3),'z',s[:,2].min().round(3),s[:,2].max().round(3),'z at side',f[np.argmax(f[:,0])].round(3))
for y in (1.12,1.08,1.04): m=(np.abs(V[:,1]-y)<.008)&(np.abs(V[:,0])<.09); print(y,V[m][:,2].min().round(3),V[m][:,2].max().round(3))
