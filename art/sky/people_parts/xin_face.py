"""Xin's face: eight expressions on one sheet, as facepaint.py does for the others, drawn after his own portrait: narrow dark eyes under
straight thick brows, a fine nose, a small smile with the mouth closed and the little mark under his right eye.
    python xin_face.py            writes face_xin.png"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from facepaint import Face, S, NAMES
from own import line_at
CELL=(-.110,1.258,.220,.220); EX,EY=.0398,1.3862; EW,EH=.0222,.0098                         # the picture on his face, metres; the middle and half the size of an eye
SKIN=(250,196,154); INK=(33,25,26); HAIR=(34,28,29)
C=dict(ring=(30,20,20),iris=[(38,24,22),(72,44,34),(112,70,50),(150,100,70)],lash=INK,crease=(150,88,62),brow=(35,28,28),lip=(236,146,112),line=(120,58,46),shade=(226,156,114),deep=(196,120,84),blush=(246,160,124))
K=S/CELL[2]
class X(Face):
    def __init__(s): s.w='xin'; s.f=dict(cell=CELL,eye=(EX,EY),ew=EW,eh=EH); s.c=C; s.im=Image.new('RGB',(S,S),SKIN); s.clip=None
    def P(s,*q): return [s.p(*p) for p in q]
    def line(s,q,w,col,**k): return s.stroke(s.P(*q),[v*K for v in w],col,**k)                 # places and widths in metres
    # ---------------------------------------------------------------- the skin
    def base(s,blush=1.):
        c=s.c
        s.oval(s.p(0,1.466),.092*K,.020*K,c['shade'],blur=42,k=.95)                                                                   # under the hair
        for g in (-1,1): s.oval(s.p(g*.070,1.418),.018*K,.044*K,c['shade'],blur=40,k=.75); s.oval(s.p(g*.0800,1.330),.012*K,.050*K,c['shade'],blur=36,k=.35)
        s.oval(s.p(0,1.2560),.060*K,.0085*K,c['deep'],blur=22,k=.8)                                                                   # under the chin
        for g in (-1,1): s.oval(s.p(g*(EX+.006),EY-.036),.0170*K,.0080*K,c['blush'],blur=34,k=.30*blush); s.oval(s.p(g*(EX-.004),EY+.0125),.0200*K,.0050*K,c['shade'],blur=16,k=.45); s.oval(s.p(g*.0150,EY+.004),.0050*K,.0130*K,c['shade'],blur=16,k=.55)
        # the nose: a light bridge, one side in the shade, the tip with one drawn corner as in his portrait
        s.line([(-.0010,1.388),(-.0012,1.366),(-.0008,1.350)],(.0016,.0040,.0050),(255,224,190),blur=10,k=.75)
        m=s.poly(s.P((-.0085,1.3405),(-.0030,1.3440),(.0035,1.3440),(.0090,1.3405),(.0050,1.3335),(.0,1.3318),(-.0050,1.3335)),c['shade'],blur=9,k=.85)
        s.line([(.0072,1.3640),(.0088,1.3520),(.0108,1.3425)],(.0004,.0018,.0010),c['shade'],k=.9,blur=3)
        s.line([(.0112,1.3440),(.0116,1.3395),(.0092,1.3362)],(.0003,.0011,.0004),c['line'],k=.75,blur=1)
        s.line([(-.0062,1.3368),(-.0036,1.3352),(-.0008,1.3352)],(.0003,.0012,.0004),c['line'],k=.80,blur=1); s.line([(.0022,1.3354),(.0048,1.3352),(.0070,1.3368)],(.0003,.0010,.0003),c['line'],k=.55,blur=1)
        s.oval(s.p(.0,1.3265),.0028*K,.0042*K,c['shade'],blur=9,k=.35); s.oval(s.p(.001,1.2985),.0098*K,.0024*K,c['shade'],blur=5,k=.95)                                                          # under the lower lip
        x,y=s.p(-(EX+.0085),EY-.0205); s.oval((x,y),.00175*K,.00175*K,(52,34,30))                                                     # his mark
    def hairline(s):
        """where the hair begins: dark, with the short points between the locks"""
        q=[(-.060,1.443),(-.046,1.4475),(-.0405,1.4430),(-.0350,1.4520),(-.0300,1.4478),(-.0255,1.4562),(-.0205,1.4515),(-.0165,1.4583),(-.0125,1.4530),(-.0085,1.4570),(-.0050,1.4512),(-.0015,1.4545),(.0012,1.4495),(.0045,1.4550),(.0085,1.4528),(.0125,1.4590),(.0168,1.4528),(.0210,1.4572),(.0260,1.4500),(.0305,1.4528),(.0360,1.4445),(.0420,1.4480),(.048,1.4420),(.062,1.446),(.112,1.440),(.112,1.482),(-.112,1.482),(-.112,1.440)]
        s.poly(s.P(*[(x,y-.004) for x,y in q]),s.c['shade'],blur=16,k=.8); s.poly(s.P(*q),HAIR,blur=1)
    # ---------------------------------------------------------------- eyes
    def eye(s,g,open_=1.,wide=1.,iris=1.,look=(0,0),tilt=0.,low=0.,wet=False):
        c=s.c; up=[(-1.0,-.52),(-.70,.20),(-.18,.80),(.36,.94),(.78,.62),(1.04,.12)]; dn=[(1.04,.12),(.74,-.50),(.18,-.86),(-.38,-.90),(-.78,-.74),(-1.0,-.52)]
        base=lambda u: -.46*(1-u*u)-.18; U=[(u,base(u)+(v*wide-base(u))*open_+tilt*u) for u,v in up]; D=[(u,v*(1 if wide==1 else 1.12)+low*(1-u*u)) for u,v in dn]
        a=s.curve(g,U); b=s.curve(g,D); m=s.poly(np.r_[a,b],(252,246,240)); H=EH*K
        ix,iy=s.e(g,-.02+look[0]*g,.10+look[1]); rx=.0102*iris*K; ry=.0108*iris*K; s.oval((ix,iy),rx,ry,c['ring'],clip=m)
        in_=Image.new('L',(S,S)); ImageDraw.Draw(in_).ellipse((ix-rx*.84,iy-ry*.86,ix+rx*.84,iy+ry*.88),fill=255); in_=ImageChops.multiply(in_,m); n=np.zeros((S,1,3)); y=np.clip((np.arange(S)-(iy-ry))/(2*ry),0,1); q=np.array(c['iris'],float); n[:,0]=np.stack([np.interp(y,[.18,.46,.76,1.],q[:,j]) for j in range(3)],1); s.im.paste(Image.fromarray(np.broadcast_to(n,(S,S,3)).astype('u1')),(0,0),in_)
        s.oval((ix,iy+ry*.52),rx*.50,ry*.22,c['iris'][3],blur=8,k=.8,clip=in_); s.oval((ix,iy),rx*.42,ry*.44,(18,12,13),clip=in_)
        s.stroke([s.e(g,u,v-.20) for u,v in U],[H*.42]*3,(158,122,112),blur=9,k=.62,clip=m)                                          # the shade of the lid
        s.oval((ix-rx*.34,iy-ry*.26),rx*.21,ry*.20,(255,255,255),clip=m); s.oval((ix+rx*.42,iy+ry*.34),rx*.10,ry*.09,(255,236,220),k=.9,clip=m)
        if wet: s.stroke([s.e(g,-.55,-.84),s.e(g,.05,-.88),s.e(g,.65,-.52)],[6,15,6],(214,236,250),k=.9)
        s.stroke([s.e(g,u,v+.03) for u,v in U],[H*.10,H*.24,H*.32,H*.34,H*.38,H*.26],c['lash']); u,v=U[-1]; s.stroke([s.e(g,u-.10,v+.12),s.e(g,u+.10,v+.16),s.e(g,u+.30,v+.40)],[H*.30,H*.22,2],c['lash'])
        s.stroke([s.e(g,u,v-.04) for u,v in D[:5]],[H*.16,H*.12,H*.07,H*.05,2],(96,56,46),k=.85)
        s.stroke([s.e(g,u*.98+.03,v+.42+(0 if open_>.6 else .20)) for u,v in U[1:]],[2,H*.10,H*.12,H*.11,2],c['crease'],k=.9)
    def shut(s,g,up=False):
        H=EH*K; q=[(-.96,-.40),(-.46,-.68),(.10,-.72),(.64,-.48),(1.06,.02)] if not up else [(-.94,-.60),(-.48,.06),(.06,.30),(.60,.08),(1.04,-.46)]
        s.stroke([s.e(g,u,v) for u,v in q],[H*.12,H*.32,H*.40,H*.38,H*.12],s.c['lash']); s.stroke([s.e(g,u,v+(.74 if not up else .62)) for u,v in q[1:]],[2,H*.10,H*.09,2],s.c['crease'],k=.7)
    def swirl(s,g):
        H=EH*K; a=np.linspace(.5,5.2*np.pi,90); r=np.linspace(.04,1,90)*H*1.5; x,y=s.e(g,0,0); s.stroke([(x+g*q*np.cos(t)*1.05,y+q*np.sin(t)) for q,t in zip(r[::4],a[::4])],[H*.14,H*.24,H*.26,H*.14],s.c['lash'])
    def brow(s,g,dy=0.,tilt=0.,bend=0.):
        """straight and thick, a square beginning, thin at the temple"""
        f=lambda t: tilt*(t-.5)*2+bend*(1-(2*t-1)**2)+dy; top=[(.0175,1.4078),(.0300,1.4122),(.0440,1.4158),(.0560,1.4150),(.0660,1.4105)]; bot=[(.0660,1.4105),(.0555,1.4098),(.0430,1.4082),(.0290,1.4040),(.0163,1.3996)]; t=lambda x: (x-.0163)/.05
        a=line_at(np.array([(*s.p(g*x,y+f(t(x))),0) for x,y in top]),np.linspace(0,1,40))[:,:2]; b=line_at(np.array([(*s.p(g*x,y+f(t(x))),0) for x,y in bot]),np.linspace(0,1,40))[:,:2]; s.poly(np.r_[a,b],s.c['brow'],blur=2.5)
        for x,y,dx,dy2 in ((.0172,1.4015,-.0016,.0045),(.0195,1.4050,-.0012,.0048),(.0235,1.4080,.0000,.0042)): s.line([(g*x,y+f(t(x))),(g*(x+dx),y+dy2+f(t(x)))],(.0016,.0003),s.c['brow'],blur=1)     # some hairs at the beginning
    # ---------------------------------------------------------------- mouth
    def mouth(s,kind):
        c=s.c; y0=1.3150; q=lambda *p: [s.p(a,y0+b) for a,b in p]; L=lambda *p: line_at(np.array([(*z,0) for z in q(*p)]),np.linspace(0,1,40))[:,:2]
        def hole(top,bot,teeth=0,tongue=0):
            a,b=L(*top),L(*bot); m=s.poly(np.r_[a,b],(104,38,38))
            if tongue: x,y=b.mean(0); s.oval((x,y+.002*K),.012*K*tongue,.0058*K*tongue,(222,112,102),clip=m,blur=2)
            if teeth: s.stroke([(z[0],z[1]+teeth*.5*K) for z in a[::6]],[teeth*K]*3,(255,252,248),clip=m)
            for l,w in ((a,[7,12,12,12,7]),(b,[6,9,10,9,6])): s.stroke([tuple(z) for z in l[::5]]+[tuple(l[-1])],w,c['line'])
            return m
        if kind=='smile':                                                                          # closed; one corner a little higher
            up=L((-.0225,.0018),(-.0100,.0034),(-.0040,.0046),(.0004,.0034),(.0050,.0048),(.0120,.0042),(.0238,.0044)); mid=L((.0238,.0044),(.0120,.0006),(.0040,-.0006),(-.0002,-.0014),(-.0050,-.0008),(-.0120,-.0004),(-.0225,.0018)); low=L((-.0170,.0002),(-.0100,-.0062),(.0004,-.0082),(.0110,-.0056),(.0180,.0018))
            s.poly(np.r_[up,mid],(222,134,104),blur=2,k=.85); s.poly(np.r_[low,mid],c['lip'],blur=3,k=.75); s.oval(q((.001,-.0044))[0],.0070*K,.0013*K,(252,186,154),blur=4,k=.7)
            s.stroke(q((-.0225,.0020),(-.0120,-.0004),(-.0050,-.0009),(-.0002,-.0016),(.0045,-.0007),(.0125,.0005),(.0240,.0046)),[9,8,7,8,7,8,10],c['line'])
            s.stroke(q((-.0252,.0034),(-.0225,.0020),(-.0185,.0008)),[3,12,3],INK,k=.85); s.stroke(q((.0195,.0022),(.0240,.0045),(.0264,.0068)),[3,12,3],INK,k=.85)
        if kind=='grin': hole([(-.0250,.0052),(-.012,.0010),(.0,.0),(.013,.0014),(.0265,.0074)],[(.0265,.0074),(.0180,-.0096),(.001,-.0160),(-.0160,-.0100),(-.0250,.0052)],teeth=.0060,tongue=.9)
        if kind=='o': hole([(-.0090,-.0010),(-.005,.0050),(.0,.0064),(.005,.0050),(.0090,-.0010)],[(.0090,-.0010),(.0066,-.0100),(.0,-.0134),(-.0066,-.0100),(-.0090,-.0010)],tongue=.5)
        if kind=='teeth':
            top,bot=[(-.0215,.0010),(-.009,.0034),(.0,.0028),(.009,.0034),(.0215,.0010)],[(.0215,.0010),(.0175,-.0066),(.0,-.0078),(-.0175,-.0066),(-.0215,.0010)]; m=hole(top,bot); s.paste(m,(255,252,248),clip=m); s.stroke(q((-.020,-.0024),(.0,-.0026),(.020,-.0024)),[4,6,4],c['line'],k=.7)
            for x in (-.012,-.0042,.0042,.012): s.stroke(q((x,.0026),(x,-.0068)),[3,3],c['line'],k=.4)
            s.stroke(q(*top),[8,12,12,12,8],c['line']); s.stroke(q(*bot),[8,10,10,10,8],c['line'])
        if kind=='wave': s.stroke(q((-.0195,-.004),(-.0130,.0012),(-.0065,-.0046),(.0,.0010),(.0065,-.0046),(.0130,.0012),(.0195,-.004)),[8,12,12,12,12,8],c['line'])
        if kind=='frown': s.stroke(q((-.0185,-.0060),(-.009,-.0016),(.0,-.0004),(.009,-.0016),(.0185,-.0060)),[8,11,12,11,8],c['line']); s.oval(q((0,-.0066))[0],.0095*K,.0022*K,c['lip'],blur=7,k=.8)
def draw(kind):
    f=X(); b=lambda **k: [f.brow(g,**k) for g in (-1,1)]; e=lambda **k: [f.eye(g,**k) for g in (-1,1)]; f.base(1.6 if kind=='happy' else .7 if kind in ('effort','sad') else 1.)
    if kind=='open': e(); b(); f.mouth('smile')
    if kind=='half': e(open_=.45); b(dy=-.0008); f.mouth('smile')
    if kind=='shut': [f.shut(g) for g in (-1,1)]; b(dy=-.0016); f.mouth('smile')
    if kind=='happy': [f.shut(g,True) for g in (-1,1)]; b(dy=.0030,bend=.0014); f.mouth('grin')
    if kind=='wow': e(wide=1.30,iris=.90); b(dy=.0065,bend=.0014); f.mouth('o')
    if kind=='effort': e(open_=.74,tilt=.16,low=.10); b(dy=-.0036,tilt=.0032); f.mouth('teeth'); [f.line([(g*.0055,1.4100),(g*.0045,1.4010)],(.0004,.0011),f.c['crease'],k=.8) for g in (-1,1)]
    if kind=='dizzy': [f.swirl(g) for g in (-1,1)]; f.brow(-1,dy=.0045,tilt=-.002); f.brow(1,dy=.001,tilt=-.002); f.mouth('wave')
    if kind=='sad': e(open_=.80,tilt=-.12,look=(0,-.05),wet=True); b(dy=.0016,tilt=-.0036); f.mouth('frown')
    f.hairline(); q=np.array(f.im); n=int(S*.045); q[:n,:n]=HAIR; q[:n,-n:]=(np.array(SKIN)+(np.array((176,106,74))-np.array(SKIN))*np.linspace(0,1,n)[:,None,None]).astype('u1')
    e_=int(S*.02); q[int(S*.12):,:e_]=SKIN; q[int(S*.12):,-e_:]=SKIN; return Image.fromarray(q)       # corners: the dark between his locks; from the light to the dark of an ear. The edges are plain skin: they colour the sides of his head
def sheet(cell=512,kinds=NAMES):
    o=Image.new('RGB',(cell*4,cell*2)); [o.paste(draw(k).resize((cell,cell),Image.LANCZOS),(i%4*cell,i//4*cell)) for i,k in enumerate(NAMES) if k in kinds]; return o
if __name__=='__main__':
    import sys; sheet(kinds=sys.argv[1].split(',') if len(sys.argv)>1 else NAMES).save('face_xin.png')
