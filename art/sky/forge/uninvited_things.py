"""The small pieces of the hundred-year night. One recipe, three packs: THING=chair | clock13 | spool (environment). Each is one piece of work without a skeleton worth the name.
  chair    the empty chair without a name: an old hall chair, a card hangs on its back and nothing is written on it. Seat .46 m, back 1.06 m
  clock13  a clock that has thirteen hours, 1 m across, its middle at y .5, the dial looks to +z; bones x_hour and x_minute are its hands, both at thirteen, turn them round z
  spool    a wooden spool, .5 m high, wound with thread that is still gold; one end hangs loose
    THING=chair python art/sky/forge/forge.py art/sky/forge/uninvited_things.py       then <out>/uninvited_things/... goes to web/sky/assets/rose/<name>.pack"""
import os, numpy as np
from solid import *
THING = os.environ.get('THING', 'chair'); SEED, CELL, SIZE = 5, dict(chair=.0046, clock13=.0042, spool=.0030)[THING], 1024; sin, cos, pi = np.sin, np.cos, np.pi
PACK = dict(chair=dict(tall=1.075, near=1500, middle=700, far=280, bones='hips - 0 .40 0\nchest hips 0 .5 -.1\nhead chest 0 .7 -.2 > 0 1 -.25'), clock13=dict(tall=1.13, near=1700, middle=800, far=300, bones='hips - 0 .5 0 > 0 .9 0\nx_hour hips 0 .5 .075 > 0 .72 .075\nx_minute hips 0 .5 .090 > 0 .84 .090'), spool=dict(tall=.50, near=900, middle=450, far=200, bones='hips - 0 .2 0\nchest hips 0 .3 0\nhead chest 0 .4 0 > 0 .5 0'))[THING]; PACK.update(size=512 if THING != 'spool' else 256, quality=82)
grain = lambda P, N: -.0016*step(.45, .8, ridge(P*[1, .22, 1], 40, 3))+.0008*fbm(P, 30, 2)
SEAT = .455; lean = lambda y: -.185-.16*np.clip(y-SEAT, 0, 1)
def chair(s):
    leg = lambda x, z, dx, dz: limb([(x+dx, 0, z+dz), (x+dx*.8, .05, z+dz*.8), (x+dx*.6, .11, z+dz*.6), (x+dx*.4, .20, z+dz*.4), (x+dx*.2, .33, z+dz*.2), (x, .40, z), (x, .45, z)], [.017, .024, .015, .025, .017, .027, .025], n=30)
    s.solid('leg', 'wood', leg(.185, .180, .018, .020), 170, grain, both=True, twin=True)
    for y, z0 in ((.17, .19), (.215, -.165)): s.sweep(f'rung{z0}', 'wood', [(-.195, y, z0), (0, y, z0), (.195, y, z0)], [.010, .016, .010], 6, 5)
    s.sweep('side', 'wood', [(.193, .15, .19), (.193, .155, 0), (.193, .16, -.19)], [.010, .015, .010], 6, 5, both=True, twin=True)
    s.solid('frame', 'wood', melt(.012, box((0, SEAT-.022, .0), (.222, .024, .212), .018)), 160, grain)
    s.solid('pad', 'weave', melt(.02, box((0, SEAT+.012, .006), (.198, .020, .186), .020), ball((0, SEAT+.016, .006), (.165, .030, .155))), 260, lambda P, N: .0020*(sin(P[:, 0]*230)*sin(P[:, 2]*230)))
    post = [(.196, 0, -.232), (.194, .22, -.200), (.192, SEAT, lean(SEAT)), (.196, .66, lean(.66)-.004), (.202, .86, lean(.86)), (.206, 1.00, lean(1.0)-.02)]
    s.solid('post', 'wood', melt(.006, limb(post, [.018, .023, .024, .020, .019, .016], n=24), ball((.207, 1.025, lean(1.0)-.024), .026)), 260, grain, both=True, twin=True)
    top = [(-.200, .915, lean(.92)), (-.10, .965, lean(.96)-.012), (0, .985, lean(.98)-.016), (.10, .965, lean(.96)-.012), (.200, .915, lean(.92))]
    s.solid('top', 'wood', limb(top, [.030, .046, .054, .046, .030], .40, (0, 0, 1), n=20), 220, lambda P, N: grain(P, N)-.004*(np.abs(np.hypot(P[:, 0]/1.4, P[:, 1]-.978)-.026) < .005)*(N[:, 2] > .3))
    s.sweep('low', 'wood', [(-.194, .60, lean(.60)), (0, .612, lean(.61)-.008), (.194, .60, lean(.60))], [.014, .019, .014], 6, 6)
    for i, x in enumerate((-.105, -.035, .035, .105)): s.sweep(f'bar{i}', 'wood', [(x, .605, lean(.605)-.006), (x*1.05, .70, lean(.70)-.012), (x*1.08, .82, lean(.82)-.012), (x*1.1, .955, lean(.95)-.010)], [.0095, .0155, .0105, .0100], 6, 6)
    s.solid('card', 'card', moved(box((0, 0, 0), (.072, .045, .005), .004), (.004, .790, lean(.79)+.030), spin((1, 0, 0), -9) @ spin((0, 0, 1), -4)), 60, cell=.0030)
    s.sweep('ribbon', 'ribbon', [(-.050, .832, lean(.83)+.028), (-.030, .905, lean(.90)+.030), (0, .945, lean(.94)+.042), (.036, .905, lean(.90)+.030), (.058, .826, lean(.83)+.028)], [.0052]*5, 4, 9, 1.)
def clock13(s):
    c = arr([0, .5, 0]); z = (0, 0, 1)
    s.wheel('case', 'brass', [(0, .062), (.80, .062), (.83, .075), (.88, .092), (.95, .088), (1., .050), (.985, -.02), (.90, -.060), (.55, -.085), (0, -.090)], c, z, R=.46, sides=30, rows=[0, 1, 2, 3, 4, 5, 6, 7, 9], far=(14, [0, 3, 5, 9])) if 0 else s.solid('case', 'brass', turned([(0, -.055), (.27, -.050), (.42, -.028), (.455, .010), (.450, .046), (.425, .058), (.400, .050), (.388, .004), (0, .004)], c, z, .004), 620, lambda P, N: -.003*dents(P, 14, 2)+.0035*(sin(np.arctan2(P[:, 0], P[:, 1]-.5)*52) > 0)*(np.abs(np.hypot(P[:, 0], P[:, 1]-.5)-.438) < .012)*(N[:, 2] > .5), dense=1.)
    s.solid('dial', 'dial', turned([(0, -.004), (.392, -.004), (.392, .034), (0, .038)], c, z, .002), 130, dense=2.6)
    s.solid('ring', 'brass', melt(.010, ring((0, 1.052, .0), .052, .013, z), ball((0, .975, .0), (.036, .030, .030))), 200)
    for i, a in enumerate((-2.5, -1.2, 1.35, 2.6)): d = arr([sin(a), cos(a), 0]); e = arr([cos(a), -sin(a), 0]); s.sweep(f'thorn{i}', 'thorn', [c+d*.415-e*.18+[0, 0, .030], c+d*.452-e*.07+[0, 0, .052], c+d*.455+e*.05+[0, 0, .048], c+d*.490+e*.15+[0, 0, .066]], [.012, .015, .011, .002], 5, 7, detail=lambda q, b: .2*sin(q*40+b*2), far=())
    def hand(name, y1, z0, w, bone): O = [(-.010, -.07), (.010, -.07), (.012, 0), (w, y1*.62), (.006, y1*.72), (0, y1), (-.006, y1*.72), (-w, y1*.62), (-.012, 0)]; s.solid(name, 'steel', moved(prism(O, 'xy', (-.004, .004)), (0, .5, z0)), 70, bone=bone, cell=.0026)
    hand('hour', .205, .052, .034, 'x_hour'); hand('minute', .325, .068, .020, 'x_minute'); s.solid('pin', 'brass', ball((0, .5, .070), (.020, .020, .012)), 40, cell=.003)
def spool(s):
    s.solid('wood', 'wood', turned([(0, 0), (.175, 0), (.190, .012), (.190, .040), (.165, .056), (.085, .075), (.080, .25), (.085, .425), (.165, .444), (.190, .460), (.190, .488), (.175, .5), (.045, .5), (.040, .47), (0, .47)], round=.002), 420, grain)
    lay = lambda P: P[:, 1]+.05*np.arctan2(P[:, 0], P[:, 2])/pi
    s.solid('thread', 'thread', turned([(0, .040), (.146, .044), (.152, .12), (.158, .20), (.150, .28), (.160, .34), (.140, .41), (.110, .432), (0, .435)], round=.004), 300, lambda P, N: .0034*np.abs(sin(lay(P)*150+1.5*sin(np.arctan2(P[:, 0], P[:, 2])*2)))+.0012*noise(P, 40, 2))
    s.sweep('end', 'thread', [(.10, .30, .118), (.165, .275, .10), (.215, .20, .10), (.225, .10, .13), (.250, .025, .17), (.30, .008, .20), (.34, .008, .15)], [.0075]*6+[.004], 5, 14)
def shape(s): globals()[THING](s)
def numeral(d, w):
    wide = dict(I=44, V=92, X=96); x = 210-sum(wide[c] for c in w)/2
    for c in w:
        a, b = x+10, x+wide[c]-10; x += wide[c]
        for p, q, k in dict(I=[((a+b)/2, (a+b)/2, 22)], V=[(a, (a+b)/2, 24), (b, (a+b)/2, 11)], X=[(a, b, 24), (b, a, 11)])[c]: d.line([(p, 36), (q, 144)], 255, k)
        for y in (36, 144): [d.line([(p-18, y), (p+18, y)], 255, 9) for p in ([(a+b)/2] if c == 'I' or c == 'V' and y > 90 else [a, b])]
def dial_picture():
    """The dial from the front: thirteen hours, the thirteenth on top."""
    from PIL import Image, ImageDraw
    S = 1400; im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im); M = S/2
    for i, w in enumerate(['XIII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']):
        a = 2*pi*i/13; q = Image.new('L', (420, 180), 0); numeral(ImageDraw.Draw(q), w); q = q.resize((int(420*.72), 180)).rotate(-np.degrees(a), expand=True, resample=Image.BICUBIC); im.paste(255, (int(M+sin(a)*M*.755-q.width/2), int(M-cos(a)*M*.755-q.height/2)), q)
    for i in range(65): a = 2*pi*i/65; r0 = .90 if i % 5 else .875; d.line([(M+sin(a)*M*r0, M-cos(a)*M*r0), (M+sin(a)*M*.945, M-cos(a)*M*.945)], 255, 9 if i % 5 else 20)
    for r in (.965, .865, .58): d.ellipse([M-M*r, M-M*r, M+M*r, M+M*r], outline=255, width=9)
    return np.asarray(im)/255.
def paint(B):
    from coat import hexa, mix, ramp, ss, shut; P, n = B.P*B.h, B.n
    def wood(B, m): v = .44+.55*(B.fbm(np.array([22, 5, 22]) if 0 else 14, 4, m=m)-.5)+.45*B.slope[m]+.10*n[m, 1]+.25*(B.wear[m]); return ramp(v, '#2e1810', '#6a3c22', '#a3683c', '#dba66c')*shut(B, m, .32)
    def weave(B, m): v = .46+.5*(B.fbm(12, 6, m=m)-.5)+.5*B.slope[m]; c = ramp(v, '#4a1c30', '#8a3c52', '#bc6c74', '#e8b0a4'); g = np.minimum(np.abs((P[m][:, 0]*16) % 1-.5), np.abs((P[m][:, 2]*16) % 1-.5)); return mix(c, hexa('#e0b060'), .5*ss(.06, .02, g))*shut(B, m, .3)
    flat = lambda *c, a=.5: (lambda B, m: ramp(a+.4*(B.fbm(15, 3, m=m)-.5)+.5*B.slope[m]+.1*n[m, 1], *c)*shut(B, m, .3))
    def card(B, m): c = flat('#b09a78', '#dccba6', '#f4e8c8', '#fffaea', a=.62)(B, m); q = P[m]; y = q[:, 1]-.79+.07*q[:, 0]; e = np.maximum(np.abs(q[:, 0]-.004)/.072, np.abs(y)/.045); c = mix(c, hexa('#b8863c'), .8*ss(.76, .80, e)*ss(.90, .86, e)); return mix(c, hexa('#a58a68'), .5*ss(.0022, .0010, np.abs(y+.012))*(np.abs(q[:, 0]) < .042))                      # a line to write on, and nobody did
    def dial(B, m):
        q = P[m]; D = dial_picture(); S = len(D); x = np.clip(((q[:, 0]/.386+1)*S/2).astype(int), 0, S-1); y = np.clip(((1-(q[:, 1]-.5)/.386)*S/2).astype(int), 0, S-1); v = .60+.45*(B.fbm(7, 2, m=m)-.5); c = ramp(v, '#8c7c68', '#cbbd9e', '#eee2c2', '#fff8e2'); c = mix(c, hexa('#7c6a5a'), .5*ss(.55, .75, B.fbm(10, 8, m=m))); return mix(c, hexa('#2a1c26'), .92*D[y, x]*(n[m, 2] > .5))
    gold = lambda B, m: ramp(.50+.5*(B.fbm(16, 2, m=m)-.5)+.65*B.slope[m], '#7a430e', '#d08c20', '#ffc850', '#fff2bc')*shut(B, m, .3)
    C = B.lit(B.base(wood=wood, weave=weave, card=card, dial=dial, thread=gold, ribbon=flat('#7c2034', '#b83c50', '#e07078', '#ffb8b0'), brass=flat('#2c2418', '#6e5630', '#b08e50', '#eed698'), steel=flat('#14141c', '#2c2c3a', '#5a5c70', '#a8acbc'), thorn=flat('#140e14', '#30242a', '#5c4844', '#94806c'), seed=3), up=.24, down=.24)
    if THING == 'spool': B.glow[B.on('thread')] = .35
    return C
