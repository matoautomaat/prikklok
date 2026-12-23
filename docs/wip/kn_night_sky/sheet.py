import sys
from PIL import Image
# sheet.py out.jpg cols width a.png b.png ...
out, cols, w, *f = sys.argv[1:]; cols, w = int(cols), int(w); im = [Image.open(x).convert('RGB') for x in f]; im = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in im]
h = max(i.height for i in im); rows = -(-len(im) // cols); S = Image.new('RGB', (cols * w, rows * h))
for k, i in enumerate(im): S.paste(i, ((k % cols) * w, (k // cols) * h))
S.save(out, quality=88)
