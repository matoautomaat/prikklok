from soft import *; from rd import read
o,J=read('/home/user/prikklok-r2/web/sky/assets/people.pack'); ims=[]
for w in('lan','bo'):
    tex=Image.open(f'/home/user/prikklok-r2/web/sky/assets/people/face_{w}.webp').convert('RGB').crop((0,0,512,512)); A,F,_=o[w+'_head']; V=A['POSITION'].astype(float)/8192; U=A['TEXCOORD_0']/65535.; print(w,U.min(0),U.max(0),A['POSITION'].shape,A.keys())
    ims+=[shot(V,F,yaw=y,W=420,size=.40,line=False) for y in(0,40,90)]+[shot(V,F,U=U,tex=tex,yaw=y,W=420,size=.4,line=False) for y in (0,40)]
grid(ims,5).save('t0.jpg')
