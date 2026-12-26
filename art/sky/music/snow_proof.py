"""Eight bars to hear whether the singer (singer.py) can carry a song: own words, own melody.   KOKORO=folder python3 art/sky/music/snow_proof.py"""
import coral_nights as C
import singer; from singer import *
W=[('','uo',3),('t','ing',1),('j','ian',4),('b','ing',1),('z','ai',4),('ch','ang',4),('g','e',1)],[('m','ei',3),('','i',2),('b','u',4),('d','ou',1),('k','ai',1),('ch','u',1),('h','ua',1)],[('b','a',3),('h','an',2),('l','eng',3),('b','ian',4),('ch','eng',2),('g','uang',1),('l','iang',4)],[('z','ai',4),('f','eng',1),('l','i',3),('zh','ang',3),('ch','eng',2),('','uo',3),('d','e',5),('j','ia',1)]
TXT=['我听见冰在唱歌','每一步都开出花','把寒冷变成光亮','在风里长成我的家']
def sc(*q):
    b=0;o=[]
    for l,n in q: o.append((b,l,n)); b+=l
    return o
S=[sc((.5,60),(.5,64),(1,62),(1.5,67),(.5,64),(1,65),(2,64)),sc((.5,60),(.5,62),(1,64),(1,67),(1,69),(.5,67),(2.5,72)),sc((.5,67),(.5,69),(1,67),(1.5,72),(.5,71),(1.5,74),(1.5,72)),sc((.5,69),(1,72),(.5,71),(1,67),(.5,69),(.5,67),(.5,64),(2.75,72))]
OUT=44100; BPM=80; B=60/BPM; N=int(OUT*(1.0+32*B+5)); C.L=N; X0=1.0
rg=np.random.default_rng(5); at=lambda b:int((X0+b*B)*OUT)
def add(bus,x,i,g=1,pan=0.):
    x=np.atleast_2d(x); l,r=np.cos((pan+1)*np.pi/4)*1.414,np.sin((pan+1)*np.pi/4)*1.414; x=np.vstack([x[0]*l,x[-1]*r])*g; i0=max(0,i); k=min(x.shape[1]-(i0-i),N-i0); bus[:,i0:i0+k]+=x[:,i0-i:i0-i+k]
def piano(m,d,v=.6):  # felt piano: strings a little sharp in their overtones, a soft hammer
    n=int((d+1.6)*OUT); t=np.arange(n)/OUT; f=C.hz(m); o=np.zeros((2,n)); dk=3.2*2**(-(m-48)/18)
    for k in range(1,15):
        fk=f*k*np.sqrt(1+.00035*k*k)
        if fk>9000: break
        a=v**(1+.10*k)/k**1.25*np.exp(-t*(1/dk)*(1+.42*k)); o+=np.array([np.sin(2*np.pi*fk*(1+c)*t+rg.random()*6) for c in (-.0003,.0004)])*a
    kn=C.one(rg.standard_normal(n),'band',(150,900))*np.exp(-t/.012)*.10*v; e=np.minimum(1,t/.004)*np.where(t>d,np.exp(-(t-d)/.35),1); return (o+kn)*e*.5
def strings(notes,d):
    n=int((d+.9)*OUT); t=np.arange(n)/OUT; o=np.zeros((2,n))
    for i,m in enumerate(notes):
        for c in (0,1):
            for u in range(4): o[c]+=C.wave(C.hz(m)*2**(rg.normal(0,6)/1200)*(1+.0028*np.sin(2*np.pi*(4.9+.3*u)*t+rg.random()*6)*np.clip(t/.8,0,1)),n,lambda k:.6/k**1.25*np.exp(-k/16),rg.random())
    e=np.clip(t/.55,0,1)**1.4*np.clip((d+.9-t)/.9,0,1); return C.one(o,'low',3600,1)*e/len(notes)/2.2
def bell(m,v=1): n=int(2.6*OUT); t=np.arange(n)/OUT; f=C.hz(m); return sum(a*np.sin(2*np.pi*f*r*t+i)*np.exp(-t/d) for i,(r,a,d) in enumerate(((1,1,.9),(2.76,.35,.45),(5.4,.18,.2),(2.0,.2,.7))))*v*np.minimum(1,t/.002)
def breath(d=.34): n=int(d*OUT); u=np.arange(n)/n; x=C.one(rg.standard_normal(n),'band',(900,5200)); return x*np.sin(np.pi*u**1.4)**1.5
CH=[(36,[60,64,67]),(36,[60,64,67]),(41,[60,65,69]),(36,[60,64,67]),(45,[60,64,69]),(40,[59,64,67]),(41,[60,65,67]),(41,[60,65,69]),(45,[60,64,69]),(45,[60,64,69]),(43,[59,62,67]),(45,[60,64,69]),(41,[60,65,69]),(43,[59,62,67]),(36,[60,64,67]),(36,[60,64,67])]
UND=[None,None,[(67,69,1)],None]
def under(score,i):  # a second voice, a third or a fourth below, on notes of the chord
    o=[]
    for b,l,n in score:
        ch=CH[int((8*i+b)//2)][1]; c=[x+12*k for x in ch for k in (-1,0)]; c=[x for x in c if n-8<=x<=n-3]; o.append((b,l,max(c) if c else n-5))
    return o
def make(tr=0,up=3,name='proof'):
    P=np.zeros((2,N)); ST=P.copy(); BL=P.copy(); V=P.copy(); D=P.copy(); H=P.copy(); LO=P.copy(); lead=np.zeros(N)
    v1=pack(BLEND); v2=pack(['zf_077','zf_073','zf_042','zf_088'])
    up2=lambda a:resample_poly(a,147,80)
    for i in range(4):
        big=(.86,.92,1.0,1.12)[i]; a,q=sung(W[i],S[i],v1,tr=tr,up=up,seed=3+i); add(V,up2(a),at(8*i)-int(.35*OUT),big); add(V,breath(),at(8*i-.62),.05*big)
        if i>=2: b,_=sung(W[i],S[i],v2,tr=tr,up=up,seed=20+i,vib=.28); add(D,up2(b),at(8*i)-int((.35-.016)*OUT),.30,-.55); b,_=sung(W[i],S[i],v2,tr=tr,up=up-1,seed=40+i,vib=.4); add(D,up2(b),at(8*i)-int((.35-.024)*OUT),.30,.55)
        if i>=2: b,_=sung(W[i],under(S[i],i),v2,tr=tr,up=up,seed=60+i); add(H,up2(b),at(8*i)-int((.35-.01)*OUT),.26 if i==2 else .40,.25)
    for j,(lo,ch) in enumerate(CH):
        b=2*j; vol=.42+.03*j; add(P,piano(lo+tr,1.9*B,vol+.1),at(b),.55,-.15)
        for k,m in enumerate((ch[0],ch[1],ch[2],ch[1])): add(P,piano(m+tr,.9*B,vol*(1 if k%2==0 else .8)),at(b+.5*k)+int(rg.normal(0,130)),.40,.12*(k-1.5))
        if j>=4: add(ST,strings([m+tr for m in ([lo+12]+ch)],2*B),at(b),.16+.022*(j-4))
        if j>=8: add(ST,strings([ch[1]+12+tr,ch[2]+12+tr],2*B),at(b),.10+.02*(j-8)); add(LO,C.one(C.bass(lo+tr if lo>38 else lo+12+tr,int(2*B*OUT)),'low',300),at(b),.22)
        if j in (3,7,9,10,11,12,13,14): 
            for k,m in enumerate((ch[2]+24,ch[0]+36,ch[1]+36)[: 2+(j>9)]): add(BL,bell(m+tr,.5),at(b+1+.25*k),.07,(-.5,.5,.1)[k])
        if j>=8 and j%2==0: n=int(1.2*OUT); t=np.arange(n)/OUT; add(LO,np.sin(2*np.pi*np.cumsum(46+34*np.exp(-t/.05))/OUT)*np.exp(-t/.32),at(b),.30+.03*(j-8))
    hall=C.room(3.2,1.0,.028,9)
    wet=lambda x:np.array([np.convolve(np.zeros(1),[0])[0:0] if False else np.fft.irfft(np.fft.rfft(x[c],2*N)*np.fft.rfft(hall[c],2*N),2*N)[:N] for c in (0,1)])
    vb=lambda x:C.one(x,'high',170); V,D,H=vb(V),vb(D),vb(H); sh=lambda x,f,g:x+(10**(g/20)-1)*C.one(x,'high',f,1)
    e=np.sqrt(np.convolve((V**2).mean(0),np.hanning(4410)/2205,'same'))+1e-6; g=np.minimum(1,(np.percentile(e,80)/e))**.45; V=sh(V*g,4200,4.5); D=C.one(sh(D,3000,2),'high',260); H=C.one(H,'high',220)
    nrm=np.sqrt((V[:,at(0):at(31)]**2).mean()); k=.12/nrm; V*=k;D*=k;H*=k; dip=1-.28*np.clip(e/np.percentile(e,80),0,1)
    bed=P*.62*dip+ST*1.0*dip+BL+LO*.9; x=V+D+H+bed+wet(V*.20+D*.35+H*.35+P*.14+ST*.25+BL*.5)*.75
    x*=10**(-1.5/20)/np.abs(x).max()
    for nm,y in ((name,x),(name+'_voice',V/np.abs(V).max()*.8)): sf.write(nm+'.wav',y.T,OUT); os.system(f'ffmpeg -y -v error -i {nm}.wav -b:a 160k {nm}.mp3')
    return x,V
if __name__=='__main__': make()
