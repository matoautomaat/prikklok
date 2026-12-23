"""from the layers of bake.py to a picture, once for every palette"""
from bake import *; from PIL import ImageFilter, ImageDraw
lum=np.array([.3,.59,.11])
PAL=dict(lan=[{}, dict(cream=(196,212,234),green=(196,92,86),pants=(52,56,86)), dict(cream=(244,200,190),green=(142,96,160),pants=(66,54,82)), dict(cream=(186,218,198),green=(222,158,70),pants=(44,72,66)), dict(cream=(84,98,134),green=(236,196,120),pants=(40,42,62)), dict(cream=(242,206,132),green=(72,118,158),pants=(62,58,66))],
         bo=[{}, dict(blue=(132,52,50),red=(236,178,74),khaki=(168,146,124)), dict(blue=(54,112,94),red=(226,120,52),khaki=(178,158,118)), dict(blue=(92,70,128),red=(64,158,150),khaki=(160,146,136)), dict(blue=(66,68,80),red=(206,62,42),khaki=(150,140,126)), dict(blue=(206,190,160),red=(58,96,152),khaki=(116,96,78))])
def noise(st,seed,f):
    r=np.random.RandomState(seed); g=r.rand(64,64); x,y=st[:,0]*f,st[:,1]*f; i,j=np.floor(x).astype(int),np.floor(y).astype(int); a,b=x-i,y-j; a=a*a*(3-2*a);b=b*b*(3-2*b); q=lambda i,j: g[j%64,i%64]; return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b
SHADE=dict(khaki=(.50,1.,.86),pants=(.52,1.05,.84),cream=(.62,1.,.90),blue=(.5,.95,.78),green=(.6,1.,.86))
def flat(y,a,b,k): return np.where(y>b,y/b,np.where(y>a,k+(1-k)*(y-a)/(b-a),y/a*k))
mix=lambda a,b,k: a+(np.asarray(b,'f4')-a)*np.asarray(k)[...,None]
def own_paint(who,key,st,X,N,C):
    """the parts that have their own coordinates"""
    s,t=st[:,0],st[:,1]; n=len(s); c3=lambda c: np.tile(np.array(c,'f4'),(n,1)); line=lambda x,w: 1-ss(w*.5,w,np.abs(x))
    if key in ('sash','scarf'):
        back=s>1.5; s=np.where(back,s-2,s); base=C['green' if key=='sash' else 'red']; c=c3(base); e=np.minimum(s,1-s); f=.5+.5*np.sin(s*9+t*3+2*noise(st,3,3)); c*= (0.86+.18*ss(.2,.8,f))[:,None]; c=mix(c,np.array(base)*.62,line(e-.0,.07)*.9)
        if key=='sash': c=mix(c,np.array(base)*1.18+14,line(e-.13,.045)*.8); g=(np.abs(np.sin((t*4.2+np.sin(s*np.pi)*.55)*np.pi))<.13)&(e>.2)&(t>.35); c=mix(c,np.array(base)*1.16+10,g*.55); c=mix(c,np.array(base)*1.2+16,(t>.955)*.7)
        else: q=noise(st,5,40); c*=(.95+.10*noise(np.c_[s*8,t*1.5],7,3))[:,None]; c=mix(c,np.array(base)*.70,ss(.93,1.,t)*.8); c=mix(c,np.array(base)*1.15+12,line(e-.12,.03)*.6)
        return c*np.where(back,.82,1.)[:,None]*(.80+.20*ss(0,.16,t))[:,None]
    if key=='bell':
        ro=s>1.5; g=np.array(C['gold'],'f4'); y=ss(-.03,.03,X[:,1]-.901); c=mix(c3(g*.72),g*1.10+10,ss(.35,.75,t)); hi=line(s-.36,.09)*line(t-.70,.13); c=mix(c,(255,240,190),hi*.8); c=mix(c,g*.45,line(t-.475,.018)+line(t-.555,.018)); c=mix(c,g*1.25+20,line(t-.515,.03)*.8)
        q=np.abs(((s-.30+.5)%1)-.5); hole=((q/.075)**2+((t-.33)/.055)**2<1)|((q<.018)&(t>.10)&(t<.33)); c=mix(c,(38,24,18),hole*1.); rope=c3(C['boot'])*(1.15+.35*np.sin((s*2+t*7)*2*np.pi))[:,None]; return np.where(ro[:,None],rope,c)
    if key=='gourd':
        g=np.array((168,98,56),'f4'); c=mix(c3(g*.70),g*1.12,ss(.05,.55,t)); c*=(.93+.14*noise(np.c_[s*6,t*3],9,2))[:,None]; hi=line(s-.40,.08)*line(t-.27,.12)+line(s-.40,.07)*line(t-.64,.05); c=mix(c,(250,196,140),np.clip(hi,0,1)*.75); r=(t>.425)&(t<.485); c=np.where(r[:,None],c3(C['rope'])*(1+.28*np.sin((s*9+t*40)*2*np.pi))[:,None],c); c=np.where((t>.86)[:,None],c3((92,60,40)),c)
        sg=(np.hypot((s-.45)*5.2,(t-.24)*7.2)); c=mix(c,g*.55,(line(sg-.62,.10)+((np.abs((s-.45)*5.2)<.06)&(sg<.6))+((np.abs((t-.24)*7.2)<.06)&(sg<.6)))*.55); return c
    if key=='cord':
        ta=s>1.5; c=c3(C['rope']); c*=(1+.30*np.sin((s+t*11)*2*np.pi))[:,None]; q=c3(C['rope'])*(1.02+.25*np.sin(s*2*np.pi*11))[:,None]; q=mix(q,np.array(C['red']),line(t-.33,.14)); return np.where(ta[:,None],q,c)
    if key=='ahoge': h=np.array(C['hair'],'f4'); return mix(c3(h*.86),h*1.22+10,ss(.2,.8,t)*.8)
    if key=='lid':
        i=np.array(C['lid'],'f4'); c=c3(i); r=np.where((s<3)&(t>1.5),t-2,t); face=(s<3)&(t<1.5); th=s*2*np.pi; xy=np.c_[r*np.cos(th),r*np.sin(th)]; m=noise(xy+3,11,5)*.6+noise(xy+3,12,13)*.4
        a=c*(.86+.16*ss(.25,.75,noise(xy+3,11,2.2)))[:,None]*(.96+.08*noise(np.c_[r*30,th*.8],12,1))[:,None]; a=mix(a,(134,100,80),ss(.60,.92,noise(xy+5,13,3)*.7+noise(xy,17,9)*.3)*ss(.45,.9,r)*.40); a=mix(a,(178,176,190),np.exp(-((r-.60)/.16)**2)*ss(.55,.98,np.cos(th-2.1)*.5+.5)*.55+np.exp(-((r-.60)/.13)**2)*ss(.75,1.,np.cos(th+1.0)*.5+.5)*.35); a=mix(a,i*.42,line(r-.93,.035)+line(r-.29,.03)); a=mix(a,(170,164,172),line(r-.985,.03)*.7+line(r-.235,.025)*.6)
        for q in (.115,.40,.62,.88): d=np.hypot(xy[:,0]-.84*np.cos(q*2*np.pi),xy[:,1]-.84*np.sin(q*2*np.pi)); a=mix(a,i*.40,ss(.050,.036,d)); a=mix(a,(176,168,176),ss(.034,.020,d)*.9)
        inn=c3(i*.55)*(.8+.4*m)[:,None]; h=(s>=3)&(s<5.5); w=np.array(C['wood'],'f4'); g=c3(w)*(.82+.32*noise(np.c_[(s-4)*3,t*.6],15,8))[:,None]; g=np.where(((t<.30)|(t>.93))[:,None],c3(i*.95),g); g=mix(g,i*.4,line(t-.30,.025)+line(t-.93,.02)); lo=s>5.5
        return np.where(face[:,None],a,np.where(h[:,None],g,np.where(lo[:,None],c3(i*.8),inn)))
    return c3((255,0,255))
def clouds(w=2400,h=320,n=9):
    """a band of drawn clouds for the hem of Lan's coat, all the way round"""
    im=Image.new('L',(w,h)); g=ImageDraw.Draw(im); T=np.linspace(0,1,60)
    def line(x,y,k=6):
        for o in (-w,0,w): g.line([(a+o,h-b) for a,b in zip(x,y)],fill=255,width=k,joint='curve')
    for i in range(n):
        c=(i+.5)*w/n; f=-1 if i%2 else 1; z=(1.,.78,.9)[i%3]
        for dx,dy,r,s in ((-58,92,46,1),(18,128,62,1),(88,84,40,-1)): th=T*2.5*np.pi; rr=r*z*(1-.80*T); line(c+f*(dx*z-s*np.cos(th)*rr),dy*z+np.sin(th)*rr)
        for q,(a,b,y) in enumerate(((-150,140,40),(-105,165,22),(-60,95,58))): line(c+f*(a+(b-a)*T),y+9*np.sin(T*np.pi*2+q)+3*q,5)
        line(c+f*(120+70*T),150*z+26*np.sin(T*np.pi),5)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.2))).astype('f4')/255
def compose(who,d,pal,face=None):
    C=dict(BASE[who]); C.update(PAL[who][pal]); names=[str(n) for n in d['names']]; keys=[str(k) for k in d['keys']]; col=d['col'].astype('f4'); mat=d['mat'].astype('f4'); low=d['low'].astype('f4'); ao=d['ao'].astype('f4'); k=d['k']; X=d['X']; N=d['N'].astype('f4'); st=d['st'].astype('f4'); out=np.zeros_like(col); med=d['med']
    w=mat**7; w/=np.maximum(w.sum(1,keepdims=True),1e-9); Y=col@lum; body=(k==keys.index('body'))|(k==keys.index('hair'))
    r=col/np.maximum(col.max(1,keepdims=True),1); emb=np.zeros(len(col)); 
    if who=='lan': emb=ss(.715,.60,col[:,2]/np.maximum(col[:,0],1))*ss(.5,.8,w[:,names.index('cream')])*ss(100,140,Y)
    else: emb=ss(.75,1.25,col[:,0]/np.maximum(col[:,2],1))*ss(.5,.8,w[:,names.index('blue')])*ss(46,70,Y)
    for q,n in enumerate(names):
        m=np.flatnonzero((w[:,q]>.004)&body)
        if not len(m): continue
        g={'skin':.45,'hair':.75,'cream':.62,'white':.5,'khaki':.66}.get(n,.8); y=Y[m]/(med[q]@lum); y=y*np.exp(-low[m]*.9); y=np.clip(y,.25,1.3 if n in ('blue','khaki','pants') else 1.75); y=flat(y,*SHADE[n]) if n in SHADE else y; y=y**g; tone=(col[m]/np.maximum(Y[m],8)[:,None])/(med[q]/(med[q]@lum)); tone=np.clip(tone,.6,1.6)**(.22 if n in ('cream','white') else .0 if n=='blue' else .4)
        b=np.array(C[n],'f4'); sh=np.minimum(y,1)[:,None]; dark=b*(1-(1-sh)*np.array((.02,.12,.10) if n in ('cream','white','skin','khaki') else (.12,.10,.0)))*sh; c=np.where(y[:,None]<1,dark*(1-(1-sh)*.0),b+(np.array((255,250,240))-b)*np.clip((y[:,None]-1)*.55,0,.5)); c=b*(1-(1-sh))*1.0 if 0 else c; c=c*tone; c*=(.70+.30*ss(.25,.85,ao[m]))[:,None]
        out[m]+=c*w[m,q][:,None]
    gold=np.array(C['gold'],'f4'); sh=np.clip(Y/np.exp(low)/np.maximum(Y.mean(),1),.0,3); out=mix(out,gold*1.06,emb*.92)
    if who=='lan':
        m=np.flatnonzero((k==keys.index('body'))&(X[:,1]<.835)&(X[:,1]>.66)&(w[:,names.index('cream')]>.3)&(np.hypot(X[:,0],X[:,2])<.26)); B=clouds(); u=((np.arctan2(X[m,0],X[m,2])/(2*np.pi)+.5)%1)*(B.shape[1]-1); hem_=.708+.034*ss(.06,.14,np.abs(X[m,0])); v=B.shape[0]-1-(X[m,1]-hem_-.010)/.105*B.shape[0]*.85; ok=(v>=0)&(v<B.shape[0]-1); q=np.where(ok,B[np.clip(v,0,B.shape[0]-1).astype(int),u.astype(int)],0); out[m]=mix(out[m],gold*np.array((.93,.90,.86)),q*.42*w[m,names.index('cream')])
    for i,key in enumerate(keys):
        if key in ('body','hair'): continue
        m=np.flatnonzero(k==i)
        if key=='head': out[m]=face(X[m],N[m]) if face is not None else np.array(C['skin']); continue
        out[m]=own_paint(who,key,st[m],X[m],N[m],C)
    # the fourth channel says what it is made of: 1 = cloth, down to .8 = more and more shine, .6 = skin
    G=dict(gold=.9,bead=1.,boot=.42,glove=.40,lid=.9,wood=.35); sh=sum(w[:,q]*G.get(n,0.) for q,n in enumerate(names))*(k==keys.index('body')); hb=(k==keys.index('hair')); sh=np.where(hb,w[:,names.index('bead')] if 'bead' in names else 0,sh); al=1-.2*sh; al=al*(1-w[:,names.index('skin')]*~hb)+.6*w[:,names.index('skin')]*~hb
    for i,key in enumerate(keys):
        if key not in ('body','hair'): al[k==i]={'bell':.8,'gourd':.90,'lid':.84,'head':.6}.get(key,1.)
    R=int(d['R']); im=np.zeros((R,R,4),'f4'); im[d['on']]=np.c_[np.clip(out,0,255),al*255]; return fill(im,d['on'])
if __name__=='__main__':
    o=[]
    for who in sys.argv[1].split(','):
        d=dict(np.load(who+'_bake0.npz')); im=compose(who,d,int(sys.argv[2]) if len(sys.argv)>2 else 0)[...,:3]; Image.fromarray(np.clip(im,0,255).astype('u1')).save(who+'_t.png'); V,F,u=d['V'],d['F'],d['u']; U=u.reshape(-1,2); UF=np.arange(len(U)).reshape(-1,3)
        for yaw in (0,45,90,180,270): o.append(shot(V,F,U=U,F=UF,im=im,yaw=yaw,mid=(0,.8,0),sz=1.66,W=560,H=900))
    sheet('paint.jpg',o,5)
