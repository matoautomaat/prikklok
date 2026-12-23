import sys
from PIL import Image
out,w,*fs=sys.argv[1:]; w=int(w); ims=[Image.open('shots/'+f+'.png').convert('RGB') for f in fs]; ims=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in ims]; c=min(len(ims),6); r=(len(ims)+c-1)//c; h=ims[0].height; S=Image.new('RGB',(c*(w+4),r*(h+4)),'white')
for k,i in enumerate(ims): S.paste(i,((k%c)*(w+4),(k//c)*(h+4)))
S.save('shots/'+out+'.jpg',quality=86)
