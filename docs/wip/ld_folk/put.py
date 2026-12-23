# python put.py out.jpg a b c (names without number): all frames under each other
import sys, glob
from PIL import Image
f=[x for n in sys.argv[2:] for x in sorted(glob.glob(n+'_[0-9].ppm'))]; im=[Image.open(x) for x in f]; w=max(i.width for i in im); o=Image.new('RGB',(w,sum(i.height for i in im))); y=0
for i in im: o.paste(i,(0,y)); y+=i.height
o.save(sys.argv[1],quality=88)
