import sys
from PIL import Image
out,*f=sys.argv[1:]; im=[Image.open('shots/'+x+'.png').convert('RGB').resize((273,591)) for x in f]; w=Image.new('RGB',(277*len(im),591)); [w.paste(i,(277*k,0)) for k,i in enumerate(im)]; w.save('shots/'+out+'.jpg',quality=88)
