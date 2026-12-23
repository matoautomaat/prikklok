from asami_shape import *; import asami_head as AH
G=AH.dense(); V=G.reshape(-1,3)
for y in np.arange(1.20,1.56,.02):
    m=np.abs(V[:,1]-y)<.006
    if m.any(): print(round(y,2),'x',round(np.abs(V[m,0]).max(),3),'z',round(V[m,2].min(),3),round(V[m,2].max(),3))
print(V.max(0),V.min(0))
