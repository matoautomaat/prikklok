import sys
from PIL import Image
o=sys.argv[1]; L=[Image.open(n+'.png').convert('RGB').resize((390,844)) for n in sys.argv[2:]]; s=Image.new('RGB',(390*len(L),844)); [s.paste(i,(390*k,0)) for k,i in enumerate(L)]; s.save(o,quality=84)
