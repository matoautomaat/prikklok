"""cmp.py out.jpg [light] : my head beside the drawings, at the same angle and size. light: the light hair"""
import sys, os
from low import *; import xin_head as XH, xin_face
from PIL import Image
R='/tmp/claude-0/s/315604982439/scratchpad/cast/C01_xin/'
def build(light):
    p={k:tuple(np.load('xin_headparts.npz')[f'{k}_{s}'] for s in 'RVF') for k in ('hair','skin','ear')}; q=np.load('xin_rig.npz'); V,F=XH.face(p); N,FN=XH.loft(); e=simplify(p['ear'][1],p['ear'][2],520); h=p['hair'][1:] if not light else simplify(*p['hair'][1:],5200)
    im=np.asarray(Image.open('face_xin.png').convert('RGB')).astype('f4')[:512,:512]; big=np.asarray(Image.open('face_xin.png').convert('RGB').crop((0,0,512,512)).resize((1024,1024),3)).astype('f4')
    ao=lambda v,f,r=.03: np.nan_to_num(Tree(v,f).open(v,f4(np.nan_to_num(normals(v,f))),32,r,.0008),nan=1.)
    ea=ao(*e); sk=np.array(xin_face.SKIN,'f4'); ec=sk+(np.array((176,106,74))-sk)*np.clip(1.35-1.35*ea,0,1)[:,None]
    b=(q['body_V'],q['body_F']); Hc=np.array((46,38,39),'f4')*(.45+.6*ao(*h,.04))[:,None]
    return [(V,F,None),(N,FN,np.tile(sk*.97,(len(N),1))),(*e,'ear'),(*h,Hc),(*b,np.tile(np.array((58,51,50),'f4'),(len(b[0]),1))),(q['neck_V'],q['neck_F'],np.tile(sk*.97,(len(q['neck_V']),1)))],big
def draw(L,face,yaw,pitch,roll,mid,sz,W,H,sun=(-.5,.6,.6),flat=False):
    V=np.concatenate([v for v,_,_ in L]); n=np.cumsum([0]+[len(v) for v,_,_ in L]); G=np.concatenate([f+k for (_,f,_),k in zip(L,n)]); K=np.concatenate([np.full(len(f),i) for i,(_,f,_) in enumerate(L)]); s=2
    S,f,r,u=view(V,G,yaw,pitch,mid,sz,W*s,H*s); a=np.radians(roll); c,q=np.cos(a),np.sin(a); x,y=S[:,0]-W*s/2,S[:,1]-H*s/2; S[:,0]=x*c-y*q+W*s/2; S[:,1]=x*q+y*c+H*s/2
    id,uu,vv,z=raster(S,G,W*s,H*s); k=np.maximum(id,0); N=np.concatenate([normals(v,g) for v,g,_ in L]); nn=at(N,G,k,uu,vv); nn/=np.maximum(np.linalg.norm(nn,axis=2,keepdims=True),1e-9); P=at(V,G,k,uu,vv)
    col=np.zeros((H*s,W*s,3),'f4'); C=np.concatenate([c if isinstance(c,np.ndarray) else np.zeros((len(v),3),'f4') for v,_,c in L]); col=at(C,G,k,uu,vv); m=(K[k]==0); col[m]=sample(face,XH.uv(P[m])); m=(K[k]==2); col[m]=sample(face,XH.ear_uv(XH.back(P[m]),None,1))
    d=nn@np.array(f); sh=np.clip((nn@(np.array(r)*sun[0]+np.array(u)*sun[1]+np.array(f)*sun[2])),0,1); hair=(K[k]==3); 
    if not flat: l=np.where(hair,.75+.5*sh,np.where(K[k]>=4,.8+.35*sh,1.)); col=col*l[...,None]
    edge=np.zeros(id.shape,bool)
    for ax in (0,1):
        for sg in (1,-1): zz=np.roll(z,sg,ax); edge|=(z-zz>.010)|((np.roll(id,sg,ax)<0)&(id>=0))
    col[edge&(id>=0)]=col[edge&(id>=0)]*.25+np.array((30,18,18))*.75; col[id<0]=(255,255,255); return Image.fromarray(np.clip(col,0,255).astype('u1')).resize((W,H),3)
if __name__=='__main__':
    L,face=build(len(sys.argv)>2); H=760
    a=Image.open(R+'portrait.png').convert('RGB'); a=a.resize((a.width*H//a.height,H),3); W=a.width; sc=H/803; px=.117/238                       # metres per dot of the portrait
    A=draw(L,face,21,2,5,(.0,1.392,.03),803*px,W,H); o=Image.new('RGB',(W*2+20,H),'white'); o.paste(a,(0,0)); o.paste(A,(W+20,0))
    t=[]
    for n,y in (('000',0),('045',-45),('090',-90),('180',180),('270',90),('315',45)):
        i=Image.open(R+n+'.png').convert('RGB'); i=i.crop((0,46,241,190)).resize((482,288),3); t.append(np.array(i)); t.append(np.array(draw(L,face,y,0,0,(0,1.375,0),144*.117/45,482,288)))      # 45 dots from chin to eye there
    row=lambda q: np.concatenate(q,1); g=np.concatenate([row([t[i] for i in (0,1,2,3)]),row([t[i] for i in (4,5,6,7)]),row([t[i] for i in (8,9,10,11)])]); g=Image.fromarray(g); 
    o.save(sys.argv[1]); g.save(sys.argv[1].replace('.','_t.'))
