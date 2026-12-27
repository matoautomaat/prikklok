"""PRINCESS WINGS - paints web/sky/assets/wings/<pair>.webp and writes web/sky/wings/outlines.js (the same outlines, for the page of your clothes, the button and the film).
A picture: upper wing | lower wing in colour with how solid it is, below them how much they glow (red), glitter (green). Only the left wing, the right one is its mirror.
    python3 art/sky/wings.py [pair ...] [--look out.png]      --look: only a quick look, nothing is written to web/"""
import sys, os, time, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wings_parts import first
PAIRS = {**first.PAIRS}; PX = 512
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
    a = sys.argv[1:]; out = a[a.index('--look') + 1] if '--look' in a else None; names = [n for n in a if n in PAIRS] or list(PAIRS); done = {}
    for n in names: t = time.time(); done[n] = PAIRS[n](PX); print(n, round(time.time() - t, 1), 's', flush=True)
    if out: look(done, out)
