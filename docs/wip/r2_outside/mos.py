# mos.py out.jpg columns width names...   pictures from shots/ together
import sys; from PIL import Image
D='/tmp/claude-0/s/315604982439/scratchpad/r2_outside/'; out,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(D+'shots/'+n+'.png').convert('RGB') for n in sys.argv[4:]]; I=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in I]; h=max(i.height for i in I); r=-(-len(I)//c); o=Image.new('RGB',(c*(w+6),r*(h+6))); [o.paste(i,((k%c)*(w+6),(k//c)*(h+6))) for k,i in enumerate(I)]; o.save(D+out,quality=88)
