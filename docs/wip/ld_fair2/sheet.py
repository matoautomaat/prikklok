import sys
from PIL import Image
o,*n=sys.argv[1:]; w=300 if len(n)<=6 else 225; h=int(844*w/390)
S=Image.new('RGB',(w*len(n),h))
for i,q in enumerate(n):
    try: S.paste(Image.open(f'shots/{q}.png').convert('RGB').resize((w,h)),(i*w,0))
    except Exception as e: print(q,e)
S.save(o,quality=82)
