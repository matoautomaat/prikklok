import sys,time; sys.path.insert(0,'..'); t=time.time()
from asami_shape import *; import asami_shape as S, asami_hair as HA, asami_head as AH, soft
COL=dict(skin=(.98,.78,.63),bodice=(.64,.09,.16),strap=(.64,.09,.16),skirt=(.64,.09,.16),lining=(.3,.03,.07),leg=(.98,.78,.63),shoe=(.12,.10,.11),heel=(.08,.07,.08),ear=(.96,.74,.6),gold=(.85,.62,.22),shell=(.24,.16,.14),lock=(.30,.20,.17),inner=(.10,.06,.06),fly=(.12,.08,.08),face=(.98,.78,.63))
lo='lo' in sys.argv; L=(S.far() if lo else S.near())+HA.parts(lo); f=AH.face(lo=lo); L.append(dict(k='face',V=f[0].astype('f8'),F=f[1],U=AH.uv(f[0]),N=f[2])); from collections import Counter; c=Counter()
for p in L: c[p['k']]+=len(p['F'])
print(dict(c),sum(c.values()),round(time.time()-t,1)); V,F,U,N,K=join(L); C=np.concatenate([np.tile((*A(*COL[p['k']])**2.2,1. if p['k'] not in ('skin','face','leg','ear') else .6),(len(p['V']),1)) for p in L])
from PIL import Image; tex=np.asarray(Image.open('face_asami.png').convert('RGB')) if os.path.exists('face_asami.png') else None
def pic(yaw,mid,size,W,H=None): 
    im=soft.shot(V,F,N,None,C,None,yaw=yaw,mid=mid,size=size,W=W,H=H,ss=1); return im
out=sys.argv[1]; ims=[pic(y,(0,.78,0),1.72,360,620) for y in (0,45,90,180)]+[pic(y,(0,1.33,0),.50,360,620*0+360) for y in (0,-35,-90,180)]
o=Image.new('RGB',(1440,980)); [o.paste(i,(k%4*360,0 if k<4 else 620)) for k,i in enumerate(ims)]; o.save('../p/'+out,quality=88); print(round(time.time()-t,1),V[:,1].max())
