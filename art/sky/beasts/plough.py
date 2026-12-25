"""ECHO ISLES - Maple Plough, the boar of the Maple Scar in Bellwater Reach: a wedge of dark hide with moss on its shoulders, a broad snout that turns
the ground and two pairs of red lacquer tusks. Its bristles are not in here: echo/beasts/plough_bristles.js sets them on its back, because they rise."""
from _deep import CARE, make, noise, np, part, raw, smooth
def grown(b):
    b.skin('hide', '#6B4336', deep='#33222A', light='#C08A62', brush=.15, grain=26, edge=.6); b.skin('back', '#46303A', deep='#231A25', light='#93634F', brush=.15, grain=28, edge=.6); b.skin('sock', '#2F2530', deep='#18131C', light='#7A5A55', brush=.10, grain=26, edge=.6)
    b.skin('face', '#8A5A43', deep='#4B2F2F', light='#DDAA7C', brush=.12, grain=22, edge=.6); b.skin('snout', '#C98672', deep='#7E4A48', light='#F5C4A8', brush=.08, shade=.6); b.skin('hoof', '#2A232B', deep='#141117', light='#86706E', brush=.05)
    b.skin('lacquer', '#93201F', deep='#480F1A', light='#D9543F', brush=.03, edge=.5); b.skin('ivory', '#F3E3BE', deep='#B08A60', light='#FFFBEA', brush=.05, shade=.6); b.skin('ear', '#5A3A36', deep='#2C1D25', light='#B07C62', brush=.12)
    # a wedge: very high heavy shoulders, a low narrow rump
    b.ball((0, .515, .10), (.245, .285, .275), 'hide'); b.ball((0, .460, -.17), (.215, .220, .280), 'hide', .11); b.ball((0, .430, -.385), (.185, .190, .165), 'hide', .09); b.ball((0, .700, .09), (.135, .110, .210), 'back', .08); b.ball((0, .610, -.14), (.115, .085, .240), 'back', .08)
    # the head hangs low and is one third of the animal
    b.limb([(0, .580, .27), (0, .505, .420), (0, .455, .520)], [.205, .170, .150], 'hide>face', .08); b.ball((0, .455, .520), (.160, .150, .160), 'face', .06); b.limb([(0, .430, .600), (0, .350, .740), (0, .300, .830)], [.125, .100, .088], 'face', .05)
    b.ball((0, .292, .865), (.092, .076, .040), 'snout', .02); b.limb([(0, .345, .560), (0, .270, .690), (0, .232, .780)], [.095, .070, .050], 'face', .03); b.ball((.034, .294, .900), (.020, .024, .018), melt=.008, both=True, cut=True)
    b.ball((.110, .420, .640), (.050, .060, .075), 'face', .03, both=True)
    b.eye((.122, .505, .610), .030, (.80, .08, .58), iris='#FFB545', white='#2E1A1C', pupil='#120A0C', ring='#2A171A', size=.95, dot=.60, slit=.7)
    # tusks: a great curl of lacquer and a small ivory one over it
    for m in (1, -1):
        f = lambda *p: (p[0]*m, *p[1:]); n = 'tusk_l' if m > 0 else 'tusk_r'
        b.tube(n, [f(.070, .265, .745), f(.155, .255, .800), f(.215, .320, .860), f(.215, .425, .895), f(.165, .505, .885)], [.034, .036, .031, .022, .004], 'lacquer', 10, 5); b.tube(n, [f(.075, .325, .720), f(.135, .345, .745), f(.160, .410, .765), f(.145, .470, .765)], [.022, .022, .015, .003], 'ivory', 8, 4)
        b.sheet('ear_l' if m > 0 else 'ear_r', lambda u, v, f=f: np.array(f(.105+.120*u, .600+.105*u-.02*u*u, .455-.05*u+.055*(v-.5)*2*np.sin(np.pi*min(1, u*.85+.13))**.8+.0*v)), 9, 7, .014, 'ear')
    # short strong legs
    b.limb([(.150, .430, .150), (.165, .300, .150), (.160, .175, .170), (.160, .060, .170)], [.130, .088, .058, .052], 'hide>sock', .05, both=True); b.limb([(.135, .400, -.370), (.165, .290, -.330), (.158, .170, -.420), (.158, .060, -.390)], [.140, .092, .054, .050], 'hide>sock', .05, both=True)
    for z in (.186, -.374):
        for m in (1, -1):
            for i in (-1, 1): b.lathe('hoof', [(.004, .078), (.040, .076), (.044, .046), (.052, .010), (.046, .000), (.004, .000)], 'hoof', (m*(.160+i*.028), .001, z+.008), (0, 1, 0), n=10, more=1)
    b.limb([(0, .500, -.530), (0, .470, -.600), (.010, .390, -.625), (.018, .330, -.610)], [.030, .020, .015, .022], 'back', .02)
    b.line([(.10, .285, .800), (.095, .275, .700), (.115, .300, .600)], .009, '#2A171A', both=True)
    b.patch(lambda p, n, q: smooth(noise(p, 9), .46, .64)*smooth(n[:, 1], .2, .7)*smooth(p[:, 1], .50, .62)*(p[:, 2] < .36), '#6F8544', on='flesh', much=.75)     # moss on its shoulders
    b.patch(lambda p, n, q: smooth(noise(p, 30), .60, .75)*smooth(p[:, 1], .2, .4), '#D79A62', on='flesh', much=.12)
    b.patch(lambda p, n, q: smooth(-n[:, 1], .1, .8)*(p[:, 1] > .2)*(p[:, 2] < .45), '#A97758', on='flesh', much=.45); b.patch(lambda p, n, q: smooth(.17-p[:, 1], 0, .08), '#8C5F3E', on='flesh', much=.55)     # earth on its feet
    for n in ('tusk_l', 'tusk_r'): b.patch(lambda p, n_, q: smooth(np.sin(q[:, 1]*26), .80, .92)*(p[:, 0]**2 > .0001)*(p[:, 1] < .44), '#F0C060', on=n, much=.7)
raw('plough_b', grown, size=2048, flesh=14000, face=1.4)
CARE['plough_b'] = (('eye',), 260); S = lambda *n: part('plough_b', *n)
make('plough', b=dict(tall=4.3, mid=.05, near=8600, middle=3900, far=1500, quality=60, glow=lambda p, c: .5*S('eye')(p, c), shine=lambda p, c: .85*S('tusk_l', 'tusk_r')(p, c)+.2*S('hoof')(p, c), eye=(0, 0, 0), lid='#6B4336', lift=0, light=1.08, vivid=1.06, fat={'chest': 1.35, 'spine': 1.2},
  stiff={'head': S('tusk_l', 'tusk_r'), 'ear_l': S('ear_l'), 'ear_r': S('ear_r')}, bones='''
    hips  -      0 .460 -.360
    spine hips   0 .500 -.150
    chest spine  0 .540 .060
    neck  chest  0 .570 .250
    head  neck   0 .500 .440   > 0 .310 .860
    jaw   head   0 .340 .560   > 0 .235 .790
    ear_l head   .105 .600 .455 > .225 .690 .405
    tail1 hips   0 .500 -.530  > .018 .330 -.610
    fl1 chest .150 .430 .150
    fl2 fl1   .163 .240 .158
    fl3 fl2   .160 .080 .170   > .160 .015 .230
    hl1 hips  .140 .400 -.360
    hl2 hl1   .163 .265 -.340
    hl3 hl2   .158 .080 -.390  > .158 .015 -.330'''))
