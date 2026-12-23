# rows of strips under each other: rows.py out scale a b c
import sys
from PIL import Image
out,k,*f=sys.argv[1:]; I=[Image.open('shots/'+q+'.jpg').convert('RGB') for q in f]; w=max(i.size[0] for i in I); h=sum(i.size[1] for i in I); G=Image.new('RGB',(w,h)); y=0
for i in I: G.paste(i,(0,y)); y+=i.size[1]
k=float(k); G.resize((int(w*k),int(h*k)),Image.LANCZOS).save('shots/'+out+'.png')
