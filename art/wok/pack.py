import sys,json,struct,gzip,numpy as np
src,dst=sys.argv[1:3]; d=open(src,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=bytearray(d[20+n+8:]); 
acc=j['accessors']; bv=j['bufferViews']; done=set()
def q(a,step):
    if a in done: return
    done.add(a); A=acc[a]
    if A['componentType']!=5126: return
    c=A['count']*{'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1,'MAT4':16}[A['type']]; o=bv[A['bufferView']].get('byteOffset',0)+A.get('byteOffset',0)
    v=np.frombuffer(bytes(b[o:o+c*4]),'<f4').astype('f8'); v=np.round(v/step)*step; b[o:o+c*4]=v.astype('<f4').tobytes()
    if 'min' in A: m=v.reshape(A['count'],-1); A['min']=[float(np.float32(x)) for x in m.min(0)]; A['max']=[float(np.float32(x)) for x in m.max(0)]
for m in j['meshes']:
    for p in m['primitives']:
        a=p['attributes']; q(a['POSITION'],1/2048); q(a['NORMAL'],1/64); 
        if 'TEXCOORD_0' in a: q(a['TEXCOORD_0'],1/4096)
        for t in p.get('targets',[]): [q(x,1/2048 if k=='POSITION' else 1/64) for k,x in t.items()]
js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b)
g=gzip.compress(out,9,mtime=0); open(dst,'wb').write(g); print(src[-12:],len(d),'gzip raw',len(gzip.compress(d,9)),'packed',len(g))
