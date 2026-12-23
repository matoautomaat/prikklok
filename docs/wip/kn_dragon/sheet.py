import sys; from PIL import Image
# sheet.py out.png width a b c : pictures next to each other
import os; d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots'); w=int(sys.argv[2]); I=[Image.open(f'{d}/{n}.png').convert('RGB') for n in sys.argv[3:]]; I=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) for i in I]; per=max(1,900//w); rows=[I[k:k+per] for k in range(0,len(I),per)]; o=Image.new('RGB',(max(sum(i.width for i in r) for r in rows),sum(max(i.height for i in r) for r in rows))); y=0
for r in rows:
    x=0
    for i in r: o.paste(i,(x,y)); x+=i.width
    y+=max(i.height for i in r)
o.save(f'{d}/{sys.argv[1]}')
