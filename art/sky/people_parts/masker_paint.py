"""De Maskerkoning, step 2: his pictures. Everything is drawn here: plates of black jade with bronze edges, plum cloth with a cloud pattern, a dark
robe, black hair combed up to the knot.
    python masker_paint.py out [palettes]        writes face_masker, masker_0..5, s (half) and f (far)
Alpha tells the light what it is: 1 cloth and hair, .9 jade that shines a little, .8 bronze, .6 skin, .4 glows by itself (his eyes, seen from afar)."""
from masker_shape import *
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
SK=A(214,166,132); SKD=A(170,112,86); BR=A(172,120,56); BRL=A(240,198,118); BRD=A(84,52,26); JD=A(24,31,33); JL=A(76,104,100); JK=A(10,13,16); INK=A(24,20,24)
#  the cloak (and the strip of cloth), its shade, its clouds; the robe; the lining, sash and ribbons
PAL=[(A(78,34,78),A(42,16,46),A(150,92,136),A(38,28,42),A(134,20,30)),(A(34,48,98),A(16,24,56),A(104,132,184),A(26,30,46),A(146,92,30)),(A(122,24,32),A(66,10,18),A(206,104,84),A(40,24,28),A(44,40,52)),(A(44,42,50),A(20,18,24),A(142,120,84),A(30,28,34),A(132,22,30)),(A(196,186,176),A(134,120,118),A(118,86,104),A(62,54,64),A(88,36,84)),(A(186,122,40),A(116,64,18),A(248,212,130),A(48,34,30),A(110,20,34))]
mix=lambda c,b,k: c+(np.asarray(b,'f8')-c)*np.clip(k,0,1)[...,None]; band=lambda d,w: np.exp(-(d/w)**2)
def flat(c,U): return np.broadcast_to(np.asarray(c,'f8'),(*U.shape,3)).copy()
def area(r,R):
    x0,y0,x1,y1=RECT[r]; a,b,c,d=max(int(np.floor(x0*R))-6,0),max(int(np.floor(y0*R))-6,0),min(int(np.ceil(x1*R))+6,R),min(int(np.ceil(y1*R))+6,R); u=((np.arange(a,c)+.5)/R-x0)/(x1-x0); v=((np.arange(b,d)+.5)/R-y0)/(y1-y0); U,V=np.meshgrid(np.clip(u,0,1),np.clip(v,0,1)); return (slice(b,d),slice(a,c)),U,V
# ------------------------------------------------------------------ the cloud pattern: curls on a line, drawn once
def cloud(d,x,y,s,g,w):
    """one cloud of our own: three curls and two long tails, w dots thick"""
    def curl(cx,cy,r,a0,turn): t=np.linspace(0,1,26); q=r*(1-.86*t); a=a0+turn*t; return [(x+g*(cx+k*np.cos(b))*s,y+(cy+k*np.sin(b))*s) for k,b in zip(q,a)]
    P=curl(-.42,.02,.30,np.pi*.5,9.)[::-1]+curl(.02,-.16,.38,np.pi*.98,1.2)[:14]+curl(.46,.04,.27,-np.pi*.75,9.5); d.line(P[:26],fill=255,width=w,joint='curve'); d.line(curl(.02,-.10,.40,np.pi*1.02,3.1)[:20],fill=255,width=w,joint='curve'); d.line(P[-26:],fill=255,width=w,joint='curve')
    for k,(a,b,h) in enumerate(((-.95,.55,.36),(-.55,1.05,.50))): t=np.linspace(0,1,18); d.line([(x+g*(a+(b-a)*q)*s,y+(h-.09*np.sin(q*np.pi))*s) for q in t],fill=255,width=max(w-1,1),joint='curve')
def pattern(shape,step,s,w,seed=0):
    h,wd=shape; k=2; im=Image.new('L',(wd*k,h*k)); d=ImageDraw.Draw(im); i=0
    for r,y in enumerate(np.arange(step*.45,h+step,step*.82)):
        for x in np.arange(step*(.5 if r%2 else 0),wd+step,step*1.25): i+=1; cloud(d,x*k,y*k,s*k,1 if (r+i)%2 else -1,w*k)
    return np.asarray(im.resize((wd,h),Image.LANCZOS)).astype('f8')/255
def cloak(U,V,P,R):
    C,low,cl,_,_=P; c=flat(C,U); x=2*U-1; f=ss(.05,.65,V); w=.016*np.cos(x*15.5+.4)+.007*np.cos(x*8.-1.); c=mix(c,low,f*ss(.002,-.018,w)*.70); c=mix(c,C+(A(255,226,240)-C)*.22,f*band(w-.018,.006)*.55); c=mix(c,low,ss(.16,.0,V)*.45); c=mix(c,low,ss(.80,1,np.abs(x))*.30)
    q=pattern(U.shape,R*.118,R*.050,max(int(R*.0023),1)); fade=ss(.06,.24,V); c=mix(c,cl,q*(.45+.30*fade)*(1-.35*ss(.002,-.018,w)*f))
    # the hem: a band of darker cloth between two gold lines, waves and rocks in it
    c=mix(c,low*.80,ss(.885,.889,V)); y=(V-.889)/.111; a=x*np.pi*9; 
    for k in range(3): ph=a+k*2.1; r=np.abs(((ph/np.pi/2)%1)-.5)*2; h=.30+.18*k+.26*np.sqrt(np.clip(1-r**2,0,1)); c=mix(c,cl,band(y-h,.030)*.75)
    g=np.maximum(band(V-.884,.0026),band(V-.990,.0032))+band(np.abs(x)-.972,.007)*0; e=np.maximum(g,ss(.984,.990,np.abs(x))); c=mix(c,BR*1.25,e); return c,1-.2*(e>.5)
def robe(U,V,P):
    C=P[3]; c=flat(C,U); a=(U-.5)*2*np.pi; f=ss(.1,.6,V); w=.040*np.cos(a*7+.5)+.016*np.cos(a*4-1.); c=mix(c,C*.45,f*ss(-.004,-.05,w)*.75); c=mix(c,C+(A(190,150,190)-C)*.28,f*band(w-.045,.014)*.6); c=mix(c,P[0],ss(.915,.918,V)*.8); c=mix(c,P[1],band(V-.965,.018)*.4); e=np.maximum(band(V-.914,.0035),band(V-.992,.005)); return mix(c,BR,e),1-.2*(e>.5)
def apron(U,V,P,R):
    C,low,cl,_,_=P; c=flat(C*.92+low*.08,U); x=2*U-1; q=pattern(U.shape,R*.085,R*.034,max(int(R*.0016),1)); c=mix(c,cl,q*.70*ss(.86,.80,np.abs(x))); edge=np.minimum((1-np.abs(x))*.095,(1-V)*.29); c=mix(c,low*.75,ss(.0125,.0115,edge)); e=np.maximum(band(edge-.0135,.0014),band(edge-.0030,.0016)); c=mix(c,low,ss(.18,0,V)*.6); return mix(c,BR*1.25,e),1-.2*(e>.5)
def jade(U,V,seed=3):
    """black jade: nearly black, with slow veins that catch a green light"""
    r=np.random.default_rng(seed); n=gaussian_filter(r.random(U.shape),(max(U.shape)/90,max(U.shape)/50),mode='wrap'); n=(n-n.mean())/n.std(); m=gaussian_filter(r.random(U.shape),max(U.shape)/160,mode='wrap'); m=(m-m.mean())/m.std(); c=flat(JD,U); c=mix(c,JK,.5+.35*n); c=mix(c,JL,band(n-.6,.16)*.30); return mix(c,JL,ss(1.6,2.6,m)*.25)
def plate(U,V):
    """one row of plates; 12/2.2 of them lie beside each other over the width"""
    c=jade(U,V); n=5.4545; q=(U*n)%1; x=2*q-1; c=mix(c,JK*.6,ss(.18,.0,V)*.8); c=mix(c,JL*1.15,band(x+.25,.30)*band(V-.45,.22)*.55); c=mix(c,(150,186,172),band(x+.42,.10)*band(V-.38,.16)*.45); b=.90-.17*np.abs(x)**2.4; e=ss(b-.02,b+.02,V); s=ss(.91,.95,np.abs(x)); c=mix(c,JK*.5,ss(.84,.92,np.abs(x))*.9); m=np.maximum(e,s*ss(.12,.3,V)*.0); c=mix(c,JK*.4,band(V-b+.035,.028)*.8); br=mix(flat(BR,U),BRL,band(V-b-.055,.03)*.9); br=mix(br,BRD*.6,ss(.965,1,V)*.7+s*.8); c=c+(br-c)*m[...,None]
    k=band(np.hypot(x*1.05,(V-.22)*1.),.085); k=ss(.4,.6,k)*(V>.05); c=mix(c,BR*1.05,k*ss(.1,.2,V)); return c,.9-.1*np.maximum(m,k)
def chest(U,V):
    a=(U-.5)*2*np.pi; y=1.222-V*.257; c=jade(U,V,8); fr=np.cos(a)>0; c=mix(c,JK*.5,ss(1.075,1.050,y)*.5); c=mix(c,JL,fr*band(np.abs(a)-.62,.34)*band(y-1.120,.026)*.50); c=mix(c,(150,186,172),fr*band(np.abs(a)-.55,.16)*band(y-1.130,.011)*.40)
    l=[(np.abs(a)-.02)]; e=0*U
    neck=1.190+.0*a; e=np.maximum(e,band(y-1.196,.0032)); e=np.maximum(e,band(y-1.056,.0028)); s=1.172-.095*ss(.35,1.35,np.abs(a)); e=np.maximum(e,fr*band(y-s,.0026)*(np.abs(a)<1.42)); s2=1.085+.045*ss(.5,1.42,np.abs(a)); e=np.maximum(e,fr*band(y-s2+.012,.0022)*(np.abs(a)>.42)*(np.abs(a)<1.42)); e=np.maximum(e,band(np.abs(a)-1.47,.018)*(y<1.19)); b=~fr; e=np.maximum(e,b*band(np.pi-np.abs(a)-.10,.016)*(y<1.19))
    r=np.hypot((np.abs(a)-.98)*.115,y-1.112); an=np.arctan2(y-1.112,(np.abs(a)-.98)*.115); e=np.maximum(e,fr*band(((r/.0085-an/(2*np.pi))%1)-.5,.16)*(r<.0235)*(r>.004))
    c=mix(c,JK*.4,np.clip(e*1.0,0,1)*0+band(y-1.050,.006)*.8); br=mix(flat(BR*1.08,U),BRL,band(np.sin(a*3+y*60),.35)*.35); k=ss(.45,.65,e); c=c+(br-c)*k[...,None]; cl=ss(1.204,1.207,y); c=c+(A(34,26,38)-c)*cl[...,None]; return c,np.where(cl>.5,1.,.9-.1*k)
def roof(U,V):
    c=jade(U,V,5); n=9; x=2*((U*n)%1)-1; c=mix(c,JK*.45,ss(.72,.95,np.abs(x))*.85); c=mix(c,JL*1.1,band(x+.2,.35)*band(V-.5,.25)*.55); c=mix(c,JK*.5,ss(.25,0,V)*.8); b=.85-.06*np.abs(x)**2; e=ss(b-.02,b+.02,V); br=mix(flat(BR,U),BRL,band(V-.91,.03)*.8); br=mix(br,BRD,ss(.95,1,V)*.8); w=band(((U*n*2+.5)%1)-.5,.10)*band(V-.92,.03); br=mix(br,BRD*.7,w*.7); c=mix(c,JK*.4,band(V-b+.04,.03)*.8); c=c+(br-c)*e[...,None]; return c,.9-.1*e
def disc(U,V):
    x,y=2*U-1,1-2*V; r=np.hypot(x,y); a=np.arctan2(y,x); c=flat(BR,U); c=mix(c,BRL,band(r-.90,.05)*.8); c=mix(c,BRD,band(r-.78,.04)*.9); j=r<.74; g=jade(U,V,11)*1.6+A(16,40,34); g=mix(g,(150,204,180),band(np.hypot(x+.25,y-.30),.22)*.55); c=np.where(j[...,None],g,c); s=band(((r/.30-a/(2*np.pi)*2)%1)-.5,.17)*(r<.64)*(r>.10); s=np.maximum(s,band(r-.0,.11)); k=ss(.45,.7,s); c=c+(BR*1.2-c)*k[...,None]; return c,np.where(j,.9-.1*k,.8)
def sash(U,V,P):
    C=P[4]; c=flat(C,U); c=mix(c,C*.45,(band(V-.0,.16)+band(V-1.,.16))*.7); 
    for i,(p,k) in enumerate(((.30,.5),(.52,.4),(.74,.5))): c=mix(c,C*.5,band(V-p-.05*np.sin(U*24+i*2),.035)*k); c=mix(c,C+(A(255,220,190)-C)*.35,band(V-p+.09-.05*np.sin(U*24+i*2),.04)*k*.7)
    return c
def sleeve(U,V,P):
    C=P[3]*1.15; c=flat(C,U); c=mix(c,C*.45,band(V-.66-.03*np.sin(U*12),.05)*.6+band(V-.52-.04*np.sin(U*9+1),.03)*.4); c=mix(c,C+(A(200,160,200)-C)*.25,band(V-.59-.03*np.sin(U*11),.035)*.5); return mix(c,C*.4,ss(.93,1,V)*.7)
def boot(U,V):
    c=flat(A(30,26,30),U); y=.70-V*.625; x=(U-.5)*2*np.pi; c=mix(c,(74,64,70),band(np.abs(x)-.5,.5)*band(y-.30,.10)*.45); c=mix(c,(10,8,10),band(y-.145-.008*np.sin(U*15),.010)*.6+band(y-.115,.008)*.5); e=np.maximum(band(y-.425,.0050),band(y-.405,.0025)); e=np.maximum(e,band(x,.05)*(y<.40)*(y>.11)*.0); return mix(c,BR,ss(.4,.7,e)),1-.2*(e>.5)
def shoe(U,V):
    a=(V-.5)*2*np.pi; z=U*.230-.072; c=flat(A(30,26,30),U); c=mix(c,(84,74,80),band(np.abs(a)-.7,.30)*band(z-.10,.03)*.6); s=ss(1.92,2.02,np.abs(a)); c=mix(c,(196,184,168),s*ss(2.75,2.6,np.abs(a))); c=mix(c,(40,30,28),ss(2.6,2.75,np.abs(a))); e=band(np.abs(a)-1.88,.035); c=mix(c,BR,ss(.4,.7,e)*(z>-.05)); return c,1.
def hair(U,V):
    """combed strokes that run up to the knot"""
    c=flat(INK,U); r=np.random.default_rng(3)
    for i in range(64): p=(i+.5+r.uniform(-.3,.3))/64; e=r.uniform(.0025,.006); c=mix(c,(9,7,10) if i%2 else (62,54,64),ss(1.7*e,.2*e,np.abs(U-p+.004*np.sin(V*9+i)))*ss(r.uniform(0,.25),.4,1-V)*r.uniform(.35,.75))
    c=mix(c,(96,86,100),band(V-.62-.02*np.sin(U*70),.075)*.42); return mix(c,(8,6,9),ss(.92,1,V)*.4)
def knot(U,V): c=flat(INK,U); c=mix(c,(8,6,9),band(((U*7+V*.8)%1)-.5,.12)*.8); return mix(c,(88,78,92),band(V-.42,.12)*band(((U*7+V*.8)%1)-.0,.3)*.7)
def hand(U,V,front):
    c=flat(SK,U); q=(U-.5)*.13; t=V*.24-.04; c=mix(c,SKD,ss(.030,.052,np.abs(q))*.30); c=mix(c,SKD,ss(.10,.19,t)*.22); c=mix(c,(236,190,156),band(q,.022)*band(t-.045,.03)*.4)
    if front: c=mix(c,SKD,band(q-.010-.2*(t-.05),.0022)*band(t-.05,.022)*.55); c=mix(c,SKD,band(t-.082,.0022)*(np.abs(q)<.03)*.35)
    else: [None]; c=mix(c,SKD,band(t-.088,.0030)*(np.abs(q)<.036)*.32)
    return c
def compose(R,pal=0,far=False):
    P=PAL[pal]; o=np.zeros((R,R,4)); o[...,:3]=INK; o[...,3]=1
    def lay(r,f,a=1.):
        s,U,V=area(r,R); q=f(U,V); c,al=q if isinstance(q,tuple) else (q,a); o[s]=np.dstack([c,np.broadcast_to(np.asarray(al,'f8'),U.shape)])
    lay('cloak',lambda U,V: cloak(U,V,P,R)); lay('robe',lambda U,V: robe(U,V,P)); lay('apron',lambda U,V: apron(U,V,P,R)); lay('plate',plate); lay('chest',chest); lay('roof',roof); lay('disc',disc); lay('sash',lambda U,V: sash(U,V,P)); lay('sleeve',lambda U,V: sleeve(U,V,P)); lay('boot',boot); lay('shoe',shoe); lay('knot',knot)
    lay('hair',hair); lay('bronze',lambda U,V: flat(BR*1.12,U),.8); lay('dark',lambda U,V: flat(A(20,15,20),U)); lay('neck',lambda U,V: mix(flat(SK*.93,U),SKD*.8,ss(.35,0,V)*.8),.6); lay('ear',lambda U,V: mix(flat(SK,U),SKD,band(np.hypot((U-.55)/.8,V-.42),.24)*.7),.6)
    def coll(U,V):
        C,low,cl,_,lin=P; out=V<.5; v=1-V*2; c=np.where(out[...,None],flat(C,U),flat(lin*.85,U)); c=mix(c,cl,out*(band(v-.40-.10*np.sin(U*56),.05)+band(v-.40+.10*np.sin(U*56),.05))*.55); c=mix(c,BR*1.2,out*band(v-.76,.045)); c=mix(c,np.where(out[...,None],low,lin*.4),np.where(out,ss(.35,0,v),ss(.4,1,V*2-1))*.7); return c
    lay('collar',coll)
    if far:
        im=np.asarray(Image.open('face_masker.png').crop((0,0,512,512))).astype('f8'); s,U,V=area('face',R); im=np.asarray(Image.fromarray(im.astype('u1')).resize((U.shape[1]*2,U.shape[0]*2),Image.LANCZOS)).astype('f8'); q=im[(V*(im.shape[0]-1)).astype(int),(U*(im.shape[1]-1)).astype(int)]; q[...,3]/=255; o[s]=q
    else:
        lay('lining',lambda U,V: (lambda C,x: mix(mix(flat(C,U),C*.35,ss(0,-.012,.016*np.cos(x*15.5+.4)+.007*np.cos(x*8.-1.))*.7+ss(.2,0,V)*.5),C+(A(255,190,170)-C)*.2,band(np.cos(x*15.5+.4)-1,.2)*.4))(P[4],2*U-1)); lay('handf',lambda U,V: hand(U,V,True),.6); lay('handb',lambda U,V: hand(U,V,False),.6)
    return Image.fromarray(np.clip(o*A(1,1,1,255)+.5,0,255).astype('u1'),'RGBA')
def save(p,name,size,q,dst):
    if p.size[0]!=size: p=Image.merge(p.mode,[c.resize((size,size*p.size[1]//p.size[0]),Image.LANCZOS) for c in p.split()])
    p.save(f'{dst}{name}.webp',quality=q,method=6,exact=True,alpha_quality=40); print(name,os.path.getsize(f'{dst}{name}.webp')//1024,'KB')
if __name__=='__main__':
    a=sys.argv[1]; dst=os.environ.get('PEOPLE_OUT',os.path.join(HERE,'..','..','..','web','sky','assets'))+'/people/'
    if a=='look': compose(2048,int(sys.argv[2]) if len(sys.argv)>2 else 0).save('masker_t.png')
    if a=='out':
        if len(sys.argv)<3 or 'face' in sys.argv[2]: save(Image.open('face_masker.png'),'face_masker',2048,60,dst)
        for p in ([int(x) for x in sys.argv[2].split(',') if x.isdigit()] if len(sys.argv)>2 else range(6)): im=compose(2048,p); save(im,f'masker_{p}',2048,48,dst); save(im,f'masker_{p}s',1024,60,dst); save(compose(1024,p,True),f'masker_{p}f',512,66,dst)
