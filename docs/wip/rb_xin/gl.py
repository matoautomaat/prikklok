"""read a pack / glb into plain arrays"""
import json,struct,gzip,numpy as np
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
    n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i,norm=True):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t=np.dtype(CT[a['componentType']]); c=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride') or t.itemsize*c
        r=np.frombuffer(B,'u1',s*(a['count']-1)+t.itemsize*c,o); r=np.lib.stride_tricks.as_strided(r,(a['count'],t.itemsize*c),(s,1)).copy().view(t).reshape(-1,c)
        return r
    return J,B,acc
