import numpy as np, sys
from PIL import Image, ImageDraw
from scipy.optimize import least_squares
P=np.asarray(Image.open('../resto/panoB.jpg').convert('RGB')); H,W=P.shape[:2]
def yaw(px): return np.radians((px-1000)*.18)
obs=[(-7.8,981),(1.2,724),(8.7,541)]
def f(p):
    w,xc,zc=p; return [w+np.arctan2(zc-z,xc)-yaw(px) for z,px in obs]
best=min((least_squares(f,[w,x,z]) for w in (-1.5,-.8,-.3) for x in (4,7,10) for z in (-6,-2,2)),key=lambda r:r.cost); w,xc,zc=best.x; print('cam',best.x,best.cost)
HC=float(sys.argv[1]) if len(sys.argv)>1 else 1.7
def sample(X,Y,Z):
    dx,dy,dz=X-xc,Y-HC,Z-zc; lon=w+np.arctan2(-dz,-dx); lat=np.arctan2(dy,np.hypot(dx,dz)); u=((lon/(2*np.pi)+.5)%1*W).astype(int)%W; v=np.clip(((.5-lat/np.pi)*H).astype(int),0,H-1); return P[v,u]
def facade(x,z0,z1,y0,y1,s,out):
    z,y=np.meshgrid(np.linspace(z1,z0,int((z1-z0)*s)),np.linspace(y1,y0,int((y1-y0)*s))); im=Image.fromarray(sample(np.full_like(z,x),y,z)); d=ImageDraw.Draw(im)
    for q in np.arange(np.ceil(z0),z1): d.line([((z1-q)*s,0),((z1-q)*s,im.height)],fill=(255,255,0) if q%5 else (255,0,0)); d.text(((z1-q)*s+2,2),str(int(q)),fill=(255,0,0))
    for q in np.arange(np.ceil(y0),y1): d.line([(0,(y1-q)*s),(im.width,(y1-q)*s)],fill=(255,255,0))
    im.save(out,quality=88)
if __name__=='__main__': facade(0,-9.5,9.5,-.2,5.4,100,'fac.jpg')
