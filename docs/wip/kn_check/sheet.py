import sys; from PIL import Image, ImageDraw
out,w,cols,*n=sys.argv[1:]; w=int(w); cols=int(cols); L=[]
for k in n:
    im=Image.open(f'/tmp/claude-0/s/315604982439/scratchpad/kn_check/shots/{k}.jpg').convert('RGB'); im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS); ImageDraw.Draw(im).text((4,im.height-14),k,fill='yellow'); L.append(im)
h=max(i.height for i in L); r=(len(L)+cols-1)//cols; s=Image.new('RGB',(cols*w,r*h))
for i,im in enumerate(L): s.paste(im,(i%cols*w,i//cols*h))
s.save(f'/tmp/claude-0/s/315604982439/scratchpad/kn_check/{out}.jpg',quality=85)
