import gzip,json,struct,numpy as np,sys
def load(f='/home/user/prikklok-giants/web/sky/assets/peak.pack'):
    r=gzip.decompress(open(f,'rb').read()); n=struct.unpack('<I',r[12:16])[0]; J=json.loads(r[20:20+n]); B=r[28+n:]; D={5122:'<i2',5123:'<u2',5120:'i1',5121:'u1'}
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; t=np.dtype(D[a['componentType']]); st=v.get('byteStride',w*t.itemsize); x=np.frombuffer(B,t,count=st//t.itemsize*a['count'],offset=v['byteOffset']).reshape(a['count'],-1)[:,:w]; return x
    pl=J['scenes'][0]['extras']['place']; o={}
    for m in J['meshes']:
        p=m['primitives'][0]; q=pl[m['name']]; V=acc(p['attributes']['POSITION'])/8192*0+acc(p['attributes']['POSITION'])*1.0/8192*q[3]*1+np.array(q[:3]); o[m['name']]=(V,acc(p['attributes']['NORMAL'])/127.,acc(p['attributes']['COLOR_0'])/255.,acc(p['indices']).reshape(-1,3).astype(int))
    return o,J['scenes'][0]['extras']
if __name__=='__main__':
    o,_=load()
    for k,(V,N,C,F) in o.items():
        n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); a=np.linalg.norm(n,axis=1); ag=(np.sum(n*N[F].mean(1),1)>0)
        c=V[F].mean(1); out=((c-[0,c[:,1].mean(),-12])*n*[1,0,1]).sum(1)>0
        print(k,len(F),'agree %.2f'%ag.mean(),'outward %.2f'%(out*a).sum().__truediv__(a.sum()),'box',V.min(0).round(1),V.max(0).round(1),'up %.2f'%((n[:,1]>.7*a).mean()))
