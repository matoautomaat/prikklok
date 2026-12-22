import sys; from PIL import Image
o=sys.argv[1]; a=[Image.open(f) for f in sys.argv[2:]]; w=sum(i.width for i in a); s=Image.new('RGB',(w,a[0].height)); x=0
for i in a: s.paste(i,(x,0)); x+=i.width
s.save(o)
