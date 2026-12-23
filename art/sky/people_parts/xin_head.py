"""Xin's head, from his own sheet: the raw face keeps its jaw, chin, nose and ears (only the sockets are filled, because his eyes are
drawn), both halves alike, a fifth bigger than life. The hair is fuller and higher than the raw shape had it, as on the sheet.
    python xin_head.py            pictures of the head alone (work folder)"""
from low import *; import xin_face
from scipy import ndimage as nd
S,AT,FROM=1.80,np.array([0,1.240,-.004]),np.array([0,.838,-.050])                         # raw -> metres
EYE_Y=float(AT[1]+(.9192-FROM[1])*S); C=np.array([0,EYE_Y,.020]); CELL=xin_face.CELL
place=lambda V: ((np.asarray(V,'f8')-FROM)*S+AT).astype('f4')
back=lambda V: (np.asarray(V,'f8')-AT)/S+FROM
up=lambda x,a,b: ramp(x,a,b)
def fluff(V):
    """raw places in, raw places out: a round head of hair as on the sheet, fuller at the sides, behind and on top; the tips on his forehead, before his ears and in his neck stay where they are"""
    V=np.asarray(V,'f8').copy(); x,y,z=V.T.copy(); V[:,0]=x*(1+.045*up(y,.918,.940)+.105*up(y,.940,.978)); 
    V[:,2]=np.where(z<-.041,-.041+(z+.041)*(1+.13*up(y,.900,.935)+.17*up(y,.945,.977)),-.041+(z+.041)*(1+.05*up(y,.935,.965)))
    t=np.clip((y-.948)/(.9905-.948),0,1.3); V[:,1]=y+t*t*(3-2*np.minimum(t,1))*(.014+.010*np.exp(-((z+.050)/.055)**2)); return V.astype('f4')
def flow(V,N):
    """which way his hair runs at a place: away from the parting, over the top, down; the tips in front turn back to his face"""
    x,y,z=V.T; g=np.tanh(x/.006); f=np.stack([g*(1.05-1.5*up(-y,-1.475,-1.425)*up(z,.02,.07)),-np.full(len(V),1.)*(.35+.65*up(np.abs(x),.004,.035)),.30*up(z,-.02,.05)*up(y,1.47,1.53)-.35*up(-z,.02,.07)*up(y,1.48,1.54)],1); f-=(f*N).sum(1)[:,None]*N; return f/np.maximum(np.linalg.norm(f,axis=1,keepdims=True),1e-6)
def along(V,F,X,it,fl,p=6):
    """blur X over the shape, but only the way the hair runs"""
    from scipy import sparse
    E=edges(F); d=V[E[:,1]]-V[E[:,0]]; d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9); m=fl[E[:,0]]+fl[E[:,1]]*np.sign((fl[E[:,0]]*fl[E[:,1]]).sum(1))[:,None]; m/=np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-6); w=np.abs((d*m).sum(1))**p+1e-4; n=len(V)
    A=sparse.coo_matrix((np.r_[w,w],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A=sparse.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1e-9))@A; X=np.asarray(X,'f8')
    for _ in range(it): X=X*.4+(A@X)*.6
    return X
def comb(V,F):
    """the small dents across the locks go, the locks themselves stay; the tips keep their place"""
    N=normals(blur(edges(F),V,30,.5),F); W=along(V,F,V,60,flow(V,N)); W=along(W.astype('f4'),F,W,40,flow(W,N)); k=up(V[:,1],1.425,1.455)*.9; k=blur(edges(F),k.astype('f4'),20,.5); return (V+(W-V)*k[:,None]).astype('f4')
def smooth_back(V,F,it=260):
    """the raw shape has steps on the back of the head where its maker saw nothing: they flow away, the locks at the sides stay"""
    E=edges(F); x,y,z=V.T; k=up(-z,.062,.080)*up(y,.876,.888)*up(-np.abs(x),-.046,-.034); k=blur(E,k.astype('f4'),30,.5); W=blur(E,V,it,.6); return (V+(W-V)*k[:,None]).astype('f4')
def parts():
    """hair, skin and ears of the head, cut from the raw shape as fine as it is"""
    r=np.load('xin_raw.npz'); q=np.load('xin_cls.npz'); V,G=r['V'],r['G']; names=[str(n) for n in q['names']]; ih=names.index('hair'); c=V[G].mean(1); G=G[(c[:,1]>.846)]; E=edges(G); h=blur(E,(q['L']==ih).astype('f4'),6,.6); h=np.where(V[:,1]<.886,blur(E,h,60,.6),h); x,y,z=np.abs(V[:,0]),V[:,1],V[:,2]
    ear=(x>.0405)&(z<-.026)&(z>-.0585)&(y>.889)&(y<.9268)&(q['C'].max(1)>62); h=np.where(ear,0,h)
    lab_=np.where(h>.5,1,0); a=lab_[G].sum(1)>=2; out={}
    def cut(m,k):
        f=G[m]; g=comps(f,len(V)); n=np.bincount(g[f[:,0]],minlength=len(V)); f=f[n[g[f[:,0]]]>k]; j,i=np.unique(f,return_inverse=True); return j,i.reshape(-1,3).astype('i4')
    j,f=cut(a,400); H=V[j]; H0=H; H=smooth_back(H,f); c=H[f].mean(1); m=~((c[:,1]>.991)); f=f[m]; f=f[np.isin(f[:,0],np.unique(f))]; g=comps(f,len(H)); n=np.bincount(g[f[:,0]],minlength=len(H)); f=f[n[g[f[:,0]]]>400]; i,f=np.unique(f,return_inverse=True); f=f.reshape(-1,3).astype('i4'); out['hair']=(H0[i],comb(place(fluff(H[i])).astype('f4'),f),f)      # the loose hair above his crown goes
    j,f=cut(~a&(V[G].mean(1)[:,1]>.849),200); out['skin']=(V[j],place(V[j]),f)
    c=V[G].mean(1); m=~a&(np.abs(c[:,0])>.0375)&(c[:,2]<-.026)&(c[:,2]>-.060)&(c[:,1]>.888)&(c[:,1]<.930); j,f=cut(m,200); out['ear']=(V[j],place(V[j]),f)
    import xin_hair; h=out['raw_hair']=out['hair'][1:]; V_,F_,S_,nc=out['locks']=xin_hair.make(h,out['skin'][1:]); out['cap']=(V_,F_[:nc]); out['hair']=(back(V_),V_,F_)                                        # the raw hair only says how large the head of hair is
    out={k:out[k] for k in ('hair','skin','ear','locks','cap','raw_hair')}; print({k:len(v[1]) for k,v in out.items()}); np.savez('xin_headparts.npz',**{f'{k}_{s}':a for k,v in out.items() if k in ('hair','skin','ear') for s,a in zip('RVF',v)}); return out
def strands(hv,hf):
    """the loose hairs of his drawing: arcs from the parting, short ends at the sides and over the forehead; thin three-sided threads that stay near the hair"""
    from own import line_at
    Q=[]; T_=Tree(hv,hf); add=lambda w,off,*p: Q.append((np.array(p,'f8'),w,off))
    for g in (-1,1):                                                                                 # places in metres, how far they stand off at each place (None: as given)
        add(.0030,(-.004,.004,.0075,.007,.004),(g*.004,1.55,.045),(g*.030,1.57,.045),(g*.060,1.56,.040),(g*.088,1.53,.034),(g*.104,1.49,.030))
        add(.0060,(-.004,.002,.008,.017),(g*.086,1.520,.030),(g*.100,1.490,.034),(g*.108,1.462,.032),(g*.110,1.448,.024))
        add(.0060,(-.004,.002,.008,.016),(g*.094,1.480,-.010),(g*.104,1.452,-.010),(g*.108,1.430,-.012),(g*.108,1.420,-.020))
        add(.0056,(-.004,.002,.007,.015),(g*.080,1.500,-.060),(g*.094,1.470,-.062),(g*.098,1.446,-.064),(g*.096,1.436,-.070))
        add(.0042,None,(g*.026,1.500,.104),(g*.031,1.468,.119),(g*.029,1.444,.121),(g*.022,1.424,.117))
        add(.0046,None,(g*.052,1.490,.094),(g*.060,1.452,.107),(g*.061,1.430,.106),(g*.056,1.412,.101))
    V=[];F=[];b=0
    for P,w,off in Q:
        n=9; t=np.linspace(0,1,n); L=line_at(P,t)
        if off is not None: m=np.array([0,1.44,-.01]); d=L-m; d/=np.linalg.norm(d,axis=1,keepdims=True); r_,h_=T_.rays(f4(m+d*.4),f4(-d),.4); q=np.where(h_>=0,.4-r_,np.linalg.norm(L-m,axis=1)); q=np.convolve(np.r_[q[0],q,q[-1]],[.25,.5,.25],'valid'); L=m+d*(q+np.interp(t,np.linspace(0,1,len(off)),off))[:,None]
        T=np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); o=L-np.array([0,1.42,0]); o/=np.linalg.norm(o,axis=1,keepdims=True); a=np.cross(T,o); a/=np.linalg.norm(a,axis=1,keepdims=True); c=np.cross(a,T); r=w*np.sin(np.pi*(.12+.88*t)**.8)**.7*.5; r[-1]=.0002
        for q in range(3): V.append(L+(a*np.cos(q*2.0944+1.57)+c*np.sin(q*2.0944+1.57)*.7)*r[:,None])
        for i in range(n-1):
            for q in range(3): p0,p1=b+q*n+i,b+(q+1)%3*n+i; F+=[(p0,p1,p1+1),(p0,p1+1,p0+1)]
        b+=3*n
    return f4(np.concatenate(V)),i4(np.array(F))
def dense(skin_V,skin_F,no=None):
    """the skin of the head as distances from its middle: 1 degree apart, both halves alike, sockets and what the hair hides filled as a soap film would"""
    T=Tree(skin_V,skin_F); nt,np_=360,181; th=np.linspace(-np.pi,np.pi,nt+1)[:-1]; ph=np.linspace(-np.pi/2,np.pi/2,np_); TH,PH=np.meshgrid(th,ph); D=np.stack([np.sin(TH)*np.cos(PH),np.sin(PH),np.cos(TH)*np.cos(PH)],-1).reshape(-1,3)
    d,h=T.rays(C+D*.4,-D,.4); R=.4-d; P=C+D*R[:,None]; fn=T.fn[np.maximum(h,0)]; ok=(h>=0)&(R>.05)&(R<.20)&((fn*D).sum(1)>.05); Q=back(P); ax=np.abs(Q[:,0]); y,z=Q[:,1],Q[:,2]
    ok&=~((ax>.0405)&(z<-.020)); ok&=z>-.033; ok&=~((z<.001)&(y<.8555+(.003-z)*.68)); ok&=y<.948                             # ears, neck, what lies under the hair
    for ex,ey,ew,eh in ((.0220,.9205,.0165,.0092),(.0200,.9295,.0165,.0052)): ok&=(((ax-ex)/ew)**2+((y-ey)/eh)**2)>1                           # sockets and the painted-in brows
    if no is not None: ok&=~no(Q)
    s=(.0745,np.where(D[:,1]>0,.142,.098),.118); e=1/np.sqrt((D[:,0]/s[0])**2+(D[:,1]/s[1])**2+(D[:,2]/s[2])**2); sh=(np_,nt); R,ok,e=R.reshape(sh),nd.binary_erosion(ok.reshape(sh),iterations=2),e.reshape(sh); m=lambda a: np.roll(a[:,::-1],1,1); n=ok.astype(float)+m(ok); val=np.where(n>0,(np.where(ok,R,0)+np.where(m(ok),m(R),0))/np.maximum(n,1),np.nan); have=n>0
    bk=(np.abs(TH)>1.9)|(PH>.66)|((PH<-1.18)); x=np.where(have,val,e)
    for _ in range(1500): f=.25*(np.roll(x,1,1)+np.roll(x,-1,1)+np.r_[x[1:2],x[:-1]]+np.r_[x[1:],x[-2:-1]]); x=np.where(have,val,np.where(bk,e,f))
    r=smooth2(x,1.6); nose=np.exp(-((TH)/.20)**2-((PH+.30)/.22)**2); lip=np.exp(-(TH/.42)**4-((PH+.63)/.17)**4); r=r*(1-lip)+smooth2(x,3.2)*lip; r=r*(1-nose)+smooth2(x,.6)*nose; soft=smooth2(x,3.0); fl=np.clip(1-(np.abs(TH)/1.15)**4,0,1)*np.clip((.42-PH)/.12,0,1); r=r*fl+soft*(1-fl)
    V=C+D*r.reshape(-1,1); F=quads(np_,nt,True); keep=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)>1e-12; F=F[keep]; TT=Tree(V.astype('f4'),F.astype('i4')); c=V[F].mean(1); fl=(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])*(c-C)).sum(1).mean()<0; return V.astype('f4'),(F[:,::-1] if fl else F).astype('i4')
EAR=(-.0605,.8865,.0340,.0425); PATCH=(.056,.008,.096,.122)                                # the ear from the side (raw places z, y, width, height) and where its drawing lies on the sheet, in parts of a cell
def ear_uv(R,N,sg):
    """the outside of an ear takes the drawing, its back is plain skin"""
    a,b,w,h=EAR; u=np.clip((R[:,2]-a)/w,0,1); v=np.clip(1-(R[:,1]-b)/h,0,1); x,y,pw,ph=PATCH; return np.c_[x+u*pw,y+v*ph]
def ear_picture(w,h):
    """what the ear looks like from the side, drawn: flat skin, a soft shade inside the rim, a deeper one in the hollow, two thin lines"""
    from PIL import ImageDraw, ImageFilter; from own import line_at
    k=4; im=Image.new('RGB',(w*k,h*k),xin_face.SKIN); L=lambda q: [tuple(x[:2]) for x in line_at(np.array([(u*w*k,v*h*k,0) for u,v in q]),np.linspace(0,1,80))]
    def area(q,c,much,blur): m=Image.new('L',im.size); ImageDraw.Draw(m).polygon(L(q+q[:1]),fill=int(255*much)); im.paste(Image.new('RGB',im.size,c),(0,0),m.filter(ImageFilter.GaussianBlur(blur*k)))
    def line(q,wd,c,much):
        m=Image.new('L',im.size); d=ImageDraw.Draw(m); P=L(q); n=len(P)
        for i,(x,y) in enumerate(P): r=wd*w*k*np.interp(i/n,[0,.3,.75,1],[.25,1,.9,.1])/2; d.ellipse((x-r,y-r,x+r,y+r),fill=int(255*much))
        im.paste(Image.new('RGB',im.size,c),(0,0),m.filter(ImageFilter.GaussianBlur(.6*k)))
    area([(.76,.42),(.70,.29),(.58,.22),(.44,.19),(.33,.25),(.28,.40),(.31,.54),(.42,.66),(.60,.72),(.74,.62)],(232,168,128),.75,2.); area([(.52,.42),(.48,.54),(.56,.66),(.68,.66),(.76,.54),(.72,.42),(.62,.38)],(206,134,98),.75,2.)
    line([(.78,.44),(.71,.28),(.58,.20),(.44,.17),(.31,.23),(.25,.39),(.28,.54),(.38,.67)],.022,(142,80,58),.85); line([(.42,.35),(.50,.39),(.49,.50),(.50,.60),(.60,.69),(.72,.66)],.018,(150,86,62),.75); return np.asarray(im.resize((w,h),Image.LANCZOS))
def loft(lo=False):
    """the neck, from inside the collar to inside the head: the sections of the raw one"""
    r=[(.790,.0350,.0330,-.047),(.830,.0300,.0305,-.050),(.852,.0288,.0300,-.0495),(.880,.0275,.0275,-.0490),(.905,.0265,.0255,-.0480)]; a=np.linspace(0,2*np.pi,8 if lo else 18,endpoint=False); k=1.70
    V=np.array([[w*k*np.sin(t),AT[1]+(y-FROM[1])*(1.4 if y<.838 else S),AT[2]+(z-FROM[2])*k+d*k*np.cos(t)] for y,w,d,z in r for t in a]); return V.astype('f4'),quads(len(r),len(a),True).astype('i4')
def face(p,n=1700):
    """... and light. Under the hair it stays a finger below it"""
    V,F=dense(p['skin'][1],p['skin'][2]); D=V-C; R=np.linalg.norm(D,axis=1); D/=R[:,None]; far,hit=Tree(*p['cap']).rays(np.tile(C,(len(V),1))+D*.045,D,.3); lim=np.where(hit>=0,far+.045-.014,9.); bk=(D[:,2]<.15)|(V[:,1]>1.475); r=np.where(bk,np.minimum(R,np.maximum(lim,R*.5)),R); E=edges(F); q=r.astype('f4')
    for _ in range(12): q=np.where(bk,np.minimum(blur(E,q,4,.6),r),R).astype('f4')
    V=(C+D*q[:,None]).astype('f4'); h=np.hypot(V[:,0],V[:,2]+.003); lim=.051+.10*up(V[:,1],1.334,1.372)+.05*up(V[:,2],-.045,.0); k=np.where(V[:,2]<0,np.minimum(1,lim/np.maximum(h,1e-6)),1.); V[:,0]*=k; V[:,2]=(V[:,2]+.003)*k-.003; d=V-C; d/=np.linalg.norm(d,axis=1,keepdims=True); fr=(up(d[:,2],-.05,.45)*up(-V[:,1],-1.475,-1.44)); nose=np.exp(-((V[:,0])/.022)**2-((V[:,1]-1.345)/.030)**2)*(V[:,2]>.09); jaw=up(-V[:,1],-1.325,-1.300)*up(V[:,2],-.01,.03); w=.05+fr*(.55+1.6*nose+.9*jaw)
    return simplify(V,F,n,w.astype('f4'))
def uv(V):
    x,y,w,h=CELL; u=(V[:,0]-x)/w; v=1-(V[:,1]-y)/h; b=ramp(-V[:,2],-.066,-.028); s=np.where(V[:,0]<0,.012,.988); return np.clip(np.c_[u*(1-b)+s*b,v],.004,.996)
if __name__=='__main__':
    import time; t=time.time(); q=np.load('xin_rig.npz'); p=parts(); V,F=face(p); e=simplify(p['ear'][1],p['ear'][2],520); N,FN=loft(); print(len(F),V.min(0),V.max(0),EYE_Y,time.time()-t); hv,hf=p['hair'][1:]; h3=simplify(hv,hf,5200); b,bf=q['body_V'],q['body_F']; o=[]
    for full in (0,1,2):
        L=[(V,F),(N,FN),e]+([(hv,hf) if full==1 else h3,(b,bf)] if full else []); X=np.concatenate([v for v,_ in L]); n=np.cumsum([0]+[len(v) for v,_ in L]); G=np.concatenate([f+k for (_,f),k in zip(L,n)])
        o+=[shot(X,G,yaw=y,pitch=p,mid=(0,1.39,0),sz=.44,W=620,clay=True,back=True) for y,p in ((0,0),(-28,0),(-90,0),(180,0))]
    sheet('xin_head.jpg',o,4)
