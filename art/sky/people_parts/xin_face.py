"""Xin's face: eight expressions on one sheet, as facepaint.py does for the others. Calm dark eyes, straight brows, a small
smile with the mouth closed and the little mole under his right eye."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from facepaint import Face, S, NAMES
from own import line_at
F=dict(eye=(.0445,1.3560),ew=.0245,eh=.0130,c=(0,1.362,.018),skull=(.092,.146,.116),top=1.475,cell=(-.105,1.222,.210,.210),neck=(.058,.060,-.012))
SKIN=(246,199,158)
C=dict(ring=(26,18,20),iris=[(34,22,22),(62,38,32),(104,66,48),(158,108,76)],lash=(26,20,24),crease=(176,116,88),brow=(30,25,29),lip=(206,118,100),line=(134,70,60),shade=(224,164,122),blush=(240,150,122))
class X(Face):
    def __init__(s): s.w='xin'; s.f=F; s.c=C; s.im=Image.new('RGB',(S,S),SKIN); s.clip=None
    def eye(s,sg,open_=1.,wide=1.,iris=1.,look=(0,0),tilt=0.,low=0.,wet=False):
        c=s.c; H=s.f['eh']/s.f['cell'][3]*S; k=S/.21
        up=[(-1.02,-.40),(-.66,.42),(-.05,.90),(.50,.86),(.88,.46),(1.05,.10)]; dn=[(1.05,.10),(.72,-.62),(.12,-.88),(-.46,-.84),(-.84,-.62),(-1.02,-.40)]
        base=lambda u: -.34*(1-u*u)-.14; U=[(u,base(u)+(v*wide-base(u))*open_+tilt*u) for u,v in up]; D=[(u,v*(1 if wide==1 else 1.1)+low*(1-u*u)) for u,v in dn]
        a=s.curve(sg,U); b=s.curve(sg,D); m=s.poly(np.r_[a,b],(252,249,246)); s.stroke([s.e(sg,u,v-.2) for u,v in U],[H*.42]*3,(206,184,178),blur=10,k=.9,clip=m)
        ix,iy=s.e(sg,-.02+look[0]*sg,.10+look[1]); rx=.0118*iris*k; ry=.0132*iris*k; s.oval((ix,iy),rx,ry,c['ring'],clip=m)
        im2=Image.new('L',(S,S)); ImageDraw.Draw(im2).ellipse((ix-rx*.86,iy-ry*.88,ix+rx*.86,iy+ry*.90),fill=255); im2=ImageChops.multiply(im2,m); g=np.zeros((S,1,3)); y=np.clip((np.arange(S)-(iy-ry))/(2*ry),0,1); q=np.array(c['iris'],float); g[:,0]=np.stack([np.interp(y,[.12,.45,.76,1.],q[:,j]) for j in range(3)],1); s.im.paste(Image.fromarray(np.broadcast_to(g,(S,S,3)).astype('u1')),(0,0),im2)
        s.oval((ix,iy+ry*.60),rx*.58,ry*.24,c['iris'][3],blur=9,k=.75,clip=im2); s.oval((ix,iy),rx*.40,ry*.42,(14,10,12),clip=im2)
        s.oval((ix-rx*.32,iy-ry*.36),rx*.27,ry*.25,(255,255,255),rot=-20,clip=m); s.oval((ix+rx*.40,iy+ry*.36),rx*.12,ry*.11,(255,255,255),k=.9,clip=m)
        if wet: s.stroke([s.e(sg,-.6,-.80),s.e(sg,.1,-.97),s.e(sg,.75,-.60)],[6,15,6],(214,236,250),k=.9)
        s.stroke([s.e(sg,u,v+.02) for u,v in U],[H*.16,H*.28,H*.34,H*.36,H*.36,H*.16],c['lash']); u,v=U[-1]; s.stroke([s.e(sg,u-.06,v),s.e(sg,u+.12,v+.12),s.e(sg,u+.24,v+.26)],[H*.26,H*.17,2],c['lash'])
        s.stroke([s.e(sg,u,v-.03) for u,v in D[:4]],[H*.12,H*.08,H*.05,2],c['lash'],k=.7); s.stroke([s.e(sg,u*.97+.02,v+.44+(0 if open_>.6 else .16)) for u,v in U[1:5]],[3,H*.085,H*.085,3],c['crease'],k=.8)
    def shut(s,sg,up=False):
        H=s.f['eh']/s.f['cell'][3]*S; q=[(-.96,-.34),(-.48,-.58),(.08,-.66),(.60,-.50),(1.04,-.12)] if not up else [(-.92,-.46),(-.48,.16),(.04,.42),(.56,.20),(1.0,-.36)]
        s.stroke([s.e(sg,u,v) for u,v in q],[H*.14,H*.30,H*.36,H*.34,H*.16],s.c['lash']); s.stroke([s.e(sg,u,v+(.66 if not up else .5)) for u,v in q[1:4]],[3,H*.08,3],s.c['crease'],k=.65)
    def swirl(s,sg):
        H=s.f['eh']/s.f['cell'][3]*S; a=np.linspace(.5,5.2*np.pi,90); r=np.linspace(.04,1,90)*H*1.4; x,y=s.e(sg,0,0); s.stroke([(x+sg*q*np.cos(t)*1.05,y+q*np.sin(t)) for q,t in zip(r[::4],a[::4])],[H*.12,H*.20,H*.22,H*.12],s.c['lash'])
    def brow(s,sg,dy=0.,tilt=0.,bend=0.):
        ex,ey=s.f['eye']; h=S/.21; s.stroke([s.p(sg*(ex+u),ey+v+dy-tilt*u/.03+bend*(1-(u/.032)**2)) for u,v in ((-.0275,.0225),(-.010,.0272),(.010,.0300),(.031,.0245))],[w*h for w in (.0056,.0086,.0072,.0013)],s.c['brow'],blur=1)
    def base(s,blush=1.):
        c=s.c; ex,ey=s.f['eye']; k=S/.21; ny=1.3135
        s.oval(s.p(0,1.440),.10*k,.036*k,c['shade'],blur=50,k=.75); s.oval(s.p(0,1.219),.075*k,.016*k,c['shade'],blur=22,k=.95)
        for sg in (-1,1): s.oval(s.p(sg*(ex+.010),ey-.034),.0190*k,.0090*k,c['blush'],blur=34,k=.22*blush); s.oval(s.p(sg*(ex-.027),ey+.005),.0075*k,.017*k,c['shade'],blur=18,k=.55); s.oval(s.p(sg*.088,1.300),.014*k,.050*k,c['shade'],blur=40,k=.16)
        # the nose: one side in the shade, a short line below
        s.stroke([s.p(.0052,1.352),s.p(.0074,1.334),s.p(.0100,1.3195)],[3,9,5],c['shade'],k=.9,blur=2); s.oval(s.p(.001,ny-.0085),.0110*k,.0034*k,c['shade'],blur=8,k=.9); s.stroke([s.p(-.0060,ny-.0068),s.p(.0000,ny-.0096),s.p(.0062,ny-.0070)],[4,11,5],c['line'],k=.65,blur=1); s.oval(s.p(-.0010,ny+.0050),.0030*k,.0042*k,(255,226,192),blur=6,k=.75)
        s.oval(s.p(0,1.2560),.0130*k,.0034*k,c['shade'],blur=10,k=.75)
        x,y=s.p(-(ex+.0085),ey-.0225); s.oval((x,y),.0019*k,.0019*k,(58,34,32))                              # the mole
    def mouth(s,kind):
        c=s.c; y0=1.2790; k=S/.21; q=lambda *p: [s.p(a,y0+b) for a,b in p]; L=lambda *p: line_at(np.array([(*z,0) for z in q(*p)]),np.linspace(0,1,40))[:,:2]
        def hole(top,bot,teeth=0,tongue=0):
            a,b=L(*top),L(*bot); m=s.poly(np.r_[a,b],(108,40,40))
            if tongue: x,y=b.mean(0); s.oval((x,y+.002*k),.012*k*tongue,.0058*k*tongue,(226,116,108),clip=m,blur=2)
            if teeth: s.stroke([(z[0],z[1]+teeth*.5*k) for z in a[::6]],[teeth*k]*3,(255,253,250),clip=m)
            for l,w in ((a,[7,12,12,12,7]),(b,[6,9,10,9,6])): s.stroke([tuple(z) for z in l[::5]]+[tuple(l[-1])],w,c['line'])
            return m
        if kind=='smile':
            u,d=L((-.0170,.0014),(-.0065,.0030),(-.0010,.0018),(.0050,.0032),(.0178,.0034)),L((.0178,.0034),(.0090,-.0052),(.0005,-.0078),(-.0085,-.0056),(-.0170,.0014)); s.poly(np.r_[u,d],c['lip'],blur=2,k=.62)
            s.oval(q((.001,-.0045))[0],.0060*k,.0014*k,(240,170,146),blur=4,k=.7); s.stroke(q((-.0178,.0018),(-.0080,-.0008),(.0005,-.0016),(.0095,-.0002),(.0190,.0044)),[6,10,12,10,7],c['line']); s.stroke(q((.0190,.0044),(.0206,.0062)),[7,3],c['line'],k=.8)
        if kind=='grin': hole([(-.0215,.0048),(-.010,.0006),(.0,-.0004),(.011,.0010),(.0235,.0066)],[(.0235,.0066),(.0158,-.0100),(.001,-.0162),(-.0140,-.0102),(-.0215,.0048)],teeth=.0056,tongue=.9)
        if kind=='o': hole([(-.0084,-.0010),(-.005,.0056),(.0,.0072),(.005,.0056),(.0084,-.0010)],[(.0084,-.0010),(.0064,-.0104),(.0,-.0140),(-.0064,-.0104),(-.0084,-.0010)],tongue=.5)
        if kind=='teeth':
            top,bot=[(-.0180,.0010),(-.008,.0034),(.0,.0028),(.008,.0034),(.0180,.0010)],[(.0180,.0010),(.0150,-.0070),(.0,-.0082),(-.0150,-.0070),(-.0180,.0010)]; m=hole(top,bot); s.paste(m,(255,253,250),clip=m); s.stroke(q((-.017,-.0025),(.0,-.0028),(.017,-.0025)),[4,6,4],c['line'],k=.7)
            for x in (-.010,-.0035,.0035,.010): s.stroke(q((x,.0026),(x,-.0072)),[3,3],c['line'],k=.4)
            s.stroke(q(*top),[8,12,12,12,8],c['line']); s.stroke(q(*bot),[8,10,10,10,8],c['line'])
        if kind=='wave': s.stroke(q((-.0160,-.004),(-.0108,.0014),(-.0054,-.0048),(.0,.0010),(.0054,-.0048),(.0108,.0014),(.0160,-.004)),[8,12,12,12,12,8],c['line'])
        if kind=='frown': s.stroke(q((-.0135,-.0066),(-.006,-.0020),(.0,-.0008),(.006,-.0020),(.0135,-.0066)),[7,11,12,11,7],c['line']); s.oval(q((0,-.0080))[0],.0080*k,.0022*k,c['lip'],blur=7,k=.5)
def draw(kind):
    f=X(); b=lambda **k: [f.brow(sg,**k) for sg in (-1,1)]; e=lambda **k: [f.eye(sg,**k) for sg in (-1,1)]; f.base(1.5 if kind=='happy' else .7 if kind in ('effort','sad') else 1.)
    if kind=='open': e(); b(); f.mouth('smile')
    if kind=='half': e(open_=.50); b(dy=-.0010); f.mouth('smile')
    if kind=='shut': [f.shut(sg) for sg in (-1,1)]; b(dy=-.0022); f.mouth('smile')
    if kind=='happy': [f.shut(sg,True) for sg in (-1,1)]; b(dy=.0035,bend=.002); f.mouth('grin')
    if kind=='wow': e(wide=1.22,iris=.86); b(dy=.0085,bend=.002); f.mouth('o')
    if kind=='effort': e(open_=.72,tilt=.18,low=.10); b(dy=-.0040,tilt=-.0065); f.mouth('teeth'); [f.stroke([f.p(sg*.0060,1.384),f.p(sg*.0050,1.375)],[4,9,4],f.c['crease'],k=.8) for sg in (-1,1)]
    if kind=='dizzy': [f.swirl(sg) for sg in (-1,1)]; f.brow(-1,dy=.005,tilt=.004); f.brow(1,dy=.001,tilt=.004); f.mouth('wave')
    if kind=='sad': e(open_=.78,tilt=-.14,look=(0,-.05),wet=True); b(dy=.002,tilt=.0066); f.mouth('frown')
    m=Image.new('L',(S,S),0); ImageDraw.Draw(m).rectangle((S*.05,S*.05,S*.95,S*.97),fill=255); o=Image.composite(f.im,Image.new('RGB',(S,S),SKIN),m.filter(ImageFilter.GaussianBlur(S*.02))); ImageDraw.Draw(o).rectangle((0,0,S*.045,S*.045),fill=(32,29,33)); q=np.array(o); n=int(S*.045); q[:n,-n:]=(np.array(SKIN)+(np.array((196,128,96))-np.array(SKIN))*np.linspace(0,1,n)[:,None,None]).astype('u1'); return Image.fromarray(q)   # the corner: what shines through between his locks; the other corner: from the light to the dark of an ear
def sheet(cell=512):
    o=Image.new('RGB',(cell*4,cell*2)); [o.paste(draw(k).resize((cell,cell),Image.LANCZOS),(i%4*cell,i//4*cell)) for i,k in enumerate(NAMES)]; return o
if __name__=='__main__': sheet().save('face_xin.png')
