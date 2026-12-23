"""Xin's own ways: he stands at ease with his left hand in his pocket, folds his arms when he waits, and walks composed. All the rest
he does like Bo. The poses are numbers, as in ../moves.py, which solves them; people.js asks for this pack when somebody wears him.
    python xin_moves.py [--check]      writes web/sky/assets/people/xin_moves.pack"""
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..'))
import moves as M
from moves import np, A, E, HD, RX, arm, unit, sm, mix, s1, c1
M.CLIPS.clear()
POCKET=A(.112,.884,.010)                                                              # his left wrist when the hand is in the pocket, in the pose of the skeleton
def pocket(q):
    """the left hand goes with the hips: it is in the pocket"""
    R=E(np.asarray(q.get('hrot',(0,0,0)),float)); P=HD['hips']+np.asarray(q.get('hip',(0,0,0)),float)+R@(POCKET-HD['hips']); n,d=R@A(-1,.06,-.10),R@A(-.10,-.99,.06)
    return {**q,'iL':(*P,1),'eL':(.80,-.10,-.75),'pL':(*n,*d,1),'cL':(12,-10)}
def ease(b=0,w=0):
    """at ease: the weight on his right leg, the other foot a little out, shoulders low"""
    return pocket(dict(hip=(-.020-.006*w,-.0065+.0022*b,.002),hrot=(1,7+1.2*w,-3.6-1.*w),torso=(-3.5-1.2*b,-5-.8*w,5.4+1.3*w),head=(2+.7*b,-2-1.5*w,-1.5-.6*w),aR=arm(2,10+.7*b,18,16+1.3*b),aL=arm(-6,20,20,40),
        hR=(8+2*b,2,10),cR=(30,14),s=(1.2*b-1,-1),gR=(-.014,0,-.010,0,10,0),gL=(.026,0,.048,0,20,0),k=(.22,1),w=1.))
M.clip('idle',5.2,lambda t: ease(s1(t/2.6),s1(t/5.2-.1)),True,15)
def folded(b=0,h=0):
    """arms folded, chin up a little"""
    q=ease(b,0); q.update(torso=(-4.5-1.1*b,-3,4.4),head=(1+.6*b-h*.05,h,-1),s=(1.5+1.1*b,4),
        iL=(-.062,1.040+.004*b,.140,1),eL=(.50,-.84,.00),pL=(-.25,-.25,-1,-.86,.26,-.44,1),cL=(30,8),iR=(-.066,1.072+.004*b,.108,1),eR=(.52,-.82,.00),pR=(-.40,-.10,-.90,-.86,-.04,-.52,1),cR=(30,10),aL=arm(24,18,60,100),aR=arm(24,18,60,100)); return q
def wait(t):
    """hand out of the pocket, arms folded, a calm look to both sides, and back"""
    T=6.6; k=sm(.15,.95,t)*(1-sm(5.55,6.4,t)); b=s1(t/2.6); a,z=M.full(ease(b,0)),M.full(folded(b,26*sm(1.3,1.9,t)*(1-sm(2.7,3.3,t))-24*sm(3.3,3.9,t)*(1-sm(4.8,5.4,t)))); q={}
    for n in z: q[n]=mix(a[n],z[n],k) if n in a else z[n]
    for s,o in (('L',.018),('R',.030)):                                                                  # on the way there and back the hands go round the body
        j=np.r_[mix(np.asarray(a['i'+s][:3]),np.asarray(z['i'+s][:3]),k),0]; way=np.sin(np.pi*k); j[:3]+=A(.075,-.01,.10)*way
        j[3]=1. if s=='L' else sm(.0,.45,k); q['i'+s]=j; q['p'+s]=np.r_[mix(a['p'+s][:6],z['p'+s][:6],k),1. if s=='L' else k]
    return q
M.clip('idle_look',6.6,wait,False,24)
G=M.GAIT; G['walk']=dict(G['walk'],tw=7,bob=-.009,sway=.016,drop=2.8,lean=.8,spine=-.8,arm=(17,-19,20,10),out=(7,9)); M.gait('walk'); w=M.CLIPS['walk']; w_=w['f']
def composed(t): q=pocket(w_(t)); q['cR']=(34,16); q['sL']=(0,0); return q
w['f']=composed; w['fps']=40
if __name__=='__main__':
    B={n:M.bake(c) for n,c in M.CLIPS.items()}
    if '--check' in sys.argv: M.check(B)
    out=os.path.join(HERE,'../../../web/sky/assets/people/xin_moves.pack'); print(list(B),'bytes %d, packed %d'%M.write(B,out))
