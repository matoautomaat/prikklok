import sys
from PIL import Image
out,cols,w,*fs=sys.argv[1:]; cols=int(cols); w=int(w); ims=[]
for f in fs:
    i=Image.open(f).convert('RGB'); i=i.resize((w,int(i.height*w/i.width))); ims.append(i)
h=max(i.height for i in ims); r=-(-len(ims)//cols); S=Image.new('RGB',(w*cols,h*r))
for k,i in enumerate(ims): S.paste(i,(k%cols*w,k//cols*h))
S.save(out,quality=85)
