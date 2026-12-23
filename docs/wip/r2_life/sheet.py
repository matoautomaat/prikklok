import sys
from PIL import Image
out,k,*names=sys.argv[1:]; rows=[]
for n in names:
    i=Image.open('shots/'+n+'.jpg').convert('RGB'); w,h=i.size; N=12 if w>=3000 else 10; c=w//N
    for a in (0,N//2): rows.append(i.crop((a*c,0,(a+N//2)*c,h)))
W=max(r.size[0] for r in rows); H=sum(r.size[1] for r in rows); G=Image.new('RGB',(W,H)); y=0
for r in rows: G.paste(r,(0,y)); y+=r.size[1]
k=float(k); G.resize((int(W*k),int(H*k)),Image.LANCZOS).save('shots/'+out+'.png')
