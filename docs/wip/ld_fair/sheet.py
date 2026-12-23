import sys, glob, os
from PIL import Image, ImageDraw
n=sys.argv[1]; per=int(sys.argv[2]) if len(sys.argv)>2 else 5; W=int(sys.argv[3]) if len(sys.argv)>3 else 178
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots'); fs=sorted(glob.glob(f'{d}/s_{n}/*.png')); ims=[Image.open(f).convert('RGB') for f in fs]
h=int(ims[0].height*W/ims[0].width); rows=-(-len(ims)//per); o=Image.new('RGB',(per*W,rows*h))
for i,(f,im) in enumerate(zip(fs,ims)):
    im=im.resize((W,h),Image.LANCZOS); ImageDraw.Draw(im).text((4,h-14),os.path.basename(f)[4:-4],fill='white',stroke_width=2,stroke_fill='black'); o.paste(im,(i%per*W,i//per*h))
o.save(f'{d}/sheet_{n}.jpg',quality=86); print(o.size)
