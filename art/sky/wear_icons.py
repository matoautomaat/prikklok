"""small pictures of everything you can wear, for the book: python art/sky/wear_icons.py [--see sheet.png]
Out: web/sky/assets/wear_icons.webp (6 across, 96 each, in the order of rules/wear.js), web/sky/assets/wear_cloth.webp (the two cloths, for a roll)"""
import re, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
import wear, wear_see, wear_cloth as wc
from wear_see import f4, ptr, pic
IDS = re.findall(r"id: '(\w+)'", open(wear.A_ + '../echo/rules/wear.js').read()); S = 96; N = S * 4
got, _ = wear.build(); got['fox'] = got['fox_lan']; sheet = pic(wear.tex.sheet()); lib = wear_see.lib(); A = Image.new('RGBA', (S * 6, S * 4))
YAW = dict(straw=(24, 14), panda=(18, 6), draco=(26, 6), cook=(15, 4), flowers=(10, 30), winter=(24, 4), crown=(12, 14), shades=(16, 0), fox=(14, 0), basket=(200, 12), lamp=(180, 0), wings=(200, 8), drum=(196, 6), sundown=(180, 0), kitten=(192, 10))
def paint(o, yaw, tip):
    a, b = np.radians(yaw), np.radians(tip); R = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]]) @ np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); q = o['V'] @ R.T; lo, hi = q[o['F'].ravel()].min(0), q[o['F'].ravel()].max(0); k = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.12; m = (lo + hi) / 2
    P = f4(np.c_[((q[:, 0] - m[0]) / k + .5) * N, (.5 - (q[:, 1] - m[1]) / k) * N, q[:, 2]]); buf = np.zeros((N, N, 3), '<f4'); Z = np.full((N, N), -99., '<f4'); F = np.ascontiguousarray(o['F'], '<i4'); lib.tris(len(F), ptr(F), ptr(P), ptr(f4(o['N'] @ R.T)), ptr(f4(o['U'])), ptr(f4(o['C'])), ptr(sheet), sheet.shape[1], sheet.shape[0], 1, N, N, ptr(Z), ptr(buf))
    on = Image.fromarray(((Z > -90) * 255).astype('u1')); edge = on.filter(ImageFilter.MaxFilter(7)); im = Image.new('RGBA', (N, N), (84, 58, 50, 0)); im.putalpha(edge); im.paste(Image.fromarray((np.clip(buf * 1.05, 0, 1) ** (1 / 2.2) * 255).astype('u1')), (0, 0), on); return im
disc = Image.new('L', (N, N)); ImageDraw.Draw(disc).ellipse((6, 6, N - 6, N - 6), fill=255); cloths = {}
for n in (6, 7):
    m = wc.drawn(n)[0]; new = wc.C['lan'][1][n]; W, H = m[0].size; c = np.ones((H, W, 3)) * wc.lin(wc.hexa(new['main'])); L = [np.asarray(q, 'f4')[..., None] / 255 for q in m]; mix = lambda c, h, a: c + (wc.lin(wc.hexa(h)) - c) * a
    c = mix(mix(c, new['ink'], L[0]), new['ink2'], L[1] * .7) if n == 6 else mix(mix(mix(mix(c, '#6A4238', L[0] * .85), new['ink'], L[1]), new['ink2'], L[2]), '#F0B84A', L[3]); cloths[n] = Image.fromarray(wc.back(c).astype('u1'))
for i, k in enumerate(IDS):
    if k in got: im = paint(got[k], *YAW[k])
    else:
        n = int(re.search(rf"id: '{k}'.*? n: (\d+)", open(wear.A_ + '../echo/rules/wear.js').read()).group(1))
        if k[0] == 'u': im = Image.open(wear.A_ + f'people/silk_{n}.webp').convert('RGB').crop((5, 5, 507, 507)).resize((N, N), Image.LANCZOS)
        else: H = cloths[n].size[1]; im = cloths[n].crop((300, H - 1100, 1000, H - 400)).resize((N, N), Image.LANCZOS); y, x = np.mgrid[0:N, 0:N] / N; im = Image.fromarray(np.clip(np.asarray(im) * (1.02 - .20 * np.clip(np.sin((x * .8 + y) * 9), 0, 1) ** 3)[..., None], 0, 255).astype('u1'))
        im = im.convert('RGBA'); im.putalpha(disc)
    A.paste(im.resize((S, S), Image.LANCZOS), (i % 6 * S, i // 6 * S))
A.save(wear.A_ + 'wear_icons.webp', quality=86, method=6); o = Image.new('RGB', (1024, 512)); [o.paste(cloths[n].crop((0, cloths[n].size[1] - 1000, 1000, cloths[n].size[1])).resize((512, 512), Image.LANCZOS), (j * 512, 0)) for j, n in enumerate((6, 7))]; o.save(wear.A_ + 'wear_cloth.webp', quality=80, method=6)
import os; print(len(IDS), [os.path.getsize(wear.A_ + f) for f in ('wear_icons.webp', 'wear_cloth.webp')])
if '--see' in sys.argv: b = Image.new('RGB', (S * 12, S * 4), (250, 242, 222)); b.paste(A, (0, 0), A); d = Image.new('RGBA', A.size, (70, 60, 52, 255)); b.paste(d, (S * 6, 0), A); b.save(sys.argv[-1])
