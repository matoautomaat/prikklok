# python3 mk.py out.jpg prefix : all strips with that prefix two beside each other
import glob,sys
from PIL import Image
l=[Image.open(f) for f in sorted(glob.glob('shots/'+sys.argv[2]+'_*.jpg')) if not f.endswith('sheet.jpg')]
l=[i.crop((0,60,i.width,i.height-110)) for i in l]
w=max(i.width for i in l); h=l[0].height; n=(len(l)+1)//2; s=Image.new('RGB',(2*w,n*h))
for k,i in enumerate(l): s.paste(i,((k%2)*w,(k//2)*h))
if s.width>1500: s=s.resize((1500,int(s.height*1500/s.width)))
s.save('shots/'+sys.argv[1],quality=86)
