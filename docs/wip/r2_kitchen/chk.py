import sys; p='/home/user/prikklok-r2/art/sky/resto_kitchen.py'; __file__=p
sys.path.insert(0,'/home/user/prikklok-r2/art/sky')
import gzip, struct, json, numpy as np
b=gzip.open('/home/user/prikklok-r2/web/sky/assets/resto_kitchen.pack').read(); n=struct.unpack('<I',b[12:16])[0]; js=json.loads(b[20:20+n]); B=b[20+n+8:]
def acc(i):
    a=js['accessors'][i]; v=js['bufferViews'][a['bufferView']]; t={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5126:'<f4'}[a['componentType']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; st=v.get('byteStride') or np.dtype(t).itemsize*k; o=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.stack([np.frombuffer(B,t,1,o+j*np.dtype(t).itemsize) if False else np.ndarray((a['count'],),t,B,o+j*np.dtype(t).itemsize,(st,)) for j in range(k)],1).astype(float)
for m in js['meshes']:

    continue
    A=m['primitives'][0]['attributes']; P=acc(A['POSITION'])*4/8192+[-20,0,0]; C=acc(A['COLOR_0']); N=acc(A['NORMAL'])
    for nm,sel in (('north',(abs(P[:,2]+5.1)<.01)&(N[:,2]>100)),('west',(abs(P[:,0]+25)<.01)&(N[:,0]>100)),('east',(abs(P[:,0]+15.2)<.01)&(N[:,0]<-100))):
        for y in sorted(set(P[sel][:,1].round(2))): q=sel&(abs(P[:,1]-y)<.006); print(nm,y,q.sum(),C[q].mean(0).round(),C[q][:,0].min())
m=js['meshes'][0]; A=m['primitives'][0]['attributes']; P=acc(A['POSITION'])*4/8192+[-20,0,0]; C=acc(A['COLOR_0']); N=acc(A['NORMAL']); print(P.min(0),P.max(0),N.min(0),N.max(0),C.max(0))
for nm,sel in (('north',(abs(P[:,2]+5.1)<.02)&(N[:,2]>100)),('west',(abs(P[:,0]+25)<.02)&(N[:,0]>100)),('east',(abs(P[:,0]+15.2)<.02)&(N[:,0]<-100))):
    print(nm, sel.sum()); 
    for y in sorted(set(P[sel][:,1].round(1))): q=sel&(abs(P[:,1]-y)<.06); print(nm,y,q.sum(),C[q].mean(0).round(),C[q][:,0].min())
a=js['accessors'][A['POSITION']]; print(a, js['bufferViews'][a['bufferView']])
raw=np.frombuffer(B,'<i2',a['count']*4,js['bufferViews'][a['bufferView']]['byteOffset']).reshape(-1,4); print(raw.min(0),raw.max(0))
q=(abs(P[:,2]+5.1)<.02)&(N[:,2]>100)&(abs(P[:,1]-2.74)<.06); print(np.c_[P[q][:,0].round(2),P[q][:,1].round(2),C[q][:,0]][:44].tolist())
