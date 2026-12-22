"""the faces: eight expressions on one sheet (4 x 2), painted big and made smaller"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from head import FACE
from own import line_at
S=2048; NAMES=['open','half','shut','happy','wow','effort','dizzy','sad']
SKIN=dict(lan=(250,214,190),bo=(214,148,110))
LOOK=dict(lan=dict(iris=[(22,74,44),(58,138,62),(150,206,92),(214,240,150)],ring=(20,52,36),lash=(66,30,24),crease=(196,122,98),brow=(142,70,42),lip=(196,96,84),line=(150,70,58),shade=(236,176,150),blush=(246,142,122)),
          bo=dict(iris=[(92,38,14),(176,88,22),(236,158,44),(255,218,120)],ring=(66,28,14),lash=(30,22,24),crease=(150,88,64),brow=(34,28,32),lip=(150,78,62),line=(112,56,44),shade=(182,112,82),blush=(214,110,84)))
class Face:
    def __init__(s,who):
        s.w=who; s.f=FACE[who]; s.c=LOOK[who]; s.im=Image.new('RGB',(S,S),SKIN[who]); s.clip=None
    def p(s,x,y): a,b,w,h=s.f['cell']; return ((x-a)/w*S,(1-(y-b)/h)*S)
    def e(s,sg,u,v): ex,ey=s.f['eye']; return s.p(sg*(ex+u*s.f['ew']),ey+v*s.f['eh'])
    def paste(s,mask,col,blur=0,k=1.,clip=None):
        if blur: mask=mask.filter(ImageFilter.GaussianBlur(blur))
        if clip is not None: mask=ImageChops.multiply(mask,clip)
        if k<1: mask=mask.point(lambda v: int(v*k))
        s.im.paste(Image.new('RGB',(S,S),tuple(int(c) for c in col)),(0,0),mask)
    def poly(s,pts,col,**k): m=Image.new('L',(S,S)); ImageDraw.Draw(m).polygon([tuple(q) for q in pts],fill=255); s.paste(m,col,**k); return m
    def stroke(s,pts,width,col,**k):
        """a line that swells and thins; width in dots of the big picture"""
        n=60; t=np.linspace(0,1,n); P=line_at(np.array([(*q,0) for q in pts]),t)[:,:2]; w=np.interp(t,np.linspace(0,1,len(width)),width); d=np.gradient(P,axis=0); d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6); N=np.c_[-d[:,1],d[:,0]]; m=Image.new('L',(S,S)); D=ImageDraw.Draw(m); D.polygon([tuple(q) for q in np.r_[P+N*w[:,None]/2,(P-N*w[:,None]/2)[::-1]]],fill=255)
        for q,r in ((P[0],w[0]),(P[-1],w[-1])): 
            if r>3: D.ellipse((q[0]-r/2,q[1]-r/2,q[0]+r/2,q[1]+r/2),fill=255)
        s.paste(m,col,**k); return m
    def oval(s,c,rx,ry,col,rot=0,**k):
        t=np.linspace(0,2*np.pi,60); x,y=np.cos(t)*rx,np.sin(t)*ry; a=np.radians(rot); return s.poly(np.c_[c[0]+x*np.cos(a)-y*np.sin(a),c[1]+x*np.sin(a)+y*np.cos(a)],col,**k)
    def curve(s,sg,q): return line_at(np.array([(*s.e(sg,u,v),0) for u,v in q]),np.linspace(0,1,40))[:,:2]
    def eye(s,sg,open_=1.,wide=1.,iris=1.,look=(0,0),lidtilt=0.,low=0.,wet=False):
        bo=s.w=='bo'; c=s.c; W=s.f['ew']/s.f['cell'][2]*S; H=s.f['eh']/s.f['cell'][3]*S
        up=[(-.96,-.22),(-.66,.50),(-.05,.93),(.52,.80),(.90,.34),(1.03,.12)] if not bo else [(-1.0,-.42),(-.62,.36),(.0,.84),(.55,.88),(.92,.50),(1.06,.22)]
        dn=[(1.03,.12),(.74,-.60),(.16,-.94),(-.42,-.86),(-.80,-.52),(-.96,-.22)] if not bo else [(1.06,.22),(.74,-.56),(.15,-.86),(-.42,-.80),(-.82,-.60),(-1.0,-.42)]
        base=lambda u: -.30*(1-u*u)-.12; U=[(u,(base(u)+(v*wide-base(u))*open_)+lidtilt*u) for u,v in up]; D=[(u,v*(1 if wide==1 else 1.06)+low*(1-u*u)) for u,v in dn]
        a=s.curve(sg,U); b=s.curve(sg,D); m=s.poly(np.r_[a,b],(253,251,250)); 
        s.stroke([s.e(sg,u,v-.16) for u,v in U],[H*.34]*3,(196,188,214) if not bo else (206,184,186),blur=10,k=.85,clip=m)                      # shade of the lid
        ix,iy=s.e(sg,(-.02 if not bo else -.06)*1.+look[0]*sg,(.02 if not bo else .10)+look[1]); rx=(.0172 if not bo else .0142)*iris/s.f['cell'][2]*S; ry=(.0208 if not bo else .0152)*iris/s.f['cell'][3]*S
        im=s.oval((ix,iy),rx,ry,c['ring'],clip=m)
        im2=Image.new('L',(S,S)); ImageDraw.Draw(im2).ellipse((ix-rx*.88,iy-ry*.90,ix+rx*.88,iy+ry*.90),fill=255); im2=ImageChops.multiply(im2,m); g=np.zeros((S,1,3)); y=np.clip((np.arange(S)-(iy-ry))/(2*ry),0,1); cs=np.array(c['iris'],float); g[:,0]=np.stack([np.interp(y,[.10,.42,.74,1.],cs[:,k]) for k in range(3)],1); s.im.paste(Image.fromarray(np.broadcast_to(g,(S,S,3)).astype('u1')),(0,0),im2)
        s.oval((ix,iy+ry*.62),rx*.62,ry*.26,c['iris'][3],blur=9,k=.85,clip=im2); 
        for q in np.linspace(-1.05,1.05,9): r=np.pi/2+q; s.stroke([(ix+rx*.46*np.cos(r),iy+ry*.46*np.sin(r)),(ix+rx*.80*np.cos(r),iy+ry*.80*np.sin(r))],[5,3],c['iris'][3],k=.40,clip=im2)
        s.oval((ix,iy),rx*.36,ry*.42,[v*.45 for v in c['ring']],clip=im2); s.stroke([s.e(sg,u,v-.10) for u,v in U],[H*.24]*3,[v*.6 for v in c['ring']],blur=8,k=.55,clip=im2)
        s.oval((ix-rx*.34,iy-ry*.40),rx*.30,ry*.27,(255,255,255),rot=-20,clip=m); s.oval((ix+rx*.40,iy+ry*.34),rx*.13,ry*.12,(255,255,255),k=.95,clip=m)
        if wet: s.oval((ix-rx*.1,iy+ry*.66),rx*.55,ry*.20,(255,255,255),k=.55,clip=m,blur=3); s.stroke([s.e(sg,-.6,-.80),s.e(sg,.1,-.97),s.e(sg,.75,-.60)],[6,16,6],(214,236,250),k=.9)
        s.lid(sg,U,H)
        s.stroke([s.e(sg,u,v-.04) for u,v in D[:4]],[H*.10,H*.075,H*.05,2],c['lash'],k=.80)
        if not bo:
            for u,v,du,dv in ((.86,-.46,.13,-.13),(.66,-.70,.09,-.16)): s.stroke([s.e(sg,u,v+low*(1-u*u)),s.e(sg,u+du,v+dv+low*(1-u*u))],[H*.07,2],c['lash'],k=.8)
        s.stroke([s.e(sg,u*.96+.02,v+(.40 if not bo else .34)+ (0 if open_>.6 else .12)) for u,v in U[1:5]],[3,H*.075,H*.075,3],c['crease'],k=.8); return U
    def lid(s,sg,U,H,k=1.):
        bo=s.w=='bo'; c=s.c; s.stroke([s.e(sg,u,v+.02) for u,v in U],[H*.10,H*.20,H*.27,H*.31,H*.34,H*.20] if not bo else [H*.16,H*.26,H*.32,H*.34,H*.34,H*.12],c['lash'])
        u,v=U[-1]; u2,v2=U[-2]
        for (a,b),(da,db),w in ((((u,v+.02)),(.24,.26),.27),((u-.06,v+.12),(.18,.40),.20),((u2-.02,v2+.08),(.13,.42),.16)) if not bo else ((((u,v+.02)),(.20,.16),.24),): s.stroke([s.e(sg,a-.05,b-.03),s.e(sg,a+da*.55,b+db*.42),s.e(sg,a+da,b+db)],[H*w,H*w*.7,2],c['lash'])
    def shut(s,sg,up=False):
        H=s.f['eh']/s.f['cell'][3]*S; bo=s.w=='bo'; q=[(-.90,-.22),(-.45,-.52),(.1,-.62),(.62,-.46),(1.02,-.08)] if not up else [(-.86,-.34),(-.46,.20),(.04,.40),(.56,.18),(.98,-.36)]; s.stroke([s.e(sg,u,v) for u,v in q],[H*.10,H*.25,H*.30,H*.30,H*.16] if not up else [H*.10,H*.26,H*.32,H*.28,H*.10],s.c['lash'])
        if not up:
            for u,v,du,dv in ((1.0,-.08,.20,.05),(.86,-.26,.22,-.20),(.62,-.46,.14,-.28)): s.stroke([s.e(sg,u-.03,v+.02),s.e(sg,u+du,v+dv)],[H*.20,2],s.c['lash'],k=1. if not bo else .0 if u<.9 else 1.)
            s.stroke([s.e(sg,u,v+.62) for u,v in q[1:4]],[3,H*.07,3],s.c['crease'],k=.7)
        else: s.stroke([s.e(sg,-.55,-.52),s.e(sg,.05,-.60),s.e(sg,.62,-.50)],[2,H*.07,2],s.c['crease'],k=.6)
    def swirl(s,sg):
        H=s.f['eh']/s.f['cell'][3]*S; a=np.linspace(.5,5.2*np.pi,90); r=np.linspace(.04,1,90)*H*(.95 if s.w=='lan' else 1.25); x,y=s.e(sg,0,0); s.stroke([(x+sg*q*np.cos(t)*1.08,y+q*np.sin(t)) for q,t in zip(r[::4],a[::4])],[H*.10,H*.17,H*.19,H*.10],s.c['lash'])
    def brow(s,sg,dy=0.,tilt=0.,bend=0.):
        ex,ey=s.f['eye']; bo=s.w=='bo'; h=S/s.f['cell'][3]
        q=[(-.030,.0335),(-.010,.0405),(.012,.0425),(.034,.0345)] if not bo else [(-.033,.0195),(-.012,.0285),(.012,.0335),(.036,.0265)]
        w=[.0036,.0048,.0040,.0010] if not bo else [.0066,.0088,.0074,.0014]; t=lambda u: tilt*(-u/.033)
        s.stroke([s.p(sg*(ex+u),ey+v+dy+t(u)+bend*(1-(u/.034)**2)) for u,v in q],[a*h for a in w],s.c['brow'])
        if bo: s.stroke([s.p(sg*(ex+.004),ey+.0345+dy+t(.004)),s.p(sg*(ex+.013),ey+.0250+dy+t(.01))],[9,5],SKIN['bo'],k=.0 if sg>0 else .9)
    def base(s,blush=1.):
        f=s.f; c=s.c; bo=s.w=='bo'; ex,ey=f['eye']; k=S/f['cell'][2]; ny=1.312 if not bo else 1.3335
        # shade of the hair and under the chin, soft
        s.oval(s.p(0,1.425 if not bo else 1.43),.10*k,.030*k,c['shade'],blur=60,k=.55); s.oval(s.p(0,1.216 if not bo else 1.224),.075*k,.016*k,c['shade'],blur=22,k=.95)
        for sg in (-1,1): 
            s.oval(s.p(sg*(ex+.006),ey-.034 if not bo else ey-.028),.0205*k,.0095*k,c['blush'],blur=34,k=.62*blush if not bo else .30*blush)
            if not bo and blush>.5:
                for q in (-.008,0,.008): x,y=s.p(sg*(ex+.006)+q,ey-.034); s.stroke([(x-6,y+13),(x+7,y-13)],[3,6,3],(238,120,104),k=.5)
            s.oval(s.p(sg*(ex-.030),ey+.004),.0085*k,.016*k,c['shade'],blur=20,k=.45)
        s.oval(s.p(0,1.2985 if not bo else 1.312),.0105*k,.0042*k,c['shade'],blur=9,k=.9); s.stroke([s.p(-.0062,ny-.0105),s.p(-.001,ny-.0135),s.p(.0052,ny-.0112)],[4,12,5],c['line'],k=.62,blur=1); s.oval(s.p(.0012,ny+.0025),.0030*k,.0036*k,(255,240,226) if not bo else (244,190,150),blur=6,k=.75); 
        if bo:
            s.stroke([s.p(.0045,1.372),s.p(.0080,1.352),s.p(.0095,1.337)],[3,8,4],c['shade'],k=.75,blur=2)
            for a,b,w in (((-.030,1.3455),(.031,1.3395),13),((-.0665,1.330),(-.044,1.319),11),((.047,1.332),(.0715,1.3165),12),((.052,1.319),(.067,1.3105),8)): x=s.p(*a);y=s.p(*b); m=((x[0]+y[0])/2,(x[1]+y[1])/2+5); s.stroke([x,m,y],[3,w,w,3],(172,84,66)); s.stroke([(x[0],x[1]-7),(m[0],m[1]-7),(y[0],y[1]-7)],[2,w*.35,2],(238,178,146),k=.6)
            s.oval(s.p(0,1.249),.014*k,.0040*k,c['shade'],blur=10,k=.7)
    def mouth(s,kind):
        f=s.f; c=s.c; bo=s.w=='bo'; y=1.2705 if not bo else 1.2885; k=S/f['cell'][2]; q=lambda *p: [s.p(a,y+b) for a,b in p]
        def hole(top,bot,teeth=0,tongue=0):
            a=line_at(np.array([(*p,0) for p in q(*top)]),np.linspace(0,1,40))[:,:2]; b=line_at(np.array([(*p,0) for p in q(*bot)]),np.linspace(0,1,40))[:,:2]; m=s.poly(np.r_[a,b],(120,42,44) if not bo else (96,34,34))
            if tongue: x0,y0=b.mean(0); s.oval((x0,y0+.002*k),.013*k*tongue,.0062*k*tongue,(232,122,116),clip=m,blur=2)
            if teeth: s.stroke([(p[0],p[1]+teeth*.5*k) for p in a[::6]],[teeth*k]*3,(255,253,250),clip=m)
            s.stroke([tuple(p) for p in a[::5]]+[tuple(a[-1])],[8,13,13,13,8],c['line']); s.stroke([tuple(p) for p in b[::5]]+[tuple(b[-1])],[6,8,9,8,6],c['line'],k=.9); return m
        if kind=='smile':
            if not bo: s.stroke(q((-.0165,.0020),(-.0085,-.0022),(.001,-.0034),(.0100,-.0018),(.0178,.0030)),[7,11,13,11,8],c['line']); s.oval(q((0,-.0098))[0],.0085*k,.0022*k,c['lip'],blur=8,k=.40); s.stroke(q((.0178,.0030),(.0197,.0046)),[8,4],c['line'])
            else: hole([(-.0170,-.0022),(-.004,-.0040),(.010,-.0010),(.0270,.0088)],[(.0270,.0088),(.0205,-.0040),(.006,-.0098),(-.0080,-.0082),(-.0170,-.0022)],teeth=.0072); s.oval(q((.003,-.0165))[0],.0095*k,.0022*k,c['shade'],blur=7,k=.9)
        if kind=='grin': hole([(-.0205,.0040),(-.010,.0004),(.0,-.0006),(.010,.0004),(.0205,.0040)] if not bo else [(-.0240,.0052),(-.011,.0002),(.0,-.0010),(.012,.0010),(.0270,.0080)],[(.0205,.0040),(.0145,-.0105),(.0,-.0168),(-.0145,-.0105),(-.0205,.0040)] if not bo else [(.0270,.0080),(.0180,-.0102),(.002,-.0170),(-.0150,-.0108),(-.0240,.0052)],teeth=.0042 if not bo else .0062,tongue=.95)
        if kind=='o': hole([(-.0088,-.0010),(-.005,.0058),(.0,.0076),(.005,.0058),(.0088,-.0010)],[(.0088,-.0010),(.0068,-.0108),(.0,-.0148),(-.0068,-.0108),(-.0088,-.0010)],tongue=.55)
        if kind=='teeth':
            top,bot=[(-.0180,.0010),(-.008,.0036),(.0,.0030),(.008,.0036),(.0180,.0010)],[(.0180,.0010),(.0150,-.0072),(.0,-.0084),(-.0150,-.0072),(-.0180,.0010)]; m=hole(top,bot); s.paste(m,(255,253,250),clip=m); s.stroke(q((-.017,-.0025),(.0,-.0028),(.017,-.0025)),[4,6,4],c['line'],k=.75)
            for x in (-.010,-.0035,.0035,.010): s.stroke(q((x,.0026),(x,-.0074)),[3,3],c['line'],k=.40)
            s.stroke(q(*top),[8,13,13,13,8],c['line']); s.stroke(q(*bot),[8,11,11,11,8],c['line'])
        if kind=='wave': s.stroke(q((-.0165,-.004),(-.0110,.0016),(-.0055,-.0050),(.0,.0010),(.0055,-.0050),(.0110,.0016),(.0165,-.004)),[9,13,13,13,13,9],c['line'])
        if kind=='frown': s.stroke(q((-.0125,-.0072),(-.006,-.0022),(.0,-.0008),(.006,-.0022),(.0125,-.0072)),[7,12,13,12,7],c['line']); s.oval(q((0,-.0112))[0],.0070*k,.0020*k,c['lip'],blur=8,k=.4)
def draw(who,kind):
    f=Face(who); bo=who=='bo'; b=lambda **k: [f.brow(sg,**k) for sg in (-1,1)]; e=lambda **k: [f.eye(sg,**k) for sg in (-1,1)]
    f.base(1.25 if kind in ('happy',) else .7 if kind in ('effort','sad') else 1.)
    br=dict(dy=0,tilt=-.0052) if bo else dict()                                                                      # his brows always look a bit bold
    if kind=='open': e(open_=.90 if not bo else 1.); b(**br); f.mouth('smile')
    if kind=='half': e(open_=.52); b(dy=-.0015,tilt=br.get('tilt',0)); f.mouth('smile')
    if kind=='shut': [f.shut(sg) for sg in (-1,1)]; b(dy=-.003,tilt=br.get('tilt',0)*.6); f.mouth('smile')
    if kind=='happy': [f.shut(sg,True) for sg in (-1,1)]; b(dy=.004,bend=.002); f.mouth('grin')
    if kind=='wow': e(wide=1.13,iris=.80); b(dy=.0085 if not bo else .009,bend=.002); f.mouth('o')
    if kind=='effort': e(open_=.72,lidtilt=.16,low=.10); b(dy=-.0060 if not bo else -.0050,tilt=-.0075 if not bo else -.0085); f.mouth('teeth'); [f.stroke([f.p(sg*.0065,1.386 if not bo else 1.388),f.p(sg*.0055,1.376 if not bo else 1.379)],[4,9,4],f.c['crease'],k=.8) for sg in (-1,1)]
    if kind=='dizzy': [f.swirl(sg) for sg in (-1,1)]; f.brow(-1,dy=.004,tilt=.005); f.brow(1,dy=-.001,tilt=.005); f.mouth('wave')
    if kind=='sad': e(open_=.80,lidtilt=-.14,look=(0,-.05),wet=True); b(dy=.003,tilt=.0072); f.mouth('frown')
    im=f.im
    # the rim is flat skin, so that the back of the head can take its colour there
    m=Image.new('L',(S,S),0); ImageDraw.Draw(m).rectangle((S*.05,S*.05,S*.95,S*.97),fill=255); m=m.filter(ImageFilter.GaussianBlur(S*.02)); return Image.composite(im,Image.new('RGB',(S,S),SKIN[who]),m)
def sheet_of(who,cell=512): o=Image.new('RGB',(cell*4,cell*2)); [o.paste(draw(who,k).resize((cell,cell),Image.LANCZOS),(i%4*cell,i//4*cell)) for i,k in enumerate(NAMES)]; return o
if __name__=='__main__':
    for w in ('lan','bo'): sheet_of(w).save(f'face_{w}.png')
