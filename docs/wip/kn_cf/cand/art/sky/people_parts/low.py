"""the light meshes: fewer triangles, with the soft normals and the weights of the fine ones"""
from head import *; from qem import simplify
BUDGET=dict(lan=dict(body=8500,hair=3300,tailB=240,bell=260),bo=dict(body=8500,hair=3300,tailB=170,gourd=420))
FAR=dict(lan=dict(body=1500,hair=620,tailB=60,bell=40),bo=dict(body=1500,hair=620,tailB=40,gourd=60))
def part_knees(b):
    """his wide trousers were one lump where the knees touch: cut there, a patch on both sides"""
    V,F=b['V'],b['F']; x,y=V[F][:,:,0],V[F][:,:,1]; cut=(x.min(1)<.0015)&(x.max(1)>-.0015)&(y.max(1)<.50); F=F[~cut]; e=np.r_[F[:,:2],F[:,1:],F[:,[2,0]]]; k=np.sort(e,1); _,i,n=np.unique(k,axis=0,return_inverse=True,return_counts=True); B=e[n[i.ravel()]==1]; B=B[(V[B][:,:,1].max(1)<.52)&(np.abs(V[B][:,:,0]).max(1)<.02)]; nxt=dict(B[:,::-1].tolist()); add=[]; new={k:[] for k in 'VRWL'}; n0=len(V)
    while nxt:
        a=next(iter(nxt)); loop=[a]; c=nxt.pop(a)
        while c!=a and c in nxt: loop.append(c); c=nxt.pop(c)
        if len(loop)<3: continue
        j=np.array(loop); m=n0+len(new['V']); [new[k].append(b[k][j].mean(0) if k!='L' else np.bincount(b['L'][j]).argmax()) for k in 'VRWL']; s_=np.sign(V[j,0].mean()); new['V'][-1]=new['V'][-1]+np.array([s_*.003,0,0]); add+=[(j[i],j[(i+1)%len(j)],m) for i in range(len(j))]
    print('knees: cut',cut.sum(),'patches',len(new['V']),[len(add)]); b.update(F=np.r_[F,np.array(add)].astype('i4'),**{k:np.concatenate([b[k],np.array(new[k],b[k].dtype)]) for k in 'VRWL'})
def fine(who):
    """the fine parts in the skeleton's pose, without what sits on or under the skin of the head"""
    q=np.load(f'{who}_rig.npz'); out={}
    for k in BUDGET[who]: out[k]={s:q[f'{k}_{s}'] for s in 'VFRWL'}
    H=head(who); th,ph=np.linspace(-np.pi,np.pi,121)[:-1],np.linspace(-np.pi/2,np.pi/2,91); P=grid(who,th,ph); HV,HF=P.reshape(-1,3),quads(91,120,True); T=Tree(HV,HF)
    b=out['body']; c=comps(b['F'],len(b['V'])); n=np.bincount(c[b['F'][:,0]],minlength=len(b['V'])); big=n[c[b['F'][:,0]]]>2500; j,g=np.unique(b['F'][big],return_inverse=True); b.update(F=g.reshape(-1,3).astype('i4'),**{k:b[k][j] for k in 'VRWL'})
    if who=='bo': part_knees(b)
    k=1/(1+np.exp((b['V'][:,1]-.70)/.012))                                                                             # below the crotch a point belongs to its own leg only
    for sd,m in (('_r',b['V'][:,0]>0),('_l',b['V'][:,0]<0)):
        for q_ in ('thigh','shin','foot','toe'): j=IX[q_+sd]; o_=IX[q_+('_l' if sd=='_r' else '_r')]; x=b['W'][:,j]*k*m; b['W'][:,o_]+=x; b['W'][:,j]-=x
    h=out['hair']; i,u,v,d=T.near(h['V']); c=at(HV,HF,i,u,v); s=np.einsum('ij,ij->i',h['V']-c,T.fn[i])<0; dist=np.where(s,-1,1)*np.linalg.norm(h['V']-c,axis=1); f=h['F'][(dist[h['F']]>.0035).any(1)|(h['V'][h['F']][:,:,1].max(1)<1.24)|((h['V'][h['F']][:,:,2].max(1)<.05)&(dist[h['F']]>-.02).any(1))]
    c=comps(f,len(dist)); n=np.bincount(c[f[:,0]],minlength=len(dist)); f=f[n[c[f[:,0]]]>400]; j,g=np.unique(f,return_inverse=True); h.update(F=g.reshape(-1,3).astype('i4'),V=h['V'][j],R=h['R'][j],W=h['W'][j],L=h['L'][j])
    e=dict(V=q['head_V'],F=q['head_F']); V=e['V']; C=H[3]; m=(np.abs(V[:,0])>.081)&(V[:,2]<C[2]+.066)&(V[:,1]>1.29)&(V[:,1]<1.40); f=e['F'][m[e['F']].all(1)]; c=comps(f,len(V)); n=np.bincount(c[f[:,0]],minlength=len(V)); f=f[n[c[f[:,0]]]>60]; j,g=np.unique(f,return_inverse=True); out['ear']=dict(V=V[j],F=g.reshape(-1,3).astype('i4'))
    return out
def light(p,n,keep=None): return simplify(p['V'],p['F'],n,keep)
if __name__=='__main__':
    o=[]
    for who in ('lan','bo'):
        P=fine(who); print(who,{k:len(p['F']) for k,p in P.items()}); out={}
        b=P['body']; N=normals(b['V'],b['F']); T=Tree(b['V'],b['F']); ao=np.nan_to_num(T.open(b['V'],np.nan_to_num(N),24,.35,.002)); print('ao',np.percentile(ao,[1,10,50,90])); hands=b['W'][:,[IX[k+s] for k in ('hand','fingers','thumb') for s in ('_l','_r')]].sum(1); keep=np.clip(.12+1.1*ao,0.05,1)*(1+7*hands); np.savez(f'{who}_ao.npz',ao=ao)
        for inv in (keep,):
            v,f=light(b,BUDGET[who]['body'],inv); print('body',len(f)); out['body']=(v,f)
        for k,p in P.items():
            if k!='body': v,f=light(p,BUDGET[who].get(k,200)); out[k]=(v,f)
        for k,p in P.items():
            if k!='ear': v,f=light(p,FAR[who][k],inv if k=='body' else None); out[k+'_lo']=(v,f)
        np.savez(f'{who}_low.npz',**{f'{k}_{s}':a for k,x in out.items() for s,a in zip('VF',x)}); V,F,N1,F1=make(who)
        for hi in ('','_lo'):
            Vs,Fs=[V,N1],[F,F1]; b0=len(V)+len(N1)
            for k,(v,f) in out.items():
                if k.endswith('_lo')==bool(hi): Vs.append(v);Fs.append(f+b0);b0+=len(v)
            X,Y=np.concatenate(Vs),np.concatenate(Fs); print(hi,len(X),len(Y))
            for yaw in (0,150): o.append(shot(X,Y,yaw=yaw,mid=(0,.8,0),sz=1.7,W=640,H=900,clay=True,back=True))
        o.append(shot(out['body'][0],out['body'][1],yaw=70,mid=(.43,.78,0),sz=.3,W=640,H=900,clay=True))
    sheet('low.jpg',o,5)
