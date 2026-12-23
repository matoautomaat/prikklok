# sheet.py out.png height a.png b.png ... : pictures beside each other
import sys, os
from PIL import Image
D = '/tmp/claude-0/s/315604982439/scratchpad/kn_dex/shots/'
out, h, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
im = [Image.open(D + n).convert('RGB') for n in names if os.path.exists(D + n)]
im = [i.resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in im]
W = Image.new('RGB', (sum(i.width + 8 for i in im), h), (40, 40, 40)); x = 0
for i in im: W.paste(i, (x, 0)); x += i.width + 8
W.save(D + out)
