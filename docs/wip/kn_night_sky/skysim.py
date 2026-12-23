# the night sky of look.js + stars.js on the processor: python skysim.py out.png az el [fov W H stars]
import numpy as np, json, sys
from PIL import Image
az,el=float(sys.argv[2]),float(sys.argv[3]); W,H=390,844; ST=float(sys.argv[4]) if len(sys.argv)>4 else 1; fov=64
B=np.frombuffer(open('brush.bin','rb').read(),np.uint8).reshape(128,128,4)/255.; J=json.load(open('sky.json')); n=J['n']; F=np.frombuffer(open('stars.bin','rb').read(),np.float32); P=F[:n*3].reshape(n,3); A=F[n*3:].reshape(n,4)
def tex(p):
    u=(p*128-.5); i=np.floor(u).astype(int); f=u-i; g=lambda a,b:B[(i[...,1]+b)%128,(i[...,0]+a)%128]; fx=f[...,:1]; fy=f[...,1:]; return (g(0,0)*(1-fx)+g(1,0)*fx)*(1-fy)+(g(0,1)*(1-fx)+g(1,1)*fx)*fy
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,k:a+(b-a)*k
lin=lambda h:np.array([((c/12.92) if c<.04045 else ((c+.055)/1.055)**2.4) for c in [int(h[i:i+2],16)/255 for i in (1,3,5)]])
D=np.pi/180; f=np.array([np.sin(az*D)*np.cos(el*D),np.sin(el*D),-np.cos(az*D)*np.cos(el*D)]); r=np.array([np.cos(az*D),0,np.sin(az*D)]); u=np.cross(r,f); th=np.tan(fov/2*D)
yy,xx=np.mgrid[0:H,0:W]; X=(xx+.5-W/2)/(H/2)*th; Y=-(yy+.5-H/2)/(H/2)*th; N=f+X[...,None]*r+Y[...,None]*u; N/=np.linalg.norm(N,axis=-1,keepdims=True); y=np.maximum(N[...,1],0)
exec(open('river.py').read())
top,mid,low,fog=lin('#02040C'),lin('#071028'),lin('#1A2A54'),lin('#0D1734')
uv=N[...,[0,2]]/(y[...,None]+.22); b=tex(uv*.35)[...,1]-.5; v=y+b*.05*(.3+y); c=mix(mix(fog,low,.5),mid,ss(.015,.27,v)[...,None]); c=mix(c,top,ss(.16,.70,v)[...,None])
c=c+river(N,N[...,1])*ST
# stars
cam=P@np.stack([r,u,f],1); ok=(cam[:,2]>0.05); sx=cam[:,0]/cam[:,2]/th*(H/2)+W/2; sy=-cam[:,1]/cam[:,2]/th*(H/2)+H/2
for k in np.nonzero(ok&(sx>-9)&(sx<W+9)&(sy>-9)&(sy<H+9))[0]:
    a=A[k]; on=ss(a[1]*.84,a[1]*.84+.14,ST); z=np.clip((a[0]-1.4)/5.5,0,1); V=on*ss(-.05,.17,P[k,1])*(.5+.62*z); size=max(1.6,a[0]*max(1,H/844)*SIZE*(1+.9*z)); 
    col=mix(mix(np.array([.7,.82,1]),np.array([1,.98,.94]),ss(0,.45,a[3])),np.array([1,.72,.46]),ss(.55,1,a[3]))*V
    x0,x1=int(np.floor(sx[k]-size/2)),int(np.ceil(sx[k]+size/2)); y0,y1=int(np.floor(sy[k]-size/2)),int(np.ceil(sy[k]+size/2))
    for j in range(max(0,y0),min(H,y1+1)):
        for i in range(max(0,x0),min(W,x1+1)):
            qx,qy=(i+.5-sx[k])/size*2,(j+.5-sy[k])/size*2; R=np.hypot(qx,qy)
            if R>1 or abs(qx)>1 or abs(qy)>1: continue
            d=ss(.62-.36*z,.10,R); h=(1-R)**3*.34*z; ray=(ss(.09,0,abs(qx))+ss(.09,0,abs(qy)))*(1-R)**2.2*.45 if z>.55 else 0
            c[j,i]+=col*(d+h+ray)
c=np.clip(c,0,1); s=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055); Image.fromarray((s*255+.5).astype(np.uint8)).save(sys.argv[1])
