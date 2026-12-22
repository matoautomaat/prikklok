"""from the raw shape to the skeleton: weights, and every point carried along by its bones"""
import sys; from kit import *; sys.path.append(HERE+'/..')
import rig; from look import *
ramp=lambda x,a,b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
RAW=dict(lan=dict(hips=(0,.538,.016),spine=(0,.600,.018),chest=(0,.685,.022),neck=(0,.790,.002),head=(0,.828,-.002),shoulder=(.018,.763,.008),upperarm=(.078,.762,.010),forearm=(.150,.655,.012),hand=(.210,.563,.040),fingers=(.235,.525,.049),tip=(.266,.486,.051),
        thigh=(.048,.525,.012),shin=(.055,.295,.002),foot=(.067,.060,-.020),toe=(.068,.015,.035)),
    bo=dict(hips=(0,.515,.036),spine=(0,.585,.034),chest=(0,.665,.024),neck=(0,.772,.004),head=(0,.815,.006),shoulder=(.024,.742,.0),upperarm=(.106,.738,-.006),forearm=(.196,.608,-.014),hand=(.262,.537,.012),fingers=(.279,.500,.030),tip=(.303,.442,.037),
        thigh=(.062,.500,.032),shin=(.068,.285,.030),foot=(.076,.060,.004),toe=(.086,.018,.062)))
RAD=dict(lan=dict(hips=1.46,spine=1.44,chest=1.46,neck=1.62,head=2.05,shoulder=1.5,upperarm=1.5,forearm=1.55,hand=1.62,fingers=1.62,thigh=1.46,shin=1.5,foot=1.5,toe=1.5),
    bo=dict(hips=1.36,spine=1.34,chest=1.34,neck=1.52,head=2.2,shoulder=1.34,upperarm=1.36,forearm=1.42,hand=1.5,fingers=1.5,thigh=1.38,shin=1.42,foot=1.36,toe=1.36))
B={b[0]:b for b in rig.BONES}; NAMES=[b[0] for b in rig.BONES]; IX={n:i for i,n in enumerate(NAMES)}
def frames(who):
    """bone -> (matrix, place): raw to skeleton"""
    R,S=RAW[who],RAD[who]; out={}
    for n in NAMES:
        s=-1 if n.endswith('_r') else 1; k=n[:-2] if n[-2:] in ('_l','_r') else n
        if k=='thumb': out[n]=out['hand'+n[-2:]]; continue
        a=np.array(R[k],'f8'); A=np.array(B[n][2]); T=np.array(B[n][3]); nxt=dict(hips='spine',spine='chest',chest='neck',neck='head',shoulder='upperarm',upperarm='forearm',forearm='hand',hand='fingers',fingers='tip',thigh='shin',shin='foot').get(k); a[0]*=s
        if k=='head': out[n]=(np.eye(3)*S[k],A-a*S[k]); continue
        if k in ('foot','toe'):
            f=np.array(R['foot'],'f8'); f[0]*=s; F=np.array(B['foot'+n[-2:]][2]); D=np.diag([S[k],F[1]/f[1],S[k]]); out[n]=(D,F-D@f); continue
        b=np.array(R[nxt],'f8'); b[0]*=s; d=b-a; l=np.linalg.norm(d); d/=l; e=T-A; L=np.linalg.norm(e); e/=L
        if k in ('hips','spine','chest','neck'): d=np.array([0,1.,0]); l=b[1]-a[1]; e=np.array([0,1.,0]); L=T[1]-A[1]
        c=np.cross(d,e); q=1/(1+d@e); K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]); Rm=np.eye(3)+K+K@K*q               # the shortest turn
        M=Rm@(np.eye(3)*S[k]+np.outer(d,d)*(L/l-S[k])); out[n]=(M,A-M@a)
    return out
LINE=dict(lan=([.40,.56,.695,.80],[.165,.100,.071,.060]),bo=([.40,.56,.64,.70,.82],[.20,.130,.100,.090,.078]))
def weigh(who,V,F,L,names):
    """weights of the 25 bones for the body"""
    R=RAW[who]; n=len(V); W=np.zeros((n,len(NAMES)),'f4'); x,y,z=V.T; sx=np.where(x>=0,1,-1); ax=np.abs(x); E=edges(F); c=lambda *k: np.isin(L,[names.index(q) for q in k if q in names])
    arm=ax>np.interp(y,*LINE[who])
    leg=c('pants','boot','khaki','wrap')|(y<(.40 if who=='lan' else .36))
    q=leg.astype('f4')
    for _ in range(5): q=blur(E,q,12,.6); q=(q>.5).astype('f4') if _<4 else q                 # specks of a wrong colour on the skirt do not count
    leg=(q>.5)&~((y>.415)&(np.abs(z-.02)>.075) if who=='lan' else np.zeros(n,bool))
    # upwards: hips, spine, chest, neck, head
    T=np.zeros((n,5),'f4'); js=[R['spine'][1],R['chest'][1],R['neck'][1],R['head'][1]]; hw=[.022,.03,.018,.014]; up=[ramp(y,j-h,j+h) for j,h in zip(js,hw)]; up[3]=up[3]*0; up[2]=up[2]*np.where(c('red'),.5,1); prev=np.ones(n)
    for i in range(5): T[:,i]=prev*(1-(up[i] if i<4 else 0)); prev=prev*(up[i] if i<4 else 0)
    P=np.c_[ax,y,z]
    def chain(keys,h):
        pts=np.array([R[k] for k in keys]); out=np.zeros((n,len(keys)-1),'f4'); prev=np.ones(n)
        for i in range(1,len(pts)-1):
            d0=pts[i]-pts[i-1]; d1=pts[i+1]-pts[i]; d=d0/np.linalg.norm(d0)+d1/np.linalg.norm(d1); d/=np.linalg.norm(d); t=ramp((P-pts[i])@d,-h[i-1],h[i-1]); out[:,i-1]=prev*(1-t); prev=prev*t
        out[:,-1]=prev; return out
    A=chain(['upperarm','forearm','hand','fingers','tip'],[.030,.013,.010]); G=chain(['thigh','shin','foot','toe'],[.035,.016,.012]) if 0 else None
    pts=[R[k] for k in ('thigh','shin','foot','toe')]; t1=ramp(-y,-pts[1][1]-.035,-pts[1][1]+.035); t2=ramp(-y,-pts[2][1]-.018,-pts[2][1]+.014); t3=ramp(z,pts[3][2]-.014,pts[3][2]+.014)*(y<.05); G=np.c_[1-t1,t1*(1-t2),t1*t2*(1-t3),t1*t2*t3]
    # how much of the arm, the leg: 1 or 0, then it flows over the cloth
    a=arm.astype('f4'); g=(leg&(y<R['thigh'][1]-.03)).astype('f4'); left=(x>0).astype('f4'); fix=(ax>np.interp(y,*LINE[who])+.035)|(ax<.03)
    for _ in range(12): q=blur(E,a,12,.6); a=np.where(fix&(y>.6),arm,q)
    a=np.where(y<.56,arm,a)
    hipz=ramp(-y,-(R['thigh'][1]+.005),-(R['thigh'][1]-.075)); g=np.where(leg,hipz,0.).astype('f4'); lf=np.where(leg,ramp(x,-.012,.012),.5)
    # the shoulder takes the cloth on top
    sh=ramp(ax,.022,R['upperarm'][0]-.004)*(1-a)*ramp(y,R['upperarm'][1]-.055,R['upperarm'][1]-.005)*.62
    body=(1-a)*(1-g)
    for i,k in enumerate(('hips','spine','chest','neck','head')): W[:,IX[k]]+=body*T[:,i]
    for s,m in (('_l',x>=0),('_r',x<0)):
        for i,k in enumerate(('upperarm','forearm','hand','fingers')): W[:,IX[k+s]]+=np.where(m,a*A[:,i],0)
        w=sh*m; W*=(1-w)[:,None]; W[:,IX['shoulder'+s]]+=w
        for i,k in enumerate(('thigh','shin','foot','toe')): W[:,IX[k+s]]+=(1-a)*g*G[:,i]*(lf if s=='_l' else 1-lf)
    W=blur(E,W,6,.5); return W/W.sum(1,keepdims=True)
def thumb(W,P):
    """the part of the hand along the thumb"""
    for s,m in (('_l',1),('_r',-1)):
        a,b=np.array(B['thumb'+s][2]),np.array(B['thumb'+s][3]); k=np.array(B['hand'+s][2]); e=np.array(B['fingers'+s][3]); h=W[:,IX['hand'+s]]+W[:,IX['fingers'+s]]; d=e-k; d/=np.linalg.norm(d); q=P-k; t=q@d; across=q[:,2]
        w=ramp(across,.022,.036)*ramp(t,.018,.045)*h; tot=np.maximum(h,1e-6); W[:,IX['hand'+s]]*=1-w/tot; W[:,IX['fingers'+s]]*=1-w/tot; W[:,IX['thumb'+s]]+=w
    return W
def braid(V,P,body):
    """hangs from the hair over the chest: its own length, as wide as it was, in front of the cloth"""
    m=(V[:,1]<.822)&(V[:,0]>.028); y=V[m,1]; ys=np.linspace(.70,.822,40); cs=[]
    for q in ys: k=np.abs(V[m,1]-q)<.006; p=V[m][k] if k.any() else V[m][[np.abs(y-q).argmin()]]; cs.append([(p[:,0].min()+p[:,0].max())/2,(p[:,2].min()+p[:,2].max())/2])
    cs=np.array(cs); cs=np.c_[[np.convolve(np.pad(c,4,'edge'),np.ones(9)/9,'valid') for c in cs.T]].T; c=np.c_[np.interp(y,ys,cs[:,0]),np.interp(y,ys,cs[:,1])]
    top=np.array([.822]); f=np.clip((.822-y)/.112,0,1); Y=1.236-(.822-y)*1.86; x1=.822; X=np.interp(f,[0,.3,1],[cs[-1,0]*2.05,.118,.100]); T=Tree(*body); yy=np.linspace(1.0,1.236,30); _,h=0,0
    o=np.c_[np.full(30,.105),yy,np.full(30,.5)]; dist,hit=T.rays(o,np.tile([0,0,-1.],(30,1)),1.); zf=np.where(hit>=0,.5-dist,.03); zf=np.maximum.accumulate(zf[::-1])[::-1]*0+np.convolve(np.pad(zf,3,'edge'),np.ones(7)/7,'valid'); zt=cs[-1,1]*2.05-.0; Z=np.interp(Y,yy,zf)+.021; Z=np.where(f<.25,zt+(Z-zt)*ramp(f,0,.25),Z)
    k=1.72; w=ramp(f,0,.12)[:,None]; N=np.c_[X+(V[m,0]-c[:,0])*k,Y,Z+(V[m,2]-c[:,1])*k]; P=P.copy(); P[m]=P[m]*(1-w)+N*w; return P
def carry(who,V,W):
    f=frames(who); out=np.zeros_like(V,'f8')
    for i,n in enumerate(NAMES):
        w=W[:,i]; 
        if w.any(): M,t=f[n]; out+=w[:,None]*(V@M.T+t)
    return out.astype('f4')
if __name__=='__main__':
    o=[]
    for who in ('lan','bo'):
        q=np.load(f'{who}_split.npz'); r=np.load(f'{who}_raw.npz'); L0=np.load(f'{who}_cls.npz'); names=list(L0['names']); T=Tree(r['V'],r['G']); out={}
        for k in [k[:-2] for k in q.files if k.endswith('_V')]:
            V,F=q[k+'_V'],q[k+'_F']; i,u,v,d=T.near(V); L=L0['L'][r['G'][i,np.array([1-u-v,u,v]).argmax(0)]]
            if k=='body': W=weigh(who,V,F,L,names)
            else:
                W=np.zeros((len(V),len(NAMES)),'f4'); y=V[:,1]
                if k in ('head','hair'):
                    h=np.ones(len(V)); W[:,IX['head']]=h; W[:,IX['chest']]=1-h
                elif k in ('tailF','tailB') and who=='bo': h=ramp(y,.55,.62); W[:,IX['chest']]=h; W[:,IX['hips']]=1-h
                elif k=='lid': W[:,IX['chest']]=1
                else: W[:,IX['hips']]=1
            P=carry(who,V,W)
            if k=='body': W=thumb(W,P)
            if k=='hair' and who=='lan': P=braid(V,P,(out['body_V'],out['body_F']))
            out.update({k+'_R':V,k+'_V':P,k+'_F':F,k+'_W':W,k+'_L':L})
        np.savez(f'{who}_rig.npz',names=names,**out)
        Vs=[];Fs=[];b=0
        for k in [k[:-2] for k in out if k.endswith('_V')]: Vs.append(out[k+'_V']);Fs.append(out[k+'_F']+b);b+=len(Vs[-1])
        V=np.concatenate(Vs);F=np.concatenate(Fs); print(who,V.min(0),V.max(0)); o+=[shot(V,F,yaw=y,mid=(0,.8,0),sz=1.7,W=640,H=900,clay=True) for y in (0,45,90,180)]+[shot(V,F,yaw=0,mid=(0,1.25,0),sz=.6,W=640,H=900,clay=True),shot(V,F,yaw=70,mid=(.43,.78,0),sz=.3,W=640,H=900,clay=True)]
    sheet('warp.jpg',o,6)
