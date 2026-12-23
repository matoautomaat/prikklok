import json,struct,zlib,gzip,numpy as np,collections
d=open('/home/user/prikklok-r2/web/sky/assets/resto_kitchen.pack','rb').read()
if d[:2]==b'\x1f\x8b': d=gzip.decompress(d)
n=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+n]); B=d[28+n:]
def acc(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t={5122:'<i2',5123:'<u2',5120:'i1',5121:'u1',5125:'<u4'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; s=v.get('byteStride') or np.dtype(t).itemsize*w; o=v.get('byteOffset',0)+a.get('byteOffset',0)
    r=np.frombuffer(B[o:o+s*a['count']],'u1').reshape(a['count'],s) if s*a['count']<=len(B)-o else None
    return r[:,:np.dtype(t).itemsize*w].copy().view(t).reshape(-1,w)
for nd in J['nodes']:
    if nd.get('name')!='room': continue
    p=J['meshes'][nd['mesh']]['primitives'][0]['attributes']; P=acc(p['POSITION']).astype(float)*4/8192+[-20,0,0]; N=acc(p['NORMAL']); C=acc(p['COLOR_0']); U=acc(p['TEXCOORD_0'])/65535
    print([(k,J["accessors"][v],J["bufferViews"][J["accessors"][v]["bufferView"]]) for k,v in p.items()][:1], C[:3], C.max(0), P.min(0), P.max(0))
    m=(abs(P[:,0]+25)<.02)&(N[:,0]>120)&(P[:,1]>1.76); print(m.sum())
    q=collections.defaultdict(list)
    for a,c in zip(P[m],C[m]): q[(round(a[1],2),round(a[2],2))].append(tuple(c))
    for k in sorted(q): print(k,q[k])
