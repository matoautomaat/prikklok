"""The bell demon, painted anew. Here: where which stuff is (seen in the clay picture only, never in the old picture)."""
from parts import *; from stuffs import *
NAMES=['skin','bronze','leather','iron','horn','tooth','hair']
WHOLE={63:'bronze',19:'bronze',18:'bronze',87:'bronze',88:'bronze',0:'bronze',45:'bronze',50:'bronze',21:'bronze',67:'bronze',43:'bronze',58:'bronze',20:'leather',80:'leather',28:'leather',47:'leather',44:'leather'}
SEEDS=[('skin','front',x,y) for x,y in ((0,.41),(0,.335),(.07,.33),(.035,.37),(.1,.24),(.13,.2),(.22,.16),(.36,-.08),(.29,-.03),(.27,-.08),(.32,-.13),(.16,-.22),(.12,-.22),(.17,-.25),(.19,-.43),(.22,-.46),(.13,-.45),(.16,-.45),(.05,.41),(.15,.14),(.2,.18),(0,.43),(.07,.345),(.045,.35),(.024,.38),(.25,.12),(.13,.15),(.15,.12))]
SEEDS+=[('skin','back',x,y) for x,y in ((0,.4),(.05,.37),(0,.31),(.06,.25),(.14,.22),(0,.08),(0,.16),(.13,.12),(.25,.15),(.28,.17),(.13,-.23),(.14,-.44),(.1,-.45),(.36,-.1),(.31,-.12))]
SEEDS+=[('skin','left',x,y) for x,y in ((.05,-.06),(.05,-.11),(-.03,-.2),(.0,-.23),(-.05,-.45),(.0,-.45),(0,.36),(.05,.37),(-.1,.17))]
SEEDS+=[('bronze','front',x,y) for x,y in ((0,.05),(0,-.03),(.07,.05),(.08,-.02),(.15,.02),(.15,.04),(.17,-.13))]+[('bronze','back',x,y) for x,y in ((0,.01),(.05,.01),(.12,.01),(.15,.03),(.16,-.16),(.17,-.12))]+[('bronze','left',-.07,-.15),('bronze','left',-.12,-.15),('bronze','left',-.03,.03)]
SEEDS+=[('leather','front',x,y) for x,y in ((.087,.32),(.115,.088),(.14,.075),(.12,-.05),(.105,-.05),(.24,.05),(.25,.08),(.09,-.3),(.1,-.33),(.095,-.36),(.17,-.4),(.13,-.4),(.2,-.4),(.23,.02),(.1,-.27),(.09,.3),(.095,.35))]
SEEDS+=[('horn','front',-.037,.45,1),('horn','front',-.044,.435,1),('horn','front',.043,.437,1),('horn','front',.047,.432,1)]+[('tooth','front',x,y) for x,y in ((.033,.372),(.0345,.365),(.0165,.362))]
SEEDS+=[('leather','back',x,y) for x,y in ((.03,.2),(.06,.15),(.015,.24),(.09,.09),(.15,.07),(0,-.05),(0,-.12),(.05,-.1),(.07,-.15),(.1,-.06),(.14,-.28),(.14,-.34),(.14,-.39),(.17,-.4),(.3,.04),(.29,.0),(.33,.03),(.1,-.3))]+[('leather','left',x,y) for x,y in ((-.15,-.28),(-.15,-.34),(-.15,-.39),(-.05,-.42),(-.1,-.07),(-.09,-.3),(-.1,-.35),(-.05,-.05))]

def stuffs(V,U,F):
    P,W=weld(V); FW=W[F]; of=loose(FW,len(P)); w=dict(WHOLE); a=np.linalg.norm(np.cross(P[FW[:,1]]-P[FW[:,0]],P[FW[:,2]]-P[FW[:,0]]),axis=1)
    for k in range(of.max()+1):
        if k!=2 and k not in w: g=a[of==k]; q=P[FW[of==k]]; w[k]='tooth' if q[...,1].min()>.33 and q[...,1].max()<.4 and q[...,2].min()>.02 else 'leather' if g.max()>8e-4 or len(g)<30 else 'iron'     # chain links are small and many-sided; odd flaps are leather
    return spread_stuff(V,F,SEEDS,NAMES,w),of
def paint(bare,bake,size=1024):
    import time; t0=time.time(); say=lambda w:print(w,round(time.time()-t0,1),'s',flush=True)
    z=np.load(bare); f,of=stuffs(*(z[k] for k in 'VUF')); B=Body(bare,bake,size,f); S={n:B.stuff==i for i,n in enumerate(NAMES)}; P=B.P; X=P*B.h; x,y,zz=X.T; own=of[B.of]; C=np.zeros((len(P),3)); bg=S['bronze']
    at=lambda view,a,b,i=S['skin']:P[i][(lambda q,d:np.argmax(np.where((np.abs(q[:,0]-a)<.006)&(np.abs(q[:,1]-b)<.006),d,-9)))(X[i][:,[AX[view][0],1]],X[i][:,AX[view][2]]*AX[view][3])]
    say('body')
    # ---- skin
    s=S['skin']; C[s]=skin(B,s); face=s&(y>.32)&(y<.44)&(zz>.03)
    mane=s&(zz<.062)&(np.abs(x)<np.interp(zz,[-.24,-.12,-.03,.03,.062],[.004,.030,.046,.036,.0])*(1+.35*np.sin(zz*260+3*np.sin(zz*90))))&(y>.36); st=noise(P*[420,60,60],1,3); C[mane]=mix(C[mane],ramp(.15+.7*st[mane],'#0d0a0e','#241a20','#5a3a3a'),.92)     # a black mane from the brow over the neck
    soot=s&(zz<0)&~mane; C[soot]=mix(C[soot],hexa('#1f0a12'),.72*ss(.27,.34,y[soot]+.05*(st[soot]-.5)-.25*np.abs(x[soot])))
    starts=[at('front',*q) for q in ((.115,.235),(-.12,.245),(.235,.165),(-.23,.17),(.215,.18),(-.205,.165),(.34,-.06),(-.075,.32),(.155,-.215))]+[at('back',*q) for q in ((.05,.33),(-.045,.31),(.11,.24),(-.12,.22),(.27,.15),(-.26,.16))]
    crack,D,W=B.veins(starts,s&~face&(B.near>.12),length=.13,wide=.0026,seed=4,fork=.05)
    # ---- the face

    def spot(cx,cy,w,h,tilt=0,both=True): u=(np.abs(x) if both else x)-cx; v=y-cy-tilt*u; return np.hypot(u/w,v/h)
    fr=face&(B.n[:,2]>.05); sock=spot(.0245,.3885,.0165,.0085,.25); eye=spot(.0240,.3878,.0098,.0031,.34); C[fr]=mix(C[fr],hexa('#1c0810'),.85*ss(1.15,.55,sock[fr])); C[fr]=mix(C[fr],hexa('#c9573f'),.40*ss(1.0,.2,spot(.0275,.4015,.017,.0045,.35)[fr])); C[fr]=C[fr]+hexa('#ff5a1e')*(.35*np.exp(-eye[fr]**2/3.2))[:,None]; k=fr&(eye<1); C[k]=ramp(1-eye[k]**1.5,'#b3260f','#ff6a1c','#ffc05a','#fff0c0'); C[fr]=mix(C[fr],hexa('#120508'),ss(1,.7,spot(.0243,.388,.0016,.0036)[fr])*.9)
    C[fr]=mix(C[fr],hexa('#d06a50'),.38*ss(1.,.1,spot(0,.378,.0075,.010,0,False)[fr])); C[fr]=mix(C[fr],hexa('#16060c'),.8*ss(1.1,.6,spot(.0065,.3715,.0038,.0028)[fr])); C[fr]=mix(C[fr],hexa('#b5483a'),.35*ss(1.,.1,spot(.040,.377,.010,.013)[fr]))
    m=fr&(np.abs(x)<.041); lip=y-(.3605-.9*x**2*3); C[m]=mix(C[m],hexa('#14060b'),.88*ss(.0034,.0012,np.abs(lip[m]))); C[m]=mix(C[m],hexa('#b34a42'),.45*ss(.0035,.001,np.abs(lip[m]+.0068))*ss(.04,.03,np.abs(x[m]))); beard=face&(y<.341)&(np.abs(x)<.022)&(zz>.05); C[beard]=mix(C[beard],ramp(.6*st[beard],'#0d0a0e','#241a20','#5a3a3a'),.85*ss(.341,.334,y[beard]+.004*st[beard]))
    for q in ((.030,.415,.4),(.018,.422,.3)): m2=fr; C[m2]=mix(C[m2],hexa('#3a0d18'),.5*ss(1,.5,spot(q[0],q[1],.016,.0013,q[2])[m2]))      # folds of the brow
    C=np.where(s[:,None],lava(B,C,crack*s,D,W),C)
    say('skin'); 
    # ---- bronze: every plate its own border and its own scrolls
    plates={}; body=own==2; nx,ny,nz=B.n0.T
    for k in np.unique(own[bg&~body]): plates[int(k)]=bg&(own==k)
    belt=body&bg&(y>-.085)&(y<.13); plates['front']=belt&(zz>.0); plates['back']=belt&(zz<=.0); plates['hips']=body&bg&~belt
    for k,m in plates.items():
        r=B.seam(np.isin(np.arange(len(f)),np.unique(B.of[m])))[0]; big=m.sum()*B.dot()**2>.0025; high=light=None; mean=None
        if big: q=P[m]-P[m].mean(0); mean=np.linalg.eigh(q.T@q)[1][:,0]; mean=mean*np.sign(mean@(P[m].mean(0)*[1,0,1]+[0,0,.06]))        # the way the plate looks: across its flat side, away from the body
        if big and k not in (45,):
            for face_ in ([mean] if k not in ('hips','back','front') else [np.array([0,0,1.]),np.array([1.,0,0]),np.array([-1.,0,0]),np.array([0,0,-1.])]):
                on=m&(B.n@face_>(.25 if k not in('hips','back','front') else .60))
                if on.sum()*B.dot()**2<.0015: continue
                u,v=B.frame(on,face_); cen=k in('front','back',43,21,67) and abs(face_[0])<.5; h=B.curls(u,v,r[on]-.010,size=.046 if on.sum()*B.dot()**2>.008 else .030,lane=.0066 if on.sum()*B.dot()**2>.008 else .0050,seed=len(str(k))*7+(k if isinstance(k,int) else 3)%5,mirror=cen); hh,ll=B.relief(h,u,v); high=np.zeros(len(P)) if high is None else high; light=np.zeros(len(P)) if light is None else light; high[on],light[on]=hh,ll
        if k==45: # the bell: rings, and scrolls round its middle
            cx,cz=np.median(x[m])/B.h,(zz[m].max()+zz[m].min())/2/B.h; q=np.clip((y[m]-.08)/.18,0,1); a=np.arctan2(P[m,0]-cx,P[m,2]-cz)*.075; v=P[m,1]-np.median(P[m,1]); ring=np.minimum.reduce([np.abs(v-c) for c in (-.052,-.045,.050,.057)]); h=B.curls(a,v,np.minimum(.040-np.abs(v),.2),size=.032,lane=.0050,seed=9,mirror=True); hh,ll=B.relief(h,a,v); high=np.zeros(len(P)); light=np.zeros(len(P)); high[m]=np.where(ring<.0022,.06+ring*300,hh); light[m]=ll+ss(.0022,.0005,ring-.002)*.4
        C[m]=bronze(B,m,r,high,light,seed=(k if isinstance(k,int) else 1)%7,trim=.0085 if big else .004)
        if big:
            a,l,g=B.studs(m,r,.0045,.052,.0030,seed=2); C[m]=mix(C[m],hexa('#1b1a16'),g[m]*.55); C[m]=mix(C[m],ramp(.62+.38*l[m],'#33271f','#7a5f40','#c9a56c','#f0d9a4'),a[m])
    q=B.rim*B.h; q=q[(np.hypot(q[:,0]+.008,q[:,1]-.004)<.030)&(q[:,2]>.09)]; mid=(q.min(0)+q.max(0))/2 if len(q)>4 else np.array([-.008,.005,0]); bx,by=x-mid[0],y-mid[1]; boss=np.hypot(bx,by)/max(.0185,float(np.ptp(q[:,0]))*.62 if len(q)>4 else 0); m=plates['front']&(boss<1.2)&(zz>.08); C[m]=mix(ramp(.50+.40*np.clip((by[m]-.4*bx[m])/.018,-1,1)*(1-2*(boss[m]<.62)*(boss[m]>.45))+.25*(st[m]-.5),'#33271f','#6f573a','#b08d58','#e2c68c'),hexa('#1b1a16'),np.maximum(ss(.10,.05,np.abs(boss[m]-1.07)),.7*ss(.05,.02,np.abs(boss[m]-.66))))   # the round shield on the belt
    say('bronze')
    # ---- leather: straps, windings round arm and shin, the cloth behind
    l=S['leather']; r,rt,rd=B.seam(f==NAMES.index('leather')); wind=np.where((y<-.24)|((np.abs(x)>.2)&(y<.12)),1,0); band=np.where(wind>0,(y+.25*zz*np.sign(np.sin(y*40))+.10*np.abs(x)+.004*np.sin(x*90+zz*70))/.0165,.5); C[l]=leather(B,l,seed=3,band=band)
    flat=l&(wind==0); d=B.dash(flat,r,.0052,.0088,.0026,.0007,rt,rd,seed=1); C[flat]=mix(C[flat],hexa('#94785a'),d[flat]*.75); g=ss(.0012,.0004,np.abs(r-.0078)); C[flat]=mix(C[flat],hexa('#120c0b'),g[flat]*.5)
    on=l&(B.n0[:,2]<-.5)&(np.abs(x)<.062)&(y<-.05)&(y>-.19)&(zz<-.1)
    if on.any(): u,v=B.frame(on,[0,0,-1]); h=B.curls(u,v,np.minimum(.060-np.abs(x[on]),np.minimum(-.055-y[on],y[on]+.19))/B.h,size=.036,lane=.0052,seed=5); hh,ll=B.relief(h,u,v); C[on]=mix(C[on],ramp(.45+.4*hh+.2*ll,'#1a1210','#4a3322','#8a6a40','#c09a60'),ss(.1,.5,hh)*.8)     # pressed and gilded leather
    # ---- the rest
    i=S['iron']; C[i]=iron(B,i); h=S['horn']; root=np.where(x<0,np.clip((y-.415)/.06,0,1),np.clip((y-.425)/.03,0,.35)); C[h]=horn(B,h,root); stub=h&(x>.0)&(B.n[:,0]*.6+B.n[:,1]*.5>.72); C[stub]=mix(C[stub],ramp(.5+.4*st[stub],'#4a3a30','#8a7560','#c4b092'),.8)
    t=S['tooth']; C[t]=tooth(B,t,np.clip((y-.355)/.025,0,1)*np.where(np.abs(x)>.024,1,1.3)); return B,np.clip(C,0,1)
if __name__=='__main__':
    import sys,time; t=time.time(); size=int(sys.argv[1]); out=sys.argv[2]; B,C=paint('out/bare.npz','out/d3_bake.npz',size); im=B.save(C,f'{out}.png'); z=np.load('out/bare.npz'); write(f'{out}.glb',z['V'],z['N'],z['U'],z['F'],im,92); print('painted',size,round(time.time()-t,1),'s')
