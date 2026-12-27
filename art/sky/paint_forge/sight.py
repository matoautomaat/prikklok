"""A straight-on picture of a painted (or clay) body, made by dropping its texels: quick, no Blender, and every pixel knows its place on the body (for choosing seeds and stamps).
   python sight.py bare.npz bake.npz out.jpg [front,back,left,right] [x0,x1,y0,y1] [height px] [picture.png]"""
import sys; from glb import *; from PIL import ImageDraw
AX={'front':(0,1,2,1),'back':(0,-1,2,-1),'left':(2,-1,0,1),'right':(2,1,0,-1)}  # left = its own left side (+x)
def drop(P,C,view,box,k):
    a,s,d,t=AX[view]; W=int((box[1]-box[0])*k); H=int((box[3]-box[2])*k); X=((P[:,a]*s-box[0])*k).astype(int); Y=((box[3]-P[:,1])*k).astype(int); ok=(X>=0)&(X<W)&(Y>=0)&(Y<H); i=np.nonzero(ok)[0]; i=i[np.argsort(P[i,d]*t)]
    im=np.full((H,W,3),.62); who=np.full((H,W),-1); im[Y[i],X[i]]=C[i]; who[Y[i],X[i]]=i; return im,who
if __name__=='__main__':
    z=np.load(sys.argv[1]); b=np.load(sys.argv[2]); V,N,U,F=(z[k] for k in 'VNUF'); S=2048; tri,bar=texels(U,F,S); m=tri>=0; P=spread(V,F,tri,bar)[m]; q=lambda a:np.asarray(Image.fromarray(a.astype('f4')).resize((S,S),Image.BILINEAR))[m]
    n=unit(spread(N,F,tri,bar)[m]); views=sys.argv[4].split(',') if len(sys.argv)>4 else ['front','back','left','right']; box=[float(v) for v in sys.argv[5].split(',')] if len(sys.argv)>5 else [-.42,.42,-.5,.5]; h=int(sys.argv[6]) if len(sys.argv)>6 else 800; k=h/(box[3]-box[2]); out=[]
    for v in views:
        a,s,d,t=AX[v]; C=np.asarray(Image.open(sys.argv[7]).convert('RGB').resize((S,S)),float)[m]/255 if len(sys.argv)>7 else np.repeat((.25+.75*np.clip(q(b['sky']),0,1))[:,None]*(.35+.65*np.clip(n[:,d]*t*.8+n[:,1]*.4,0,1))[:,None],3,1)
        im,_=drop(P,C,v,box,k); im=Image.fromarray((np.clip(im,0,1)*255).astype('u1')); dr=ImageDraw.Draw(im,'RGBA'); g=.05 if box[3]-box[2]<.6 else .1
        for i in range(-20,21):
            x=(i*g-box[0])*k; y=(box[3]-i*g)*k; dr.line([(x,0),(x,im.height)],fill=(255,255,0,70)); dr.line([(0,y),(im.width,y)],fill=(255,255,0,70)); dr.text((x+2,im.height-12),f'{i*g*s:.2g}',fill=(255,60,0)); dr.text((2,y-11),f'{i*g:.2g}',fill=(255,60,0))
        dr.text((30,3),v,fill=(255,255,255)); out.append(im)
    o=Image.new('RGB',(sum(i.width+6 for i in out),out[0].height)); x=0
    for i in out: o.paste(i,(x,0)); x+=i.width+6
    o.save(sys.argv[3],quality=90)
