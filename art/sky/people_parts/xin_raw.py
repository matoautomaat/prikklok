"""Xin has a road of his own, shorter than that of people.py (his raw shape came with a colour for every cloth). In a work folder with
kit.so and qem.so (people.py makes them), PYTHONPATH=people_parts:   xin_face, xin_raw <raw.glb>, xin_body, xin_paint bake, xin_skin, xin_paint out
Step 1: the raw shape made after his turnaround -> clean arrays, what every point is made of, and three parts (head,
hair, body) in the pose of the skeleton.   python xin_raw.py <raw.glb> [turns]   (in the work folder, with kit.so and qem.so)"""
import sys, io, json, struct
from warp import *; import warp
from cut import comps
from col import lab
from qem import simplify
CLASS=dict(hair=(30,30,32),skin=(238,186,146),shirt=(158,200,224),vest=(122,30,44),pants=(182,124,48),shoe=(66,36,30),belt=(60,40,32),band=(150,148,150))
SHOW=dict(hair=(60,60,200),skin=(255,200,170),shirt=(120,200,255),vest=(180,20,40),pants=(220,170,60),shoe=(90,40,20),belt=(0,160,60),band=(255,0,255))
# joints in the raw shape (height 1, feet at 0, facing +z), and how much thicker everything becomes
RAW['xin']=dict(hips=(0,.520,-.034),spine=(0,.580,-.034),chest=(0,.655,-.036),neck=(0,.800,-.052),head=(0,.838,-.050),shoulder=(.022,.795,-.048),upperarm=(.100,.785,-.060),forearm=(.195,.668,-.066),hand=(.283,.572,-.040),fingers=(.308,.532,-.034),tip=(.340,.482,-.028),
    thigh=(.052,.505,-.036),shin=(.064,.300,-.042),foot=(.074,.058,-.066),toe=(.082,.018,-.012))
RAD['xin']=dict(hips=1.46,spine=1.46,chest=1.48,neck=1.55,head=2.15,shoulder=1.48,upperarm=1.50,forearm=1.58,hand=1.74,fingers=1.74,thigh=1.48,shin=1.50,foot=1.52,toe=1.52)
LINE['xin']=([.40,.56,.66,.735,.82],[.17,.115,.100,.092,.080])
def load(p,turn=0):
    d=open(p,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]; Vs,Us,Fs,o=[],[],[],0
    def g(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]); c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; return np.frombuffer(b,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
    for m in j['meshes']:
        for q in m['primitives']: Vs.append(g(q['attributes']['POSITION'])); Us.append(g(q['attributes']['TEXCOORD_0'])); Fs.append(g(q['indices']).reshape(-1,3).astype('i4')+o); o+=len(Vs[-1])
    V,U,F=map(np.concatenate,(Vs,Us,Fs)); v=j['bufferViews'][j['images'][0]['bufferView']]; im=np.array(Image.open(io.BytesIO(b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'))
    V=V.astype('f8'); a=np.radians(90*turn); V=np.c_[V[:,0]*np.cos(a)+V[:,2]*np.sin(a),V[:,1],-V[:,0]*np.sin(a)+V[:,2]*np.cos(a)]; V[:,1]-=V[:,1].min(); V/=V[:,1].max(); V[:,0]-=(V[:,0].min()+V[:,0].max())/2; f=V[:,1]<.75; V[:,2]-=np.median(V[(V[:,1]>.5)&(V[:,1]<.7)&(np.abs(V[:,0])<.08),2])
    _,ix,inv=np.unique(np.round(V*1e6).astype('i8'),axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P=V[ix].astype('f4'); G=inv[F].astype('i4'); ok=(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2]); return dict(V=P,G=G[ok],F=F[ok],U=U.astype('f4'),im=im)
def classify(r):
    V,G=r['V'],r['G']; uvw=np.zeros((len(V),2),'f4'); uvw[G.ravel()]=r['U'][r['F'].ravel()]; C=sample(r['im'],uvw); X=lab(C)*[.7,1.7,1.7]; E=edges(G); names=list(CLASS); x,y,z=np.abs(V[:,0]),V[:,1],V[:,2]
    A=dict(hair=(y>.84)&(x<.09),skin=((y>.80)&(x<.09))|((x>.15)&(y<.70)&(y>.44))|((x<.055)&(y>.74)&(z>0)),shirt=(y>.60)&(y<.87)&((x>.065)|(y>.72)),vest=(y>.54)&(y<.85)&(x<.115),pants=(y>.030)&(y<.60)&(x<.14),shoe=(y<.066),belt=(y>.560)&(y<.592)&(x<.12),band=(x>.24)&(x<.31)&(y<.61)&(y>.54))
    mid=[lab(np.array(CLASS[n],'f4'))*[.7,1.7,1.7] for n in names]
    for go in range(4):                                                                              # the colours above are a guess: look three times what they really are
        S=np.zeros((len(V),len(names)),'f4')
        for i,n in enumerate(names): S[:,i]=np.where(A[n],np.exp(-((X-mid[i])**2).sum(1)/.004),0)+1e-6*A[n]
        L=S.argmax(1)
        for i,n in enumerate(names):
            m=(L==i)&(S[:,i]>.05)
            if m.sum()>50 and n not in ('belt','band'): mid[i]=np.median(X[m],0)
    S/=np.maximum(S.sum(1,keepdims=True),1e-12); S=blur(E,S,8,.5); return C,S.argmax(1),names,E
if __name__=='__main__':
    r=load(sys.argv[1],int(sys.argv[2]) if len(sys.argv)>2 else 0); C,L,names,E=classify(r); V,G=r['V'],r['G']; print(V.shape,G.shape,V.min(0),V.max(0),r['im'].shape,{n:int((L==i).sum()) for i,n in enumerate(names)}); np.savez('xin_raw.npz',**r); np.savez('xin_cls.npz',L=L.astype('u1'),names=names,C=C.astype('u1'))
    N=normals(V,G); c=np.array([SHOW[n] for n in names],'f4')[L]*(.55+.45*np.clip(N@[.3,.6,.7],0,1))[:,None]; o=[]
    for yaw in (0,90,180): o.append(shot(V,G,col=C,yaw=yaw,mid=(0,.5,0),sz=1.04,W=760,H=1000))
    for yaw in (0,90,180): o.append(shot(V,G,col=c,yaw=yaw,mid=(0,.5,0),sz=1.04,W=760,H=1000))
    # a picture with a grid to read the joints from
    from PIL import ImageDraw
    im=Image.fromarray(np.concatenate([np.concatenate(o[:3],1),np.concatenate(o[3:],1)])); d=ImageDraw.Draw(im)
    for k in range(3):
        for j in range(2):
            for i in range(11): Y=1000*j+500-(i*.1-.5)*1000/1.04; d.line((k*760,Y,k*760+760,Y),fill=(255,0,0) if i%5==0 else (120,120,120)); X=760*k+380+(i*.1-.5)*1000/1.04; d.line((X,1000*j,X,1000*j+1000),fill=(255,0,0) if i==5 else (120,120,120))
    im.save('xin_raw.jpg',quality=88)
