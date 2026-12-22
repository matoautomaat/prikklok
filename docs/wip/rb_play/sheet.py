import sys; from PIL import Image
ims=[Image.open(f'shots/{n}').convert('RGB') for n in sys.argv[2].split(',')]; h=int(sys.argv[3]) if len(sys.argv)>3 else 700
ims=[i.resize((int(i.width*h/i.height),h)) for i in ims]; o=Image.new('RGB',(sum(i.width+4 for i in ims),h)); x=0
for i in ims: o.paste(i,(x,0)); x+=i.width+4
o.save('shots/'+sys.argv[1],quality=85)
