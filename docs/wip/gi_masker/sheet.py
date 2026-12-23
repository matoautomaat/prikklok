import sys
from PIL import Image
n=sys.argv[2:]; I=[Image.open(f'p/{i}.png').convert('RGB') for i in n]; h=844; o=Image.new('RGB',(sum(i.width for i in I),h)); x=0
for i in I: o.paste(i,(x,0)); x+=i.width
o.save(sys.argv[1],quality=88)
