# The sheet of all 17 painted stills. python3 sheet.py <folder with the pictures of the others> <folder with ours> <out.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps
o, m, out = sys.argv[1:]
L = [('1 leaf', o + '/painted-leaf.webp'), ('2 drop', o + '/painted-drop.webp'), ('3 crown', m + '/03-crown.jpg'), ('4 pond', m + '/04-pond.jpg'), ('5 colour runs', m + '/05-colour-runs.jpg'), ('6 bud', o + '/painted-bud-open.webp'), ('7 window', m + '/07-window.jpg'), ('8 hill', m + '/08-hill.jpg'), ('9 opens in a drop', o + '/painted-morning.webp'), ('9 whole forest', m + '/09-whole-forest.jpg'), ('10 bark', o + '/painted-bark.webp'), ('11 deer', o + '/11-deer.jpg'), ('12 kingfisher', o + '/12-kingfisher.jpg'), ('13 she sings', o + '/13-she-sings.jpg'), ('14 gate', m + '/14-gate.jpg'), ('15 glide', o + '/15-glide.jpg'), ('16 hand', o + '/16-her-hand.jpg'), ('17 last', m + '/17-last.jpg')]
w, h = 800, 370; S = Image.new('RGB', (3 * w + 40, 6 * (h + 10) + 10), '#0b1020'); d = ImageDraw.Draw(S)
for i, (t, f) in enumerate(L): x, y = 10 + i % 3 * (w + 10), 10 + i // 3 * (h + 10); S.paste(ImageOps.fit(Image.open(f).convert('RGB'), (w, h), Image.LANCZOS), (x, y)); d.text((x + 12, y + h - 30), t, fill='white', stroke_fill='#0b1020', stroke_width=3, font=ImageFont.load_default(20))
S.save(out, quality=88)
