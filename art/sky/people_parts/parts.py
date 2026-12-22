"""which part of the figure every point belongs to: head, hair, body, scarf, gourd, lid"""
from cut import *
PC=dict(body=(150,150,170),head=(255,200,170),hair=(200,90,40),tailB=(60,200,120),tailF=(60,120,230),bell=(240,200,40),gourd=(240,160,40),coin=(255,255,60),lid=(90,90,100))
def fix(G,L,n,k,small,only=None):
    """crumbs of a label join what is round them"""
    E=edges(G)
    for it in range(4):
        same=L[E[:,0]]==L[E[:,1]]; e=E[same]; p=np.arange(n)
        while True:
            m=np.minimum(p[e[:,0]],p[e[:,1]]); o=p.copy(); np.minimum.at(p,e[:,0],m); np.minimum.at(p,e[:,1],m)
            while True:
                q=p[p]
                if (q==p).all(): break
                p=q
            if (o==p).all(): break
        cnt=np.bincount(p,minlength=n)[p]; bad=cnt<small
        if only is not None: bad&=np.isin(L,only)
        if not bad.any(): break
        d=E[~same]; d=np.r_[d,d[:,::-1]]; d=d[bad[d[:,0]]]; H=np.zeros((n,k),'i4'); np.add.at(H,(p[d[:,0]],L[d[:,1]]),1); has=H.sum(1)>0; root=np.unique(p[bad]); new=H.argmax(1); L=L.copy(); s=bad&has[p]; L[s]=new[p[s]]
    return L
def parts(who):
    r=np.load(f'{who}_raw.npz'); q=np.load(f'{who}_cls.npz'); m=np.load(f'{who}_mid.npz'); V,G=m['V'],m['F']; names=list(q['names']); T=Tree(r['V'],r['G']); i,u,v,d=T.near(V); L=q['L'][T.F[i,np.array([1-u-v,u,v]).argmax(0)]]
    L=fix(G,L,len(V),len(names),40); x,y,z=V.T; c=lambda *n: np.isin(L,[names.index(k) for k in n if k in names])
    ps=list(PC); P=np.zeros(len(V),int)
    def put(n,m): P[m]=ps.index(n)
    if who=='lan':
        put('head',c('skin')&(y>.79)&(np.abs(x)<.12)); put('head',(y>.845)&(z>.03)&(np.abs(x)<.055)&~c('hair')); put('hair',c('hair','bead')&(y>.69))
        put('tailB',c('green')&(z<-.03)&(y<.56)); put('bell',(x>.058)&(x<.12)&(y>.53)&(y<.606)&(z>.02)&((c('gold')&(y>.575))|(np.linalg.norm(V-np.array([.0875,.5635,.066]),axis=1)<.0265)))
    else:
        a,b=np.array([-.112,.465,.047]),np.array([-.139,.345,.052]); t=np.clip((V-a)@(b-a)/((b-a)@(b-a)),0,1); tas=np.linalg.norm(V-a-t[:,None]*(b-a),axis=1); print('tassel',V[c('rope')&(x<-.12)&(y<.46)].mean(0),V[c('rope')&(x<-.13)&(y<.40)].mean(0))
        put('head',c('skin')&(y>.735)&(np.abs(x)<.12)); put('hair',c('hair','streak')|(c('red')&(y>.9))); put('head',(y>.74)&(y<.83)&(z>.0)&(np.abs(x)<.034)&c('red')&(z<.075)&(y>.78))
        put('tailB',c('red')&(z<-.02)&(y<.655)&~((y>.6)&(x>.12))); put('lid',(c('lid','wood')&(y>.56)&((z<-.045)|(x>.07))))
        put('lid',(z<-.0545)&(np.hypot(x,y-.705)<.125)); put('lid',(z<-.0455)&(y>.56)&(np.hypot(x,y-.705)>.108)&(np.hypot(x,y-.705)<.15)&~(c('red')&(y>.76))&~(c('red')&(y<.60))&(c('lid','wood','skin','khaki','rope')|(np.abs(x)<.128)|((x>0)&(x<.145)&(z<-.049)))); put('gourd',(c('wood','rope')&(x<-.055)&(y<.6)&((np.hypot(x+.118,y-.497)<.036)|(np.hypot(x+.103,y-.547)<.024)))|(tas<.013)|((tas<.02)&(y<.375)))
    P=fix(G,P,len(V),len(ps),60)
    return V,G,L,names,P,ps
if __name__=='__main__':
    o=[]
    for who in ('lan','bo'):
        V,G,L,names,P,ps=parts(who); np.savez(f'{who}_parts.npz',V=V,F=G,L=L,names=names,P=P,ps=ps); N=normals(V,G); c=np.array([PC[n] for n in ps],'f4')[P]*(.55+.45*np.clip(N@[.3,.6,.7],0,1))[:,None]; print(who,{n:int((P==i).sum()) for i,n in enumerate(ps)})
        for yaw in (0,60,180,270): o.append(shot(V,G,col=c,yaw=yaw,mid=(0,.66,0),sz=.66,W=600,H=640))
    sheet('parts.jpg',o,4)
