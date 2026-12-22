import gzip,json,struct,numpy as np
def read(p):
    b=gzip.open(p).read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[20+n+8:]
    T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; K={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t=np.dtype(T[a['componentType']]); k=K[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride',t.itemsize*k)
        return np.lib.stride_tricks.as_strided(np.frombuffer(B,t,offset=o,count=(s*(a['count']-1)+t.itemsize*k)//t.itemsize),(a['count'],k),(s,t.itemsize)).copy()
    out={}
    for m in J['meshes']:
        for q in m['primitives']:
            A={k:acc(v) for k,v in q['attributes'].items()}; out[m['name']]=(A,acc(q['indices']).reshape(-1,3),m.get('extras'))
    return out,J
if __name__=='__main__':
    o,J=read('/home/user/prikklok-r2/web/sky/assets/people.pack'); print({k:(len(v[1]),v[0]['POSITION'].min(0)/8192,v[0]['POSITION'].max(0)/8192) for k,v in o.items()})
