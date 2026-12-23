import sys; from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); l=[Image.open(p).convert('RGB') for p in sys.argv[4:]]
if l:
    l=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in l]; h=max(i.height for i in l); r=(len(l)+c-1)//c
    s=Image.new('RGB',(c*w+6*(c-1),r*h+6*(r-1)),'white')
    for k,i in enumerate(l): s.paste(i,((k%c)*(w+6),(k//c)*(h+6)))
    s.save(o,quality=85)
