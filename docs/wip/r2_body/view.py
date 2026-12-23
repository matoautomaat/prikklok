"""look at people: python view.py out.jpg g04,g05 [yaws] [pose] [H] [lo]"""
import os,sys; W='/tmp/claude-0/s/315604982439/scratchpad/r2_body'; os.chdir(W); R='/home/user/prikklok-r2/art/sky'
sys.dont_write_bytecode=True; sys.path[:0]=[R+'/crowd_parts',R+'/people_parts',R]
import numpy as np; from PIL import Image
if not os.path.exists('kit.so'): os.system(f'cc -O3 -shared -fPIC -o kit.so {R}/people_parts/kit.c -lm')
from kit import raster,at,sample,view,f4,i4
import out; from body_kit import *
if os.environ.get('OLD') or out.heads is None: import old_head; out.heads=old_head
def rot(ax,d):
    a=math.radians(d); c,s=math.cos(a),math.sin(a); return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def rx(*q): 
    m=np.eye(3)
    for a,d in q: m=m@rot(a,d)
    return m
POSES={
 'rest':{}, 'stand':{'ual':[('z',-34)],'uar':[('z',34)],'fal':[('z',-4),('y',-12)],'far':[('z',4),('y',12)]},
 'sit':{'thl':[('x',-88)],'thr':[('x',-88)],'shl':[('x',86)],'shr':[('x',86)],'ual':[('z',-30),('x',-20)],'uar':[('z',30),('x',-35)],'fal':[('y',-60),('z',-20)],'far':[('y',70),('z',20)],'chest':[('x',6)]},
 'walk':{'thl':[('x',-26)],'thr':[('x',24)],'shl':[('x',12)],'shr':[('x',30)],'ual':[('z',-34),('x',18)],'uar':[('z',34),('x',-22)],'fal':[('y',-15)],'far':[('y',25)]},
 'reach':{'uar':[('z',10),('y',62)],'far':[('y',30)],'ual':[('z',78),('x',0)],'fal':[('z',50)],'chest':[('x',8),('y',12)],'head':[('x',-6),('y',14)]},
}
def pose(q,name):
    P=POSES[name]; par=[b[1] for b in bones()]; r=q['rest']; M=[None]*NB; T=[None]*NB
    for i in range(NB):
        L=rx(*P.get(NAMES[i],[])); p=par[i]
        if p<0: M[i]=L; T[i]=r[i].copy(); 
        else: M[i]=M[p]@L; T[i]=T[p]+M[p]@(r[i]-r[p])
    if name=='sit': d=np.array([0,-(r[0][1]-.42),0]); T=[t+d for t in T]
    V=q['V']; o=np.zeros_like(V); n=np.zeros_like(V)
    for i in range(NB):
        w=q['W'][:,i:i+1]
        if w.max()>0: o+=w*((V-r[i])@M[i].T+T[i]); n+=w*(q['N']@M[i].T)
    # shapes of the face that are away
    return o,unit(n)
def pic(q,img,yaw,name='rest',H=620,Wd=None,size=1.75,mid=.80,pitch=6,ss=2,scale=1.,bg=(150,178,120)):
    V,N=pose(q,name); V=V*scale; h=H*ss; w=int((Wd or H*.62)*ss); hide=q['W'][:,[17,19]].sum(1)>.5; F=q['F'][~hide[q['F']].any(1)]
    S,f,r,up=view(V,F,yaw,pitch,(0,mid,0),size,w,h); id,u,v,z=raster(S,F,w,h); k=np.maximum(id,0); n=unit(at(N,F,k,u,v)); L=unit(f*.55-r*.55+up*.65); d=n@L
    uv=at(q['U'],F,k,u,v); c=sample(img*255.,uv)/255.; c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); col=at(q['C'][:,:3],F,k,u,v); c=c*col; lit=step(-.02,.10,d)[...,None]; c=c*((1-lit)*np.array([.52,.50,.66])+lit*np.array([1.12,1.04,.94])); rim=np.clip(1-n@f,0,1)**4; c=c+rim[...,None]*.10
    c=np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
    back=(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])@f)[k]<0
    if BACK: c[back]=[1,.2,.8]
    bgc=np.array(bg)/255.; c[id<0]=bgc; e=np.zeros(id.shape,bool); m=id>=0; zz=np.where(m,z,-9)
    for a in (0,1):
        for s in (1,-1): g=np.roll(m,s,a); e|=g&~m; e|=m&(np.roll(zz,s,a)-zz>.03)
    c[e]=c[e]*.25; im=Image.fromarray((np.clip(c,0,1)*255).astype('u1')); return im.resize((w//ss,h//ss),Image.LANCZOS)
BACK='-b' in sys.argv; 
_c={}
def get(g,lo=False):
    if (g,lo) not in _c: q=out.finish(out.person(g,lo)); _c[g,lo]=(q,out.cell(q if not lo else get(g)[0]))
    return _c[g,lo]
def cut(g,v,H):
    im=Image.open(f'/tmp/claude-0/s/315604982439/scratchpad/cast/{g}/{v}.png').convert('RGB'); s=int(H*.95); im=im.resize((s,s)); o=Image.new('RGB',(int(H*.45),H),'white'); o.paste(im,((o.width-s)//2,H-s)); return o
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x!='-b']; ids=a[1].split(','); ys=[int(y) for y in a[2].split(',')] if len(a)>2 else [0,45,90,180]; ps=a[3].split(',') if len(a)>3 else ['stand']; H=int(a[4]) if len(a)>4 else 620; lo=len(a)>5 and a[5]=='lo'; rows=[]
    for g in ids:
        q,img=get(g,lo); print(g,'tris',len(q['F']),'body',(q['F'].max(1)<q['nb']).sum(),'points',len(q['V'])); r=[]
        if g[0]=='g': r+=[cut(g,'v000',H),cut(g,'v180',H)]
        for p in ps: r+=[pic(q,img,y,p,H) for y in ys]
        o=Image.new('RGB',(sum(i.width for i in r),H)); x=0
        for i in r: o.paste(i,(x,0)); x+=i.width
        rows.append(o)
    o=Image.new('RGB',(max(r.width for r in rows),H*len(rows))); [o.paste(r,(0,i*H)) for i,r in enumerate(rows)]; o.save(a[0],quality=90)
    Image.fromarray((img*255).astype('u1')).save('cell.png')
    if '-c' in sys.argv or True:
        import collections
        b=q['paint']; print('parts',[len(f) for f in b.F])
