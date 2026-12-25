"""ECHO ISLES - Pearl Croaker, the old frog of the Pearl Marsh in Bellwater Reach: broad and low, dark jade with a back of moss and water lilies,
three rows of pearls over its brow. Its throat is not in here: echo/beasts/croaker_throat.js hangs it under the jaw, because it swells."""
from _deep import CARE, make, noise, np, part, raw, smooth
def pad(b, at, R, turn, tip, seed):
    c, s = np.cos(np.radians(tip)), np.sin(np.radians(tip)); at = np.array(at)
    def f(u, v):
        a = .16+u*(2*np.pi-.32)+turn; r = R*v*(1+.04*np.sin(4*a+seed)); x, z = r*np.sin(a), r*np.cos(a); y = .022*v**3+.010*v*np.sin(5*a+seed); return at+[x, y*c-z*s, z*c+y*s]
    b.sheet('lily', f, 26, 6, .012, 'lily', under='under')
def grown(b):
    b.skin('jade', '#3F7F73', deep='#1D4650', light='#9FD8BE', brush=.13, grain=20, edge=.6); b.skin('back', '#2E5F5E', deep='#17363F', light='#7DBFA5', brush=.14, grain=22, edge=.6); b.skin('belly', '#E9DFC2', deep='#A98F78', light='#FFFBE8', brush=.06, shade=.6)
    b.skin('toe', '#D9A45C', deep='#8F5E3C', light='#FFE0A0', brush=.08); b.skin('moss', '#7E9A45', deep='#445F33', light='#C9D98A', brush=.16, grain=34, edge=.7); b.skin('lily', '#6FA65A', deep='#336A4B', light='#CDE79A', brush=.10, grain=14); b.skin('under', '#A8607A', deep='#5E3350', light='#E9A9B8', brush=.08)
    b.skin('pearl', '#F4EEF2', deep='#B9A9C9', light='#FFFFFF', brush=.03, shade=.4, edge=.9); b.skin('petal', '#F3C6D2', deep='#D4799A', light='#FFF6F2', brush=.05, shade=.5); b.skin('heart', '#F0C24A', light='#FFF0A8')
    # a heavy body that slopes down behind, a head as wide as its shoulders
    b.ball((0, .37, -.22), (.42, .32, .42), 'jade'); b.ball((0, .52, -.12), (.36, .24, .36), 'back', .10); b.ball((0, .50, .16), (.39, .25, .30), 'jade', .10); b.ball((0, .545, .36), (.355, .150, .200), 'jade', .08)
    b.ball((0, .20, -.10), (.36, .17, .40), 'belly', .06); b.ball((0, .395, .34), (.33, .11, .22), 'belly', .04)
    b.ball((.215, .705, .215), (.125, .120, .120), 'jade', .05, both=True); b.eye((.235, .715, .265), .098, (.52, .10, 1), iris='#F2B53C', size=.86, dot=.56, slit=1.5, high=.10, white='#F7E7BE')
    # arms: bent out like a wrestler's; long folded hind legs
    b.limb([(.33, .42, .12), (.485, .32, .20), (.500, .16, .27), (.455, .055, .36)], [.130, .110, .082, .060], 'jade', .06, both=True); b.toes((.455, .045, .345), (.475, .026, .60), .030, 'jade>toe', 4, 40)
    b.ball((.42, .27, -.36), (.170, .200, .270), 'jade', .06, both=True); b.limb([(.43, .16, -.52), (.545, .10, -.36), (.545, .050, -.12)], [.095, .080, .056], 'jade', .05, both=True); b.toes((.545, .045, -.14), (.590, .026, .13), .030, 'jade>toe', 4, 38)
    b.line([(.375, .52, .25), (.345, .505, .42), (.20, .488, .53), (0, .482, .566), (-.20, .488, .53), (-.345, .505, .42), (-.375, .52, .25)], .0125, '#18343A'); b.line([(.045, .60, .525), (.058, .588, .540)], .011, '#18343A', both=True, fade=False)
    # moss on the back, warts, light bands on the legs
    b.patch(lambda p, n, q: smooth(noise(p, 11), .42, .62)*smooth(n[:, 1], .35, .75)*smooth(p[:, 1], .44, .56)*(p[:, 2] < .14), '#8FA84C', on='flesh', much=.9)
    b.spots('back', 40, .030, '#1B414A', 4, lambda p, n: p[:, 2] < .12); b.spots('jade', 30, .022, '#7FC2A6', 9, lambda p, n: (p[:, 1] > .2) & (p[:, 2] < .3)); b.spots('jade', 22, .032, '#255660', 6, lambda p, n: np.abs(p[:, 0]) > .36)
    for x, y, z, r in ((.12, .70, -.16, .045), (-.16, .67, -.30, .055), (.02, .60, -.48, .050), (.25, .60, -.36, .042), (-.28, .63, -.08, .038)): b.ball((x, y, z), (r*1.5, r*.7, r*1.5), 'moss', .025)
    pad(b, (.10, .775, -.14), .185, .4, -8, 1); pad(b, (-.18, .725, -.32), .160, 2.6, -20, 2); pad(b, (.17, .665, -.44), .120, 4.4, -26, 3)
    b.petals('flower', (-.17, .765, -.31), (-.10, 1, -.22), .110, 'petal', ((8, 18, 1), (6, 46, .86)), heart='heart')
    # the pearls: one big one on the brow, smaller ones in a bow to both sides
    for x, y, z, r in ((0, .712, .395, .050), (.085, .700, .390, .034), (-.085, .700, .390, .034), (.148, .672, .410, .024), (-.148, .672, .410, .024)): b.lathe('pearl', [(0, -r), (r*.7, -r*.7), (r, 0), (r*.7, r*.7), (0, r)], 'pearl', (x, y, z), n=12, more=2)
    b.patch(lambda p, n, q: smooth(n[:, 1], .1, .9), '#FFFFFF', on='pearl', much=.5)
raw('croaker_b', grown, size=2048, flesh=14000)
CARE['croaker_b'] = (('eye',), 260); S = lambda *n: part('croaker_b', *n)
make('croaker', b=dict(tall=4, mid=-.06, near=8200, middle=3800, far=1500, quality=62, glow=lambda p, c: .55*S('pearl')(p, c)+.4*S('eye')(p, c), shine=lambda p, c: .85*S('pearl')(p, c)+.34*S('flesh')(p, c)*(p[:, 1] > .06), eye=(0, 0, 0), lid='#3F7F73', lift=0, light=1.04, vivid=1.06, fat={'chest': 1.3, 'head': 1.3},
  stiff={'chest': S('lily', 'flower'), 'head': S('pearl')}, bones='''
    hips  -      0 .30 -.38
    spine hips   0 .40 -.18
    chest spine  0 .43 .02
    neck  chest  0 .50 .14
    head  neck   0 .55 .22     > 0 .53 .54
    jaw   head   0 .47 .26     > 0 .44 .54
    fl1 chest .34 .42 .13
    fl2 fl1   .490 .28 .22
    fl3 fl2   .458 .055 .34    > .475 .026 .60
    hl1 hips  .38 .29 -.34
    hl2 hl1   .50 .13 -.46
    hl3 hl2   .546 .048 -.13   > .590 .026 .13'''))
