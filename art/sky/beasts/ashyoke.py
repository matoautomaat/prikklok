"""ECHO ISLES - Ashyoke, the ox warlord of the slag yard: stone hide with lava in its cracks, horns in chains, a furnace behind his ribs. His shape was made
with a 3D generator for this game (the raw .glb stays outside the repository: $EI_RAW/ashyoke_b.glb). kit.py makes it small and gives it bones; here: where they are.
    EI_RAW=<folder> python3 ashyoke.py   ->   web/sky/assets/beasts/ashyoke.pack
He stands with his left foot in front, so his left and right side have bones of their own. pl/pr = his arms, x_ = the rags at his horns and his loin cloth."""
import numpy as np
from kit import make
BONES = '''
    hips  -     .000 .410 -.050
    spine hips  .000 .500 -.050
    chest spine -.005 .620 -.045
    neck  chest -.010 .745 .000
    head  neck  -.012 .800 .050    > -.022 .700 .190
    hl1 hips  .110 .385 -.030
    hl2 hl1   .140 .225 .015
    hl3 hl2   .168 .070 -.030      > .182 .000 .055
    hr1 hips -.095 .385 -.065
    hr2 hr1  -.115 .225 -.075
    hr3 hr2  -.128 .070 -.180      > -.160 .000 -.092
    pl1 chest .200 .690 -.005
    pl2 pl1   .262 .545 .002
    pl3 pl2   .280 .385 .050       > .266 .290 .070
    pr1 chest -.195 .690 -.080
    pr2 pr1  -.255 .545 -.138
    pr3 pr2  -.280 .385 -.110      > -.272 .290 -.085
    x_rag_l head  .215 .805 .105   > .225 .730 .105
    x_rag_r head -.235 .805 .085   > -.235 .720 .085
    x_loin hips   .012 .375 .035   > .015 .140 .020'''
horns = lambda p, c: (p[:, 1] > .79) & (np.abs(p[:, 0]) > .085) & (p[:, 2] > .01)
rag = lambda s: lambda p, c: (p[:, 1] < .79) & (p[:, 1] > .7) & (p[:, 0]*s > .165) & (p[:, 2] > .075) & (p[:, 2] < .135)
def lava(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; return np.clip((r-1.55*g-.10)/.22, 0, 1)*np.clip((r-.30)/.25, 0, 1)
def paint(a):
    """Stone that still reads at night: a cold floor under the black, and the cracks from dull red to the orange of a furnace."""
    v = lava(a)[..., None]; stone = np.array([.070, .064, .074])+a*np.array([1.34, 1.24, 1.22]); hot = np.array([.98, .20, .03])+np.array([.10, .55, .16])*np.clip((a[..., :1]-.45)/.5, 0, 1); return stone*(1-v)+hot*v
ribs = lambda p: (np.abs(p[:, 0]+.01) < .15) & (p[:, 1] > .5) & (p[:, 1] < .625) & (p[:, 2] > -.02)
if __name__ == '__main__':
    make('ashyoke', None, dict(tall=9.2, mid=-.085, bones=BONES, stiff={'head': horns, 'x_rag_l': rag(1), 'x_rag_r': rag(-1)}, light=1.1, vivid=1.1, lift=1, soft=6, near=6900, middle=3800, far=1700, size=512, quality=78, paint=paint,
        glow=lambda p, c: np.clip(lava(c)*.9+.5*ribs(p)*(c[:, 0] > 1.4*c[:, 1]), 0, 1), shine=lambda p, c: .4*((c.max(1)-c.min(1)) < .1)*(p[:, 1] > .79)))
