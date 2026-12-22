from warp import *
r=np.load('xin_raw.npz'); V=r['V']; x,y,z=V.T
for a,b in ((.008,.03),(.03,.06),(-.03,-.008),(-.06,-.03)): m=(x>a)&(x<b)&(y>.96); h=np.histogram(y[m],np.arange(.980,1.0011,.002))[0]; print(a,b,h)
q=np.load('xin_rig.npz'); H=q['head_V']; N=q['neck_V']; hr=q['hair_V']
for h in (1.20,1.22,1.24,1.26,1.28,1.30,1.32,1.34,1.40,1.46,1.50): 
    m=np.abs(H[:,1]-h)<.006; v=H[m]; w=hr[np.abs(hr[:,1]-h)<.006]; print(h,'skin x',v[:,0].min().round(3) if m.any() else '',v[:,0].max().round(3) if m.any() else '','z',v[:,2].min().round(3) if m.any() else '',v[:,2].max().round(3) if m.any() else '','hair z',(w[:,2].min().round(3),w[:,2].max().round(3)) if len(w) else '')
print('neck',N.min(0),N.max(0))
b=q['body_V']; m=(b[:,1]>1.15)&(np.abs(b[:,0])<.10); 
for h in (1.16,1.19,1.21,1.23,1.25): v=b[m&(np.abs(b[:,1]-h)<.005)]; print('body',h,v[:,0].min().round(3),v[:,0].max().round(3),v[:,2].min().round(3),v[:,2].max().round(3)) if len(v) else 0
