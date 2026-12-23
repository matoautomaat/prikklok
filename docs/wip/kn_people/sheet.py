import sys
from PIL import Image
o=sys.argv[1];fs=sys.argv[2:];ims=[Image.open(f).convert('RGB') for f in fs];W=300;h=650
s=Image.new('RGB',(W*len(ims),h))
for i,m in enumerate(ims): s.paste(m.resize((W,h)),(i*W,0))
s.save(o,quality=85)
