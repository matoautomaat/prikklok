"""Xin's hair, laid lock by lock: parted in the middle, a curtain to both sides of the forehead, full at the crown, short and
neat in the neck. Every point knows its lock, its place across (s) and along it (t), for the paint."""
import numpy as np
from own import line_at, lattice
C=np.array((0,1.362,.014)); A=lambda *a: np.array(a,'f8')
def spot(th,y,lift=0.,r=(.108,.176,.124)):
    """a place on the round of the hair: direction (0 = front, degrees), height, how far off it"""
    a=np.radians(th); k=np.sqrt(max(.03,1-((y-C[1])/(r[1]+lift))**2)); n=np.clip((1.350-y)/.085,0,1); w=1-.40*n**1.3                       # below the ears it goes in to the neck
    return A(C[0]+np.sin(a)*((r[0]+lift)*k*w),y,C[2]+np.cos(a)*((r[2]+lift)*k*w)-.012*n)
def lock(P,w,flat=.36,seg=6,rows=7,roll=0.,id=0):
    """one lock: thick in the middle, a point at the end, its broad side along the head"""
    t=np.linspace(0,1,rows)**.92; c=line_at(P,t); d=line_at(P,np.minimum(t+.03,1))-line_at(P,np.maximum(t-.03,0)); d/=np.linalg.norm(d,axis=1,keepdims=True); o=(c-C)*[1.2,.55,1.]; o-=(o*d).sum(1,keepdims=True)*d; o/=np.linalg.norm(o,axis=1,keepdims=True); s=np.cross(d,o)
    q=np.arange(seg+1)/seg*2*np.pi; W=np.interp(t,np.linspace(0,1,len(w)),w)/2; ca,sa=np.cos(q+roll),np.sin(q+roll); X=np.sign(ca)*np.abs(ca)**1.15; V=c[:,None]+s[:,None]*(W[:,None]*X)[...,None]+o[:,None]*(np.maximum(W*flat*2,.0008)[:,None]*np.where(sa>0,sa,.55*sa))[...,None]
    F=lattice(rows,seg+1); return V.reshape(-1,3),F,np.c_[np.tile(np.arange(seg+1)/seg,rows)+2*id,np.repeat(t,seg+1)]
def plan(lo):
    """all locks: (places, widths, flatness)"""
    r=np.random.RandomState(5); L=[]; j=lambda k: r.uniform(-k,k); m=lambda P,s: [A(p[0]*s,*p[1:]) for p in P]
    for s in (1,-1):
        e=.006 if s>0 else -.004                                                                          # the two sides are not quite alike
        # the curtain, from the parting outwards: up, forward, and down along the temple
        front=[([(.004,1.516,.080),(.030,1.546,.114),(.068,1.522,.134),(.097,1.458,.118),(.104,1.388+e,.086)],[.020,.044,.054,.044,0],.40),
            ([(.003,1.506,.094),(.024,1.527,.134),(.052,1.494,.150),(.075,1.437,.138),(.083,1.378-e,.114)],[.014,.032,.040,.030,0],.42),
            ([(.002,1.500,.104),(.014,1.512,.142),(.033,1.474,.154),(.049,1.426,.147),(.055,1.388+e,.136)],[.008,.017,.020,.014,0],.5)]
        if not lo: front+=[([(.003,1.503,.102),(.020,1.520,.143),(.043,1.484,.157),(.060,1.432,.147),(.063,1.374+2*e,.131)],[.006,.012,.013,.009,0],.6),([(.006,1.522,.074),(.044,1.549,.106),(.086,1.512,.120),(.112,1.440,.096),(.111,1.372-e,.070)],[.010,.024,.027,.018,0],.5)]
        L+=[(m(P,s),w,f) for P,w,f in front]
        # over the ear
        for th0,y1,w in ((62,1.366,.056),(84,1.352,.058),(106,1.330,.058)) if not lo else ((72,1.355,.080),(104,1.330,.080)):
            y1+=j(.008); L.append((m([(.006,1.532,.058-th0*.0007),spot(th0*.75,1.536,.004)*[1,1,1],spot(th0,1.480,.010),spot(th0+3,1.415,.012),spot(th0+7,y1,.001)],s),[.024,.052,w,w*.78,0],.40))
        if not lo:
            for th0,y1 in ((52,1.384),(74,1.352),(96,1.334)): L.append((m([(.012,1.534,.050-th0*.0006),spot(th0*.8,1.528,.013),spot(th0,1.470,.018),spot(th0+4,1.412,.017),spot(th0+9,y1+j(.01),.006)],s),[.008,.022,.026,.018,0],.5))
    # the back: a crown, and under it short layers that go in to the neck
    top=A(.006,1.540,-.012)
    for th in (np.arange(118,243,24.8) if not lo else (130,180,230)):
        y1=1.318+j(.010); L.append(([top+(spot(th,1.52)-top)*.12,spot(th+j(4),1.528,.004),spot(th+j(4),1.470,.012),spot(th+j(5),1.400,.010),spot(th+j(6),y1,-.002)],[.026,.058,.066,.052,0],.36))
    if not lo:
        for th in np.arange(112,252,17.4): y1=1.296+j(.008); L.append(([spot(th,1.440,-.010),spot(th+j(4),1.410,.001),spot(th+j(4),1.375,.001),spot(th+j(5),1.335,-.001),spot(th+j(6),y1,-.004)],[.040,.046,.044,.034,0],.34))
        for th in np.arange(122,240,14.6): y1=1.262+j(.006); L.append(([spot(th,1.372,-.014),spot(th+j(3),1.345,-.007),spot(th+j(3),1.320,-.006),spot(th+j(4),1.290,-.006),spot(th+j(4),y1,-.006)],[.034,.038,.036,.028,0],.30))
        # loose ends at the crown
        for th,y,w in ((25,1.552,.016),(-40,1.556,.018),(150,1.556,.016),(205,1.552,.018)): a=np.radians(th); d=A(np.sin(a),0,np.cos(a)); L.append(([top+d*.004+A(0,-.004,0),top+d*.022+A(0,.010,0),top+d*.046+A(0,.014,.004),top+d*.066+A(0,.006,.008),top+d*.080+A(0,-.008,.010)],[w*.6,w,w,w*.7,0],.5))
    else: L.append(([spot(118,1.400,-.012),spot(150,1.36,0),spot(180,1.340,0),spot(210,1.36,0),spot(242,1.400,-.012)],[.10,.11,.11,.11,.10],.12))
    return L
def cap(lo):
    """what lies under the locks: close to the skull, from the line of the forehead to the neck"""
    n,m=(12,4) if lo else (26,8); th=np.linspace(-180,180,n+1); line=np.interp(np.abs(th),[0,18,38,56,74,92,112,140,180],[1.462,1.458,1.436,1.408,1.398,1.388,1.345,1.275,1.268]); V=[];S=[]
    for i in range(m+1):
        for q,y0 in zip(th,line): u=i/m; y=y0+(1.522-y0)*np.sin(u*np.pi/2); p=spot(q,y,-.008 if y0<1.4 else -.009,(.103,.170,.118)); V.append(p*[1-(u>.99),1,1]+A(0,0,0)*(u>.99) if u<.99 else A(0,1.524,.010)); S.append((.5,.25+.3*(1-u)))
    F=lattice(m+1,n+1); V=np.array(V); k=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)>1e-10; return V,F[k],np.array(S)
def hair(lo=False,fine=1):
    """fine: more points per lock, for the shadows between them"""
    V,F,S,n=[],[],[],0; seg,rows=(4,4) if lo else (6*fine,(6 if fine==1 else 12)); P=[cap(lo)]+[lock(p,w,f,seg,rows,0,i+1) for i,(p,w,f) in enumerate(plan(lo))]
    for v,f,s in P: V.append(v);F.append(f+n);S.append(s);n+=len(v)
    V,F,S=np.concatenate(V),np.concatenate(F),np.concatenate(S); k=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)>1e-9; return dict(V=V,F=F[k].astype('i4'),S=S,W={'head':1.})
if __name__=='__main__':
    from kit import *
    from look import shot,sheet
    o=[]
    for lo in (0,1):
        h=hair(lo); print(lo,len(h['F']),h['V'].min(0),h['V'].max(0)); a=np.linspace(-np.pi,np.pi,49); b=np.linspace(-1.5,1.5,25); T,P=np.meshgrid(a,b); E=np.stack([.092*np.sin(T)*np.cos(P),.130*np.sin(P),.108*np.cos(T)*np.cos(P)],-1).reshape(-1,3)+C
        V=np.r_[h['V'],E]; F=np.r_[h['F'],lattice(25,49)+len(h['V'])]; col=np.r_[np.tile((92.,90.,98.),(len(h['V']),1)),np.tile((246.,199.,158.),(len(E),1))]; N=normals(V,F); col=col*(.45+.6*np.clip(N@[.3,.6,.7],0,1))[:,None]
        o+=[shot(V,F,col=col,yaw=y,mid=(0,1.41,0),sz=.36,W=520,H=560,back=True) for y in (0,35,90,180)]
    sheet('xin_hair.jpg',o,4)
