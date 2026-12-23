"""a clean head: the profile of the raw face, without its painted-in lumps; both halves alike; the face itself is a picture"""
from warp import *
from cut import comps
# eye: middle, half width, half height (metres). cell: the part of the front the picture covers
FACE=dict(lan=dict(eye=(.0545,1.3455),ew=.0300,eh=.0235,c=(0,1.352,.012),skull=(.106,.150,.128),top=1.405,cell=(-.105,1.214,.210,.210),neck=(.040,.044,-.004)),
          bo=dict(eye=(.0500,1.3635),ew=.0290,eh=.0165,c=(0,1.362,.016),skull=(.096,.130,.112),top=1.40,cell=(-.105,1.222,.210,.210),neck=(.054,.058,.0)))
def smooth2(a,s):
    k=np.arange(-int(3*s)-1,int(3*s)+2); g=np.exp(-.5*(k/s)**2); g/=g.sum(); r=len(k)//2
    a=np.apply_along_axis(lambda v: np.convolve(np.pad(v,r,'edge'),g,'valid'),0,a); return np.apply_along_axis(lambda v: np.convolve(np.pad(v,r,'wrap'),g,'valid'),1,a)
def head(who):
    q=np.load(f'{who}_rig.npz'); V,F=q['head_V'],q['head_F']; f=FACE[who]; C=np.array(f['c']); T=Tree(V,F)
    nt,np_=361,181; th=np.linspace(-np.pi,np.pi,nt)[:-1]; ph=np.linspace(-np.pi/2,np.pi/2,np_); TH,PH=np.meshgrid(th,ph); D=np.stack([np.sin(TH)*np.cos(PH),np.sin(PH),np.cos(TH)*np.cos(PH)],-1).reshape(-1,3)
    d,h=T.rays(C+D*.5,-D,.5); R=.5-d; P=C+D*R[:,None]; ok=(h>=0)&(np.abs(TH.ravel())<1.62)&(R>.05)&(R<.24); fn=T.fn[np.maximum(h,0)]; ok&=(fn*D).sum(1)>.05
    ok&=~((np.abs(P[:,0])>.080)&(P[:,2]<C[2]+.07)&(P[:,1]>1.285)); ok&=P[:,1]<f['top']; ok&=~((P[:,1]<1.236)&(P[:,2]<.075)); 
    ex,ey=f['eye']; ok&=~((((np.abs(P[:,0])-ex)/(f['ew']+.009))**2+((P[:,1]-ey)/(f['eh']+.012))**2)<1)
    s=f['skull']; e=1/np.sqrt((D[:,0]/s[0])**2+((D[:,1])/s[1])**2+(D[:,2]/s[2])**2)
    R=R.reshape(np_,-1); ok=ok.reshape(np_,-1); e=e.reshape(np_,-1); m=lambda a: np.roll(a[:,::-1],1,1)                                       # the other half
    a=np.where(ok,R,0)+np.where(m(ok),m(R),0); n=ok.astype(float)+m(ok); val=np.where(n>0,a/np.maximum(n,1),np.nan); have=n>0
    # what is missing flows from the edge of the known part to the skull
    x=np.where(have,val,e); far=smooth2(have.astype(float),5); hole=~have; back=(np.abs(TH)>1.75)|(PH>.62)|(PH<-1.05)
    for _ in range(900):
        y=.25*(np.roll(x,1,1)+np.roll(x,-1,1)+np.r_[x[1:2],x[:-1]]+np.r_[x[1:],x[-2:-1]]); x=np.where(have,val,np.where(back,e,y))
    r=smooth2(x,1.6); nose=np.exp(-((TH)/.16)**2-((PH+.25)/.22)**2); r=r*(1-nose)+smooth2(x,.8)*nose; soft=smooth2(x,3.2); keep=np.clip(np.exp(-((TH)/.55)**2-((PH+.45)/.5)**2)*1.3,0,1); r=r*keep+soft*(1-keep)
    return th,ph,r,C,T
def grid(who,cols,rows):
    """the head as points: finer at the front"""
    th,ph,r,C,T=head(who); g=lambda t,p: (lambda i,j,a,b: (r[j,i%360]*(1-a)+r[j,(i+1)%360]*a)*(1-b)+(r[np.minimum(j+1,180),i%360]*(1-a)+r[np.minimum(j+1,180),(i+1)%360]*a)*b)(np.floor((t+np.pi)/(2*np.pi)*360).astype(int),np.floor((p+np.pi/2)/np.pi*180).astype(int),((t+np.pi)/(2*np.pi)*360)%1,((p+np.pi/2)/np.pi*180)%1)
    TT,PP=np.meshgrid(cols,rows); D=np.stack([np.sin(TT)*np.cos(PP),np.sin(PP),np.cos(TT)*np.cos(PP)],-1); return C+D*g(TT,PP)[...,None]
def quads(h,w,wrap=False):
    i=np.arange(h-1)[:,None]*w+np.arange(w if wrap else w-1)[None]; j=(np.arange(w if wrap else w-1)+1)%w+np.arange(h-1)[:,None]*w; a,b,c,d=i.ravel(),j.ravel(),(j+w).ravel(),(i+w).ravel(); return np.r_[np.c_[a,b,c],np.c_[a,c,d]]
def make(who,lo=False):
    if lo: c=np.radians([-180,-140,-105,-78,-52,-26,0,26,52,78,105,140]); p=np.radians([-85,-55,-36,-20,-4,14,36,62,88])
    else: c=np.radians([-180,-150,-122,-100,-84,-70,-57,-45,-34,-24,-15,-7,0,7,15,24,34,45,57,70,84,100,122,150]); p=np.radians([-88,-66,-54,-46,-40,-35,-30,-26,-22.5,-19,-15.5,-12,-7,-1,6,14,24,38,56,74,88])
    P=grid(who,c,p); h,w=P.shape[:2]; V=P.reshape(-1,3)
    # the back of the head stays under the hair
    q=np.load(f'{who}_rig.npz'); C=np.array(FACE[who]['c']); D=V-C; R=np.linalg.norm(D,axis=1); D=D/R[:,None]; far,hit=Tree(q['hair_V'],q['hair_F']).rays(np.tile(C,(len(V),1))+D*.045,D,.3); far=np.where(hit>=0,far+.045,9.); TT,PP=np.meshgrid(c,p); bk=((np.abs(TT)>1.72)|(PP>.60)).ravel(); lim=np.maximum(far-.012,R*.70); G=np.where(bk,np.minimum(R,lim),R).reshape(h,w); G2=G.copy()
    for _ in range(2): G2=np.where(bk.reshape(h,w),np.minimum(G,(np.roll(G2,1,1)+np.roll(G2,-1,1)+np.r_[G2[1:],G2[-1:]]+np.r_[G2[:1],G2[:-1]])/4),G)
    V=C+D*G2.reshape(-1,1); F=quads(h,w,True); f=FACE[who]
    # the neck, from inside the collar to inside the head
    a=np.linspace(0,2*np.pi,8 if lo else 14,endpoint=False); ys=[1.165,1.215,1.262,1.30]; zz=[-.012,-.006,.0,.004]; N=np.array([[f['neck'][0]*np.sin(t)*(1.06 if k==0 else 1),y,f['neck'][1]*np.cos(t)*(1.06 if k==0 else 1)+z+f['neck'][2]] for k,(y,z) in enumerate(zip(ys,zz)) for t in a]); FN=quads(4,len(a),True)+len(V)
    return V,F,N,FN
def uv(who,V,neck=False):
    x,y,w,h=FACE[who]['cell']; u=(V[:,0]-x)/w; v=1-(V[:,1]-y)/h; b=ramp(-V[:,2],-.075,-.035); s=np.where(V[:,0]<0,.012,.988); u=u*(1-b)+s*b
    if neck: u=np.full(len(V),.012); v=np.interp(V[:,1],[1.2,1.29],[.93,.985]); 
    return np.clip(np.c_[u,v],.004,.996)
if __name__=='__main__':
    o=[]
    for who in ('lan','bo'):
        V,F,N,FN=make(who); q=np.load(f'{who}_rig.npz'); print(who,len(F)+len(FN)); A=np.r_[V,N]; G=np.r_[F,FN]; HV,HF=q['hair_V'],q['hair_F']; BV,BF=q['body_V'],q['body_F']; X=np.r_[A,HV,BV]; Y=np.r_[G,HF+len(A),BF+len(A)+len(HV)]
        for yaw in (0,35,90): o.append(shot(A,G,yaw=yaw,mid=(0,1.36,0),sz=.36,W=520,clay=True))
        for yaw in (0,35,90): o.append(shot(X,Y,yaw=yaw,mid=(0,1.36,0),sz=.44,W=520,clay=True))
    sheet('head.jpg',o,6)
