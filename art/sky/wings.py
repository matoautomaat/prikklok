"""PRINCESS WINGS - paints web/sky/assets/wings/<pair>.webp and writes web/sky/wings/outlines.js (the same outlines, for the page of your clothes, the button and the film).
A picture: upper wing | lower wing in colour with how solid it is, below them how much they glow (red), glitter (green). Only the left wing, the right one is its mirror.
    python3 art/sky/wings.py [pair ...] [--look out.png] [--join]      --look: only a quick look, nothing is written to web/   --join: outlines.js again, out of what is there"""
import sys, os, time, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wings_parts'); ORDER = ('braid', 'apple', 'sea', 'soldier', 'frog', 'ice', 'thorn', 'reader', 'carpet', 'archer')
PAIRS = {n: (lambda px, n=n: importlib.import_module('wings_parts.' + n).draw(px)) for n in ORDER if os.path.exists(f'{HERE}/{n}.py')}; PX = 512 # one file a pair: draw(px) -> (upper Sheet, lower Sheet)
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/sky'); CELLS = 8
def thin(L, n=72): # the outline in fewer points: the corners stay
    keep = [0]; T = np.roll(L, -1, 0) - L; A = np.arctan2(T[:, 1], T[:, 0]); B = np.abs((np.diff(np.concatenate([A[-1:], A])) + np.pi) % (2 * np.pi) - np.pi); w = B + .02; c = np.cumsum(w); keep = sorted({int(np.searchsorted(c, c[-1] * k / n)) for k in range(n)} | set(np.nonzero(B > .7)[0].tolist()) | {0}); return L[keep]
def write(done):
    os.makedirs(WEB + '/assets/wings', exist_ok=True)
    for n, S in done.items():
        I = np.zeros((2 * PX, 2 * PX, 3)); row = []
        for i, s in enumerate(S):
            C, A, g, m = s.out(); I[:PX, i * PX:(i + 1) * PX] = C; I[PX:, i * PX:(i + 1) * PX] = np.stack([g, A, m], -1); k = PX // CELLS; full = A.reshape(CELLS, k, CELLS, k).max((1, 3)) > .02
            row.append({'box': [round(s.x0, 3), round(s.y0, 3), round(s.size, 3)], 'cells': ''.join('1' if v else '0' for v in full.ravel()), 'line': [round(float(v), 3) for v in thin(s.L).ravel()]})
        Image.fromarray((np.clip(I, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{WEB}/assets/wings/{n}.webp', quality=86, method=6); open(f'{HERE}/{n}.json', 'w').write(json.dumps(row, separators=(',', ':')) + '\n'); print(n, os.path.getsize(f'{WEB}/assets/wings/{n}.webp') // 1024, 'kB')
    join()
def join(): # outlines.js out of the .json of every pair. Two people changed it? Take either and run --join
    row = lambda n: '  ' + n + ': ' + open(f'{HERE}/{n}.json').read().strip(); open(WEB + '/wings/outlines.js', 'w').write('// PRINCESS WINGS: the outlines, written by art/sky/wings.py: do not change them here. Of every pair [upper, lower], the left wing, metres: x away from the back, y up, (0, 0) where it grows.\n// box: left, low, size of the square its picture covers   cells: which of 8 x 8 parts of it hold anything, from the top left   line: the outline, x and y in turn\nexport const OUTLINES = {\n' + ',\n'.join(row(n) for n in ORDER if os.path.exists(f'{HERE}/{n}.json')) + ',\n};\n')
def look(done, out, z=230): # both wings from behind, on day, night and a dark coat
    BG = [((150, 200, 240), (232, 240, 236)), ((18, 24, 58), (44, 52, 92)), ((96, 150, 84), (190, 214, 130))]; W, H = int(3.4 * z), int(2.6 * z); I = np.zeros((H * len(done), W * 3, 3))
    for r, (n, S) in enumerate(done.items()):
        for c, (a, b) in enumerate(BG):
            k = np.linspace(0, 1, H)[:, None, None]; G = (np.array(a) * (1 - k) + np.array(b) * k) / 255 * np.ones((H, W, 1)); night = c == 1
            for s in (S[1], S[0]):
                C, A, g, m = s.out(); w = int(s.size * z); f = lambda M: np.asarray(Image.fromarray((np.clip(M, 0, 1) * 255).astype(np.uint8)).resize((w, w), Image.LANCZOS), float) / 255; C, A, g = f(C), f(A)[..., None], f(g)[..., None]
                for flip in (0, 1):
                    x = int(W / 2 + s.x0 * z + .03 * z); y = int(1.32 * z - (s.y0 + s.size) * z); c_, a_, g_ = (q[:, ::-1] if flip else q for q in (C, A, g)); x = W - x - w if flip else x; b_ = (slice(max(0, y), min(H, y + w)), slice(max(0, x), min(W, x + w))); t = (slice(b_[0].start - y, b_[0].stop - y), slice(b_[1].start - x, b_[1].stop - x)); lit = c_[t] * ((.42 if night else 1) + g_[t] * (.75 if night else .18)); G[b_] = G[b_] * (1 - a_[t]) + np.clip(lit, 0, 1) * a_[t]
            x = W // 2; q = lambda u, v, p, h: (slice(int(v * z), int((v + h) * z)), slice(int(x + (u - p / 2) * z), int(x + (u + p / 2) * z))); G[q(0, .70, .20, .26)] = (.35, .2, .13); G[q(0, .98, .34, .62)] = (.16, .2, .3) if c else (.92, .88, .78); G[q(-.09, 1.6, .12, .8)] = G[q(.09, 1.6, .12, .8)] = (.2, .22, .28); I[r * H:(r + 1) * H, c * W:(c + 1) * W] = G
    Image.fromarray((I * 255).astype(np.uint8)).save(out)
if __name__ == '__main__':
    a = sys.argv[1:]; '--join' in a and (join(), sys.exit()); out = a[a.index('--look') + 1] if '--look' in a else None; names = [n for n in a if n in PAIRS] or list(PAIRS); done = {}
    for n in names: t = time.time(); done[n] = PAIRS[n](PX); print(n, round(time.time() - t, 1), 's', flush=True)
    look(done, out) if out else write(done)
