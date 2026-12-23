import gzip, json, struct, numpy as np
d=gzip.decompress(open('/home/user/prikklok-lands/web/sky/assets/castle.pack','rb').read()); n=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+n]); B=d[28+n:]
S=[B[v['byteOffset']:v['byteOffset']+v['byteLength']] for v in J['bufferViews']]
print('streams PNUCT', [len(gzip.compress(s,9)) for s in S], [len(s) for s in S])
info=J['nodes'][0]['extras']['pieces']; o=[0]*5; zz=lambda a:((a<<1)^(a>>31)); un=lambda a:(a>>1)^-(a&1); two=lambda a: zz(a).astype('<u2').view('u1').reshape(len(a),-1).T.tobytes(); step=lambda a: np.diff(a,axis=0,prepend=np.zeros((1,a.shape[1]),int))
def r2(s,o,n,k): a=np.frombuffer(s,'u1',n*k*2,o).reshape(k*2,n).T.copy().reshape(n,k*2).view('<u2').astype(int); return np.cumsum(un(a),0)
Q=[]; 
for name,parts in info.items():
    for k,nv,ni in parts:
        P=r2(S[0],o[0],nv,3); o[0]+=nv*6; N=np.cumsum(np.frombuffer(S[1],'i1',nv*3,o[1]).reshape(3,nv).T.astype(int),0); N=((N+128)&255)-128; o[1]+=nv*3; U=r2(S[2],o[2],nv,2); o[2]+=nv*4; C=np.frombuffer(S[3],'u1',nv*3,o[3]).reshape(nv,3).astype(int); o[3]+=nv*3; Q.append((name,P,N,U,C))
def size(fp,fn,fu,fc): return [len(gzip.compress(b''.join(two(step(fp(n,P))) for n,P,N,U,C in Q),9)), len(gzip.compress(b''.join((step(fn(n,N))&255).astype('u1').T.tobytes() for n,P,N,U,C in Q),9)), len(gzip.compress(b''.join(two(step(fu(n,U))) for n,P,N,U,C in Q),9)), len(gzip.compress(b''.join(fc(n,C).astype('u1').tobytes() for n,P,N,U,C in Q),9))]
rd=lambda q: (lambda n,a: np.round(a/q).astype(int)*q); idt=lambda n,a:a
print('now', size(idt,idt,idt,idt)); print('P/16 (1.5cm) on ck,cv,sk', size(lambda n,P: rd(16)(n,P) if n[:2] in ('ck','cv','sk') else P, idt,idt,idt)); print('C4', size(idt,rd(16),rd(4),rd(4))); print('C6', size(idt,rd(24),rd(4),rd(6)))
print('---')
for name,P,N,U,C in Q:
    if name=='ck_keep':
        p=P/1024; m=(abs(p[:,1]-15.2)<.02)&(N[:,1]>100); a=np.c_[p[m],U[m]/[2048,4096]]; a=a[np.lexsort((a[:,0],a[:,2]))]; 
        zs=sorted(set(np.round(a[:,2],2))); print(len(a), zs)
        for z in zs: b=a[abs(a[:,2]-z)<.01]; print(z, [(round(x[0],1), round(x[3],3), round(x[4],3)) for x in b[:6]])
print('+++'); 
b=a[(abs(a[:,2]-8.8)<.02)&(a[:,0]>-7.5)]; print(np.round(b[:,[0,3,4]],3).tolist())
b=a[(abs(a[:,2]-1.58)<.02)&(a[:,0]>-7.6)]; print(np.round(b[:,[0,3,4]],3).tolist())
