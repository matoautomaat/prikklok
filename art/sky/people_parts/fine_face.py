"""The faces of Lan and Bo, painted again (the owner, 29-12: "make bo and lan face more beautiful"): still Lan, still Bo, older and finer.
    python fine_face.py [lan bo]          writes face_lan.png and face_bo.png, eight expressions each, in the order of facepaint.NAMES
What is theirs stays: her green eyes, warm brows and quick smile; his amber eyes, bold brows with the nick, the scar over the nose and the half smile.
The eyes stand where they stood (head.FACE), so people.js and everything that looks at a face keep their numbers."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from facepaint import Face, S, NAMES
from head import FACE
from own import line_at
SKIN=dict(lan=(250,214,190),bo=(214,148,110)) # exactly the skin of hands and neck (bake.BASE)
C=dict(lan=dict(ring=(16,52,38),iris=[(14,62,42),(40,122,66),(118,184,92),(206,236,150)],glow=(226,246,176),lash=(58,28,26),low=(150,88,72),crease=(196,120,100),brow=(136,66,38),lip=(222,122,112),lipd=(196,92,88),line=(142,62,56),shade=(238,178,154),deep=(222,146,124),blush=(246,142,126),lite=(255,238,222),lid=(232,164,144)),
       bo=dict(ring=(70,32,12),iris=[(84,36,12),(168,86,22),(232,156,44),(255,220,126)],glow=(255,234,160),lash=(30,21,23),low=(112,62,46),crease=(146,86,62),brow=(36,28,31),lip=(186,104,82),lipd=(150,74,58),line=(98,46,38),shade=(188,120,88),deep=(160,94,68),blush=(214,106,80),lite=(240,186,146),lid=(178,110,82)))
EAR=(.030,.110,.895,.965) # where in the picture the colours of the ear are: across from rim to hollow, and its height (fine_apply.ear)
class Fine(Face):
    def __init__(s,who): s.w=who; s.f=FACE[who]; s.c=C[who]; s.im=Image.new('RGB',(S,S),SKIN[who]); s.clip=None; s.K=S/s.f['cell'][2]; s.bo=who=='bo'; s.ex,s.ey=s.f['eye']; s.my=1.2885 if s.bo else 1.2705; s.ny=1.3225 if s.bo else 1.3015
    def paste(s,mask,col,blur=0,k=1.,clip=None):
        b=mask.getbbox() # only where something is: many times faster than the whole sheet
        if not b: return
        r=int(3*blur)+2; b=(max(b[0]-r,0),max(b[1]-r,0),min(b[2]+r,S),min(b[3]+r,S)); m=mask.crop(b)
        if blur: m=m.filter(ImageFilter.GaussianBlur(blur))
        if clip is not None: m=ImageChops.multiply(m,clip.crop(b))
        if k<1: m=m.point(lambda v: int(v*k+.5))
        s.im.paste(tuple(int(c) for c in col),b,m)
    def mul(s,mask,col,blur=0,clip=None):
        """a shade that darkens what is there and keeps its colour"""
        m=mask.filter(ImageFilter.GaussianBlur(blur)); m=ImageChops.multiply(m,clip) if clip is not None else m; b=m.getbbox()
        if b: q=s.im.crop(b); s.im.paste(ImageChops.multiply(q,Image.new('RGB',q.size,tuple(col))),b,m.crop(b))
    def P(s,*q): return [s.p(*a) for a in q]
    def line(s,q,w,col,**k): return s.stroke(s.P(*q),[v*s.K for v in w],col,**k)
    def blob(s,x,y,rx,ry,col,**k): return s.oval(s.p(x,y),rx*s.K,ry*s.K,col,**k)
    def L(s,q,n=44): return line_at(np.array([(*s.p(*a),0) for a in q]),np.linspace(0,1,n))[:,:2]
    # ---------------------------------------------------------------- skin: soft planes, no hard spots
    def base(s,blush=1.):
        c=s.c; bo=s.bo; ex,ey,ny,my=s.ex,s.ey,s.ny,s.my; top=1.428 if not bo else 1.434; chin=1.228 if not bo else 1.236
        s.blob(0,top,.105,.022,c['shade'],blur=70,k=.50); s.blob(0,chin-.014,.070,.011,c['deep'],blur=30,k=.55)                                   # under the hair, under the chin
        s.blob(0,ey+.040,.034,.018,c['lite'],blur=60,k=.38)                                                                                     # the brow catches light
        for g in (-1,1):
            s.blob(g*.088,ey-.045,.020,.055,c['shade'],blur=60,k=.30)                                                         # the side of the face
            s.blob(g*(ex+.004),ey+.012,.034,.020,c['lid'],blur=40,k=.34 if not bo else .42)                                                      # the hollow of the eye
            s.blob(g*.0185,ey+.004,.0060,.0170,c['shade'],blur=26,k=.55 if not bo else .75)                                                      # beside the bridge
            s.blob(g*(ex+.007),ey-.037 if not bo else ey-.034,.0250,.0125,c['blush'],blur=54,k=(.32 if not bo else .24)*blush)
            s.blob(g*(ex-.004),ey-.030 if not bo else ey-.0265,.0150,.0040,c['lite'],blur=22,k=.42)                                              # light under the eye
            if bo: # a leaner cheek: light on the bone, the hollow under it, the line of the jaw
                s.blob(g*.054,my+.006,.013,.022,c['shade'],blur=64,k=.34); s.blob(g*.064,ey-.0385,.0170,.0055,c['lite'],blur=34,k=.50)
                s.line([(g*.086,ey-.040),(g*.066,ey-.060),(g*.044,ey-.078)],(.004,.013,.003),c['shade'],blur=40,k=.78); s.line([(g*.088,my+.000),(g*.066,my-.026),(g*.030,my-.046)],(.005,.014,.006),c['deep'],blur=46,k=.50)
        # the nose: a bridge of light, one soft side, a tip, two fine nostrils
        w=.0072 if not bo else .0088; s.blob(0,ny+.004,.0125,.0090,c['blush'],blur=32,k=.15 if not bo else .22); nos=(182,112,92) if not bo else c['line']
        s.line([(-.0006,ey+.006),(-.0008,ey-.014),(0,ny+.008)],(.0020,.0040,.0050),c['lite'],blur=14,k=.60); s.line([(.0062,ey+.004),(.0066,ey-.014),(w+.0012,ny+.002)],(.0010,.0034,.0030),c['shade'],blur=9,k=.44 if not bo else .78)
        s.poly(s.P((-w,ny-.0030),(0,ny-.0010),(w,ny-.0030),(w*.55,ny-.0092),(0,ny-.0108),(-w*.55,ny-.0092)),c['deep'],blur=12,k=.36 if not bo else .50); s.blob(-.0006,ny+.0030,.0028,.0026,c['lite'],blur=8,k=.95)
        for g in (-1,1): s.line([(g*w*.34,ny-.0070),(g*w*.62,ny-.0082),(g*w*.90,ny-.0062)],(.0003,.0012 if not bo else .0016,.0003),nos,k=.66 if not bo else .72,blur=3 if not bo else 2); s.line([(g*w*1.06,ny+.0010),(g*w*1.22,ny-.0026),(g*w*1.00,ny-.0058)],(.0002,.0008 if not bo else .0010,.0002),c['shade'] if not bo else c['deep'],k=.62 if g>0 else .40,blur=2)
        s.line([(0,ny-.0135),(0,my+.0095)],(.0012,.0030),c['shade'],blur=8,k=.45); s.blob(0,my-.0172 if not bo else my-.0168,.0100,.0026,c['deep'],blur=10,k=.50 if not bo else .60); s.blob(0,my-.030,.012,.006,c['lite'],blur=24,k=.35)
        if not bo: # a dusting of freckles over the nose
            r=np.random.default_rng(11)
            for _ in range(44): x=r.normal(0,.032); y=ey-.032+r.normal(0,.0048)-abs(x)*.05; s.blob(x,y,r.uniform(.0006,.0011),r.uniform(.0006,.0010),(226,150,116),blur=3,k=r.uniform(.22,.48))
        else:
            for a,b,w,k in (((-.0270,1.3465),(.0285,1.3415),.00115,.80),((.0480,1.3330),(.0690,1.3200),.00105,.72),((-.0640,1.3300),(-.0480,1.3215),.00095,.62)): # the scars, healed long ago
                m=((a[0]+b[0])/2,(a[1]+b[1])/2-.0008); s.line([(a[0],a[1]-.0010),(m[0],m[1]-.0010),(b[0],b[1]-.0010)],(.0002,w*1.6,.0002),c['lite'],k=.50*k,blur=2); s.line([a,m,b],(.0002,w,.0002),(176,88,70),k=k,blur=1)
    # ---------------------------------------------------------------- eyes
    def shape(s,open_,wide,tilt,low):
        if s.bo: up=[(-1.04,-.56),(-.70,.10),(-.16,.66),(.42,.76),(.88,.48),(1.14,.20)]; dn=[(1.14,.20),(.84,-.40),(.28,-.78),(-.34,-.84),(-.80,-.72),(-1.04,-.56)]
        else: up=[(-1.02,-.44),(-.72,.28),(-.14,.70),(.44,.73),(.88,.43),(1.10,.16)]; dn=[(1.10,.16),(.80,-.46),(.24,-.84),(-.36,-.86),(-.80,-.64),(-1.02,-.44)]
        mid=lambda u: -.42*(1-u*u)-.10; U=[(u,mid(u)+(v*wide-mid(u))*open_+tilt*u) for u,v in up]; D=[(u,v*(1 if wide==1 else 1.06)+low*(1-u*u)) for u,v in dn]; return U,D
    def eye(s,g,open_=1.,wide=1.,iris=1.,look=(0,0),tilt=0.,low=0.,wet=False):
        c=s.c; bo=s.bo; H=s.f['eh']*s.K; U,D=s.shape(open_,wide,tilt,low); a,b=s.curve(g,U),s.curve(g,D); m=s.poly(np.r_[a,b],(252,247,244) if not bo else (250,243,236))
        for u in (-.95,1.05): x,y=s.e(g,u,-.1); s.oval((x,y),H*.34,H*.7,(222,192,192) if not bo else (214,178,160),blur=16,k=.62,clip=m)                                # the ball is round
        x,y=s.e(g,-1.0,-.50); s.oval((x,y),H*.16,H*.12,(232,146,136) if not bo else (206,124,104),blur=4,k=.85,clip=m)
        ix,iy=s.e(g,-.03+look[0]*g,(.02 if not bo else .06)+look[1]); rx=(.0156 if not bo else .0128)*iris*s.K; ry=(.0182 if not bo else .0139)*iris*s.K
        s.oval((ix,iy),rx*1.03,ry*1.03,c['ring'],blur=3,clip=m); in_=Image.new('L',(S,S)); ImageDraw.Draw(in_).ellipse((ix-rx*.90,iy-ry*.91,ix+rx*.90,iy+ry*.91),fill=255); in_=ImageChops.multiply(in_.filter(ImageFilter.GaussianBlur(4)),m)
        n=np.zeros((S,1,3)); y=np.clip((np.arange(S)-(iy-ry))/(2*ry),0,1); q=np.array(c['iris'],float); n[:,0]=np.stack([np.interp(y,[.12,.42,.72,.98],q[:,j]) for j in range(3)],1); s.im.paste(Image.fromarray(np.broadcast_to(n,(S,S,3)).astype('u1')),(0,0),in_)
        r=np.random.default_rng(3)
        for t in np.linspace(0,2*np.pi,46,endpoint=False): # fine threads round the pupil, light below and dark above
            l0,l1=r.uniform(.40,.52),r.uniform(.66,.86); dn=np.sin(t)>-.1; s.stroke([(ix+rx*l0*np.cos(t),iy+ry*l0*np.sin(t)),(ix+rx*l1*np.cos(t),iy+ry*l1*np.sin(t))],[5,2],c['glow'] if dn else c['iris'][0],k=r.uniform(.22,.48),clip=in_)
        s.oval((ix,iy+ry*.56),rx*.60,ry*.27,c['glow'],blur=12,k=.78,clip=in_); s.oval((ix,iy),rx*.43,ry*.45,c['iris'][0],blur=7,k=.80,clip=in_); s.oval((ix,iy),rx*.34,ry*.37,[v*.34 for v in c['ring']],blur=2,clip=in_)
        w=Image.new('L',(S,S)); ImageDraw.Draw(w).line([tuple(s.e(g,u,v-.14)) for u,v in s.shape(open_,wide,tilt,low)[0]],fill=255,width=int(H*.46),joint='curve'); s.mul(w,(176,146,156) if not bo else (176,134,118),blur=15,clip=m)                                                # the lid throws a shade
        s.oval((ix-rx*.36,iy-ry*.38),rx*.25,ry*.24,(255,255,255),rot=-20,blur=1,clip=m); s.oval((ix+rx*.40,iy+ry*.40),rx*.13,ry*.11,(255,255,255),k=.85,blur=2,clip=m); s.oval((ix-rx*.02,iy-ry*.52),rx*.09,ry*.08,(255,255,255),k=.6,blur=2,clip=m)
        if wet: s.stroke([s.e(g,-.6,-.78),s.e(g,.05,-.86),s.e(g,.7,-.52)],[4,14,4],(226,242,252),k=.9,blur=2)
        # lid, lashes, the fold
        s.stroke([s.e(g,u,v+.03) for u,v in U],[H*.06,H*.15,H*.21,H*.25,H*.26,H*.16] if not bo else [H*.10,H*.22,H*.29,H*.33,H*.34,H*.18],c['lash'],blur=1); s.wing(g,U,H)
        s.stroke([s.e(g,u,v-.03) for u,v in D],[H*.12,H*.08,H*.05,H*.04,H*.05,H*.07],c['low'],k=.78,blur=1)
        h=.34 if not bo else .36; s.stroke([s.e(g,u*.97+.03,v+h+(0 if open_>.6 else .14)) for u,v in U[1:]],[2,H*.065,H*.080,H*.065,2],c['crease'],k=.82,blur=2); return U
    def wing(s,g,U,H,k=1.):
        """the lash line runs out to a fine point; hers has a few separate lashes"""
        c=s.c; u,v=U[-1]; s.stroke([s.e(g,u-.14,v+.09),s.e(g,u+.07,v+.07),s.e(g,u+(.25 if not s.bo else .20),v+(.27 if not s.bo else .17))],[H*(.15 if not s.bo else .22),H*.13,1.5],c['lash'],blur=1)
        if s.bo: return
        for q,du,dv in ((2.7,.05,.25),(3.3,.10,.30),(3.9,.15,.32),(4.45,.19,.30)): i=int(q); f=q-i; u0=U[i][0]*(1-f)+U[min(i+1,5)][0]*f; v0=U[i][1]*(1-f)+U[min(i+1,5)][1]*f; s.stroke([s.e(g,u0,v0+.06),s.e(g,u0+du*.38,v0+dv*.62),s.e(g,u0+du,v0+dv)],[H*.11,H*.07,1.5],c['lash'],blur=1)
    def shut(s,g,up=False):
        H=s.f['eh']*s.K; c=s.c; bo=s.bo; q=[(-.98,-.42),(-.50,-.66),(.08,-.72),(.64,-.52),(1.08,-.14)] if not up else [(-.94,-.46),(-.50,.02),(.04,.22),(.60,.04),(1.04,-.38)]
        if not up: m=s.poly([*s.curve(g,[(-.98,-.42),(-.6,.10),(.0,.44),(.6,.34),(1.08,-.14)]),*s.curve(g,q[::-1])],c['lid'],blur=20,k=.55); s.stroke([s.e(g,-.4,-.10),s.e(g,.10,.0),s.e(g,.55,-.06)],[H*.1,H*.34,H*.1],c['lite'],blur=18,k=.45)
        s.stroke([s.e(g,u,v) for u,v in q],[H*.06,H*.17,H*.23,H*.24,H*.12] if not bo else [H*.10,H*.25,H*.31,H*.30,H*.12],c['lash'],blur=1)
        for u,v,du,dv in (((1.06,-.15,.20,.07),(.90,-.30,.20,-.09),(.70,-.47,.15,-.18),(.46,-.61,.10,-.21)) if not bo and not up else ((1.05,-.16 if not up else -.39,.17,.05),)): s.stroke([s.e(g,u-.03,v+.02),s.e(g,u+du*.5,v+dv*.35),s.e(g,u+du,v+dv)],[H*.14,H*.08,1.5],c['lash'],blur=1)
        s.stroke([s.e(g,u*.94,v+(.86 if not up else .50)) for u,v in q],[2,H*.06,H*.07,H*.06,2],c['crease'],k=.65,blur=2)
        if up: s.stroke([s.e(g,-.60,-.66),s.e(g,.05,-.78),s.e(g,.66,-.62)],[2,H*.06,2],c['crease'],k=.45,blur=3)
    def swirl(s,g):
        H=s.f['eh']*s.K; a=np.linspace(.5,5.2*np.pi,90); r=np.linspace(.04,1,90)*H*(.80 if not s.bo else 1.05); x,y=s.e(g,0,0); s.stroke([(x+g*q*np.cos(t)*1.06,y+q*np.sin(t)) for q,t in zip(r[::3],a[::3])],[H*.06,H*.12,H*.14,H*.06],s.c['lash'],blur=1)
    def brow(s,g,dy=0.,tilt=0.,bend=0.):
        """a soft beginning made of hairs, a clear arch, a fine end"""
        bo=s.bo; b0=s.ey+(.0262 if bo else .0345); x0,x1=(.0180,.0860) if bo else (.0240,.0845); t=lambda x: (x-x0)/(x1-x0); f=lambda x: tilt*(.5-t(x))*2+bend*(1-(2*t(x)-1)**2)+dy
        top=[(x0,-.0002),(.0330,.0062),(.0520,.0112),(.0680,.0112),(x1,.0026)] if bo else [(x0,.0006),(.0370,.0050),(.0520,.0082),(.0670,.0080),(x1,.0010)]; bot=[(x1-.0012,.0020),(.0675,.0058),(.0515,.0046),(.0330,-.0008),(x0,-.0066)] if bo else [(x1-.0012,.0006),(.0665,.0046),(.0520,.0043),(.0370,.0008),(x0,-.0030)]
        put=lambda q: s.L([(g*x,b0+y+f(x)) for x,y in q]); m=Image.new('L',(S,S)); ImageDraw.Draw(m).polygon([tuple(z) for z in np.r_[put(top),put(bot)]],fill=255); a=np.abs((np.arange(S)+.5)/S*s.f['cell'][2]+s.f['cell'][0]); q=np.clip((a-x0)/(.0135),0,1); q=.10+.90*q*q*(3-2*q); s.paste(ImageChops.multiply(m.filter(ImageFilter.GaussianBlur(4)),Image.fromarray(np.broadcast_to((q*255).astype('u1'),(S,S)).copy())),s.c['brow'],k=.94 if bo else .86); r=np.random.default_rng(7); hi=(74,58,58) if bo else (186,104,62); T=lambda q,x: np.interp(x,*zip(*sorted(q)))
        for x in np.linspace(x0-.0010,x1-.010,40): # hairs: up at the beginning, lying down further out
            k=t(x); lo,up=T(bot,x),T(top,x); y=lo+(up-lo)*r.uniform(.05,.45); l=(up-lo)*.62+.0014; dx=l*(.25+1.5*k)*.8; d=l*(1-.62*k); s.line([(g*x,b0+y+f(x)),(g*(x+dx*.5),b0+y+d*.62+f(x)),(g*(x+dx),b0+y+d+f(x))],(.0008,.0007,.0001),s.c['brow'] if r.random()<.6 else hi,k=.30+.42*min(1,k*4),blur=2.5 if k<.2 else 1)
        if bo and g<0: s.line([(g*.0650,b0+.0125+f(.065)),(g*.0605,b0+.0035+f(.0605))],(.0006,.0015,),SKIN['bo'],blur=2,k=.95)                                            # the nick
    # ---------------------------------------------------------------- the mouth: real lips, quietly coloured
    def lips(s,top,a,b,bot,teeth=0.,tongue=0.):
        c=s.c; my=s.my; q=lambda l: s.L([(x,my+y) for x,y in l]); t,u,d,e=q(top),q(a),q(b),q(bot); k=.80 if not s.bo else .52; gap=np.abs(u-d).max()>6
        s.poly(np.r_[t,u[::-1]],c['lipd'],blur=5,k=k); s.poly(np.r_[d,e[::-1]],c['lip'],blur=5,k=k*.95)
        if gap:
            h=s.poly(np.r_[u,d[::-1]],(104,34,38) if not s.bo else (84,30,30),blur=1)
            if tongue: x,y=d[22]; s.oval((x,y),.0125*s.K*tongue,.0054*s.K*tongue,(226,120,114),clip=h,blur=7)
            if teeth: s.stroke([(z[0],z[1]+teeth*.5*s.K-4) for z in u[::6]],[teeth*s.K*.7,teeth*s.K,teeth*s.K*.7],(255,251,246),clip=h,blur=2); s.stroke([(z[0],z[1]+3) for z in u[::6]],[.0016*s.K]*3,(206,170,168),clip=h,blur=5,k=.7)
        x,y=e[22]; y1=d[22][1]; s.oval((x-6,y1+(y-y1)*.46),.0056*s.K,.0012*s.K,(255,206,194) if not s.bo else (236,170,140),blur=6,k=.72 if not s.bo else .50)
        s.stroke([tuple(z) for z in u[::6]]+[tuple(u[-1])],[3,8,9,8,9,8,3],c['line'],blur=1,k=.92)
        if gap: s.stroke([tuple(z) for z in d[::6]]+[tuple(d[-1])],[2,5,6,6,6,5,2],c['line'],k=.55,blur=2)
        for z,g in ((u[0],-1),(u[-1],1)): s.oval((z[0]+g*5,z[1]),12,10,c['deep'],blur=8,k=.60)
    def mouth(s,kind):
        bo=s.bo
        if kind=='smile':
            if not bo: m=[(-.0172,.0040),(-.0086,-.0003),(0,-.0012),(.0086,-.0003),(.0172,.0040)]; s.lips([(-.0172,.0040),(-.0072,.0043),(-.0026,.0054),(0,.0044),(.0026,.0054),(.0072,.0043),(.0172,.0040)],m,m,[(-.0158,.0029),(-.0081,-.0051),(0,-.0078),(.0081,-.0051),(.0158,.0029)]) # in the middle, the same on both sides
            else: # closed lips, one corner up, and the cheek goes with it
                m=[(-.0185,-.0010),(-.0092,-.0022),(.0005,-.0019),(.0118,.0014),(.0240,.0098)]; s.lips([(-.0185,-.0010),(-.0080,.0021),(-.0024,.0038),(.0004,.0030),(.0036,.0044),(.0118,.0054),(.0240,.0098)],m,m,[(-.0150,-.0026),(-.0080,-.0068),(.0010,-.0084),(.0118,-.0046),(.0216,.0078)])
                s.line([(.0246,.0150+s.my),(.0284,.0100+s.my),(.0270,.0040+s.my)],(.0002,.0015,.0002),s.c['deep'],k=.85,blur=4); s.blob(.0345,s.my+.0165,.0085,.0060,s.c['lite'],blur=24,k=.45); s.blob(-.0205,s.my-.0016,.0030,.0022,s.c['deep'],blur=10,k=.40)
        if kind=='grin':
            w=.0205 if not bo else .0235; r=.0016 if bo else 0; s.lips([(-w,.0056),(-.0090,.0058),(-.0026,.0054),(0,.0046),(.0026,.0054),(.0095,.0060+r),(w,.0058+r)],[(-w,.0056),(-.0110,.0026),(0,.0010),(.0110,.0028),(w,.0058+r)],[(-w,.0056),(-.0135,-.0066),(0,-.0120),(.0138,-.0064),(w,.0058+r)],[(-w*.98,.0044),(-.0145,-.0094),(0,-.0156),(.0148,-.0090),(w*.98,.0046+r)],teeth=.0050,tongue=.90)
            for g in (-1,1): s.line([(g*(w+.0016),.0092+s.my),(g*(w+.0032),.0056+s.my),(g*(w+.0020),.0016+s.my)],(.0002,.0010,.0002),s.c['deep'],k=.55,blur=3)
        if kind=='o': s.lips([(-.0100,-.0014),(-.0060,.0062),(-.0018,.0084),(0,.0076),(.0018,.0084),(.0060,.0062),(.0100,-.0014)],[(-.0100,-.0014),(-.0062,.0038),(0,.0052),(.0062,.0038),(.0100,-.0014)],[(-.0100,-.0014),(-.0066,-.0086),(0,-.0112),(.0066,-.0086),(.0100,-.0014)],[(-.0094,-.0034),(-.0070,-.0114),(0,-.0146),(.0070,-.0114),(.0094,-.0034)],teeth=.0026,tongue=.62)
        if kind=='teeth':
            a,b=[(-.0190,.0004),(-.0090,.0032),(0,.0028),(.0090,.0032),(.0190,.0004)],[(-.0190,.0004),(-.0130,-.0060),(0,-.0074),(.0130,-.0060),(.0190,.0004)]; s.lips([(-.0190,.0004),(-.0090,.0060),(0,.0054),(.0090,.0060),(.0190,.0004)],a,b,[(-.0176,-.0014),(-.0120,-.0090),(0,-.0108),(.0120,-.0090),(.0176,-.0014)],teeth=.0160); s.line([(-.0160,-.0014+s.my),(0,-.0020+s.my),(.0160,-.0014+s.my)],(.0002,.0005,.0002),s.c['line'],k=.55,blur=1)
            for x in (-.0105,-.0064,-.0022,.0022,.0064,.0105): s.line([(x,.0022+s.my),(x,-.0060+s.my)],(.0003,.0003),s.c['line'],k=.22,blur=1)
        if kind=='wave': m=[(-.0160,-.0026),(-.0105,.0010),(-.0050,-.0028),(0,.0008),(.0050,-.0028),(.0105,.0010),(.0160,-.0026)]; s.lips([(x,y+.0034*(1-(x/.0162)**2)) for x,y in m],m,m,[(x,y-.0050*(1-(x/.0162)**2)) for x,y in m])
        if kind=='frown': m=[(-.0140,-.0050),(-.0070,-.0008),(0,.0002),(.0070,-.0008),(.0140,-.0050)]; s.lips([(-.0140,-.0050),(-.0068,.0034),(-.0024,.0052),(0,.0044),(.0024,.0052),(.0068,.0034),(.0140,-.0050)],m,m,[(-.0120,-.0056),(-.0070,-.0068),(0,-.0078),(.0070,-.0068),(.0120,-.0056)])
def draw(who,kind):
    f=Fine(who); bo=f.bo; t0=-.0030 if bo else .0006; b=lambda **k: [f.brow(g,**k) for g in (-1,1)]; e=lambda **k: [f.eye(g,**k) for g in (-1,1)]; f.base(1.3 if kind=='happy' else .7 if kind in ('effort','sad') else 1.)
    if kind=='open': e(); b(tilt=t0); f.mouth('smile')
    if kind=='half': e(open_=.52); b(dy=-.0014,tilt=t0); f.mouth('smile')
    if kind=='shut': [f.shut(g) for g in (-1,1)]; b(dy=-.0026,tilt=t0*.6); f.mouth('smile')
    if kind=='happy': [f.shut(g,True) for g in (-1,1)]; b(dy=.0036,bend=.0018,tilt=t0*.3); f.mouth('grin')
    if kind=='wow': e(wide=1.14,iris=.88); b(dy=.0070,bend=.0022,tilt=t0*.2); f.mouth('o')
    if kind=='effort': e(open_=.76,tilt=.14,low=.10); b(dy=-.0050,tilt=-.0062); f.mouth('teeth'); [f.line([(g*.0066,f.ey+.0330),(g*.0056,f.ey+.0225)],(.0004,.0010,.0004),f.c['deep'],k=.55,blur=3) for g in (-1,1)]
    if kind=='dizzy': [f.swirl(g) for g in (-1,1)]; f.brow(-1,dy=.0036,tilt=.0040); f.brow(1,dy=-.0008,tilt=.0040); f.mouth('wave')
    if kind=='sad': e(open_=.84,tilt=-.12,look=(0,-.05),wet=True); b(dy=.0022,tilt=.0056); f.mouth('frown')
    m=Image.new('L',(S,S),0); ImageDraw.Draw(m).rectangle((S*.05,S*.05,S*.95,S*.97),fill=255); m=m.filter(ImageFilter.GaussianBlur(S*.02)); im=Image.composite(f.im,Image.new('RGB',(S,S),SKIN[who]),m) # the rim is flat skin: the back of the head takes its colour there
    u=(np.arange(S)+.5)/S; c=f.c; t=np.stack([np.interp(u,[EAR[0]-.02,EAR[0],EAR[0]+.03,EAR[1]-.02,EAR[1]],[a,a,(a*2+b)/3,(b+d)/2,d]) for a,b,d in zip(SKIN[who],c['shade'],[p*.5+q*.5 for p,q in zip(c['shade'],c['deep'])])],1); x0,x1,y0,y1=[int(v*S) for v in (EAR[0]-.015,EAR[1]+.006,*EAR[2:])] # a strip in the corner below the jaw: the ear, from its rim to its hollow
    im.paste(Image.fromarray(np.broadcast_to(t[x0:x1],(y1-y0,x1-x0,3)).round().astype('u1')),(x0,y0)); return im
def cell(a): return draw(*a).resize((512,512),Image.LANCZOS)
def sheet_of(who):
    from multiprocessing import Pool
    o=Image.new('RGB',(2048,1024))
    with Pool(4) as p: [o.paste(c,(i%4*512,i//4*512)) for i,c in enumerate(p.map(cell,[(who,k) for k in NAMES]))]
    return o
if __name__=='__main__':
    for w in sys.argv[1:] or ('lan','bo'): sheet_of(w).save(f'face_{w}.png')
