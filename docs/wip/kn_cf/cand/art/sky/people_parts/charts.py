"""a map of the surface: pieces that lie nearly flat, unwrapped and packed"""
from bl import *; from kit import *; import heapq
def segment(V,F,lim=.35,small=14,wall=None):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); a=np.linalg.norm(n,axis=1); n=n/np.maximum(a,1e-12)[:,None]; a=a/2; nb=[[] for _ in F]; e={}
    for f,t in enumerate(F):
        for k in range(3):
            q=(min(t[k],t[(k+1)%3]),max(t[k],t[(k+1)%3])); 
            if q in e: g=e[q]; nb[f].append(g); nb[g].append(f)
            else: e[q]=f
    c=-np.ones(len(F),int); order=np.argsort(-a); k=0; mean=[]
    for s in order:
        if c[s]>=0: continue
        m=n[s]*a[s]; h=[(0,s)]; c[s]=k; todo=[(0.,g) for g in nb[s]]; heapq.heapify(todo)
        while todo:
            d,g=heapq.heappop(todo)
            if c[g]>=0: continue
            u=m/(np.linalg.norm(m)+1e-12); q=n[g]@u
            if q<lim or (wall is not None and wall[g]!=wall[s]): continue
            c[g]=k; m=m+n[g]*a[g]
            for x in nb[g]:
                if c[x]<0: heapq.heappush(todo,(1-n[x]@u+.02*d,x))
        mean.append(m); k+=1
    for _ in range(6):                                                                                              # crumbs join a neighbour
        cnt=np.bincount(c,minlength=k); done=True
        for f in range(len(F)):
            if cnt[c[f]]<small:
                o=[c[g] for g in nb[f] if c[g]!=c[f]]
                if o: b=max(o,key=lambda x: n[f]@mean[x]/(np.linalg.norm(mean[x])+1e-12)+(cnt[x]>=small)); cnt[c[f]]-=1; c[f]=b; cnt[b]+=1; done=False
        if done: break
    return np.unique(c,return_inverse=True)[1]
def lay(V,F,c,pack=None,scale=None,margin=.0025,method='ANGLE_BASED'):
    bpy.ops.wm.read_factory_settings(use_empty=True); o=mesh(V,F); me=o.data; bpy.context.view_layer.objects.active=o; o.select_set(True); lp=np.empty(len(me.polygons)*3,'i4'); me.loops.foreach_get('vertex_index',lp); assert (lp.reshape(-1,3)==F).all()
    ek={}
    for f,t in enumerate(F):
        for k in range(3): ek.setdefault((min(t[k],t[(k+1)%3]),max(t[k],t[(k+1)%3])),[]).append(f)
    sm=np.zeros(len(me.edges),bool)
    for i,e in enumerate(me.edges):
        a,b=e.vertices; g=ek.get((min(a,b),max(a,b)),[]); sm[i]=len(g)!=2 or c[g[0]]!=c[g[1]]
    me.edges.foreach_set('use_seam',sm); me.uv_layers.new(name='u'); u=np.empty(len(F)*6,'f4')
    if pack is None:
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method=method,margin=0,**(dict(iterations=30) if method!='ANGLE_BASED' else {})); bpy.ops.object.mode_set(mode='OBJECT')
    else:
        me.uv_layers[0].data.foreach_set('uv',pack.ravel().astype('f4')); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=margin,shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers[0].data.foreach_get('uv',u); return u.reshape(-1,3,2)
area=lambda V,F: np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)/2
def flat(u): e=u[:,1:]-u[:,:1]; return (e[:,0,0]*e[:,1,1]-e[:,0,1]*e[:,1,0])/2
def unwrap(V,F,c,scale,margin=.0025,wall=None):
    """uv for every corner (n,3,2), glTF way up. A piece that will not lie flat is cut up"""
    A=np.maximum(area(V,F),1e-12)
    for turn in range(5):
        u=lay(V,F,c,method='MINIMUM_STRETCH'); B=flat(u); n=c.max()+1; bad=[]
        for k in range(n):
            m=np.flatnonzero(c==k); s=np.median(np.abs(B[m])/A[m]) if len(m)>2 else 1; r=np.abs(B[m])/A[m]/max(s,1e-12); w=A[m]/A[m].sum(); q=w[(r<.35)|(r>3.2)].sum()+w[np.sign(B[m])!=np.sign(np.median(B[m]))].sum()
            if q>.06 and len(m)>12: bad.append(k)
        print('  turn',turn,'pieces',n,'cut',len(bad),flush=True)
        if not bad: break
        if turn>=2:                                                                                                  # seen from the front it is flat enough
            for k in bad:
                m=np.flatnonzero(c==k); q=np.cross(V[F[m,1]]-V[F[m,0]],V[F[m,2]]-V[F[m,0]]).sum(0); q/=np.linalg.norm(q)+1e-12; a=np.cross(q,(0,1,0) if abs(q[1])<.9 else (1,0,0)); a/=np.linalg.norm(a); b=np.cross(q,a); u[m]=np.stack([V[F[m]]@a,V[F[m]]@b],-1)
            B=flat(u); break
        for k in bad:
            m=np.flatnonzero(c==k); s=segment(V,F[m],.62+.08*turn,8); 
            if s.max()==0: s=segment(V,F[m],.8,6)
            c[m]=np.where(s==0,k,n+s-1); n=c.max()+1
    B=np.abs(B)
    for k in range(c.max()+1):                                                                                       # the same number of dots for a metre, less where nobody looks
        m=c==k; 
        if m.any(): u[m]*=min(np.sqrt(A[m].sum()/max(B[m].sum(),1e-12)),3 if turn>=2 and k in bad else 1e9)*scale[m].mean()
    u=lay(V,F,c,u,margin=margin); u[...,1]=1-u[...,1]; return u
