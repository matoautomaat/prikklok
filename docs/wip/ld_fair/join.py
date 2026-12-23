import sys, os
from PIL import Image
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots'); o=sys.argv[1]; W=int(sys.argv[2]); ims=[Image.open(f'{d}/{f}').convert('RGB') for f in sys.argv[3:]]; ims=[i.resize((W,int(i.height*W/i.width)),Image.LANCZOS) for i in ims]
s=Image.new('RGB',(W*len(ims),max(i.height for i in ims))); [s.paste(i,(W*k,0)) for k,i in enumerate(ims)]; s.save(f'{d}/{o}',quality=88)
