# python strip.py out.jpg cols width a.jpg b.jpg ... or name (a strip)
import sys, os
from PIL import Image
out, cols, width = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); f = []
for a in sys.argv[4:]: f += [a] if a.endswith('.jpg') else [f'{a}_{i}.jpg' for i in range(int(open(a + '.n').read()))]
im = [Image.open(x).convert('RGB') for x in f]; w = width // cols; im = [i.resize((w, i.height * w // i.width), Image.LANCZOS) for i in im]; h = max(i.height for i in im); rows = -(-len(im) // cols); o = Image.new('RGB', (w * cols, h * rows)); [o.paste(m, (i % cols * w, i // cols * h)) for i, m in enumerate(im)]; o.save(out, quality=88)
