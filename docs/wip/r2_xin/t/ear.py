import numpy as np, xin_head as XH, xin_face; from PIL import Image
from kit import *
a=XH.ear_picture(360,452); Image.fromarray(a).save('t_ear.png')
p=np.load('xin_headparts.npz'); R=p['ear_R']; F=p['ear_F']; m=R[F][:,:,0].mean(1)>0; F=F[m]; z,y,w,h=XH.EAR; P=np.c_[(R[:,2]-z)/w*360,(1-(R[:,1]-y)/h)*452,R[:,0]*1000]
from low import raster
id,u,v,_=raster(P,F[:,::-1],360,452); id2,_,_,_=raster(P,F,360,452); m=((id>=0)|(id2>=0)); im=np.where(m[...,None],np.array((250,196,154)),255).astype('u1')
from look import shot
c=(R*1.); s=shot(p['ear_V'],p['ear_F'],yaw=90,mid=(0,1.366,.008),sz=.10,W=452,clay=True)
o=Image.new('RGB',(360*2+452,452)); o.paste(Image.fromarray(a),(0,0)); o.paste(Image.fromarray(im),(360,0)); o.paste(Image.fromarray(s),(720,0)); o.save('t_ear.png')
