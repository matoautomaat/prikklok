import sys,time; sys.path.insert(0,'..'); t=time.time()
from masker_shape import *; import masker_shape as S, masker_head as MH, soft
from PIL import Image; from collections import Counter
COL=dict(chest=(.10,.17,.16),plate=(.10,.17,.16),bracer=(.10,.17,.16),disc=(.3,.45,.38),buckle=(.65,.45,.2),sash=(.45,.10,.12),robe=(.15,.10,.16),inside=(.35,.05,.08),apron=(.30,.14,.30),sleeve=(.17,.11,.18),cuff=(.65,.45,.2),roof=(.12,.2,.19),knob=(.65,.45,.2),hand=(.93,.72,.56),neck=(.93,.72,.56),ear=(.93,.72,.56),face=(.93,.72,.56),boot=(.10,.09,.10),shoe=(.10,.09,.10),cloak=(.33,.15,.33),rim=(.65,.45,.2),collar=(.33,.15,.33),clasp=(.65,.45,.2),cord=(.65,.45,.2),mask=(.16,.05,.06),hair=(.07,.06,.07),knot=(.07,.06,.07),crown=(.65,.45,.2),pin=(.65,.45,.2),ribbon=(.45,.10,.12))
lo='lo' in sys.argv; tx='tex' in sys.argv; L=(S.far() if lo else S.near())+MH.hair(lo); f=[MH.face(lo),MH.mask(lo)]; c=Counter()
for p in L+f: c[p['k']]+=len(p['F']); 
for p in L+f:
    w=sum(p['W'].values()); 
    if np.abs(w-1).max()>.02: print('weight',p['k'],w.min(),w.max())
    if not np.isfinite(p['V']).all(): print('NAN',p['k'])
print(dict(c),sum(c.values()),round(time.time()-t,1)); tex=None
if tx:
    b=np.asarray(Image.open('masker_t.png').convert('RGB')); fa=np.zeros((2048,2048,3),'u1'); fa[:1024]=np.asarray(Image.open('face_masker.png').convert('RGB')); tex=np.concatenate([b,fa],1)
    for p in L: p['U']=p['U']*(.5,1)
    for p in f: p['U']=p['U']*(.25,.25)*(.5,1)+(.5,0)
L=L+f; V,F,U,N,K=join(L); C=np.concatenate([np.tile((*A(*COL[p['k']])**2.2,1. if p['k'] not in ('hand','face','neck','ear') else .6),(len(p['V']),1)) for p in L])
pic=lambda yaw,mid,size,W,H=None,pitch=4: soft.shot(V,F,N,U if tx else None,None if tx else C,tex,yaw=yaw,mid=mid,size=size,W=W,H=H,ss=1 if not tx else 2,pitch=pitch)
if 'head' in sys.argv: ims=[pic(y,(0,1.39,0),.46,480,480) for y in (0,-28,-60,28,90,180)]; o=Image.new('RGB',(1440,960)); [o.paste(i,(k%3*480,k//3*480)) for k,i in enumerate(ims)]
else: ims=[pic(y,(0,.80,0),1.74,360,620) for y in (0,-40,-90,180)]+[pic(y,(0,1.33,0),.60,360,360) for y in (0,-35,-90,150)]; o=Image.new('RGB',(1440,980)); [o.paste(i,(k%4*360,0 if k<4 else 620)) for k,i in enumerate(ims)]
o.save('../p/'+sys.argv[1],quality=88); print(round(time.time()-t,1),V[:,1].max(),V[:,1].min())
