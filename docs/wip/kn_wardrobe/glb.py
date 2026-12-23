"""reads a .pack (gzipped GLB, quantised as pack3d.py writes it) to numpy"""
import gzip, json, struct, numpy as np
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def read(p):
    b=open(p,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t=np.dtype(CT[a['componentType']]); w=N[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',t.itemsize*w)
        r=np.frombuffer(B,np.uint8,count=st*(a['count']-1)+t.itemsize*w,offset=o); r=np.lib.stride_tricks.as_strided(r,(a['count'],t.itemsize*w),(st,1)).copy().view(t).reshape(a['count'],w); return r
    out={}
    for nd in J['nodes']:
        if 'mesh' not in nd: continue
        pr=J['meshes'][nd['mesh']]['primitives'][0]; A=pr['attributes']; q={'V':acc(A['POSITION'])/8192.,'N':acc(A['NORMAL'])[:,:3]/127.,'F':acc(pr['indices']).reshape(-1,3).astype(int)}
        if 'TEXCOORD_0' in A: q['U']=acc(A['TEXCOORD_0'])/65535.
        if 'JOINTS_0' in A: q['J']=acc(A['JOINTS_0']); q['W']=acc(A['WEIGHTS_0'])/255.
        out[nd['name']]=q
    return out,J['scenes'][0].get('extras',{})
