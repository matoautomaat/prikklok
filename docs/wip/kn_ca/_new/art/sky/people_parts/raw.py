"""raw glb -> clean arrays: facing +z, y up, feet at 0; welded"""
import os,sys,numpy as np,struct,json,io
from PIL import Image
from kit import *
Image.MAX_IMAGE_PIXELS=None
def load(who):
    d=open(os.path.join(os.environ['PEOPLE_RAW'],f'{who}.glb'),'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]
    def g(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; return np.frombuffer(b,t,a['count']*c,o).reshape(-1,c)
    pr=j['meshes'][0]['primitives'][0]; at=pr['attributes']; F=g(pr['indices']).reshape(-1,3).astype('i4'); V=g(at['POSITION']); U=g(at['TEXCOORD_0'])
    v=j['bufferViews'][j['images'][0]['bufferView']]; im=np.array(Image.open(io.BytesIO(b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'))
    q,ix,inv=np.unique(np.round(V*2e6).astype('i8'),axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    P=V[ix]; P=np.c_[-P[:,2],P[:,1],P[:,0]].astype('f4')           # their front was +x
    P[:,1]-=P[:,1].min(); G=inv[F].astype('i4'); ok=(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2]); 
    return dict(V=P,G=G[ok],F=F[ok],U=U,im=im)
if __name__=='__main__':
    who=sys.argv[1]; r=load(who); np.savez(f'{who}_raw.npz',**r); print({k:v.shape for k,v in r.items()}, r['V'].min(0), r['V'].max(0))
    V=r['V'];G=r['G']; out=[]; mid=(0,V[:,1].max()/2,0)
    for yaw in (0,90,180,270):
        S,f,_,_=view(V,G,yaw,0,mid,1.02,700,700); id,u,v,z=raster(S,G,700,700); uv=at(r['U'],r['F'],np.maximum(id,0),u,v); c=sample(r['im'],uv); c[id<0]=200; out.append(c)
    Image.fromarray(np.concatenate(out,1).astype('u1')).save(f'{who}_turn.jpg',quality=90)
