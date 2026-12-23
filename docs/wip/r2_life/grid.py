import sys
from PIL import Image
out,*f=sys.argv[1:]; I=[Image.open('shots/'+q).convert('RGB') for q in f]; w,h=I[0].size; n=2 if len(I)>1 else 1; G=Image.new('RGB',(w*n,h*((len(I)+n-1)//n)))
for i,q in enumerate(I): G.paste(q,(i%n*w,i//n*h))
G.save('shots/'+out)
