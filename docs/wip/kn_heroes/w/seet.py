import sys; sys.path.insert(0,'..')
from asami_shape import *; import asami_shape as S, asami_hair as HA, asami_head as AH, soft
from PIL import Image
lo='lo' in sys.argv; L=(S.far() if lo else S.near())+HA.parts(lo); f=AH.face(lo=lo); u=AH.uv(f[0])*(.25,.25); 
b=np.asarray(Image.open('asami_t.png').convert('RGBA')); fa=np.zeros((2048,2048,4),'u1')+255; q=np.asarray(Image.open('face_asami.png').convert('RGB')); fa[:1024,:,:3]=q; fa[...,3]=153; tex=np.concatenate([b,fa],1)[...,:3]
for p in L: p['U']=p['U']*(.5,1)
fp=dict(k='face',V=f[0].astype('f8'),F=f[1],U=u*(.5,1)+(.5,0),N=f[2]); L.append(fp); print(sum(len(p['F']) for p in L)); V,F,U,N,K=join(L)
pic=lambda yaw,mid,size,W,H=None: soft.shot(V,F,N,U,None,tex,yaw=yaw,mid=mid,size=size,W=W,H=H,ss=2)
mode=sys.argv[2] if len(sys.argv)>2 else 'all'
if mode=='all': ims=[pic(y,(0,.78,0),1.72,360,620) for y in (0,45,90,180)]+[pic(y,(0,1.33,0),.50,360,360) for y in (0,-35,-90,180)]; o=Image.new('RGB',(1440,980)); [o.paste(i,(k%4*360,0 if k<4 else 620)) for k,i in enumerate(ims)]
else: ims=[pic(y,(0,1.36,0),.44,480,480) for y in (0,-25,-60,25,60,90)]; o=Image.new('RGB',(1440,960)); [o.paste(i,(k%3*480,k//3*480)) for k,i in enumerate(ims)]
o.save('../p/'+sys.argv[1],quality=88)
