import sys; from PIL import Image
o,h,*f=sys.argv[1:]; h=int(h); I=[Image.open(x).convert('RGB') for x in f]; I=[i.resize((i.width*h//i.height,h),Image.LANCZOS) for i in I]; W=Image.new('RGB',(sum(i.width for i in I),h)); x=0
for i in I: W.paste(i,(x,0)); x+=i.width
W.save(o,quality=88)
