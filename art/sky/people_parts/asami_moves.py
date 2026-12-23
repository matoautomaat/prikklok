"""Asami's own ways: she stands tall and at rest, pushes a lock behind her ear when she waits, walks calmly, sits with her knees to one side
and her hands in her lap, and greets with an open hand. All the rest she does like Lan. The poses are numbers, as in ../moves.py, which solves
them; people.js asks for this pack when somebody wears her or meets her.
    python asami_moves.py [--check]      writes web/sky/assets/people/asami_moves.pack"""
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..'))
import moves as M
from moves import np, A, arm, unit, sm, mix, s1, c1
M.CLIPS.clear()
def rest(b=0,w=0):
    """tall and at rest: the weight on her left leg, the right foot a little before it, her right hand lightly in front"""
    return dict(hip=(.018+.006*w,-.0050+.0022*b,.002),hrot=(.5,-7-1.*w,3.2+1.*w),torso=(-3.5-1.2*b,5+.8*w,-4.6-1.3*w),head=(1.5+.7*b,3+1.5*w,2.2+.6*w),aL=arm(-2,14+.7*b,16,12+1.2*b),aR=arm(10,13+.7*b,34,34+1.4*b),
        hL=(8+2*b,2,6),hR=(12+2*b,4,10),cL=(24,12),cR=(28,14),s=(1.2*b-1,-1),gL=(-.014,0,-.012,0,8,0),gR=(.010,0,.070,0,14,0),k=(.20,1),w=1.)
M.clip('idle',5.4,lambda t: rest(s1(t/2.7),s1(t/5.4-.1)),True,15)
def lock(t):
    """her left hand comes up, pushes a lock behind her ear, and she looks aside with a small smile"""
    T=4.6; b=s1(t/2.7); q=rest(b,0); k=sm(.25,.95,t)*(1-sm(2.35,3.15,t)); back=sm(1.0,1.75,t); look=sm(.5,1.2,t)*(1-sm(3.2,4.2,t)); q['head']=(3+3*look,3-20*look,2.2+7*look); q['torso']=(-3.5-1.2*b,5-5*look,-4.6+2*look)
    x,y,z=mix(A(.160,1.258,.150),A(.172,1.262,.058),back); way=np.sin(np.pi*min(k,1)); q['iL']=(x+.05*way*(1-k),y,z+.05*way*(1-k),k); q['eL']=(.80,-.58,.10); n=unit(mix(A(-.85,.0,-.5),A(-.97,.05,.12),back)); d=unit(mix(A(-.40,.88,-.05),A(-.24,.93,-.28),back)); q['pL']=(*n,*d,k); q['cL']=(24-10*k,12-4*k); q['aL']=arm(-2+50*k,14+20*k,16,12+90*k); return q
M.clip('idle_look',4.6,lock,False,24)
G=M.GAIT; G['walk']=dict(G['walk'],T=.94,tw=8,bob=-.010,sway=.018,drop=3.2,lean=.6,spine=-1.,wide=-.040,arm=(15,-17,14,8),out=(8,9)); M.gait('walk'); w=M.CLIPS['walk']; w['fps']=40
G['jog']=dict(G['jog'],lean=5,spine=2,tw=15,arm=(26,-32,70,58),out=(12,15)); M.gait('jog')
def sit(t):
    """on an edge .42 m high at z = 0: knees together to her left, ankles together, hands in her lap"""
    b=s1(t/3.2); w=s1(t/3.2+.3); return dict(hip=(0,-.36,-.045),hrot=(-6,8,0),torso=(0-1.4*b,-6,1.5),head=(-1+b,8*w,3),iL=(.040,.655+.003*b,.150,1),iR=(.060,.662+.003*b,.142,1),eL=(.75,-.25,-.6),eR=(.75,-.25,-.6),pL=(.05,-.95,-.10,-.80,-.10,.55,1),pR=(.05,-.95,-.10,-.80,-.10,.55,1),aL=arm(22,14,40,60),aR=arm(22,14,40,60),c=(22,10),s=(1+b,-2),w=0.,lL=(82,0,70+3*w,4),lR=(82,-7,72+3*w,12),f=(10,0,0))
M.clip('sit',3.2,sit,True,15)
def wave(t):
    """(places of the right hand are written like the left: + is outwards) an open hand beside her face, a small turn of the wrist, a tilt of the head"""
    f=t/1.2; u=s1(f); l=s1(f-.10); q=rest(s1(f),0); q.update(head=(0,-2,-5+2.5*l),torso=(-3,2,-5-1.*u),iR=(.255+.030*u,1.330+.006*u,.120+.010*u,1),eR=(.70,-.70,-.10),pR=(*unit(A(-.18,.05,.95)),*unit(A(-.10+.45*l,.95,.05)),1),aR=arm(60,30,20,110),cR=(-4,20),s=(3,0)); return q
M.clip('wave',1.2,wave,True,24)
if __name__=='__main__':
    B={n:M.bake(c) for n,c in M.CLIPS.items()}
    if '--check' in sys.argv: M.check(B)
    out=os.path.join(HERE,'../../../web/sky/assets/people/asami_moves.pack'); print(list(B),'bytes %d, packed %d'%M.write(B,out))
