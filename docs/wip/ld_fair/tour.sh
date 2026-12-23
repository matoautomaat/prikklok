#!/bin/bash
# tour.sh "query" name steps.txt [columns] [width of one] : one visit, many pictures (each step "name: js"; "-name" makes no picture) -> shots/name.jpg
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-lands; rm -f $S/ld_fair/shots/$2.list
PORT=8147 NODE_PATH=/opt/node22/lib/node_modules bash $S/slot_low.sh timeout 200 node $S/ld_fair/tour.cjs "$1" "$2" "$3" ${W:-390} ${H:-844}
$S/blend/bin/python - "$2" ${4:-5} ${5:-180} <<'P'
import sys, os
from PIL import Image, ImageDraw
n, c, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); D = '/tmp/claude-0/s/315604982439/scratchpad/ld_fair/shots/'; l = open(D + n + '.list').read().split(); I = [Image.open(D + f).convert('RGB') for f in l]; h = int(I[0].height * w / I[0].width); o = Image.new('RGB', (w * min(c, len(I)), h * ((len(I) + c - 1) // c)))
for k, i in enumerate(I): o.paste(i.resize((w, h), Image.LANCZOS), (w * (k % c), h * (k // c))); ImageDraw.Draw(o).text((w * (k % c) + 4, h * (k // c) + h - 14), l[k][len(n) + 1:-4], fill=(255, 255, 255))
o.save(D + n + '.jpg', quality=86); print(o.size)
P
