import sys; from PIL import Image
l=[Image.open('shots/'+f+'.png').convert('RGB') for f in sys.argv[2:]]; h=700; l=[i.resize((int(i.width*h/i.height),h)) for i in l]; o=Image.new('RGB',(sum(i.width+6 for i in l),h)); x=0
for i in l: o.paste(i,(x,0)); x+=i.width+6
o.save('shots/'+sys.argv[1]+'.jpg',quality=85)
