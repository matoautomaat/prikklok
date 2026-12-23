import sys
from PIL import Image
out,k,*f=sys.argv[1:]; I=[Image.open('shots/'+q+'.jpg').convert('RGB') for q in f]; w=sum(i.size[0] for i in I); h=max(i.size[1] for i in I); G=Image.new('RGB',(w,h)); x=0
for i in I: G.paste(i,(x,0)); x+=i.size[0]
k=float(k); G.resize((int(w*k),int(h*k)),Image.LANCZOS).save('shots/'+out+'.png')
