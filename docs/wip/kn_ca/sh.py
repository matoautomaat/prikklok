# sh.py out cols width files...
import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f'shots/{f}.jpg') for f in sys.argv[4:]]; I=[i.resize((w,i.height*w//i.width)) for i in I]; h=max(i.height for i in I); r=-(-len(I)//c); W=Image.new('RGB',(c*(w+4),r*(h+4)))
for k,i in enumerate(I): W.paste(i,((k%c)*(w+4),(k//c)*(h+4)))
W.save(f'shots/{o}.jpg',quality=88)
