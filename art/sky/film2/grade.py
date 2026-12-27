# Film 2, recorded: the last hand over a picture: haze in the depth, shafts of light out of the sun, bloom, colour. Works on the light itself (linear), then makes the picture.
import numpy as np, bpy
from scipy.ndimage import gaussian_filter as blur, map_coordinates
from PIL import Image
def read(path):
    i = bpy.data.images.load(path, check_existing=False); w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h, w, 4)[::-1, :, :3].copy()
def soft(a, s): return np.stack([blur(a[..., c], s) for c in range(3)], -1)
def shafts(b, at, n=60, reach=.85):  # b: what is bright, at: the sun on the picture (0..1, may lie outside)
    h, w = b.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = at[0] * w, at[1] * h; o = np.zeros_like(b); k = 1.; s = 0.
    for i in range(n): q = 1 - reach * i / n; o += k * map_coordinates(b, [Y + (yy - Y) * q, X + (xx - X) * q], order=1, mode='constant'); s += k; k *= .975
    return o / s
def tone(x):  # a soft shoulder that keeps the colour
    x = np.maximum(x, 0); l = (x * [.25, .62, .13]).sum(-1, keepdims=True); m = l * (1 + l / 5.) / (1 + l); y = x * (m / np.maximum(l, 1e-5)); over = np.maximum(y - .86, 0); return np.where(y > .86, .86 + .14 * (1 - np.exp(-over / .14)), y)
def finish(rgb, z, out, expo=1., sun=(.3, -.1), haze=.5, hazecol=(1., .93, .70), ray=.5, bloom=.10, sat=1.12, warm=1., size=None, night=0.):
    h, w = z.shape; s = h / 590; f = np.clip(z, 0, 1) ** .8 * haze; yy, xx = np.mgrid[0:h, 0:w]; d = np.hypot((xx / w - sun[0]) * w / h, yy / h - sun[1]); near = np.exp(-d * 1.5)
    c = rgb * expo; hazecol = np.array(hazecol) * (1 - night) + np.array((.115, .105, .185)) * night; ray *= 1 - .8 * night; hc = hazecol[None, None] * (.62 + 1.7 * near[..., None]); c = c * (1 - f[..., None]) + hc * f[..., None]
    if ray: l = np.clip(c.max(-1) - .75, 0, 2.5) * np.clip(z * 6, 0, 1); r = blur(shafts(blur(l, 1.2 * s), sun), 1.5 * s); c = c + np.array(hazecol) * (r * ray * (.35 + 1.4 * near))[..., None]
    hot = np.clip(c - .95, 0, 6); c = c + bloom * (soft(hot, 3 * s) * 1.0 + soft(hot, 11 * s) * 1.2 + soft(hot, 34 * s) * 1.2)
    y = tone(c); g = (y * [.25, .62, .13]).sum(-1, keepdims=True); y = np.clip(g + (y - g) * sat, 0, 1); p = np.where(y > .0031308, 1.055 * y ** (1 / 2.4) - .055, 12.92 * y); p = p + (p * p * (3 - 2 * p) - p) * .30; v = 1 - .10 * np.clip(np.hypot((xx / w - .5) * 1.5, yy / h - .5) - .35, 0, 1)[..., None]; p = np.clip(p * v, 0, 1)
    im = Image.fromarray((p * 255 + .5).astype(np.uint8)); im = im.resize(size, Image.LANCZOS) if size else im; im.save(out)
