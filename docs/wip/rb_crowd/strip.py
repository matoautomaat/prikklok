import sys
from PIL import Image
out,*f=sys.argv[1:]; I=[Image.open('shots/'+q).convert('RGB') for q in f]; h=I[0].size[1]; G=Image.new('RGB',(sum(i.size[0] for i in I),h)); x=0
for q in I: G.paste(q,(x,0)); x+=q.size[0]
G.save('shots/'+out)
