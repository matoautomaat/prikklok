import sys
from PIL import Image
out,*f=sys.argv[1:]; h=620; ims=[]
for p in f:
    i=Image.open('shots/'+p+'.png').convert('RGB'); ims.append(i.resize((int(i.width*h/i.height),h)))
W=sum(i.width+4 for i in ims); s=Image.new('RGB',(W,h)); x=0
for i in ims: s.paste(i,(x,0)); x+=i.width+4
s.save('shots/'+out+'.jpg',quality=80)
