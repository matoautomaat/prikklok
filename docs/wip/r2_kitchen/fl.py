import numpy as np
from PIL import Image
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,t:a*(1-t)+b*t
hs=lambda x,y:np.modf(np.abs(np.sin(x*41.3+y*289.1))*43758.5453)[0]
def ns(x,y):
    i,j=np.floor(x),np.floor(y); f,g=x-i,y-j; f=f*f*(3-2*f); g=g*g*(3-2*g); return mix(mix(hs(i,j),hs(i+1,j),f),mix(hs(i,j+1),hs(i+1,j+1),f),g)
def flame(T,P,N=130):
    y,x=np.mgrid[0:N,0:N]/(N-1); y=1-y; cx=x; t=T*1.25+P*17
    X=(cx-.5)*2+(ns(np.full_like(y,P*9),y*1.6-t)-.5)*1.1*y+np.sin(t*2.1+y*3)*.12*y
    n=ns(cx*3+P*5,y*2.6-t*2)*.65+ns(cx*6-P*3,y*5-t*3.2)*.35; w=.62*np.sqrt(np.clip(y/.2,0,1))*np.sqrt(np.clip(1-((y-.2).clip(0)/.8)**1.3,0,1))+.001
    v=1-(X/w)**2-(1-n)*(.25+1.15*y); a=ss(0,.22,v)*(1-.35*y); h=v+.28*(1-y)-.1
    c=lambda *k:np.array(k)[None,None]; e=lambda q:q[...,None]
    col=mix(c(.80,.09,.01),c(1,.24,.02),e(ss(.02,.3,h))); col=mix(col,c(1,.50,.06),e(ss(.3,.62,h))); col=mix(col,c(1,.78,.28),e(ss(.66,1.0,h)))
    return np.clip(col,0,1)**(1/2.2),a*.9
bg=np.full((400,900,3),.0)+np.array([.86,.78,.66]); bg[330:]=[.12,.11,.12]
def put(im,px,py,w,h,f):
    c,a=f; I=Image.fromarray((np.dstack([c,a])*255).astype(np.uint8),'RGBA').resize((w,h)); im.alpha_composite(I,(px-w//2,py-h))
S=Image.fromarray((bg*255).astype(np.uint8)).convert('RGBA')
for k,T in enumerate((0.3,0.7,1.1)):
    for j in range(5): put(S,60+k*300+j*42,340,95,150+int(30*((j*.618)%1)),flame(T,(j*.618)%1))
    for j in range(4): put(S,70+k*300+j*50,395,60,50,flame(T,(j*.618+.3)%1))
S.convert('RGB').save('fl.png')
