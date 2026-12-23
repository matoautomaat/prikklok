"""The mask of De Maskerkoning: our own pattern in black lacquer, deep red and thin gold lines: wings that sweep from the nose over the eyes to
the points at his temples, a drop on the forehead, a cloud curl on each cheek, a closed mouth. The mask never changes; only the embers behind the
holes do: open, half, shut, glad, wide, angry, dizzy, sad.
    python masker_face.py [open,happy]           writes face_masker.png
Alpha tells the light what it is: 1 lacquer, .8 gold, .6 skin (beside the mask), .4 glows by itself in the dark."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from facepaint import Face, S, NAMES
from own import line_at
from masker_head import CELL, EX, EY, EDGE
SKIN=(214,166,132); LAC=(30,24,29); RED=(142,20,28); GOLD=(226,168,72); K=S/CELL[2]; KY=S/CELL[3]; EW,EH=.0295,.0165
class M(Face):
    def __init__(s): s.w='masker'; s.f=dict(cell=CELL,eye=(EX,EY),ew=EW,eh=EH); s.im=Image.new('RGB',(S,S),SKIN); s.al=Image.new('L',(S,S),153); s.a=255
    def paste(s,mask,col,blur=0,k=1.,clip=None,a=None):
        if blur: mask=mask.filter(ImageFilter.GaussianBlur(blur))
        if clip is not None: mask=ImageChops.multiply(mask,clip)
        if k<1: mask=mask.point(lambda v: int(v*k))
        s.im.paste(Image.new('RGB',(S,S),tuple(int(c) for c in col)),(0,0),mask)
        if a is not None: s.al.paste(int(a*255),(0,0,S,S),mask)
    def L(s,q,g=1,n=80): return line_at(np.array([(*s.p(g*x,y),0) for x,y in q]),np.linspace(0,1,n))[:,:2]
    def field(s,q,g,col,**k): return s.poly(s.L(q+q[:1],g),col,**k)
    def line(s,q,w,g=1,col=GOLD,a=.8,k=1.,**o):
        """a thin line; under gold a dark edge, so that it lies on the lacquer"""
        P=[s.p(g*x,y) for x,y in q]
        if col is GOLD: s.stroke([(x,y+3) for x,y in P],[v*K+5 for v in w],(16,8,10),blur=3,k=.7)
        return s.stroke(P,[v*K for v in w],col,a=a,k=k,**o)
    def shell(s):
        q=[(x,y) for x,y in EDGE]; P=np.r_[[s.p(x,y) for x,y in q],[s.p(-x,y) for x,y in q[::-1]]]; m=s.poly(P,LAC,a=1.); s.mask=m
        s.poly([s.p(x*1.4,y) for x,y in ((-.09,1.30),(.09,1.30),(.05,1.19),(-.05,1.19))],(18,14,18),blur=60,k=.6,clip=m)
        for g in (-1,1):
            s.oval(s.p(g*.058,1.306),.020*K,.014*KY,(74,54,60),blur=40,k=.55,clip=m); s.oval(s.p(g*.030,1.42),.026*K,.012*KY,(66,48,56),blur=40,k=.40,clip=m)     # a soft light on cheeks and forehead
            wing=[(.0075,1.3500),(.0150,1.3700),(.0400,1.3920),(.0750,1.4110),(.1010,1.4260),(.1180,1.4470),(.1020,1.4080),(.0800,1.3800),(.0560,1.3640),(.0320,1.3610),(.0170,1.3560),(.0110,1.3380),(.0085,1.3180),(.0070,1.3340)]
            s.field(wing,g,(58,8,14),blur=10,clip=m); f=s.field(wing,g,RED,clip=m); s.stroke(s.L([(.018,1.3690),(.045,1.3900),(.078,1.4080),(.106,1.4300)],g)[::8],[4,26,30,8],(206,54,44),blur=10,k=.75,clip=f)
            for d,e in ((.0,.55),(.0085,.42),(.0165,.30)): s.stroke([s.p(g*(.050+d*1.6),1.3720+d*.9),s.p(g*(.072+d*1.5),1.3830+d*1.1),s.p(g*(.090+d),1.3990+d*1.5)],[3,9,3],(92,10,18),k=.9,clip=f)      # feathers
            s.line([(.0050,1.3300),(.0072,1.3500),(.0145,1.3718),(.0400,1.3942),(.0750,1.4132),(.1000,1.4280),(.1165,1.4465)],(.0004,.0014,.0018,.0020,.0018,.0014,.0004),g)
            s.line([(.0085,1.3180),(.0116,1.3390),(.0180,1.3542),(.0320,1.3592),(.0560,1.3622),(.0810,1.3782),(.1030,1.4070)],(.0003,.0010,.0012,.0013,.0014,.0012,.0004),g)
            c=np.array([.0600,1.3000]); t=np.linspace(0,1,40); r=.0165*(1-t)**.85+.0016; an=np.radians(35-560*t); cu=[(c[0]+a*np.cos(b),c[1]+a*np.sin(b)*.92) for a,b in zip(r,an)]                     # the cloud curl
            drop=[(.0885,1.3400),(.0780,1.3240),(.0640,1.3185),(.0480,1.3130),(.0420,1.2990),(.0500,1.2850),(.0640,1.2800),(.0770,1.2900),(.0850,1.3080)]; s.field(drop,g,(56,8,13),blur=8,clip=m); f=s.field(drop,g,(128,17,25),clip=m)
            s.line([(.0895,1.3440),(.0840,1.3290),*cu[1:]],[.0005,.0013]+[.0017]*24+[.0013]*12+[.0006],g); s.line([(.0885,1.3180),(.0800,1.2890),(.0650,1.2762),(.0490,1.2800),(.0385,1.2950)],(.0004,.0013,.0015,.0012,.0003),g)
            s.line([(.0110,1.2925),(.0190,1.2880),(.0265,1.2760),(.0290,1.2620)],(.0003,.0010,.0010,.0003),g,k=.9); s.line([(.0360,1.2320),(.0260,1.2360),(.0170,1.2290),(.0120,1.2180)],(.0003,.0011,.0011,.0003),g)
            s.line([(x*.968,1.335+(y-1.335)*.972) for x,y in EDGE[1:-1]],[.0013]*14,g)                                                                                                   # the rim
        n=1.3030; s.oval(s.p(0,1.3400),.0032*K,.030*KY,(96,74,78),blur=12,k=.60,clip=m)
        for g in (-1,1): s.stroke([s.p(g*.0100,n-.004),s.p(g*.0070,n-.0092),s.p(g*.0020,n-.0082)],[4,13,4],(8,5,7),k=.95,clip=m)
        d=[(0,1.4500),(.0085,1.4280),(.0100,1.4130),(.0060,1.4000),(0,1.3930)]; d=d+[(-x,y) for x,y in d[1:-1][::-1]]; s.poly(s.L(d+d[:1]),(150,22,28),clip=m); s.oval(s.p(-.0025,1.4130),.0022*K,.0070*KY,(222,84,60),blur=6,k=.8)     # a drop of fire on his forehead
        for g in (-1,1): s.line([(0,1.4560),(.0108,1.4285),(.0124,1.4125),(.0076,1.3975),(0,1.3890)],(.0006,.0014,.0015,.0014,.0007),g); s.line([(.0170,1.4400),(.0200,1.4200),(.0150,1.4010),(.0060,1.3850),(.0010,1.3730)],(.0003,.0011,.0012,.0010,.0003),g)
        MY=1.2650; up=[(-.0270,-.0022),(-.0130,.0036),(-.0045,.0056),(0,.0044),(.0045,.0056),(.0130,.0036),(.0270,-.0022)]; mid=[(-.0270,-.0022),(-.0120,.0002),(0,-.0004),(.0120,.0002),(.0270,-.0022)]; lo=[(-.0270,-.0022),(-.0130,-.0050),(0,-.0066),(.0130,-.0050),(.0270,-.0022)]; Q=lambda q: s.L([(x,MY+y) for x,y in q])
        s.poly(np.r_[Q(up),Q(lo)[::-1]],(150,20,28),clip=m); s.poly(np.r_[Q(up),Q(mid)[::-1]],(112,12,20),clip=m); s.oval(s.p(-.001,MY-.0032),.0090*K,.0008*KY,(206,70,60),blur=5,k=.6); s.stroke(Q(mid)[::9],[4,9,11,9,4],(18,5,8)); s.line([(x*1.10,MY+y*1.12+.0008) for x,y in up],(.0003,.0009,.0010,.0009,.0010,.0009,.0003)); s.line([(x*1.08,MY+y*1.2-.0002) for x,y in lo],(.0003,.0008,.0010,.0008,.0003))
    UP=[(-1.06,-.62),(-.62,.18),(-.05,.62),(.50,.78),(.96,.72),(1.36,1.02)]; DN=[(1.36,1.02),(1.02,.10),(.52,-.50),(-.05,-.78),(-.60,-.82),(-1.06,-.62)]
    def hole(s,g):
        a,b=s.curve(g,s.UP),s.curve(g,s.DN); P=np.r_[a,b]; s.poly(P,(12,6,8),blur=16,k=.8); m=s.poly(P,(9,5,7),a=1.); s.stroke([s.e(g,u,v) for u,v in s.UP],[4,13,16,15,13,4],GOLD,a=.8); s.stroke([s.e(g,u,v) for u,v in s.DN],[4,9,11,11,9,4],GOLD,a=.8); return m
    def ember(s,g,m,sx=1.,sy=1.,look=(0,0)):
        x,y=s.e(g,.04+look[0]*g,.02+look[1]); rx,ry=.0125*K*sx,.0125*KY*sy; s.oval((x,y),rx*1.5,ry*1.4,(120,22,8),blur=16,clip=m,a=.62); s.oval((x,y),rx,ry,(236,84,18),blur=5,clip=m,a=.42); s.oval((x,y+ry*.10),rx*.66,ry*.66,(255,158,46),blur=6,clip=m,a=.40); s.oval((x,y),rx*.30,ry*.34,(255,240,176),blur=3,clip=m,a=.40)
    def glow(s,q,w,m): s.stroke(q,[v*2.1 for v in w],(150,30,8),blur=12,clip=m,a=.6); s.stroke(q,w,(240,96,22),blur=3,clip=m,a=.42); s.stroke(q,[v*.45 for v in w],(255,206,104),blur=2,clip=m,a=.40)
def draw(kind):
    f=M(); f.shell()
    for g in (-1,1):
        m=f.hole(g); E=lambda q: [f.e(g,u,v) for u,v in q]
        if kind=='open': f.ember(g,m)
        if kind=='half': f.ember(g,m,1.05,.55,(0,-.10))
        if kind=='shut': f.glow(E([(-.62,-.34),(0,-.12),(.72,.20)]),[3,12,3],m)
        if kind=='happy': f.glow(E([(-.62,-.38),(-.05,.26),(.74,.12)]),[8,34,8],m)
        if kind=='wow': f.ember(g,m,1.30,1.35,(0,.02))
        if kind=='effort':
            f.ember(g,m,1.30,.95,(0,-.08)); f.stroke(E([(-1.06,.30),(-.30,.42),(.5,.92),(1.3,1.3)]),[84,84,60,30],(9,5,7),clip=m,a=1.)
        if kind=='dizzy': x,y=f.e(g,.04,.0); a=np.linspace(0,4.4*np.pi,70); r=np.linspace(.05,1,70)*.0125*K; f.glow([(x+g*q*np.cos(t)*1.1,y+q*np.sin(t)*.92) for q,t in zip(r[::3],a[::3])],[10,16,18,12],m)
        if kind=='sad': f.ember(g,m,.86,.74,(-.05,-.26)); f.stroke(E([(-1.06,.62),(0,.66),(.6,.44),(1.3,.30)]),[20,40,70,90],(9,5,7),clip=m,a=1.)
    q=np.dstack([np.array(f.im),np.array(f.al)]); e=int(S*.03); y=np.linspace(0,1,S)[:,None,None]; col=np.array(SKIN)*(1-.22*np.clip((y-.62)/.3,0,1)); q[:,:e,:3]=col; q[:,-e:,:3]=col; q[:,:e,3]=q[:,-e:,3]=153; return Image.fromarray(q)
def sheet(cell=512,kinds=NAMES):
    o=Image.new('RGBA',(cell*4,cell*2),(*LAC,255))
    for i,k in enumerate(NAMES):
        if k in kinds: im=draw(k); o.paste(Image.merge('RGBA',[c.resize((cell,cell),Image.LANCZOS) for c in im.split()]),(i%4*cell,i//4*cell))
    return o
if __name__=='__main__':
    import sys; sheet(kinds=sys.argv[1].split(',') if len(sys.argv)>1 else NAMES).save('face_masker.png')
