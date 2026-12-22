from rd import read; import numpy as np
o,J=read('/home/user/prikklok-r2/web/sky/assets/people.pack')
for w in('lan','bo'):
    A,F,_=o[w+'_head']; V=A['POSITION']/8192.
    E=np.r_[F[:,:2],F[:,1:],F[:,[2,0]]]; 
    def cut(ax,val,sel):
        a,b=V[E[:,0]],V[E[:,1]]; t=(val-a[:,ax])/np.where(b[:,ax]==a[:,ax],1e9,b[:,ax]-a[:,ax]); k=(t>=0)&(t<=1); return (a+(b-a)*t[:,None])[k]
    print(w)
    for y in np.arange(1.20,1.51,.02):
        P=cut(1,y,None); c=P[np.abs(P[:,0])<.006]; s=P[np.abs(P[:,2]+.0)<.03]; s=s[np.abs(s[:,0])<.112]; print(round(y,3),'zf %.3f zb %.3f  x %.3f'%(c[:,2].max() if len(c) else 0,c[:,2].min() if len(c) else 0,np.abs(s[:,0]).max() if len(s) else 0))
for n in('lan_hair','bo_hair'): V=o[n][0]['POSITION']/8192.; print(n,[ (round(y,2),np.round(V[np.abs(V[:,1]-y)<.02][:,[0,2]].min(0),3).tolist(),np.round(V[np.abs(V[:,1]-y)<.02][:,[0,2]].max(0),3).tolist()) for y in np.arange(1.25,1.6,.05)])
