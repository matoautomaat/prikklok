f='/home/user/prikklok-giants/art/sky/beasts/holle.py'; s=open(f).read()
def r(a,b,n=1):
    global s; assert a in s, a[:80]; s=s.replace(a,b)
r("b.skin('moon', '#DCE8FF', deep='#9FB6F0', light='#FFFFFF', brush=.03, shade=.15)","b.skin('moon', '#8FA8EE', deep='#4C66C4', light='#DCE6FF', brush=.10, grain=9, shade=.5)")
# the coil: every plate lies over the next one; light only in the seam
r("P-C","P-C") if False else None
i=s.index("l = np.linalg.norm(C[min(i+1, N-1)]"); j=s.index("\n",i); s=s[:i]+"l = np.linalg.norm(C[min(i+1, N-1)]-C[max(0, min(i, N-2))])*1.22"+s[j:]
r("g = r*(1.0+.16*(1-v))","g = r*(.97+.20*(1-v))")
r("b.tube('core', core, [.078]*len(core), 'moon', 9, 1)","b.tube('core', core, [.080]*len(core), 'moon', 9, 1)")
r("l = np.linalg.norm(X[i+1]-c)*.92","l = np.linalg.norm(X[i+1]-c)*1.12")
# a waist
r("r = .138+.052*k**1.5","r = .108+.088*k**1.35")
r("(.05, .30), (.100, .36), (.112, .46), (.120, .58), (.140, .70)","(.05, .30), (.078, .36), (.082, .46), (.098, .58), (.130, .70)")
r("(0, .335, 0), .150, .13, .03, -.12, .55, 'silk'","(0, .335, 0), .122, .108, .03, -.12, .80, 'silk'")
# the face: larger eyes, and the whole helmet a quarter larger
r("[H+V(s*.022, .030, .112), H+V(s*.052, .046, .096), H+V(s*.092, .070, .048)], [.0105, .0165, .001], 'moon', 6, 2)","[H+V(s*.016, .022, .128), H+V(s*.050, .044, .112), H+V(s*.100, .074, .058)], [.010, .0225, .001], 'eye', 6, 2)")
r("b.skin('light', ","b.skin('eye', '#EAF6FF', deep='#BFD8FF', light='#FFFFFF', brush=.01, shade=.05); b.skin('light', ")
r("n = 3+int(round(abs(t)**1.6*6))","n = 1+int(round(abs(t)**1.3*8))")
k=s.index("    # torn banners"); s=s[:k]+"""    for p in b.parts:                                                     # the whole helmet a quarter larger, from the collar up
        if p['name'].split('_in')[0] in ('helm', 'dark', 'jaw', 'maw', 'fang', 'jfang', 'slit', 'horn', 'whisk', 'mane', 'crown', 'beads'): o = H-[0, .11, .02]; p['V'] = o+(p['V']-o)*(1.12 if p['name'] == 'horn' else 1.25)
"""+s[k:]
r("+.6*m('door_in')(p, c)","+.42*m('door_in')(p, c)")
r("1.0*m('slit', 'well', 'soul', 'quill', 'maw')(p, c)+.85*m('core', 'tcore', 'arm_core', 'fore_core')(p, c)","1.0*m('slit')(p, c)+.8*m('well', 'soul', 'quill', 'maw')(p, c)+.62*m('core', 'tcore', 'arm_core', 'fore_core')(p, c)")
r("head  neck   0 1.09 .01    > 0 1.12 .30","head  neck   0 1.07 .01    > 0 1.14 .33"); r("jaw   head   0 1.10 .03    > 0 1.06 .27","jaw   head   0 1.10 .04    > 0 1.04 .33"); r("x_beads head 0 1.29 .21    > 0 1.16 .21","x_beads head 0 1.36 .25    > 0 1.18 .25")
r("tall=11.6","tall=12.1")
open(f,'w').write(s)
f='/home/user/prikklok-giants/web/sky/echo/beasts/holle.js'; s=open(f).read()
r("pitch: 62, bend: 16, np: 12, hp: -6,","pitch: 62, bend: 14, np: -22, hp: -26,")
r("glow: 0.2, breath","glow: 0.3, breath")
open(f,'w').write(s)
