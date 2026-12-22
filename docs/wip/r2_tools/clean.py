# keep only the figure itself on clean white, square, for the 3D maker
import glob,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S='/tmp/claude-0/s/315604982439/scratchpad/cast/'
tiles=[]
for d in sorted(glob.glob(S+'C*/')):
    n=d.split('/')[-2]
    for a in ('000','090','180','270'):
        im=Image.open(d+a+'.png').convert('RGB');A=np.asarray(im).astype(int);h,w=A.shape[:2]
        ink=(A.min(2)<232)|((A.max(2)-A.min(2))>18)
        lab,k=nd.label(nd.binary_dilation(ink,iterations=2));sz=nd.sum(ink,lab,range(1,k+1))
        # the figure: the biggest piece that crosses the middle column
        mid=set(np.unique(lab[:,w//2-18:w//2+18]))-{0}
        best=max(mid,key=lambda i:sz[i-1]);keep=lab==best
        ys,xs=np.where(keep);y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
        for i in range(1,k+1):       # loose bits inside its box (hair, bag)
            if i==best or sz[i-1]<30: continue
            yy,xx=np.where(lab==i)
            if yy.min()>=y0-4 and xx.min()>=x0-6 and xx.max()<=x1+6: keep|=lab==i
        keep=nd.binary_dilation(keep,iterations=1)
        B=np.full_like(A,255);B[keep]=A[keep]
        fig=Image.fromarray(B[y0:y1+1,x0:x1+1].astype('uint8'))
        s=1024/ (fig.height*1.08);fig=fig.resize((round(fig.width*s),round(fig.height*s)),Image.LANCZOS)
        o=Image.new('RGB',(1024,1024),'white');o.paste(fig,((1024-fig.width)//2,(1024-fig.height)//2));o.save(d+f'v{a}.png')
    r=Image.new('RGB',(4*200,200));[r.paste(Image.open(d+f'v{a}.png').resize((200,200)),(i*200,0)) for i,a in enumerate(('000','090','180','270'))]
    tiles.append(r)
o=Image.new('RGB',(2400,200*-(-len(tiles)//3)),'white')
for i,t in enumerate(tiles):o.paste(t,((i%3)*800,(i//3)*200))
o.save(S+'clean.jpg',quality=80);print(len(tiles))
