# Joins colour and alpha of one picture into a see-through PNG (straight alpha) and makes it the asked size. Made smaller while colour is multiplied by alpha, so no dark or light edge appears.
import os, sys
import numpy as np
from PIL import Image
out, n, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
raw = [os.path.join(out, f'raw_{n}_{i}.png') for i in range(7)]; raw = [f for f in raw if os.path.exists(f)]
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
small = lambda x: np.asarray(Image.fromarray(x.astype(np.float32)).resize((w, h), Image.BOX if x.shape == (h * 2, w * 2) else Image.LANCZOS))
def join(col, alp, name):
    c = lin(np.asarray(Image.open(col).convert('RGB'), np.float32) / 255); a = np.asarray(Image.open(alp).convert('L'), np.float32) / 255
    A = np.clip(small(a), 0, 1); C = np.stack([small(c[..., i] * a) for i in range(3)], -1) / np.maximum(A, 1e-4)[..., None]
    Image.fromarray((np.dstack([np.clip(srgb(np.clip(C, 0, 1)), 0, 1), A]) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(out, f'{name}{n}.png'))
join(raw[0], raw[1], 'her'); join(raw[3], raw[4], 'front')
if len(raw) > 5: join(raw[5], raw[6], 'mirror'); f = os.path.join(out, f'mirror{n}.png'); Image.open(f).transpose(Image.FLIP_TOP_BOTTOM).save(f)  # her reflection in still water
# front: the flowers and petals before the lens, out of focus
Image.open(raw[2]).convert('RGB').resize((w, h), Image.BOX).save(os.path.join(out, f'glow{n}.png'))
for f in raw: os.remove(f)
