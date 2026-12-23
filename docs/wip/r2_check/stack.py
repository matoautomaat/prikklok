import sys; from PIL import Image
l=[Image.open('shots/%s.jpg'%n) for n in sys.argv[2:]]; s=Image.new('RGB',(max(i.width for i in l),sum(i.height+6 for i in l)),'white'); y=0
for i in l: s.paste(i,(0,y)); y+=i.height+6
s.save(sys.argv[1])
