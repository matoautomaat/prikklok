import sys
from PIL import Image
D='/tmp/claude-0/s/315604982439/scratchpad/rb_garden/shots/'; n=sys.argv[1].split(','); ims=[Image.open(D+k+'.png').convert('RGB') for k in n]; w,h=ims[0].size; c=int(sys.argv[2]) if len(sys.argv)>2 else 2; r=-(-len(ims)//c)
W=Image.new('RGB',(w*c,h*r)); [W.paste(i,((k%c)*w,(k//c)*h)) for k,i in enumerate(ims)]; W.thumbnail((1800,1800)); W.save(D+'m.jpg',quality=88)
