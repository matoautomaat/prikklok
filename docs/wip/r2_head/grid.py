import sys; from PIL import Image
o,w,h,per,k,*f=sys.argv[1:]; w,h,per=int(w),int(h),int(per); c=[]
for q in f:
    im=Image.open(q).convert('RGB'); c+=[im.crop((x,0,x+w,h)) for x in range(0,im.width,w)]
n=-(-len(c)//per); G=Image.new('RGB',(w*per,h*n)); [G.paste(i,((j%per)*w,(j//per)*h)) for j,i in enumerate(c)]; k=float(k); G.resize((int(G.width*k),int(G.height*k)),Image.LANCZOS).save(o,quality=88); print(G.size,len(c))
