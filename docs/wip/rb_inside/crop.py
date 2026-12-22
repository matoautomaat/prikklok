from PIL import Image
P='/tmp/claude-0/s/315604982439/scratchpad/rb_place/shots/in_g%d.png'; a=[Image.open(P%i).convert('RGB') for i in (1,2,3,4)]; w,h=a[0].size; print(w,h)
c=[i.crop((0,int(h*.35),w,int(h*.72))).resize((480,int(480*h*.37/w))) for i in a[:3]]+[a[3].crop((int(w*.6),int(h*.5),w,int(h*.8))).resize((480,int(480*h*.3/(w*.4))))]
H=max(i.height for i in c); o=Image.new('RGB',(1920,H)); [o.paste(i,(k*480,0)) for k,i in enumerate(c)]; o.save('/tmp/claude-0/s/315604982439/scratchpad/rb_inside/v6.jpg',quality=85)
