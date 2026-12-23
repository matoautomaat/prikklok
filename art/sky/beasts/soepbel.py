"""ECHO ISLES - Soepbel, a jellyfish whose bell is a pleated soup dumpling on its own broth, and Baldakwal: a canopy of three pleated
skirts, crab roe in the open knot, long noodles and a porcelain spoon held out. Made here from nothing (_raw.py), like kwaki.py."""
from _raw import hang, make, np, part, raw, smooth
TAU = 2*np.pi
def fold(u): u = u-np.floor(u); return np.sin(np.pi*u**.72)**.62-.55                # one pleat: a round back that leans over, a sharp valley
def whirl(p, n, y0, h, turns): s = np.clip((p[:, 1]-y0)/h, 0, 1.2); return np.arctan2(p[:, 0], p[:, 2])/TAU*n+turns*s**1.6
def dome(b, y0, R, top, low, n, deep, turns, calm, skin='dough', melt=.03, e=2.35):
    """A full dumpling: round, a little saggy, its pleats turn up to the middle. calm(p) = 1 where the face is: no pleats there."""
    def f(p):
        r = np.hypot(p[:, 0], p[:, 2]); y = p[:, 1]-y0; H = np.where(y > 0, top, low); a, c = np.maximum(r/R, 1e-6), np.maximum(np.abs(y)/H, 1e-6); g = np.maximum((a**e+c**e)**(1/e), 1e-6); G = np.hypot(a**(e-1)/R, c**(e-1)/H)*g**(1-e); d = (g-1)/np.maximum(G, 1e-6)
        return np.maximum(d, -.12)-deep*np.clip(r/(R*.55), 0, 1)*fold(whirl(p, n, y0, top, turns))*(1-calm(p))*smooth(y, -low*.95, -low*.2), np.zeros(len(p))
    b.mass(f, np.array([-R-.05, y0-low-.03, -R-.05]), np.array([R+.05, y0+top+.03, R+.05]), skin, melt, False, False)
def valleys(n, y0, h, turns, calm, w=.07):
    def f(p, m, q): u = whirl(p, n, y0, h, turns); d = np.abs(u-np.round(u)); return (1-smooth(d, w*.35, w*2))*(1-calm(p))
    return f
def clothes(b):
    b.skin('dough', '#F8E9CB', deep='#C98F5C', light='#FFFBEE', brush=.05, grain=16, shade=.62, edge=.7); b.skin('broth', '#E8992F', deep='#B2571C', light='#FFE08A', brush=.06, grain=12, shade=.45, edge=.9); b.skin('noodle', '#F3D489', deep='#C68A3E', light='#FFF3C4', brush=.06, grain=20, shade=.55, edge=.6)
    b.skin('onion', '#6FB04A', deep='#33713A', light='#D6EFA0', brush=.08, shade=.5); b.skin('drop', '#F0A02E', deep='#C2661E', light='#FFE9A0', brush=.03, shade=.3, edge=1)
def noodle(b, name, way, root, y, long, wide, out, wave, phase, curl=0, thick=.022, nv=14):
    """A flat broad noodle: from under the broth down, in soft waves, its round end turned up a little."""
    d, t = np.array([np.sin(way), 0, np.cos(way)]), np.array([np.cos(way), 0, -np.sin(way)])
    def f(u, v):
        x = (u-.5)*2; w = wide*.5*(np.sqrt(max(0, 1-((v-.86)/.14)**2))*.93+.07 if v > .86 else 1)*(.86+.14*min(1, v*4)); r = root+out*v+wave*np.sin(v*TAU*1.05+phase)*min(1, v*3)+curl*max(0, v-.62)**1.6; s = wave*1.0*np.sin(v*TAU*.8+phase*1.7+1)*min(1, v*2.5); h = y-long*v+curl*1.7*max(0, v-.74)**1.5
        return d*r+t*(s+x*w)+np.array([0, h, 0])+d*.010*x*np.sin(v*9+phase)
    b.sheet(name, f, 4, nv, thick, 'noodle'); b.patch(lambda p, n, q: (1-smooth(np.minimum(q[:, 0], 1-q[:, 0]), .08, .26)), '#FFF0BE', on=name, much=.6); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 0]-.5), .03, .10))*smooth(q[:, 1], .05, .2)*(1-smooth(q[:, 1], .8, .95)), '#D9A650', on=name, much=.45)
def onion(b, at, up, r, name='onion'):
    """A ring of spring onion."""
    b.lathe(name, [(r*.58, -r*.26), (r*.92, -r*.28), (r, 0), (r*.92, r*.28), (r*.58, r*.26), (r*.50, 0), (r*.58, -r*.26)], 'onion', at, up, n=16, more=1, fine=False); b.patch(lambda p, n, q: smooth(np.abs(q[:, 1]-.80), .22, .10), '#EAF6C8', on=name, much=.8)
def blush(b, at, r, much=.75): b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-np.array(at))/np.array(r), axis=1), .3, 1.15), '#F09A84', on='flesh', much=much)
# ---------------------------------------------------------------- young: one fat dumpling
A = [np.radians(22.5+45*i) for i in range(4)]
def young(b):
    clothes(b); Y, R, T, L = .515, .470, .345, .165
    face = lambda p: (1-smooth(np.abs(np.arctan2(p[:, 0], p[:, 2])), .72, 1.10))*(1-smooth(p[:, 1], .600, .685))
    dome(b, Y, R, T, L, 14, .036, 2.2, face); b.patch(valleys(14, Y, T, 2.2, face), '#CE9A66', on='flesh', much=.62)
    # the knot: dough turned together, a drop of broth in the middle
    def knot(p): q = (p-[0, .885, 0])/[.090, .066, .090]; l = np.linalg.norm(q, axis=1); a = np.arctan2(p[:, 0], p[:, 2]); return (l-1)*.075-.012*np.sin(a*7-(p[:, 1]-.82)*34)*np.clip(np.hypot(p[:, 0], p[:, 2])/.05, 0, 1), np.zeros(len(p))
    b.mass(knot, np.array([-.13, .80, -.13]), np.array([.13, .98, .13]), 'dough', .030, False, False); b.ball((0, .962, 0), (.050, .036, .050), '', .012, cut=True)
    b.patch(lambda p, n, q: smooth(p[:, 1], .835, .86)*smooth(np.sin(np.arctan2(p[:, 0], p[:, 2])*7-(p[:, 1]-.82)*34)*-1, .2, .9), '#CE9A66', on='flesh', much=.55)
    b.lathe('drop', [(0, -.02), (.040, -.012), (.045, .006), (.026, .026), (0, .034)], 'drop', (0, .942, 0), n=16, more=2)
    b.eye((.198, .497, .372), .098, (.40, .02, 1), iris='#8A4A1E', size=.90, dot=.64, ring='#3A2015', lash='#5A3320')
    # a small round mouth, as if it blows on something hot
    a = np.linspace(0, TAU, 13); b.line([(.026*np.sin(t), .432+.028*np.cos(t), .47) for t in a], .0095, '#6E3420', fade=False); b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]/.022, (p[:, 1]-.432)/.024), .75, 1.05))*(p[:, 2] > .3), '#A5402F', on='flesh'); blush(b, (.300, .420, .345), (.062, .042, .07))
    # its own broth, with spring onion
    b.lathe('broth', [(0, .300), (.20, .298), (.325, .303), (.372, .325), (.380, .352), (.362, .378), (.30, .39), (0, .39)], 'broth', n=48, more=3, wave=lambda w, t: 1+.022*np.sin(w*TAU*5+1)+.014*np.sin(w*TAU*3)); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 1]-.60), .03, .08)), '#FFE7A0', on='broth', much=.75)
    for w, h, tip in ((.52, .347, .35), (-2.05, .345, .3)): o = np.array([np.sin(w), 0, np.cos(w)]); onion(b, o*.372+[0, h, 0], o+[0, tip, 0], .050)
    onion(b, np.array([np.sin(-.62), 0, np.cos(-.62)])*.376+[0, .335, 0], (-.7, .25, 1), .036)
    for i, w in enumerate(A):
        for m, s in ((1, 'l'), (-1, 'r')): noodle(b, f'n{i}{s}', w*m, .245, .318, .325+.012*(i % 2), .094, .085, .022, i*2.1+(m < 0)*1.3, curl=.16)
raw('soepbel_a', young)
for i, (k, up) in enumerate((('x_nf', 0), ('wl', 1), ('wl', 1), ('x_nb', 0))):
    for s in 'lr': n = ('w'+s+'1', 'w'+s+'2') if up else (f'{k}_{s}', f'{k}2_{s}'); hang('soepbel_a', f'n{i}{s}', ('head', .315), (n[0], .245), (n[0], .195), (n[1], .10), (n[1], 0))
if __name__ == '__main__':
    make('soepbel',
      a=dict(tall=.70, near=5400, shine=lambda p, c: .85*part('soepbel_a', 'broth', 'drop')(p, c)+.30*part('soepbel_a', 'flesh')(p, c)+.25*part('soepbel_a', 'onion')(p, c), stiff={'head': part('soepbel_a', 'broth', 'onion'), 'chest': part('soepbel_a', 'flesh')}, eye=(0, 0, 0), eyebone='chest', lift=0, light=1, vivid=1, bones='''
        hips  -      0 .40 0
        head  hips   0 .42 0
        chest head   0 .44 0       > 0 .80 0
        x_top chest  0 .84 0       > 0 .96 0
        wl1   head   .25 .30 0     
        wl2   wl1    .30 .15 0     > .34 .01 0
        x_nf_l  head   .10 .30 .24
        x_nf2_l x_nf_l .115 .15 .28  > .125 .01 .32
        x_nb_l  head   .10 .30 -.24
        x_nb2_l x_nb_l .115 .15 -.28 > .125 .01 -.32'''))
