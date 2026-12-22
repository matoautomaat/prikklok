from PIL import Image, ImageDraw
import sys
S='/tmp/claude-0/s/315604982439/scratchpad/resto/'
out=[]
for n in 'CDA':
    i=Image.open(S+f'pano{n}.jpg').convert('RGB').resize((2000,1000)).crop((0,330,2000,700)); d=ImageDraw.Draw(i)
    for a in range(-180,180,10):
        x=(a+180)/360*2000; d.line((x,0,x,8 if a%30 else 20),fill=(255,0,0),width=2)
        if a%30==0: d.text((x+3,2),n+str(a),fill=(255,0,0))
    out.append(i)
W=Image.new('RGB',(2000,370*3))
for k,i in enumerate(out): W.paste(i,(0,370*k))
W.save('pano.jpg',quality=88)
