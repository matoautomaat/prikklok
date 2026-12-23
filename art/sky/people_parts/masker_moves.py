"""De Maskerkoning's own ways: he stands straight with one hand on his belt, folds his arms when he waits and lets his eyes go round slowly, walks
slow and grand, sits upright with his hands on his knees, and greets with a small bow. All the rest he does like Bo. The poses are numbers, as in
../moves.py, which solves them; people.js asks for this pack when somebody wears him or meets him.
    python masker_moves.py [--check]      writes web/sky/assets/people/masker_moves.pack"""
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..'))
import moves as M
from moves import np, A, arm, unit, sm, mix, s1, c1
M.CLIPS.clear()
def rest(b=0,w=0):
    """straight as a pillar, feet a little apart, chin up, his left hand on his belt"""
    return dict(hip=(.006*w,-.0040+.0020*b,.0),hrot=(0,-3-.6*w,.6*w),torso=(-4.0-1.1*b,3+.6*w,-.6*w),head=(-.5+.6*b,1+1.2*w,0),aL=arm(4,30,30,60),aR=arm(-3,19+.8*b,10,14+1.2*b),iL=(.158,.960+.002*b,.105,1),eL=(.92,-.22,-.32),pL=(*unit(A(-.70,-.35,-.62)),*unit(A(-.75,-.12,.64)),.9),
        hR=(6+2*b,2,4),cL=(34,16),cR=(30,16),s=(1.4*b-1,-2),gL=(.012,0,.018,0,13,0),gR=(.012,0,-.008,0,13,0),k=(.4,.4),w=1.)
M.clip('idle',5.8,lambda t: rest(s1(t/2.9),s1(t/5.8-.1)),True,15)
def fold(t):
    """he crosses his arms before his chest, holds them, looks slowly from one side to the other, and lets them go"""
    T=8.2; b=s1(t/2.7); q=rest(b,0); k=sm(.10,1.0,t)*(1-sm(6.7,7.7,t)); look=sm(1.4,2.6,t)*(1-sm(3.4,5.0,t))-sm(3.4,5.0,t)*(1-sm(6.2,7.2,t)); up=np.sin(np.pi*k)
    p0=A(.158,.960,.105); L=mix(p0,A(-.070,1.030,.182),k); q['iL']=(L[0],L[1]+.0,L[2]+.065*up,1); q['eL']=tuple(mix(A(.92,-.22,-.32),A(.72,-.66,.18),k)); n=unit(mix(A(-.70,-.35,-.62),A(-.10,-.18,-.98),k)); d=unit(mix(A(-.75,-.12,.64),A(-.96,.26,.06),k)); q['pL']=(*n,*d,.9)
    q['iR']=(mix(.26,-.062,k),mix(.80,1.076,k),mix(.05,.232,k)+.05*up,sm(0,.35,k)); q['eR']=(.72,-.66,.18); q['pR']=(*unit(A(-.10,-.22,-.96)),*unit(A(-.95,.30,.05)),k)
    q['cL']=(34-14*k,16-8*k); q['cR']=(30-10*k,16-8*k); q['torso']=(-4-1.1*b-1.5*k,3-3*k-4*look,0); q['head']=(-.5+1.5*k,1-24*look,1.5*look); return q
M.clip('idle_look',8.2,fold,False,20)
G=M.GAIT; G['walk']=dict(G['walk'],T=1.04,tw=6,bob=-.008,sway=.012,drop=2.2,lean=-.8,spine=-2.,arm=(13,-15,12,8),out=(17,18)); M.gait('walk'); M.CLIPS['walk']['fps']=36
G['jog']=dict(G['jog'],lean=4,spine=1,tw=11,arm=(24,-30,58,48),out=(17,19)); M.gait('jog')
def sit(t):
    """on an edge .42 m high at z = 0: upright as on a throne, knees apart, a hand on each"""
    b=s1(t/3.2); w=s1(t/3.2+.3); return dict(hip=(0,-.36,-.045),hrot=(-4,0,0),torso=(-3-1.4*b,0,0),head=(-1+b,5*w,0),iL=(.160,.585+.002*b,.330,1),iR=(.160,.585+.002*b,.330,1),eL=(.86,-.10,-.50),eR=(.86,-.10,-.50),pL=(.05,-.97,-.22,-.16,-.22,.96,1),pR=(.05,-.97,-.22,-.16,-.22,.96,1),aL=arm(30,20,20,40),aR=arm(30,20,20,40),c=(26,14),s=(1+b,-2),w=0.,lL=(82,13,74,6),lR=(82,13,74,6),f=(6,0,0))
M.clip('sit',3.2,sit,True,15)
def bow(t):
    """a small bow: his right hand goes to his chest, the back bends a little, and he stands again"""
    k=sm(.0,.65,t)*(1-sm(1.55,2.35,t)); q=rest(0,0); p=sm(.10,.70,t)*(1-sm(1.45,2.05,t)); q.update(torso=(-4+22*p,3-3*k,0),head=(-.5+15*p,1-k,0),hrot=(7*p,-3+3*k,0),hip=(0,-.004-.012*p,-.030*p),iR=(mix(.24,-.020,k),mix(.82,1.085,k),mix(.08,.185,k)+.04*np.sin(np.pi*k),sm(0,.3,k)),eR=(.88,-.42,.05),pR=(*unit(A(-.05,.05,-1)),*unit(A(-.92,.38,.0)),k),cR=(30-22*k,16-8*k)); return q
M.clip('wave',2.4,bow,True,20)
if __name__=='__main__':
    B={n:M.bake(c) for n,c in M.CLIPS.items()}
    if '--check' in sys.argv: M.check(B)
    out=os.path.join(HERE,'../../../web/sky/assets/people/masker_moves.pack'); print(list(B),'bytes %d, packed %d'%M.write(B,out))
