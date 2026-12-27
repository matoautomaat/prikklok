# The drawings of the story book: a picture taken in the game (own scene, own figures) turned into ink and water colour on paper.
#   python3 art/sky/tales_pages.py <dir with pg_<id>.jpg, 4:3>   ->  web/sky/assets/tales/<id>.webp
import sys, os, numpy as np
from PIL import Image, ImageFilter, ImageOps, ImageEnhance
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/sky/assets/tales'); W, H = 640, 480
CROP = dict(sea=(.27, .09, .72), apple=(.12, .10, .84), soldier=(.10, .08, .80), frog=(.25, .14, .75), ice=(.10, .10, .84), archer=(.18, .10, .80), thorn=(.05, .10, .82), reader=(.02, .08, .88), carpet=(.04, .10, .84), braid=(.08, .08, .84)) # left, top, how much of it
def noise(n, seed): r = np.random.default_rng(seed); return np.asarray(Image.fromarray((r.random((n * 3 // 4, n)) * 255).astype('u1')).resize((W, H), Image.BICUBIC), float) / 255
def page(src, name):
    im = Image.open(src).convert('RGB'); x, y, k = CROP.get(name, (0, 0, 1)); im = im.crop((int(x * im.width), int(y * im.height), int(min(1, x + k) * im.width), int(min(1, y + k) * im.height)))
    im = ImageOps.fit(im, (W, H), Image.LANCZOS); im = ImageOps.autocontrast(im, cutoff=(1, 1), preserve_tone=True); g = im.convert('L').filter(ImageFilter.GaussianBlur(.8)); a = np.asarray(g, float); b = np.asarray(g.filter(ImageFilter.GaussianBlur(2.2)), float)
    ink = np.clip((b - a - 3.5) / 20, 0, 1) * .85; soft = im.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.ModeFilter(5)); soft = ImageEnhance.Color(soft).enhance(1.08); c = np.asarray(soft, float) / 255
    c = c ** .82; paper = np.array([.984, .953, .878]); wash = .80 + .16 * noise(14, 3) + .08 * noise(90, 4); c = paper * (1 - wash[..., None]) + c * paper * 1.02 * wash[..., None] # the paint lies unevenly and the paper shines through
    c = c * (1 - ink[..., None]) + np.array([.25, .19, .24]) * ink[..., None]
    yy, xx = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(xx, W - 1 - xx) / 60, np.minimum(yy, H - 1 - yy) / 60) + .55 * (noise(24, 5) - .5) + .25 * (noise(80, 6) - .5); m = np.clip(e * 1.8 - .1, 0, 1)[..., None]; m = m * m * (3 - 2 * m) # an edge of loose brush strokes
    Image.fromarray((np.clip(paper * (1 - m) + c * m, 0, 1) * 255).astype('u1')).save(os.path.join(OUT, name + '.webp'), quality=74, method=6)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(os.listdir(sys.argv[1])):
        if f.startswith('pg_') and f.endswith('.jpg'): page(os.path.join(sys.argv[1], f), f[3:-4])
