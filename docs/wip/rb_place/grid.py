import sys; from PIL import Image
o=sys.argv[1]; c=int(sys.argv[2]); a=[Image.open(f) for f in sys.argv[3:]]; w,h=a[0].size; s=Image.new('RGB',(w*c,h*((len(a)+c-1)//c)))
for n,i in enumerate(a): s.paste(i,(w*(n%c),h*(n//c)))
s.save(o)
