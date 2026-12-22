from low import *; from PIL import ImageDraw
r=np.load('xin_raw.npz'); V,G=r['V'],r['G']; C=np.load('xin_cls.npz')['C'].astype('f4'); N=normals(V,G); 
c=C*(.6+.4*np.clip(N@[.3,.5,.8],0,1))[:,None]
W,H=1100,1100; sz=.15; mid=(0,.905,-.03); o=[]
for y in (0,-90):
    im=Image.fromarray(shot(V,G,col=c,yaw=y,mid=mid,sz=sz,W=W,H=H)); d=ImageDraw.Draw(im); s=H/sz
    for k in range(-16,17):
        v=k*.005; X=W/2+(v if y==0 else (v))*s; d.line((X,0,X,H),fill=(255,0,0) if k%5==0 else (150,150,190)); d.text((X+2,2),f'{(v if y==0 else mid[2]+v):.3f}',fill=(0,0,0))
    for k in range(-16,17):
        v=k*.005; Y=H/2-v*s; d.line((0,Y,W,Y),fill=(255,0,0) if k%5==0 else (150,150,190)); d.text((2,Y+2),f'{mid[1]+v:.3f}',fill=(0,0,0))
    o.append(np.array(im))
sheet('meas.jpg',o,2)
