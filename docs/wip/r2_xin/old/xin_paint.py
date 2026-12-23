"""Xin, step 3: his pictures. The materials and the drawn folds come from the raw shape, the colours are ours: palette 0 is the
black of the drawing.   python xin_paint.py bake | look [palette] | out [palettes]"""
import sys, os, time
from low import *; import xin_face, xin_head as XH
from bake import fill, ss, Image
from PIL import ImageFilter
from scipy import ndimage as nd
lum=np.array([.3,.59,.11]); SKIN=np.array(xin_face.SKIN,'f4')
BASE=dict(hair=(36,28,28),skin=xin_face.SKIN,shirt=(68,59,57),vest=(46,39,38),pants=(56,49,48),shoe=(42,32,29),belt=(36,28,26),band=xin_face.SKIN)     # warm black, as on his sheet
PAL=[{}, dict(shirt=(169,196,220),vest=(124,46,60),pants=(172,128,76),shoe=(78,48,38),belt=(70,44,36)), dict(shirt=(238,232,216),vest=(47,93,80),pants=(104,90,76),shoe=(70,48,38),belt=(64,42,34)),
     dict(shirt=(242,240,236),vest=(52,70,110),pants=(64,68,86),shoe=(58,42,38),belt=(50,38,36)), dict(shirt=(64,62,72),vest=(185,138,74),pants=(56,54,62),shoe=(66,42,34),belt=(56,38,32)), dict(shirt=(217,211,230),vest=(106,90,134),pants=(74,68,86),shoe=(50,40,48),belt=(46,38,44))]
def bake(lo,S,ssn):
    z=np.load(f'xin_uv{lo}.npz'); V,F,K,S_,u,keys=z['V'],z['F'],z['K'],z['S'],z['u'],[str(k) for k in z['keys']]; R=S*ssn; pu=u.reshape(-1,2)*R; id,b,g,_=raster(np.c_[pu,np.zeros(len(pu))],np.arange(len(pu)).reshape(-1,3),R,R); on=id>=0; j=id[on]; b=b[on];g=g[on]
    N=normals(V,F); X=at(V,F,j,b,g); XN=at(N,F,j,b,g); XN/=np.maximum(np.linalg.norm(XN,axis=1,keepdims=True),1e-9); k=K[j]; n=len(j)
    r=np.load('xin_raw.npz'); q=np.load('xin_cls.npz'); names=[str(x) for x in q['names']]; RT=Tree(r['V'],r['G']); E=edges(r['G']); M=blur(E,np.eye(len(names),dtype='f4')[q['L']],4,.5); fine=np.load('xin_fine.npz')
    col=np.zeros((n,3),'f4');mat=np.zeros((n,len(names)),'f4');ao=np.ones(n,'f4');cv=np.zeros(n,'f4');raw=np.zeros((n,3),'f4'); med=np.zeros((len(names),3)); C=q['C'].astype('f4'); rn=normals(r['V'],r['G']); good=np.abs(rn[:,2])>.5
    for i in range(len(names)): w=(q['L']==i)&good; med[i]=np.median(C[w],0) if w.any() else 128
    for part in ('body','hair'):
        m=np.flatnonzero(k==keys.index(part)); FV,FF,FR=fine[part+'_V'],fine[part+'_F'],fine[part+'_R']; FE=edges(FF); T=Tree(FV,FF); FV_=FV; FV=blur(FE,FV,40,.5) if part=='hair' else FV; FN=f4(normals(FV,FF)); A=blur(FE,np.nan_to_num(T.open(FV,FN,48,.12 if part=='body' else .05,.0015)),3 if part=='body' else 10); c1=sum(((blur(FE,FV,it,.5)-FV)*FN).sum(1)/s for it,s in (((6,.0012),(30,.0035)) if part=='body' else ((60,.0022),(160,.0050)))); FV=FV_; c1=blur(FE,np.clip(c1,-1.5,1.5),2 if part=='body' else 8)
        i,a,c,d=T.near(X[m],XN[m],-.1,.06); bad=i<0
        if bad.any(): i2,a2,c2,_=T.near(X[m]); i=np.where(bad,i2,i);a=np.where(bad,a2,a);c=np.where(bad,c2,c)
        ao[m]=at(A,FF,i,a,c); cv[m]=at(c1,FF,i,a,c); P=at(FR,FF,i,a,c); PN=at(f4(normals(FR,FF)),FF,i,a,c); raw[m]=P
        i,a,c,d=RT.near(P,PN,.1,.02); bad=(i<0)|(d>.012); i2,a2,c2,_=RT.near(P); i=np.where(bad,i2,i);a=np.where(bad,a2,a);c=np.where(bad,c2,c); col[m]=sample(r['im'],at(r['U'],r['F'],i,a,c)); mat[m]=at(M,r['G'],i,a,c)
    np.savez(f'xin_bake{lo}.npz',on=on,k=k,keys=keys,X=X,N=XN.astype('f2'),st=at(S_,F,j,b,g).astype('f2'),col=col.astype('u1'),mat=mat.astype('f2'),ao=ao.astype('f2'),cv=cv.astype('f2'),raw=raw,R=R,V=V,F=F,u=u,names=names,med=med)
mix=lambda a,b,k: a+(np.asarray(b,'f4')-a)*np.asarray(k)[...,None]
line=lambda x,w: 1-ss(w*.5,w,np.abs(x))
def far_face(X):
    im=np.asarray(Image.open('face_xin.png').convert('RGB')).astype('f4')[:512,:512]; c=sample(im,XH.uv(X)); return np.where(((X[:,1]<1.300)&(X[:,2]<.03)|(X[:,1]<1.266))[:,None],SKIN*np.array((.93,.88,.84)),np.where((X[:,1]>1.462)[:,None],np.array(BASE['hair'],'f4'),c))
def compose(d,pal):
    C={**BASE,**PAL[pal]}; names=[str(x) for x in d['names']]; keys=[str(x) for x in d['keys']]; k=d['k']; X=d['X']; N=d['N'].astype('f4'); mat=d['mat'].astype('f4'); ao=d['ao'].astype('f4'); cv=d['cv'].astype('f4'); st=d['st'].astype('f4'); Y=d['col'].astype('f4')@lum; med=d['med']; out=np.zeros((len(k),3),'f4'); body=k<2
    hq=names.index('hair'); m=k==keys.index('hair'); mat[m]=0; mat[m,hq]=1; m=k==keys.index('body'); mat[m,hq]=0; mat[m&(X[:,1]>1.21)&(np.abs(X[:,0])<.12),names.index('band')]=0; mat[m&(X[:,1]>1.10)&(np.abs(X[:,0])<.15),names.index('skin')]=0      # hair is hair to its last point, and a collar has no skin
    w=mat**6; w/=np.maximum(w.sum(1,keepdims=True),1e-9); fold=np.clip(cv,-1,1)
    for q,n in enumerate(names):
        m=np.flatnonzero((w[:,q]>.004)&body)
        if not len(m): continue
        b=np.array(C[n],'f4'); y=np.clip(Y[m]/max(med[q]@lum,1),.45,1.35)**dict(hair=.25,skin=.35,band=.0).get(n,.75); light=(b@lum)>110; f=fold[m]; a=ss(.20,.85,ao[m])
        c=b*np.minimum(y,1)[:,None]+(np.array((255,248,238))-b)*np.clip((y-1)*.4,0,.2)[:,None]; c=c*(1-np.clip(f,0,1)*(.30 if light else .42))[:,None]; c=c+(np.array((255,250,244))-c)*(np.clip(-f,0,1)*(.10 if light else .13))[:,None]
        c=c*((.72 if n!='skin' else .84)+(.28 if n!='skin' else .16)*a)[:,None]
        out[m]+=c*w[m,q][:,None]
    # where one cloth ends and another begins runs a drawn line
    s=np.sort(mat,1); e=ss(.62,.42,s[:,-1])*body; e*=1-mat[:,names.index('band')]; out*=(1-.42*e)[:,None]
    al=np.ones(len(k),'f4'); sk=w[:,names.index('skin')]+w[:,names.index('band')]; al=np.where(k==0,1-.4*sk-.2*.55*w[:,names.index('shoe')],al)
    for i,key in enumerate(keys):
        m=np.flatnonzero(k==i)
        if key=='band': t=st[m]; g=.5+.5*np.sin(t[:,0]*2*np.pi*22+np.sin(t[:,1]*2*np.pi)*1.6); out[m]=mix(np.tile(np.array((126,118,108),'f4'),(len(m),1)),(246,240,228),ss(.25,.85,g)); al[m]=.8
        if key in ('head','neck','ear'): out[m]=far_face(X[m]) if key=='head' else SKIN*(.97 if key=='neck' else .92); al[m]=.6
    hair_lines(d,out,w[:,names.index('hair')]*body,Y,cv,X)
    im=np.zeros((int(d['R']),int(d['R']),4),'f4'); im[d['on']]=np.c_[np.clip(out,0,255),al*255]; return fill(im,d['on'])
def hair_lines(d,out,w,Y,cv,X):
    """his hair as it is drawn: one warm dark tone, thin darker lines that run with the locks, a few soft warm strands high on the head"""
    m=np.flatnonzero(w>.02); x,y,z=X[m].T; N=d['N'][m].astype('f4'); rng=np.random.default_rng(7)
    def noise(u,k,seed): r=np.random.default_rng(seed).random(4096); q=u*k; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); return r[i%4096]*(1-f)+r[(i+1)%4096]*f
    g=np.where(x>=0,1.,-1.); fr=ss(.030,.075,z)*ss(.10,.45,N[:,2]); a=np.arctan2(x,z+.010)*.105+.010*np.sin(y*38+x*20); r=np.hypot((np.abs(x)-.040)*1.05,y-1.425)+.004*np.sin(z*70); s=np.where(fr>.5,r+g*3.,a+7.)            # across the locks: arcs from the parting in front, straight down elsewhere
    l=np.where(fr>.5,np.arctan2(np.abs(x)-.040,y-1.425)*.09,y)                                                                                                                                               # along them
    th=noise(s,210,1)*.65+noise(s,520,2)*.35; lon=noise(l+noise(s,60,3)*.8,16,4); ink=ss(.60,.80,th)*ss(.30,.62,lon); th=noise(s,170,5)*.6+noise(s,430,6)*.4; lon=noise(l+noise(s,60,7)*.8,13,8); glow=ss(.60,.86,th)*ss(.40,.75,lon)*(.25+.75*ss(1.38,1.50,y))
    deep=ss(.10,.80,cv[m]); c=out[m]; k=w[m][:,None]; q=c+(np.array((84,60,52),'f4')-c)*(np.clip(glow*(1-deep)+.35*ss(.05,.6,-cv[m]),0,1)*.30)[:,None]; q=q+(np.array((18,12,13),'f4')-q)*(np.clip(ink*.32+deep*.60,0,.85))[:,None]; out[m]=c*(1-k)+q*k
def save(im,name,size,q,dst):
    p=im if isinstance(im,Image.Image) else Image.fromarray(np.clip(im+.5,0,255).astype('u1')); 
    if p.size[0]!=size: p=Image.merge(p.mode,[c.resize((size,size*p.size[1]//p.size[0]),Image.LANCZOS) for c in p.split()])
    if size>=1024 and p.mode=='RGBA': c=p.split(); p=Image.merge('RGBA',(*Image.merge('RGB',c[:3]).filter(ImageFilter.UnsharpMask(1.1,45,2)).split(),c[3]))
    p.save(f'{dst}{name}.webp',quality=q,method=6,exact=True,alpha_quality=70); print(name,os.path.getsize(f'{dst}{name}.webp')//1024,'KB')
if __name__=='__main__':
    t=time.time(); a=sys.argv[1]
    if a=='bake': bake(0,2048,1); bake(1,512,2)
    if a=='look':
        d=dict(np.load('xin_bake0.npz')); im=compose(d,int(sys.argv[2]) if len(sys.argv)>2 else 0)[...,:3]; U=d['u'].reshape(-1,2); G=np.arange(len(U)).reshape(-1,3); Image.fromarray(np.clip(im,0,255).astype('u1')).save('xin_t.png'); sheet('xin_paint.jpg',[shot(d['V'],d['F'],U=U,F=G,im=im,yaw=y,mid=(0,.8,0),sz=1.68,W=560,H=900) for y in (0,45,90,180,270)],5)
    if a=='out':
        dst=os.environ.get('PEOPLE_OUT',REPO+'/web/sky/assets')+'/people/'; d=dict(np.load('xin_bake0.npz')); e=dict(np.load('xin_bake1.npz')); save(Image.open('face_xin.png'),'face_xin',2048,86,dst)
        for p in ([int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else range(6)): im=compose(d,p); save(im,f'xin_{p}',2048,82,dst); save(im,f'xin_{p}s',1024,82,dst); save(compose(e,p),f'xin_{p}f',512,84,dst)
    print(round(time.time()-t),'s')
