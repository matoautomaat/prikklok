"""Asami's face: eight expressions on one sheet, as facepaint.py does for the others, drawn after her own portrait: brown almond eyes with a
fine dark line that runs out to a point, clear arched brows, a small straight nose, red lips with a quiet smile.
    python asami_face.py [open,happy]           writes face_asami.png"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from facepaint import Face, S, NAMES
from own import line_at
HS_,PIV=.97,np.array([0,1.240,-.004])                                                              # her head: the shared one, a little smaller
P_=dict(wide=.950,jaw=.95,point=.62,long=-.001,chin=.0024,cheek=.0062,nose=.74,nosew=.88,nosey=-.002,brow=.0,eye=(.0425,1.3460),my=1.2650,neck=.037,ears=.92)
CELL=(-.110,1.208,.220,.258); fy=lambda y: PIV[1]+(y-PIV[1])*HS_
EX,EY=P_['eye'][0]*HS_,fy(P_['eye'][1]); EW,EH=.0312,.0200; MY=fy(P_['my'])
SKIN=(252,208,175); HAIR=(38,24,21)
C=dict(ring=(36,19,16),iris=[(40,20,15),(86,46,30),(146,88,54),(212,148,94)],lash=(30,20,21),crease=(166,98,74),brow=(42,27,24),lip=(196,22,34),dark=(122,10,22),line=(150,76,56),shade=(236,172,136),deep=(212,140,108),blush=(246,146,122))
K=S/CELL[2]; KY=S/CELL[3]
class X(Face):
    def __init__(s): s.w='asami'; s.f=dict(cell=CELL,eye=(EX,EY),ew=EW,eh=EH); s.c=C; s.im=Image.new('RGB',(S,S),SKIN); s.clip=None
    def P(s,*q): return [s.p(*p) for p in q]
    def line(s,q,w,col,**k): return s.stroke(s.P(*q),[v*K for v in w],col,**k)
    def blob(s,x,y,rx,ry,col,**k): return s.oval(s.p(x,y),rx*K,ry*KY,col,**k)
    def base(s,blush=1.):
        c=s.c; s.blob(0,1.446,.095,.018,c['shade'],blur=42,k=.8)
        for g in (-1,1): s.blob(g*.074,1.415,.018,.030,c['shade'],blur=36,k=.20)
        s.blob(0,fy(1.2210),.060,.0085,c['deep'],blur=22,k=.65)
        for g in (-1,1): s.blob(g*(EX+.010),EY-.0390,.0200,.0100,c['blush'],blur=34,k=.34*blush); s.blob(g*(EX-.002),EY+.0225,.0250,.0055,c['shade'],blur=16,k=.40); s.blob(g*.0145,EY+.006,.0046,.0130,c['shade'],blur=18,k=.42)
        n=fy(1.3035); s.line([(-.0008,EY+.002),(-.0010,EY-.020),(-.0006,n+.006)],(.0014,.0034,.0044),(255,226,196),blur=10,k=.75)                          # a light bridge, one soft side, one drawn corner
        s.poly(s.P((-.0056,n-.0052),(-.0008,n-.0030),(.0056,n-.0030),(.0078,n-.0046),(.0046,n-.0088),(.0004,n-.0100),(-.0034,n-.0086)),c['shade'],blur=8,k=.55)
        s.line([(.0050,EY-.012),(.0062,n+.010),(.0084,n-.0010)],(.0003,.0011,.0008),c['shade'],k=.65,blur=3); s.line([(.0084,n+.0006),(.0092,n-.0040),(.0070,n-.0078),(.0038,n-.0088)],(.0003,.0010,.0008,.0003),c['line'],k=.80,blur=1); s.line([(-.0050,n-.0070),(-.0032,n-.0084),(-.0012,n-.0080)],(.0002,.0009,.0002),c['line'],k=.62,blur=1)
        s.blob(.001,MY-.0170,.0090,.0022,c['shade'],blur=6,k=.85)
    def hairline(s):
        """a side parting: high beside it, falling to both temples; the locks hang over the soft edge"""
        x=np.linspace(-.112,.112,57); y=np.interp(x,[-.112,-.078,-.060,-.040,-.018,.004,.022,.040,.060,.078,.112],[1.372,1.384,1.404,1.421,1.4330,1.4400,1.4435,1.4370,1.4210,1.3980,1.380]); y=np.convolve(np.r_[y[0],y[0],y,y[-1],y[-1]],[.1,.2,.4,.2,.1],'valid'); q=[*zip(x,y),(.112,1.482),(-.112,1.482)]
        s.poly(s.P(*[(a,b-.006) for a,b in q]),s.c['shade'],blur=16,k=.8); s.poly(s.P(*q),HAIR,blur=6)
        r=np.random.default_rng(6)                                                                  # her hair goes up from the edge to the parting: drawn in strokes
        for a in np.linspace(-.100,.100,58):
            b=np.interp(a,x,y); e=.030+(a-.030)*.62; c=((62,38,31),(86,53,40),(27,18,17),(54,33,28))[r.integers(4)]; s.line([(a,b+.002),((a+e)/2+(.004 if a>.03 else -.004),b+(1.4850-b)*.5),(e,1.4850)],(.0004,.0019,.0012),c,k=.62,blur=2)
        for a in np.linspace(-.072,.076,46): b=np.interp(a,x,y); d=.10 if a>.022 else -.12; s.line([(a,b+.004),(a+d*.02,b-.0035)],(.0011,.0002),HAIR,k=.7,blur=1)
    def eye(s,g,open_=1.,wide=1.,iris=1.,look=(0,0),tilt=0.,low=0.,wet=False):
        c=s.c; up=[(-1.0,-.46),(-.74,.16),(-.28,.66),(.24,.86),(.70,.68),(1.04,.30)]; dn=[(1.04,.30),(.78,-.28),(.28,-.74),(-.26,-.88),(-.72,-.76),(-1.0,-.46)]
        base=lambda u: -.40*(1-u*u)-.10; U=[(u,base(u)+(v*wide-base(u))*open_+tilt*u) for u,v in up]; Dn=[(u,v*(1 if wide==1 else 1.10)+low*(1-u*u)) for u,v in dn]; a=s.curve(g,U); b=s.curve(g,Dn); m=s.poly(np.r_[a,b],(253,248,243)); H=EH*KY
        ix,iy=s.e(g,-.02+look[0]*g,.10+look[1]); rx=.0168*iris*K; ry=.0182*iris*KY; s.oval((ix,iy),rx,ry,c['ring'],clip=m)
        in_=Image.new('L',(S,S)); ImageDraw.Draw(in_).ellipse((ix-rx*.87,iy-ry*.88,ix+rx*.87,iy+ry*.90),fill=255); in_=ImageChops.multiply(in_,m); n=np.zeros((S,1,3)); y=np.clip((np.arange(S)-(iy-ry))/(2*ry),0,1); q=np.array(c['iris'],float); n[:,0]=np.stack([np.interp(y,[.16,.44,.74,1.],q[:,j]) for j in range(3)],1); s.im.paste(Image.fromarray(np.broadcast_to(n,(S,S,3)).astype('u1')),(0,0),in_)
        s.oval((ix,iy+ry*.56),rx*.54,ry*.24,c['iris'][3],blur=8,k=.8,clip=in_); s.oval((ix,iy),rx*.40,ry*.42,(20,11,11),clip=in_); s.stroke([s.e(g,u,v-.15) for u,v in U],[H*.32]*3,(150,112,104),blur=9,k=.60,clip=m)
        s.oval((ix-rx*.34,iy-ry*.32),rx*.24,ry*.23,(255,255,255),clip=m); s.oval((ix+rx*.42,iy+ry*.36),rx*.11,ry*.10,(255,238,224),k=.9,clip=m)
        if wet: s.stroke([s.e(g,-.55,-.82),s.e(g,.05,-.86),s.e(g,.65,-.50)],[6,15,6],(214,236,250),k=.9)
        s.stroke([s.e(g,u,v+.03) for u,v in U],[H*.07,H*.16,H*.22,H*.25,H*.28,H*.20],c['lash']); u,v=U[-1]; s.stroke([s.e(g,u-.12,v+.07),s.e(g,u+.10,v+.10),s.e(g,u+.33,v+.34)],[H*.24,H*.20,2],c['lash'])              # the line runs out to a point
        for q,du,dv in ((3.5,.12,.30),(4.1,.17,.32),(4.6,.20,.30)): i=int(q); f=q-i; u0=U[i][0]*(1-f)+U[min(i+1,5)][0]*f; v0=U[i][1]*(1-f)+U[min(i+1,5)][1]*f; s.stroke([s.e(g,u0,v0+.06),s.e(g,u0+du*.45,v0+dv*.6),s.e(g,u0+du,v0+dv)],[H*.13,H*.08,2],c['lash'])
        s.stroke([s.e(g,u,v-.04) for u,v in Dn[:5]],[H*.12,H*.08,H*.05,H*.04,2],(104,58,48),k=.8); [s.stroke([s.e(g,u,v+low*(1-u*u)),s.e(g,u+du,v+dv+low*(1-u*u))],[H*.05,2],c['lash'],k=.7) for u,v,du,dv in ((.84,-.22,.08,-.16),(.62,-.48,.06,-.17))]
        s.stroke([s.e(g,u*.97+.03,v+.34+(0 if open_>.6 else .16)) for u,v in U[1:]],[2,H*.07,H*.08,H*.07,2],c['crease'],k=.9)
    def shut(s,g,up=False):
        H=EH*KY; q=[(-.96,-.30),(-.46,-.58),(.10,-.62),(.64,-.40),(1.06,.02)] if not up else [(-.94,-.44),(-.48,.10),(.06,.30),(.60,.10),(1.04,-.36)]; s.stroke([s.e(g,u,v) for u,v in q],[H*.08,H*.20,H*.26,H*.26,H*.12],s.c['lash'])
        for u,v,du,dv in (((1.04,.00,.22,.12),(.86,-.20,.20,-.10),(.62,-.40,.14,-.20)) if not up else ((1.0,-.34,.20,.04),)): s.stroke([s.e(g,u-.03,v+.02),s.e(g,u+du,v+dv)],[H*.15,2],s.c['lash'])
        s.stroke([s.e(g,u,v+(.62 if not up else .46)) for u,v in q[1:]],[2,H*.08,H*.08,2],s.c['crease'],k=.7)
    def swirl(s,g):
        H=EH*KY; a=np.linspace(.5,5.2*np.pi,90); r=np.linspace(.04,1,90)*H*1.15; x,y=s.e(g,0,0); s.stroke([(x+g*q*np.cos(t)*1.05,y+q*np.sin(t)) for q,t in zip(r[::4],a[::4])],[H*.10,H*.18,H*.20,H*.10],s.c['lash'])
    def brow(s,g,dy=0.,tilt=0.,bend=0.):
        """a soft beginning, a clear arch, a fine end"""
        b0=EY+.0305; f=lambda t: tilt*(t-.5)*2+bend*(1-(2*t-1)**2)+dy; top=[(.0165,.0046),(.0280,.0080),(.0410,.0106),(.0530,.0098),(.0675,.0012)]; bot=[(.0665,.0010),(.0530,.0044),(.0405,.0040),(.0275,.0012),(.0160,-.0010)]; t=lambda x: (x-.015)/.052; L=lambda q: line_at(np.array([(*s.p(g*x,b0+y+f(t(x))),0) for x,y in q]),np.linspace(0,1,40))[:,:2]
        s.poly(np.r_[L(top),L(bot)],s.c['brow'],blur=2.5)
        for x,y,dx,d2 in ((.0172,.0012,-.0004,.0040),(.0198,.0022,.0002,.0040),(.0240,.0034,.0010,.0040)): s.line([(g*x,b0+y+f(t(x))),(g*(x+dx),b0+y+d2+f(t(x)))],(.0014,.0003),s.c['brow'],blur=1)
    def mouth(s,kind):
        c=s.c; q=lambda *p: [s.p(a,MY+b) for a,b in p]; L=lambda *p: line_at(np.array([(*z,0) for z in q(*p)]),np.linspace(0,1,44))[:,:2]
        def lips(top,mid1,mid2,bot,teeth=0.):
            """red lips: top edge, the two lines where they meet, lower edge (all from her right to her left)"""
            a,b,d,e=L(*top),L(*mid1),L(*mid2),L(*bot); m=s.poly(np.r_[a,b[::-1]],tuple(int(v*.86) for v in c['lip']),blur=1); s.poly(np.r_[d,e[::-1]],c['lip'],blur=1)
            if np.abs(b-d).max()>6:
                h=s.poly(np.r_[b,d[::-1]],(96,18,26)); 
                if teeth: s.stroke([(z[0],z[1]+teeth*.5*KY) for z in b[::6]],[teeth*KY]*3,(255,251,246),clip=h)
            x,y=e[22]; y1=d[22][1]; s.oval((x-4,y1+(y-y1)*.42),.0062*K,.0011*KY,(244,128,122),blur=4,k=.75); s.stroke([tuple(z) for z in b[::6]]+[tuple(b[-1])],[4,9,8,9,8,9,5],c['dark'])
            if np.abs(b-d).max()>6: s.stroke([tuple(z) for z in d[::6]]+[tuple(d[-1])],[3,6,7,7,7,6,3],c['dark'],k=.7)
            for z,g in ((b[0],-1),(b[-1],1)): s.stroke([(z[0]-g*10,z[1]+3),tuple(z),(z[0]+g*9,z[1]-7)],[3,10,2],(92,30,28),k=.85)
        if kind=='smile': lips([(-.0196,.0056),(-.0112,.0056),(-.0040,.0076),(.0,.0060),(.0040,.0077),(.0118,.0064),(.0208,.0076)],[(-.0196,.0056),(-.0105,.0004),(-.0040,.0),(.0,-.0014),(.0040,.0),(.0108,.0010),(.0208,.0076)],[(-.0196,.0056),(-.0105,.0004),(-.0040,.0),(.0,-.0014),(.0040,.0),(.0108,.0010),(.0208,.0076)],[(-.0196,.0056),(-.0122,-.0038),(-.0046,-.0080),(.0006,-.0087),(.0058,-.0078),(.0132,-.0030),(.0208,.0076)])
        if kind=='grin': lips([(-.0245,.0046),(-.0130,.0066),(-.0045,.0086),(.0,.0070),(.0045,.0088),(.0135,.0072),(.0252,.0058)],[(-.0245,.0046),(-.0120,.0022),(0,.0012),(.0125,.0026),(.0252,.0058)],[(-.0245,.0046),(-.0140,-.0040),(0,-.0072),(.0145,-.0036),(.0252,.0058)],[(-.0245,.0046),(-.0150,-.0078),(0,-.0126),(.0155,-.0074),(.0252,.0058)],teeth=.0056)
        if kind=='o': lips([(-.0100,-.0010),(-.0045,.0074),(0,.0062),(.0045,.0074),(.0100,-.0010)],[(-.0100,-.0010),(-.005,.0032),(0,.0040),(.005,.0032),(.0100,-.0010)],[(-.0100,-.0010),(-.006,-.0078),(0,-.0098),(.006,-.0078),(.0100,-.0010)],[(-.0100,-.0010),(-.0076,-.0116),(0,-.0146),(.0076,-.0116),(.0100,-.0010)])
        if kind=='press': lips([(-.0190,.0004),(-.0100,.0040),(0,.0044),(.0100,.0040),(.0190,.0004)],[(-.0190,.0004),(-.0095,.0002),(0,-.0004),(.0095,.0002),(.0190,.0004)],[(-.0190,.0004),(-.0095,.0002),(0,-.0004),(.0095,.0002),(.0190,.0004)],[(-.0190,.0004),(-.0115,-.0052),(0,-.0070),(.0115,-.0052),(.0190,.0004)])
        if kind=='wave': lips([(-.0190,.0000),(-.0100,.0060),(0,.0040),(.0100,.0060),(.0190,.0)],[(-.0190,0),(-.0100,.0016),(0,-.0022),(.0100,.0016),(.0190,0)],[(-.0190,0),(-.0100,.0016),(0,-.0022),(.0100,.0016),(.0190,0)],[(-.0190,0),(-.0100,-.0050),(0,-.0088),(.0100,-.0050),(.0190,0)])
        if kind=='frown': lips([(-.0180,-.0044),(-.0080,.0030),(0,.0032),(.0080,.0030),(.0180,-.0044)],[(-.0180,-.0044),(-.0085,-.0012),(0,-.0004),(.0085,-.0012),(.0180,-.0044)],[(-.0180,-.0044),(-.0085,-.0012),(0,-.0004),(.0085,-.0012),(.0180,-.0044)],[(-.0180,-.0044),(-.0100,-.0070),(0,-.0082),(.0100,-.0070),(.0180,-.0044)])
def draw(kind):
    f=X(); b=lambda **k: [f.brow(g,**k) for g in (-1,1)]; e=lambda **k: [f.eye(g,**k) for g in (-1,1)]; f.base(1.7 if kind=='happy' else .8 if kind in ('effort','sad') else 1.)
    if kind=='open': e(open_=.93,low=.07); b(); f.mouth('smile')
    if kind=='half': e(open_=.48); b(dy=-.0008); f.mouth('smile')
    if kind=='shut': [f.shut(g) for g in (-1,1)]; b(dy=-.0014); f.mouth('smile')
    if kind=='happy': e(open_=.84,low=.20); b(dy=.0020,bend=.0010); f.mouth('grin')
    if kind=='wow': e(wide=1.22,iris=.92); b(dy=.0060,bend=.0014); f.mouth('o')
    if kind=='effort': e(open_=.78,tilt=.12,low=.08); b(dy=-.0030,tilt=.0028); f.mouth('press')
    if kind=='dizzy': [f.swirl(g) for g in (-1,1)]; f.brow(-1,dy=.0045,tilt=-.002); f.brow(1,dy=.001,tilt=-.002); f.mouth('wave')
    if kind=='sad': e(open_=.82,tilt=-.12,look=(0,-.05),wet=True); b(dy=.0016,tilt=-.0036); f.mouth('frown')
    f.hairline(); q=np.array(f.im); e_=int(S*.022); y0=int(S*.24); q[y0:,:e_]=SKIN; q[y0:,-e_:]=SKIN; n=int(S*.045); q[:n,:n]=HAIR; r=(np.array(SKIN)+(np.array((196,124,92))-np.array(SKIN))*np.linspace(0,1,n)[:,None,None]).astype('u1'); q[:n,-n:]=r; return Image.fromarray(q)     # corners: the dark under her hair; from the light to the shade of her neck
def sheet(cell=512,kinds=NAMES):
    o=Image.new('RGB',(cell*4,cell*2)); [o.paste(draw(k).resize((cell,cell),Image.LANCZOS),(i%4*cell,i//4*cell)) for i,k in enumerate(NAMES) if k in kinds]; return o
if __name__=='__main__':
    import sys; sheet(kinds=sys.argv[1].split(',') if len(sys.argv)>1 else NAMES).save('face_asami.png')
