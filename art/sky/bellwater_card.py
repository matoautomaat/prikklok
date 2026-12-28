# REPLACED by art/sky/turtle_card.mjs (the picture is now taken from the real turtle); this makes the old orange one.
# The picture of Bellwater Reach on the map: the turtle of the cloud islands with the split bell tower and its pool on it.
#   python3 art/sky/bellwater_card.py   -> web/sky/assets/lands/bellwater.webp
from pathlib import Path
from PIL import Image, ImageDraw
A = Path(__file__).resolve().parents[2] / 'web/sky/assets/lands'; S = 4
base = Image.open(A / 'isles.webp').convert('RGBA'); w, h = base.size
im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = lambda *q: [(x * S, y * S) for x, y in q]
def tower(x, y, s, lean):
    f = lambda a, b: (x + a + lean * b / 90, y - b)
    d.polygon(p(f(-13, 0), f(13, 0), f(12, 70), f(-12, 70)), fill='#f1dcb4'); d.polygon(p(f(4 * s, 0), f(13 * s, 0), f(12 * s, 70), f(4 * s, 70)), fill='#d9bf98')
    for b in (22, 46): d.polygon(p(f(-15, b), f(15, b), f(15, b + 4), f(-15, b + 4)), fill='#c4513d'); d.polygon(p(f(-4, b - 13), f(3, b - 13), f(3, b - 4), f(-4, b - 4)), fill='#ffe3a0')
    d.polygon(p(f(-17, 70), f(17, 70), f(17, 74), f(-17, 74)), fill='#8a5a3c')
    for a in (-12, 12): d.line(p(f(a, 74), f(a, 92)), fill='#c4513d', width=3 * S)
    cx, cy = f(0, 84); d.polygon(p((cx - 3, cy - 7), (cx + 3, cy - 7), (cx + 6, cy + 3), (cx + 9, cy + 7), (cx - 9, cy + 7), (cx - 6, cy + 3)), fill='#d9a13f')
    d.polygon(p(f(-22, 95), f(-13, 93), f(13, 93), f(22, 95), f(11, 102), f(3, 114), f(-3, 114), f(-11, 102)), fill='#3f7f86'); d.line(p(f(-22, 95), f(-13, 92), f(13, 92), f(22, 95)), fill='#e8b95a', width=2 * S)
d.ellipse([92 * S, 186 * S, 150 * S, 204 * S], fill='#e6dcc0'); d.ellipse([96 * S, 188 * S, 146 * S, 202 * S], fill='#5fb9bd'); d.ellipse([104 * S, 190 * S, 130 * S, 196 * S], fill='#9adbd6')
tower(208, 160, 1, -5); tower(250, 158, 1, 7)
out = base.copy(); out.alpha_composite(im.resize((w, h), Image.LANCZOS)); out.save(A / 'bellwater.webp', quality=86, method=6); print('bellwater.webp', (A / 'bellwater.webp').stat().st_size)
