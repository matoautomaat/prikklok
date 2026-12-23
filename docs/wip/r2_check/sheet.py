# python sheet.py out.jpg height a.png b.png ...   side by side
import sys; from PIL import Image
o,h=sys.argv[1],int(sys.argv[2]); l=[Image.open(p).convert('RGB') for p in sys.argv[3:]]; l=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in l]
s=Image.new('RGB',(sum(i.width for i in l)+6*(len(l)-1),h),'white'); x=0
for i in l: s.paste(i,(x,0)); x+=i.width+6
s.save(o,quality=86)
