"""six oiled paper umbrellas: from above on the left, from below on the right, wood and brass in the corners"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from own import line_at
K=3; H=512*K; R=.486*H; O=(H/2,H/2)
SILK=[('#C8402E','#F3D79C'),('#2E8E7C','#F4ECCE'),('#EDB23E','#B4431F'),('#2F559C','#E2EDF7'),('#E294A8','#FFF4EE'),('#574782','#EBCF84')]
hexa=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
def at(a,r): return (O[0]+np.sin(a)*r*R,O[1]+np.cos(a)*r*R)                                                          # a = around, r = 0..1 from the middle
class Paper:
    def __init__(s,c): s.im=Image.new('RGB',(H,H),tuple(int(x) for x in c)); s.disc=Image.new('L',(H,H)); ImageDraw.Draw(s.disc).ellipse((O[0]-R,O[1]-R,O[0]+R,O[1]+R),fill=255)
    def put(s,m,c,k=1.,blur=0):
        if blur: m=m.filter(ImageFilter.GaussianBlur(blur))
        if k<1: m=m.point(lambda v: int(v*k))
        s.im.paste(Image.new('RGB',(H,H),tuple(int(min(255,max(0,x))) for x in c)),(0,0),m)
    def poly(s,P,c,**k): m=Image.new('L',(H,H)); ImageDraw.Draw(m).polygon([tuple(p) for p in P],fill=255); s.put(m,c,**k)
    def lines(s,Ps,w,c,**k): m=Image.new('L',(H,H)); d=ImageDraw.Draw(m); [d.line([tuple(p) for p in P],fill=255,width=int(w*K),joint='curve') for P in Ps]; s.put(m,c,**k)
    def ring(s,r,w,c,**k): m=Image.new('L',(H,H)); ImageDraw.Draw(m).ellipse((O[0]-r*R,O[1]-r*R,O[0]+r*R,O[1]+r*R),outline=255,width=int(w*R)); s.put(m,c,**k)
def shape(P,a,r,size,turn=0.,flip=False):
    """a drawing (x right, y out) set down at a place on the paper, with its top to the middle"""
    P=np.array(P,float)*(-1 if flip else 1,1); c,s=np.cos(turn),np.sin(turn); P=np.c_[P[:,0]*c-P[:,1]*s,P[:,0]*s+P[:,1]*c]*size*R; x,y=at(a,r); t=np.array([np.cos(a),-np.sin(a)]); o=np.array([-np.sin(a),-np.cos(a)]); return np.array([x,y])+P[:,:1]*t+P[:,1:]*o
sm=lambda P,n=40: line_at(np.c_[np.array(P,float),np.zeros(len(P))],np.linspace(0,1,n))[:,:2]
def crane(p,a,r,s,c,dark,acc,turn=0,flip=False):
    q=lambda P: shape(P,a,r,s,turn,flip); body=sm([(-.62,-.08),(-.30,.05),(.05,.07),(.34,.16),(.62,.34),(.80,.38),(.98,.33),(.80,.30),(.62,.24),(.36,.02),(.06,-.10),(-.30,-.10),(-.62,-.08)],70)
    w1=np.r_[sm([(-.10,.02),(-.22,.46),(-.10,.86),(.16,1.10)],24),sm([(.16,1.10),(.20,.70),(.26,.36),(.24,.08)],24)]; w2=np.r_[sm([(-.16,-.02),(-.52,.30),(-.92,.46),(-1.16,.44)],24),sm([(-1.16,.44),(-.80,.20),(-.40,-.02),(-.12,-.08)],24)]
    for w in (w2,w1): p.poly(q(w),c)
    for k in range(5): f=k/4; p.lines([q(sm([(-.17+.10*f*0,.40+.13*k),(-.02,.36+.15*k),(.18,.22+.17*k)],10))],1.0,dark,k=.45)
    p.poly(q([(.16,1.10),(.02,.98),(-.09,.84),(.02,.80),(.18,.86)]),dark); p.poly(q([(-1.16,.44),(-.98,.47),(-.80,.42),(-.84,.30),(-.98,.32)]),dark); p.poly(q(body),c); p.poly(q([(-.58,-.02),(-.92,-.02),(-1.10,-.12),(-.86,-.12),(-.58,-.12)]),dark); p.lines([q([(-.55,-.08),(-1.02,-.24)]),q([(-.50,-.09),(-.96,-.30)])],1.4,dark); p.poly(q(sm([(.70,.40),(.80,.43),(.88,.39),(.80,.36),(.70,.40)],20)),acc); p.poly(q([(.92,.37),(1.12,.29),(.92,.33)]),dark)
def cloud(p,a,r,s,c,flip=False,k=1.):
    q=lambda P: shape(P,a,r,s,0,flip); t=np.linspace(0,1,50)
    for x,y,z,sg in ((-.42,.05,.30,1),(.02,.18,.40,1),(.46,.04,.28,-1)): th=t*2.6*np.pi; rr=z*(1-.78*t); p.lines([q(np.c_[x+sg*-np.cos(th)*rr,y+np.sin(th)*rr])],2.6,c,k=k)
    p.lines([q(sm([(-.98,-.22),(-.5,-.28),(0,-.20),(.5,-.28),(1.02,-.20)],40)),q(sm([(-.70,-.38),(-.2,-.42),(.3,-.36),(.72,-.40)],40))],2.6,c,k=k)
def flower(p,a,r,s,c,heart,n=5,turn=0.,edge=None):
    for i in range(n):
        g=turn+i/n*2*np.pi; P=np.r_[sm([(0,.06),(-.30,.34),(-.32,.72),(-.08,.92)],16),sm([(-.08,.92),(0,.84),(.08,.92)],6),sm([(.08,.92),(.32,.72),(.30,.34),(0,.06)],16)]; Q=shape(P,a,r,s,g); p.poly(Q,c); 
        if edge is not None: p.lines([Q],1.2,edge,k=.6); p.lines([shape([(0,.15),(0,.52)],a,r,s,g)],1.2,edge,k=.6)
    p.poly(shape(np.c_[np.cos(np.linspace(0,6.3,20)),np.sin(np.linspace(0,6.3,20))]*np.array([.17,.17]),a,r,s),heart); p.lines([shape([(0,0),(.30*np.sin(i),.30*np.cos(i))],a,r,s) for i in np.arange(7)*.9],1.0,heart)
def waves(p,r0,rows,c,k=.9,n=22):
    for j in range(rows):
        r=r0+j*.052
        for i in range(n): a=(i+.5*(j%2))/n*2*np.pi; p.lines([[at(a+np.sin(t)*z*np.pi/n/1.0,r-np.cos(t)*z*.075) for t in np.linspace(-1.5,1.5,14)] for z in (1.,.68,.36)],1.7,c,k=k)
def fan(p,a,r,s,c,vein,turn=0):
    P=np.r_[[(0,-.55),(.03,-.10)],[(np.sin(t)*(.62+.05*np.sin(t*14)),-.10+np.cos(t)*(.72+.05*np.sin(t*14))) for t in np.linspace(1.25,.07,20)],[(0,.34)],[(np.sin(t)*(.62+.05*np.sin(t*14)),-.10+np.cos(t)*(.72+.05*np.sin(t*14))) for t in np.linspace(-.07,-1.25,20)],[(-.03,-.10)]]; p.poly(shape(P,a,r,s,turn),c); p.lines([shape([(0,-.1),(np.sin(t)*.52,-.10+np.cos(t)*.60)],a,r,s,turn) for t in (-1.,-.6,-.25,.25,.6,1.)],1.0,vein,k=.6)
def design(p,i):
    A,B=map(hexa,SILK[i]); gold=np.array((236,190,96)); r=np.random.RandomState(4+i)
    if i==0:
        for k in range(5): cloud(p,k/5*2*np.pi+.62,.80,.155,B,k%2==0); 
        for k in range(3): cloud(p,k/3*2*np.pi+1.1,.40,.10,gold,k%2==0,.8)
        for k,(z,s) in enumerate(((.60,.20),(.54,.17),(.63,.19),(.52,.16),(.60,.18))): crane(p,k/5*2*np.pi,z,s,(252,246,232),(52,34,40),(214,60,44),(.25,-.2,.1,.35,-.1)[k],k%2==1)
    if i==1:
        for k in range(7): a=k/7*2*np.pi; p.lines([[at(a+np.sin(t*3)*.05,.95-.30*t) for t in np.linspace(0,1,14)]],3,(24,92,78)); p.poly(shape(np.c_[np.cos(np.linspace(0,6.1,40)),np.sin(np.linspace(0,6.1,40))*.62],a+.42,.80,.115),(30,112,94)); p.lines([shape([(0,0),(np.cos(t),np.sin(t)*.62)],a+.42,.80,.105) for t in np.arange(9)*.7],1.1,(120,196,170),k=.7)
        for k in range(7): flower(p,k/7*2*np.pi,.64,.135,(252,236,232),gold,8,k,(226,120,140))
        for k in range(5): flower(p,k/5*2*np.pi+.5,.34,.07,(252,226,226),gold,6,k,(226,120,140))
    if i==2:
        for k in range(46): a=r.rand()*6.28; z=np.sqrt(r.uniform(.05,.90)); fan(p,a,z,r.uniform(.055,.105),((190,74,36),(246,214,120),(214,112,40),(168,56,34))[k%4],(120,44,24),r.rand()*6.28)
    if i==3:
        waves(p,.64,6,B); p.poly([at(t,.20) for t in np.linspace(0,6.28,60)],(250,244,220),k=.0)
        for k in range(6): cloud(p,k/6*2*np.pi+.3,.47,.12,(150,186,226),k%2==0,.9)
        for k in range(4): a=k/4*2*np.pi+.2; q=lambda P: shape(P,a,.72,.17,.35,k%2==0); p.poly(q(sm([(-.75,.0),(-.3,.22),(.25,.20),(.62,.02),(.25,-.18),(-.3,-.16),(-.75,0)],50)),(246,120,66)); p.poly(q([(-.68,.0),(-1.05,.26),(-.95,.0),(-1.08,-.22)]),(252,232,214)); p.poly(q(sm([(-.1,.18),(.05,.38),(.22,.18)],12)),(252,232,214)); p.poly(q(sm([(-.25,.14),(.05,.16),(.12,-.02),(-.2,-.06),(-.25,.14)],20)),(252,240,226)); p.poly(q(sm([(.42,.10),(.48,.12),(.50,.07),(.44,.05),(.42,.10)],10)),(30,26,40))
    if i==4:
        for k in range(5): a=k/5*2*np.pi; S=sm([(a-.55,.95),(a-.30,.80),(a+.02,.72),(a+.18,.52),(a+.42,.40)],40); p.lines([[at(x,y) for x,y in S]],4.2,(116,62,58)); T=sm([(a+.02,.72),(a+.22,.80),(a+.40,.86)],20); p.lines([[at(x,y) for x,y in T]],2.8,(116,62,58)); [flower(p,S[j,0]+.05*(-1)**j,S[j,1]+.03*(-1)**j,.062+.02*(j%3),((255,250,248),(222,74,104),(255,226,232))[j%3],(240,196,96),5,j,(206,92,116)) for j in (6,14,20,27,33,39)]; flower(p,T[-1,0],T[-1,1],.07,(255,250,248),(240,196,96),5,1,(206,92,116))
        for k in range(26): a,z=r.rand()*6.28,np.sqrt(r.uniform(.04,.85)); p.poly(shape(sm([(0,-.5),(.4,0),(0,.5),(-.4,0),(0,-.5)],16),a,z,.024,r.rand()*6),(255,240,240),k=.85)
    if i==5:
        for j,(z,c) in enumerate(((.74,(104,86,150)),(.82,(78,62,122)),(.90,(52,42,92)))): P=[at(t,z+.05*np.sin(t*7+j*2)*np.sin(t*3+j)+.03*np.sin(t*17+j)) for t in np.linspace(0,6.283,220)]+[at(t,1.0) for t in np.linspace(6.283,0,120)]; p.poly(P,c)
        for k in range(90): a,z=r.rand()*6.28,np.sqrt(r.uniform(.03,.52)); s=r.uniform(.004,.014); p.poly(shape([(0,s*2.2/s),(.3,.3),(2.2,0),(.3,-.3),(0,-2.2),(-.3,-.3),(-2.2,0),(-.3,.3)],a,z,s),B,k=.95)
        for k in range(5): a=k/5*2*np.pi+.3; [p.poly(shape(np.array(sm(w,26))*(m,1),a,.50,.12,.4*k),(248,214,130) if j==0 else (255,238,190)) for m in (1,-1) for j,w in enumerate(([(0,.05),(.28,.62),(.86,.78),(.80,.28),(.34,-.02),(0,.05)],[(0,-.02),(.42,-.10),(.62,-.46),(.36,-.66),(.10,-.36),(0,-.02)]))]; p.lines([shape([(0,.30),(0,-.42)],a,.50,.12,.4*k)],3,(60,40,60))
def fibre(im,seed,k=9):
    r=np.random.RandomState(seed); a=np.asarray(im).astype(float); n=np.asarray(Image.fromarray((r.rand(90,90)*255).astype('u1')).resize((H,H),Image.BICUBIC)).astype(float)/255-.5; m=np.asarray(Image.fromarray((r.rand(H//3,40)*255).astype('u1')).resize((H,H),Image.BICUBIC)).astype(float)/255-.5; return Image.fromarray(np.clip(a+n[...,None]*k*1.6+m[...,None]*k,0,255).astype('u1'))
def sheet(i,size=512):
    A,B=map(hexa,SILK[i]); gold=np.array((226,176,84)); y,x=np.mgrid[0:H,0:H]; d=np.hypot(x-O[0],y-O[1])/R; out=Image.new('RGB',(2*H,H))
    p=Paper(A); g=np.asarray(p.im).astype(float)*(1.10-.24*np.clip(d,0,1)**1.6)[...,None]; p.im=Image.fromarray(np.clip(g,0,255).astype('u1')); design(p,i); bare=p.im.copy()
    p.lines([[at(k/16*2*np.pi,.07),at(k/16*2*np.pi,1.)] for k in range(16)],3.0,A*.55,k=.55); p.lines([[at(k/16*2*np.pi+.012,.07),at(k/16*2*np.pi+.012,1.)] for k in range(16)],1.4,A*1.25+24,k=.5)
    p.ring(1.0,.045,A*.42); p.ring(.955,.012,gold); p.ring(.14,.14,A*.36); p.ring(.155,.016,gold); p.ring(.085,.012,gold); top=fibre(p.im,i)
    q=Paper(A); b=np.asarray(ImageChops.offset(bare,0,0)).astype(float); g=b*.42+(A*.62+np.array((255,214,150))*.40)*.58; g*=(1.12-.34*np.clip(d,0,1)**1.3)[...,None]; q.im=Image.fromarray(np.clip(g,0,255).astype('u1'))
    q.lines([[at(k/32*2*np.pi,.09),at(k/32*2*np.pi,1.)] for k in range(1,32,2)],1.6,A*.5,k=.35); q.lines([[at(k/16*2*np.pi,.04),at(k/16*2*np.pi,1.)] for k in range(16)],10,(92,56,34),k=.75); q.lines([[at(k/16*2*np.pi,.04),at(k/16*2*np.pi,1.)] for k in range(16)],6.4,(214,168,104)); q.lines([[at(k/16*2*np.pi+.004,.04),at(k/16*2*np.pi+.003,1.)] for k in range(16)],2.0,(246,214,152))
    q.ring(.55,.012,(150,60,44)); q.ring(.80,.007,(150,60,44),k=.8); q.ring(1.,.035,A*.40); q.ring(.10,.10,(70,42,32)); q.ring(.105,.012,gold); low=fibre(q.im,i+20,7)
    # corners: dark wood, brass, bamboo
    def corner(im,x,y,c,grain,shine=0):
        w,h=int(H*.145),int(H*.145); t=np.linspace(0,1,w); r=np.random.RandomState(3); g=np.array(c,float)[None,None]*(.72+.50*np.exp(-((t-.36)/.22)**2))[None,:,None]*np.ones((h,1,1)); g*=(1+grain*(np.repeat(r.rand(h//6+1),6)[:h,None,None]-.5)); im.paste(Image.fromarray(np.clip(g,0,255).astype('u1')),(int(x*H),int(y*H)))
    corner(top,0,0,(74,46,40),.35); corner(top,.855,0,(198,150,78),.05); corner(top,0,.855,(206,160,100),.22); w=int(H*.145); v,u=np.mgrid[0:w,0:w]/(w-1.); f=(.70+.50*np.exp(-((u-.10)/.26)**2)-.16*u)*(1.04-.16*v); g=(A*1.12+8)[None,None]*f[...,None]; rb=(u<.07)&(v<.93); g[rb]=A*.62+np.array((40,30,20)); g[v>.93]=A*.40; g[(v>.885)&(v<.915)]=gold*(.80+.35*np.exp(-((u[(v>.885)&(v<.915)]-.1)/.3)**2))[:,None]; g[(v>.70)&(v<.712)]=B*.9; top.paste(Image.fromarray(np.clip(g,0,255).astype('u1')),(int(.855*H),int(.855*H))) # one fold of the closed paper
    corner(low,0,.855,(218,174,112),.22); corner(low,.855,0,(150,60,44),.2); out.paste(top,(0,0)); out.paste(low,(H,0)); al=Image.new('L',(2*H,H),255); d_=ImageDraw.Draw(al); d_.rectangle((0,0,int(H*.145),int(H*.145)),fill=228); d_.rectangle((int(.855*H),0,H,int(H*.145)),fill=208); r=out.resize((2*size,size),Image.LANCZOS); r.putalpha(al.resize((2*size,size),Image.LANCZOS)); return r
if __name__=='__main__':
    ims=[sheet(i) for i in range(6)]; [im.save(f'silk_{i}.png') for i,im in enumerate(ims)]; o=Image.new('RGB',(2048,1536)); [o.paste(im.convert('RGB'),(i%2*1024,i//2*512)) for i,im in enumerate(ims)]; o.save('t.jpg',quality=90)
