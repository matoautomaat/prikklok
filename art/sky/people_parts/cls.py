"""what every point of a raw mesh is made of"""
from look import *; from col import *
SHOW=dict(hair=(200,90,40),skin=(255,200,170),white=(250,250,250),green=(60,180,140),cream=(235,225,190),gold=(230,180,40),pants=(40,80,110),boot=(110,60,40),bead=(0,255,80),blue=(50,110,190),khaki=(190,150,90),red=(230,40,30),wrap=(60,60,80),rope=(180,130,80),glove=(70,40,50),lid=(110,110,120),wood=(150,90,40),streak=(255,255,255),pouch=(120,80,120),sash=(40,20,60))
P=dict(
 lan=dict(hair=[(165,85,51),(121,55,34),(99,41,28),(144,69,43),(190,110,70)],skin=[(243,192,165),(217,154,130),(182,113,96),(255,215,190)],white=[(225,222,222),(180,170,175)],green=[(78,102,90),(133,165,146),(103,134,117),(60,80,71)],cream=[(234,215,195),(218,196,175),(181,156,139),(161,132,115),(204,177,148)],
   gold=[(200,165,95),(133,91,60),(180,135,60),(120,85,40)],pants=[(24,31,35),(45,57,59),(34,43,47)],boot=[(79,47,36),(61,33,26),(40,21,16)],bead=[(40,170,95),(30,120,70)]),
 bo=dict(hair=[(20,18,20),(27,23,24),(45,39,40)],streak=[(230,230,235),(180,180,190)],skin=[(198,127,96),(164,89,64),(230,165,130)],red=[(154,45,30),(200,60,40),(112,27,22),(82,14,13)],cream=[(199,178,156),(225,205,180),(170,150,130)],blue=[(47,63,82),(31,44,61),(60,95,140),(19,27,41)],khaki=[(155,127,99),(128,99,73),(103,73,52),(180,150,110)],
   gold=[(190,155,80),(150,120,70)],wrap=[(37,37,45),(54,55,63),(27,27,33)],boot=[(67,42,30),(51,34,29),(38,23,20)],rope=[(140,105,75),(110,78,52)],glove=[(45,35,33),(30,22,20)],lid=[(63,55,55),(45,40,42),(88,80,80)],wood=[(120,75,45),(150,100,65),(90,55,35)],sash=[(50,38,40),(40,30,34)]))
def allow(who,V):
    x,y,z=np.abs(V[:,0]),V[:,1],V[:,2]; sx=V[:,0]; A={}
    S0,H0=(np.array((.078,.765,0)),np.array((.262,.492,.02))) if who=='lan' else (np.array((.105,.745,0)),np.array((.30,.45,.02)))
    d=(H0-S0)/np.linalg.norm(H0-S0); Q=np.c_[x,y,z]-S0; t=Q@d; arm=(x>.10)&(np.linalg.norm(Q-t[:,None]*d,axis=1)<.085)&(t>.02)          # t: how far down the arm
    if who=='lan':
        A['boot']=(y<.175)|((y>.56)&(y<.60)&((sx<-.055)|(z<-.02))); A['gold']=(y<.18)|(y>.44); A['pants']=(y>.13)&(y<.62)
        A['skin']=(y>.79)|((x>.12)&(y<.66)); A['hair']=(y>.69); A['white']=(y>.78)&(y<.835); A['green']=(y>.32)&(y<.84); A['cream']=(y>.41)&(y<.80)&~((x>.19)); A['cream']&=(y<.79)&((y>.43)|(z>.075)|(z<-.055)); A['green']&=(y>.425)|(z<-.045); A['gold']&=~((y>.79)&(x<.12)); A['bead']=(np.hypot(sx-.065,y-.757)<.02)&(z>.02)
    else:
        bag=lambda: 0
        A['hair']=(y>.79)&(x<.1); A['streak']=(y>.84)&(z>.0); A['skin']=(y>.70)|((x>.15)&(y<.66)); A['red']=((y>.40)&(y<.84))|((y>.9)&(z<.02)); A['cream']=(y>.42)&(y<.77)
        A['blue']=(y>.35)&(y<.80); A['khaki']=(y>.19)&(y<.55)&(x<.16); A['gold']=(y>.35)&(y<.78); A['wrap']=(y>.10)&(y<.225); A['boot']=(y<.19)|((x>.07)&(x<.13)&(y>.49)&(y<.565)&(sx>0)&(z>-.02)); A['rope']=(y>.33)&(y<.80); A['glove']=(x>.22)&(y<.58)
        A['lid']=(z<-.04)&(y>.57); A['wood']=((y>.44)&(y<.58)&(sx<-.06)&(z>-.03))|((y>.79)&(sx>.07)); A['cream']&=((x<.062)&(z>.03)&(y<.73))|(arm&(t>.125)&(t<.235)); A['blue']&=~(arm&(t>.20)); A['blue']&=~((x<.05)&(z>.06)&(y>.60)&(y<.72)); A['red']&=~arm|(z<-.04); A['skin']&=~(arm&(t<.17))&~((y<.78)&(x>.03)&~arm)&~((x>.05)&(y<.82)&~arm); A['rope']&=~arm&(y<.79); A['gold']&=((sx>.07)&(sx<.10)&(y<.51)&(y>.455)&(z>.09)); A['gold']=np.hypot(sx-.084,(y-.483)*.75)<.0135; A['gold']&=z>.085
        disc=(z<-.045)&(np.hypot(sx-.0,y-.705)<.125)&(z<-.062+.0*y); A['lid']&=(z<-.05); A['blue']&=~(z<-.066)|(y<.6); A['cream']&=~(z<-.05); A['hair']&=(y>.815)|(z<-.0)&(y>.80)&(z>-.05); A['glove']&=t>.20; A['khaki']&=~((y>.45)&(sx<-.06)); A['wood']|=(np.hypot(sx+.118,y-.50)<.04)&(z>-.02); A['blue']&=~((np.hypot(sx+.118,y-.497)<.030)&(z>.02)); A['hair']&=~((z<-.045)&(y<.835)); A['boot']&=~((y>.135)&(y<.2))|((y>.165)&(y<.2))
        A['sash']=(y>.49)&(y<.595)&(x<.11)
    if who=='lan': A['skin']&=~((y>.885)&(sx<-.03))&~((sx<-.056)&(y>.80)&~((y<.89)&(z<.0)&(z>-.03)&(x<.075))); A['cream']&=~((z>.0)&arm&(t>.20)) if 0 else True
    else:
        A['rope']=((y>.49)&(y<.60)&~arm)|((sx>.055)&(y>.62)&(y<.80)&(z>.0))|((sx>.045)&(sx<.095)&(y>.44)&(y<.58)&(z>.085))|((sx<-.115)&(sx>-.16)&(y>.33)&(y<.5)&(z>.0)); A['rope']&=~arm
        A['lid']&=~arm; A['boot']|=(x>.05)&(x<.105)&(y>.64)&(y<.79)&(z>.0); A['blue']&=~((y>.775)&(sx>.06)&(z<.0))
        A['red']=((y>.715)&(y<.84)&(x<.10)&(z>-.075))|((sx>.018)&(sx<.075)&(y>.655)&(y<.74)&(z>.07))|((sx>.08)&(z<-.02)&(z>-.115)&(y<.665)&(y>.41)&~((z>-.05)&arm))|((y>.9)&(z<.02)); A['red']&=~((z<-.055)&(y>.6)&(np.hypot(sx,y-.705)<.13))
        A['khaki']&=(y<.37)|((((x-.06)/.068)**2+((z-.04)/.071)**2)<1)|((x<.055)&(z>-.01)&(z<.103)&(y<.46)); A['lid']=((z<-.05)&(np.hypot(sx,y-.705)<.122))|((sx>.07)&(y>.79)&(y<.83)&(z<.0))
        u=.6*x-.8*y; far=(x>.10)&(y>.56)&(y<.68)&(z>-.075)&(z<.075); A['blue']&=~(far&(u>-.402)); A['cream']=((x<.062)&(z>.03)&(y<.73)&(y>.43))|(far&(u>-.408)&(u<-.355)); A['skin']&=~(far&(u<-.372))
    A['skin']&=(y<.92)
    return A
def classify(who):
    r=np.load(f'{who}_raw.npz'); q=np.load(f'{who}_vc.npz'); V=r['V'];G=r['G'];C=q['C'].astype('f4');N=q['N']; E=edges(G); names=list(P[who]); A=allow(who,V)
    W=np.array([.55,1.7,1.7]); X=lab(C)*W; S=np.zeros((len(V),len(names)),'f4')
    for i,n in enumerate(names): d=np.min([((X-lab(np.array(c,'f4'))*W)**2).sum(1) for c in P[who][n]],0); S[:,i]=np.where(A[n],np.exp(-d/.0022),0)+1e-5*A[n]
    S/=np.maximum(S.sum(1,keepdims=True),1e-9); conf=np.clip(np.abs(N[:,2])*1.3-.2,0.03,1); conf=np.where(N[:,0]>.4,np.maximum(conf,.8),conf); conf=np.where(N[:,0]<-.55,conf*.15,conf)[:,None]
    # spread what is known for sure to where the paint is smeared
    D=S*conf; w=conf.copy(); 
    for k in range(3): D=blur(E,D,12,.6); w=blur(E,w,12,.6); D=D/np.maximum(w,1e-6)*np.maximum(conf,.15)+S*conf*.6; w=np.maximum(conf,.15)+conf*.6
    T=D/np.maximum(D.sum(1,keepdims=True),1e-9); T=blur(E,T,4,.5); L=T.argmax(1)
    # the right side of the pictures is guesswork: arms and legs copy the left side
    y=V[:,1]; m=(N[:,0]<-.35)&(V[:,0]<0)&(((y<.44)&(V[:,0]>-.13)&(V[:,2]>-.05)) if who=='lan' else ((y<.36)&(V[:,0]>-.145)) ) | (N[:,0]<-.1)&(V[:,0]<(-.135 if who=='lan' else -.17))&(y>.44)
    t=Tree(V*np.array([-1,1,1],'f4'),G); i,_,_,d=t.near(V[m],maxd=.03); ok=i>=0; k=np.flatnonzero(m)[ok]; L[k]=L[G[i[ok],0]]
    return V,G,N,C,L,names,E
if __name__=='__main__':
    o=[]
    for who in ('lan','bo'):
        V,G,N,C,L,names,E=classify(who); np.savez(f'{who}_cls.npz',L=L.astype('u1'),names=names); c=np.array([SHOW[n] for n in names],'f4')[L]*(.6+.4*np.clip(N@[.3,.6,.7],0,1))[:,None]
        for yaw in (0,90,180,270): o.append(shot(V,G,col=c,yaw=yaw,mid=(0,.49,0),sz=1.,W=640,H=1000))
    sheet('cls.jpg',o,4)
