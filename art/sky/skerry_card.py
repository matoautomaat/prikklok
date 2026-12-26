# The picture of Ebbstone Coast on the map: the turtle of the cloud islands with basalt columns, a bay, and the giant asleep between them.
#   python3 art/sky/skerry_card.py   -> web/sky/assets/lands/skerry.webp
from pathlib import Path
from PIL import Image, ImageDraw
A = Path(__file__).resolve().parents[2] / 'web/sky/assets/lands'; S = 4
base = Image.open(A / 'isles.webp').convert('RGBA'); w, h = base.size
im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = lambda *q: [(x * S, y * S) for x, y in q]
def column(x, y, r, t, dark='#4d5366', light='#7b8296', top='#a9c276'):
    d.polygon(p((x - r, y), (x - r, y - t), (x - r * .2, y - t + r * .4), (x - r * .2, y + r * .4)), fill=light); d.polygon(p((x - r * .2, y + r * .4), (x - r * .2, y - t + r * .4), (x + r, y - t), (x + r, y)), fill=dark)
    d.polygon(p((x - r, y - t), (x - r * .5, y - t - r * .4), (x + r * .55, y - t - r * .42), (x + r, y - t), (x - r * .2, y - t + r * .4)), fill=top)
d.ellipse([86 * S, 176 * S, 250 * S, 206 * S], fill='#eadcae'); d.ellipse([100 * S, 184 * S, 226 * S, 203 * S], fill='#5fb9c4'); d.ellipse([112 * S, 187 * S, 190 * S, 195 * S], fill='#a4e2e0')
for x, y, r, t in ((250, 160, 8, 62), (264, 164, 8, 46), (238, 166, 8, 38), (276, 170, 7, 24), (92, 164, 7, 34), (80, 168, 7, 22)): column(x, y, r, t)
G, D, L = '#4b8a86', '#356a6d', '#7fb3a4'
d.polygon(p((226, 178), (212, 168), (200, 154), (180, 142), (158, 140), (140, 148), (128, 152), (112, 154), (98, 164), (96, 171), (112, 176), (134, 176), (140, 184), (154, 184), (156, 176), (186, 176), (190, 184), (204, 184), (206, 176)), fill=G)
d.polygon(p((112, 176), (134, 176), (156, 176), (186, 176), (206, 176), (226, 178), (204, 170), (160, 168), (130, 169)), fill=D); d.polygon(p((98, 164), (112, 154), (128, 152), (118, 160)), fill=L)
for x, y, t in ((150, 146, 16), (162, 143, 27), (175, 144, 33), (187, 150, 24), (197, 157, 14)): column(x, y, 5.6, t, '#8b8f9c', '#c3c5cc', '#cfe6d2')
d.polygon(p((94, 163), (101, 163), (97, 172)), fill='#f4ead2'); d.line(p((99, 170), (112, 171), (124, 168)), fill='#2c4f55', width=int(1.6 * S)); d.line(p((110, 160), (117, 161)), fill='#16323a', width=int(1.8 * S)); d.ellipse([125 * S, 168 * S, 139 * S, 177 * S], fill='#f0a63c')
out = base.copy(); out.alpha_composite(im.resize((w, h), Image.LANCZOS)); out.save(A / 'skerry.webp', quality=86, method=6); print('skerry.webp', (A / 'skerry.webp').stat().st_size)
