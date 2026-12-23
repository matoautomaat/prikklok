import sys; from PIL import Image
o,w,*f=sys.argv[1:]; w=int(w); im=[Image.open(x).convert('RGB') for x in f]; im=[i.resize((w,int(i.height*w/i.width))) for i in im]; n=min(len(im),int(1900/w)); r=-(-len(im)//n); h=max(i.height for i in im)
s=Image.new('RGB',(n*w,r*h)); [s.paste(i,(k%n*w,k//n*h)) for k,i in enumerate(im)]; s.save(o,quality=85)
