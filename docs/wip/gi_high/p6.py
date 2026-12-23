f='/home/user/prikklok-giants/web/sky/echo/beasts/holle.js'; s=open(f).read()
def r(a,b,n=1):
    global s; assert a in s, a[:80]; s=s.replace(a,b)
r("b1: false,","tail1: false, b1: false,"); r("[0, 104, 0]","[0, 84, 0]")
r("wf: 1, pitch: -14, hp: -16, hr: 14, np: -6, as: 40, ap: -14, ae: 26","wf: 1, pitch: -14, hp: -8, hr: 16, np: -4, as: 46, ap: -34, ae: 20")
open(f,'w').write(s)
f='/home/user/prikklok-giants/art/sky/beasts/holle.py'; s=open(f).read()
r("shine=lambda p, c: .62*m('c0', 'c1', 'c2', 'c3', 't1', 't2', 't3', 'waist', 'back',","shine=lambda p, c: .22*m('waist')(p, c)+.55*m('c0', 'c1', 'c2', 'c3', 't1', 't2', 't3', 'back',")
open(f,'w').write(s)
