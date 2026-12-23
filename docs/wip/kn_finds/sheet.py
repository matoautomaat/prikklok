import sys; from PIL import Image
o=sys.argv[1]; w=int(sys.argv[2]); I=[Image.open('shots/'+f).convert('RGB') for f in sys.argv[3:]]
I=[i.resize((w,int(i.height*w/i.width))) for i in I]; n=min(4,len(I)); H=max(i.height for i in I); r=(len(I)+n-1)//n
S=Image.new('RGB',(n*w,H*r))
for k,i in enumerate(I): S.paste(i,(k%n*w,k//n*H))
S.save(o,quality=88)
