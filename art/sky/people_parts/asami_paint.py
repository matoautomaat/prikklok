"""Asami, step 2: her pictures. Everything is drawn here: cloth with soft folds from the gathering at her left hip, warm skin, a fine chain, waves in the hair.
    python asami_paint.py out [palettes]        writes face_asami, asami_0..5, s (half) and f (far)
Alpha tells the light what it is: 1 cloth and hair, .8 shines like brass, .6 skin."""
from asami_shape import *
from PIL import Image, ImageFilter
import asami_face as AF
SK=A(*AF.SKIN)*1.; HAIR=dict(dark=A(30,19,19),base=A(66,40,33),mid=A(98,60,46),glow=A(168,108,76))
#  the dress; its lining; the shoes
PAL=[(A(196,26,44),A(104,10,24),A(34,28,31)),(A(24,112,92),A(8,58,50),A(34,30,32)),(A(44,66,134),A(20,30,74),A(32,30,38)),(A(222,176,92),A(142,96,40),A(76,46,36)),(A(126,58,128),A(66,24,70),A(38,28,38)),(A(240,226,212),A(176,140,126),A(108,66,52))]
mix=lambda c,b,k: c+(np.asarray(b,'f8')-c)*np.clip(k,0,1)[...,None]
band=lambda d,w: np.exp(-(d/w)**2)
def area(r,R):
    x0,y0,x1,y1=RECT[r]; a,b,c,d=int(np.floor(x0*R))-6,int(np.floor(y0*R))-6,int(np.ceil(x1*R))+6,int(np.ceil(y1*R))+6; a,b=max(a,0),max(b,0); c,d=min(c,R),min(d,R); u=((np.arange(a,c)+.5)/R-x0)/(x1-x0); v=((np.arange(b,d)+.5)/R-y0)/(y1-y0); U,V=np.meshgrid(np.clip(u,0,1),np.clip(v,0,1)); return (slice(b,d),slice(a,c)),U,V
def cloth(U,V,C,low,seed=1):
    """the skirt: U round her (.5 = in front), V from waist to hem"""
    a=(U-.5)*2*np.pi; deep=low; hi=C+(A(255,236,226)-C)*.36; c=np.broadcast_to(C,(*U.shape,3)).copy(); f=ss(.05,.62,V); w=.046*np.cos(a*8+.6)+.018*np.cos(a*5-1.1); c=mix(c,deep,f*ss(-.004,-.055,w)*.62); c=mix(c,hi,f*band(w-.050,.014)*.42)
    # folds gathered at her left hip run down and across to her right
    hx,hv=1.05,.12; r=np.random.default_rng(seed)
    for i,(q,l,k) in enumerate(((-2.05,.34,.55),(-1.55,.52,.60),(-1.10,.72,.58),(-.72,.90,.55),(-.38,.98,.50),(-.10,.95,.42),(.20,.80,.40),(.55,.62,.36))):
        t=np.clip((V-hv)/l,0,1); x=hx+q*(1-(1-t)**1.7)*.92+.03*np.sin(t*7+i); d=a-x; wd=.016+.060*t; on=ss(.0,.05,V-hv)*ss(1.0,.55,t); c=mix(c,deep,on*np.where(d<0,band(d,wd*1.6),band(d,wd*.5))*k); c=mix(c,hi,on*band(d-wd*1.7,wd*.8)*k*.55)
    c=mix(c,deep,band(V-.0,.030)*.45); c=mix(c,deep,ss(.955,1.,V)*.35); c=mix(c,deep*.8,band(V-.958,.0022)*.55); c=mix(c,hi,band(np.abs(a)-.35,.5)*ss(.35,.1,V)*.10); return c
def top(U,V,C,low):
    a=(U-.5)*2*np.pi; hi=C+(A(255,236,226)-C)*.36; c=np.broadcast_to(C,(*U.shape,3)).copy(); y=1.142-V*(1.142-WAIST+.012); fr=np.cos(a)>0
    c=mix(c,low,(band(a-1.35,.30)+band(a+1.35,.30))*.40); c=mix(c,low,fr*band(y-1.045,.017)*band(np.abs(a)-.42,.42)*.34); c=mix(c,low,fr*band(a,.10)*band(y-1.082,.030)*.26); c=mix(c,hi,fr*band(np.abs(a)-.46,.24)*band(y-1.096,.018)*.24)
    for i,(p,q,k) in enumerate(((.0,-.95,.45),(.35,-.62,.42),(.62,-.22,.40),(.86,.22,.36))): t=np.clip((1.055-y)/.10,0,1); x=q+(1.05-q)*t**1.4; c=mix(c,low,ss(0,.2,t)*band(a-x,.035+.03*(1-t))*k); c=mix(c,hi,ss(0,.2,t)*band(a-x-.07,.035)*k*.5)   # folds drawn to her left hip
    for g in (-1,1): c=mix(c,low*.8,band(np.abs(a)-1.62,.010)*.5)
    n=neck_y(np.clip(a,-np.pi,np.pi)); c=mix(c,low*.85,band(y-n+.0050,.0009)*.75); c=mix(c,hi,band(y-n+.0022,.0014)*.35); c=mix(c,low,band(a-np.pi,.012)*.6+band(a+np.pi,.012)*.6); return mix(c,low,band(y-WAIST,.004)*.45)
def lock(U,V,k):
    H=HAIR; base,glow=(H['base'],H['glow']) if k<2 else (H['base']*.82,H['mid']); x=2*U-1; c=np.broadcast_to(base,(*U.shape,3)).copy(); q=x+.10*np.sin(V*9+k*2); c=mix(c,H['mid'],.55*(1-x*x)*ss(.10,.6,V)); c=mix(c,H['dark'],ss(.55,1.0,np.abs(x))*.70); c=mix(c,H['dark'],ss(.12,0,V)*.55); c=mix(c,(132,82,58),ss(.62,1,V)*.42*(1-np.abs(x)))
    for p,e,at,z,g in ((-.34,.12,.20,.10,1.),(.10,.17,.17,.12,.9),(.48,.09,.24,.08,.7),(-.10,.14,.52,.09,.75),(.34,.10,.57,.08,.6),(-.40,.08,.80,.07,.55),(.12,.10,.84,.07,.5)): c=mix(c,glow,ss(1.8*e,.5*e,np.abs(q-p*(1-.25*V)))*band(V-at-.02*k,z)*g*.62)
    for p,e,a,b,g in ((-.52,.030,.05,.95,.7),(-.16,.022,.18,.84,.5),(.30,.036,.03,.97,.75),(.60,.022,.25,.9,.5)): c=mix(c,H['dark'],ss(1.7*e,.7*e,np.abs(q-p*(1-.3*V)))*ss(a,a+.12,V)*ss(b,b-.18,V)*g*.75)
    return c
def shell(U,V):
    H=HAIR; c=np.broadcast_to(H['base'],(*U.shape,3)).copy(); r=np.random.default_rng(4); w=.012*np.sin(V*15+U*9); c=mix(c,H['mid'],.30+0*U)
    for i in range(26): p=(i+.5+r.uniform(-.3,.3))/26; e=r.uniform(.003,.007); a,b=r.uniform(0,.2),r.uniform(.75,1.05); c=mix(c,H['dark'],ss(1.8*e,.5*e,np.abs(U+w-p))*ss(a,a+.1,V)*ss(b,b-.15,V)*r.uniform(.4,.8))
    for at,z,g in ((.17,.055,.60),(.52,.06,.36),(.80,.05,.26)):
        for i in range(22): p=(i+r.uniform(.2,.8))/22; e=r.uniform(.006,.016); c=mix(c,H['glow'],ss(1.7*e,.4*e,np.abs(U+w-p))*band(V-at-r.uniform(-.03,.03),z*r.uniform(.6,1.2))*g*r.uniform(.4,1))
    return mix(c,H['dark'],ss(.05,0,V)*.75)
def skin_face(P,front):
    """neck, breast and shoulders by their place"""
    x,y=P; c=np.broadcast_to(SK,(*x.shape,3)).copy(); sh=A(226,152,116); ax=np.abs(x)
    c=mix(c,sh,ss(1.250,1.212,-y+2.462*0+0*y)*0); c=mix(c,sh*.94,ss(1.205,1.240,y)*band(x,.05)*.62*(1 if front else .5))                          # her chin shades her neck
    if front:
        for g in (-1,1): t=np.clip((g*x-.012)/.085,0,1); l=1.166+.010*t; c=mix(c,sh,(g*x>.012)*ss(.10,.06,g*x*.9)*band(y-l+.0035,.0035)*.55); c=mix(c,(255,226,200),(g*x>.012)*ss(.10,.06,g*x*.9)*band(y-l-.003,.0030)*.5); c=mix(c,sh,band(g*x-.030-(y-1.18)*.35,.0045)*ss(1.176,1.20,y)*ss(1.25,1.22,y)*.35)
        c=mix(c,sh,band(x,.006)*band(y-1.158,.008)*.5)
    else: c=mix(c,sh,band(x,.005)*ss(1.20,1.17,y)*.35)
    # the chain: gold, thin, with one small drop
    l=(1.1500+.62*np.maximum(ax-.0,0)**1.55*8 if front else np.full_like(x,1.205)-.0*ax); d=np.abs(y-l)/np.sqrt(1+(.62*8*1.55*ax**.55 if front else 0*ax)**2); on=(y<1.232)&(ax<(.052 if front else .046)); k=np.where(on,ss(.0019,.0010,d),0); c=mix(c,A(150,84,60),np.where(on,band(d-.0018,.0012),0)*.35); a=.6+.2*k; c=mix(c,(222,166,70),k); 
    if front: q=np.hypot(x/.8,y-1.1448); m=ss(.0046,.0036,q); c=mix(c,(228,172,74),m); c=mix(c,(255,236,180),band(np.hypot(x+.0012,y-1.1462),.0012)*.9); a=np.maximum(a,.6+.2*m)
    return c,a
def arm(U,V,front):
    t=U*.64-.03; q=(V-.5)*.106; c=np.broadcast_to(SK,(*U.shape,3)).copy(); sh=A(226,152,116); c=mix(c,sh,ss(.016,.034,np.abs(q))*.30*(t<.42)); c=mix(c,sh,band(t-.222,.012)*band(q,.02)*(.34 if front else .5)); c=mix(c,sh,band(t-.430,.005)*band(q,.02)*.22)
    c=mix(c,(240,160,128),ss(.50,.57,t)*.35); return c
def compose(R,pal=0,far=False):
    C,low,sho=PAL[pal]; o=np.zeros((R,R,4)); o[...,:3]=HAIR['base']; o[...,3]=1
    def lay(r,f,a=1.): s,U,V=area(r,R); q=f(U,V); o[s]=np.concatenate([q[0] if isinstance(q,tuple) else q,np.broadcast_to(np.asarray(q[1] if isinstance(q,tuple) else a,'f8')[...,None] if isinstance(q,tuple) else np.full((*U.shape,1),a),(*U.shape,1))],-1)
    one=lambda col: (lambda U,V: np.broadcast_to(A(*col),(*U.shape,3)).copy())
    lay('skirt',lambda U,V: cloth(U,V,C,low)); lay('bodice',lambda U,V: top(U,V,C,low))
    for n,f in (('front',True),('back',False)): lay(n,lambda U,V: skin_face(((U-.5)*.36,1.305-V*.265),f))
    lay('armf',lambda U,V: arm(U,V,True),.6); lay('armb',lambda U,V: arm(U,V,False),.6)
    def leg(U,V):
        y=.72-.66*V; c=np.broadcast_to(SK,(*U.shape,3)).copy(); sh=A(226,152,116); c=mix(c,sh,band(U-.5,.12)*band(y-.30,.10)*.25); c=mix(c,sh*.9,ss(.27,.36,y)*.75); k=ss(.385,.395,y); return mix(c,low,k),.6+.4*k
    lay('leg',leg)
    def shoe(U,V):
        a=(V-.5)*2*np.pi; z=U*.208-.066; c=np.broadcast_to(sho,(*U.shape,3)).copy(); c=mix(c,sho+(A(255,240,235)-sho)*.45,band(np.abs(a)-.9,.35)*band(z-.115,.018)*.8); c=mix(c,sho+(A(255,240,235)-sho)*.30,band(np.abs(a)-1.35,.18)*band(z+.02,.05)*.6); w=1.18*ss(-.062,-.034,z)*ss(.090,.045,z); k=ss(.06,-.02,np.abs(a)-w)*(w>.08); c=mix(c,sho*.6,band(np.abs(a)-w-.05,.05)*(w>.05)*.8); s=mix(np.broadcast_to(SK,(*U.shape,3)).copy(),A(226,152,116),ss(.03,.07,z)*.35+band(np.abs(a)-w,.16)*.4); return mix(c,s,k),1-.4*k-.12*(1-k)
    lay('shoe',shoe); lay('sole',one(sho*.7)); lay('lining',lambda U,V: mix(np.broadcast_to(low,(*U.shape,3)).copy(),low*.55,ss(.1,.9,V))); lay('gold',one((222,166,70)),.8)
    lay('strap',lambda U,V: mix(mix(np.broadcast_to(C,(*U.shape,3)).copy(),low*.85,band(np.abs(V-.5)-.36,.03)*.75),low,band(U-.5,.10)*0+ss(.12,0,U)*.3+ss(.88,1,U)*.3))
    lay('ear',lambda U,V: mix(np.broadcast_to(SK,(*U.shape,3)).copy(),A(206,118,86),band(np.hypot((U-.55)/.8,(V-.42)),.24)*.62),.6); lay('shell',shell); lay('lock0',lambda U,V: lock(U,V,0)); lay('dark',one(HAIR['dark']*.9))
    if far: im=np.asarray(Image.open('face_asami.png').convert('RGB').crop((0,0,512,512))).astype('f8'); s,U,V=area('face',R); o[s]=np.concatenate([im[(V*511).astype(int),(U*511).astype(int)],np.full((*U.shape,1),.6)],-1)
    else: lay('lock1',lambda U,V: lock(U,V,1)); lay('lock2',lambda U,V: lock(U,V,2))
    return Image.fromarray(np.clip(o*A(1,1,1,255)+.5,0,255).astype('u1'))
def save(p,name,size,q,dst):
    if p.size[0]!=size: p=Image.merge(p.mode,[c.resize((size,size*p.size[1]//p.size[0]),Image.LANCZOS) for c in p.split()])
    p.save(f'{dst}{name}.webp',quality=q,method=6,exact=True,alpha_quality=70); print(name,os.path.getsize(f'{dst}{name}.webp')//1024,'KB')
if __name__=='__main__':
    a=sys.argv[1]; dst=os.environ.get('PEOPLE_OUT',os.path.join(HERE,'..','..','..','web','sky','assets'))+'/people/'
    if a=='look': compose(2048,int(sys.argv[2]) if len(sys.argv)>2 else 0).save('asami_t.png')
    if a=='out':
        save(Image.open('face_asami.png'),'face_asami',2048,86,dst)
        for p in ([int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else range(6)): im=compose(2048,p); save(im,f'asami_{p}',2048,80,dst); save(im,f'asami_{p}s',1024,82,dst); save(compose(1024,p,True),f'asami_{p}f',512,84,dst)
