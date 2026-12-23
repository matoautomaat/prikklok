"""every loose thing becomes a mesh of its own; what it covered is closed with a smooth patch"""
import sys; from bl import *; from cut import comps; from kit import *; from look import *
def compact(V,F):
    u,i=np.unique(F,return_inverse=True); return V[u],i.reshape(-1,3).astype('i4'),u
def rim(F):
    e=np.r_[F[:,:2],F[:,1:],F[:,[2,0]]]; k=e.min(1).astype('i8')*(1<<32)+e.max(1); o=np.argsort(k,kind='stable'); s=k[o]; one=np.r_[True,s[1:]!=s[:-1]]&np.r_[s[1:]!=s[:-1],True]; return e[o[one]]
def loops(F):
    """the open rims as rings of points, every point once in a ring"""
    nx={}
    for a,b in rim(F): nx.setdefault(int(a),[]).append(int(b))
    out=[]
    while nx:
        a=next(iter(nx)); l=[a]; at={a:0}
        while True:
            c=l[-1]; n=nx.get(c)
            if not n: break
            d=n.pop()
            if not n: del nx[c]
            if d in at:
                k=at[d]; out.append(l[k:]); 
                for q in l[k+1:]: del at[q]
                l=l[:k+1]
                if d not in nx: break
                continue
            at[d]=len(l); l.append(d)
    return out
def skinhole(P):
    """the smallest skin over a ring of points (dynamic programming), as triangles in the order of the ring"""
    n=len(P); W=np.full((n,n),0.); O=np.zeros((n,n),int); i=np.arange(n-1); W[i,i+1]=0; ar=lambda a,b,c: np.linalg.norm(np.cross(b-a,c-a),axis=-1)
    for g in range(2,n):
        i=np.arange(n-g); k=i+g; m=i[:,None]+np.arange(1,g)[None]; t=W[i[:,None],m]+W[m,k[:,None]]+ar(P[i][:,None],P[m],P[k][:,None]); b=t.argmin(1); W[i,k]=t[np.arange(len(i)),b]; O[i,k]=m[np.arange(len(i)),b]
    out=[]; st=[(0,n-1)]
    while st:
        a,b=st.pop()
        if b-a<2: continue
        m=O[a,b]; out.append((a,m,b)); st+=[(a,m),(m,b)]
    return out
def close(V,F,want,rounds=5,name='',it=120):
    """fills the holes whose rim says so, makes the triangles finer and lets them settle"""
    ls=[l for l in loops(F) if len(l)>2]; do=[l for l in ls if want(V[l])]; newF=[]; newV=[]; base=len(V)
    for l in do:
        P=V[l].astype('f8'); T=skinhole(P); b2=bmesh.new(); vs=[b2.verts.new(p) for p in P]
        for a,m,b in T:
            try: b2.faces.new((vs[b],vs[m],vs[a]))
            except ValueError: pass
        size=np.median(np.linalg.norm(P-np.roll(P,-1,0),axis=1))*1.8
        for r in range(rounds):
            e=[x for x in b2.edges if x.calc_length()>size and len(x.link_faces)==2]
            if not e: break
            bmesh.ops.subdivide_edges(b2,edges=e,cuts=1); bmesh.ops.triangulate(b2,faces=[f for f in b2.faces if len(f.verts)>3],quad_method='BEAUTY'); bmesh.ops.beautify_fill(b2,faces=b2.faces[:],edges=[x for x in b2.edges if len(x.link_faces)==2])
            free=[v for v in b2.verts if not v.is_boundary]
            for _ in range(10): bmesh.ops.smooth_vert(b2,verts=free,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        free=[v for v in b2.verts if not v.is_boundary]
        for _ in range(it): 
            if free: bmesh.ops.smooth_vert(b2,verts=free,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        b2.verts.index_update(); b2.verts.ensure_lookup_table(); ix=list(l)                      # the points of the rim still come first
        assert np.abs(np.array([v.co for v in b2.verts[:len(l)]])-P).max()<1e-5
        for v in b2.verts[len(l):]: ix.append(base+len(newV)); newV.append(tuple(v.co))
        newF+=[[ix[v.index] for v in f.verts] for f in b2.faces]; b2.free()
    V2=np.r_[V,np.array(newV,'f4').reshape(-1,3)]; F2=np.r_[F,np.array(newF,'i4').reshape(-1,3)]
    if newF:                                                                              # the ragged border settles too
        E=edges(F2); m=np.zeros(len(V2),'f4'); m[np.unique(newF)]=1
        for _ in range(3): 
            q=m.copy(); np.maximum.at(q,E[:,0],m[E[:,1]]*.8); np.maximum.at(q,E[:,1],m[E[:,0]]*.8); m=q
        for _ in range(14 if 'body' in name else 2): V2=V2+m[:,None]*(blur(E,V2,1,.6)-V2)
    print(name,'closed',[len(l) for l in do],'left',[len(l) for l in ls if l not in do][:12]); return V2,F2
if __name__=='__main__':
    for who in sys.argv[1:]:
        q=np.load(f'{who}_parts.npz'); V,F,P,ps=q['V'],q['F'],q['P'],list(q['ps']); out={}
        a=P[F]; lab=np.where(a[:,1]==a[:,2],a[:,1],a[:,0])
        for i,n in enumerate(ps):
            f=F[lab==i]
            if not len(f): continue
            v,f,_=compact(V,f); c=comps(f,len(v)); cnt=np.bincount(c[f[:,0]],minlength=len(v)); f=f[cnt[c[f[:,0]]]>max(120,.12*len(f) if n in ('tailF','tailB','gourd') else 0)]; v,f,_=compact(v,f)
            if n!='head':
                keep=(lambda r: True) if n not in ('hair','body') else (lambda r: r[:,1].mean()<.80 and (np.abs(r[:,0]).mean()>.0) and len(r)<900 and r[:,1].max()<.835) if n=='hair' else (lambda r: r[:,1].mean()<.80 or np.ptp(r[:,0])<.05)
                v,f=close(v,f,keep,name=f'{who} {n}')
            out[n+'_V'],out[n+'_F']=v,f; print(who,n,len(f))
        np.savez(f'{who}_split.npz',**out)
