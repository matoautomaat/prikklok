import sys
from PIL import Image
# sheet.py out.png w a.png b.png ... : small pictures next to each other
out,w,*fs=sys.argv[1:]; w=int(w); ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
W=sum(i.width for i in ims)+4*(len(ims)-1); H=max(i.height for i in ims); s=Image.new('RGB',(W,H),(255,255,255)); x=0
for i in ims: s.paste(i,(x,0)); x+=i.width+4
s.save(out)
