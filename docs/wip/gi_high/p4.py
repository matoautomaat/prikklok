import re
f='/home/user/prikklok-giants/art/sky/beasts/donderwiek.py'; s=open(f).read()
a=s.index("def blade("); e=s.index("S, E, W, H = V(")
s=s[:a]+s[e:]
s=s.replace("import functools, numpy as np, kit\n","import functools, numpy as np\n",1)
s=re.sub(r"kit\.clean = .*\n","",s,count=1); s=re.sub(r"V = lambda \*a: .*\n+","from _high import V, blade, left, on, right, spike\n",s,count=1)
def r(a,b):
    global s; assert a in s, a[:70]; s=s.replace(a,b)
i=s.index("    for i in range(7): t = (i-3)/3; blade(b, 'crest'"); j=s.index("\n",i)
s=s[:i]+"""    for i, (x, y, z, w) in enumerate(((0, 1.13, -.10, .040), (.055, 1.085, -.05, .034), (.115, 1.10, -.12, .038), (.165, 1.02, -.07, .034), (.215, 1.015, -.15, .038), (.235, .925, -.10, .034))): blade(b, 'crest', (x*.26, .884-.10*x, .235-.02*(i % 2)), (x, y, z), w, 'blade2', (x*.6, 1, .5), n=5, both=x > 0, light=.0042 if i % 2 == 0 else 0, sag=-.06, grow=.35)"""+s[j:]
r("main = [(.0, .735), (.022, .685), (-.020, .640), (.016, .595), (-.014, .545), (.010, .495), (-.004, .44)]","main = [(.012, .742), (-.012, .700), (.026, .682), (-.020, .636), (.014, .622), (-.024, .566), (.012, .553), (-.008, .500), (.012, .489), (.0, .42)]")
r("b.tube('bolt', Z(main), [.004, .013, .022, .026, .020, .012, .002], 'light', 7, 3)","b.tube('bolt', Z(main), [.004, .009, .014, .018, .019, .017, .014, .010, .007, .001], 'light', 6, 1)")
k=s.index("    for s, i, pts in ((1, 1, [(.075"); j=s.index("\n",k)
s=s[:k]+"""    for i, pts in ((2, [(.060, .694), (.072, .722), (.108, .730), (.128, .764)]), (1, [(-.050, .716), (-.066, .700), (-.100, .728), (-.122, .720)]), (3, [(-.058, .644), (-.070, .618), (-.112, .628), (-.142, .596)]), (4, [(.052, .612), (.064, .588), (.104, .592), (.130, .560)]), (5, [(-.056, .548), (-.064, .520), (-.100, .512)]), (6, [(.050, .536), (.056, .508), (.092, .492)]), (8, [(.040, .470), (.046, .444), (.070, .426)]), (7, [(-.036, .478), (-.052, .446)])): spike(b, 'bolt', Z([main[i]]+pts), np.linspace(.0095, .001, len(pts)+1), 'light', 5, 1)"""+s[j:]
open(f,'w').write(s)
f='/home/user/prikklok-giants/web/sky/echo/beasts/donderwiek.js'; s=open(f).read()
r("[[0, -12, -20], [0, -20, -34], [0, -26, -34], [0, -14, -16]]","[[0, -8, -6], [0, -62, -8], [0, -58, -48], [0, -14, -26]]")
r("pitch: -16, np: -18, hp: -4, open: 1.1","pitch: -14, np: 2, hp: 16, open: 1.1")
r("pitch: -14, np: -20, hp: -8, open: 1.5","pitch: -14, np: 0, hp: 14, open: 1.5"); r("np: -16, pitch: -12, y: 0.03 }]","np: 0, hp: 14, pitch: -12, y: 0.03 }]")
r("pitch: -20, np: -20, open: 1.2","pitch: -20, np: 0, hp: 12, open: 1.2")
open(f,'w').write(s)
