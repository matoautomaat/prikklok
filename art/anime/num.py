import sys,numpy as np
from PIL import Image
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB').resize((480,270)),float)/255;M=a.max(2);m=a.min(2);s=np.where(M>0,(M-m)/np.maximum(M,1e-6),0);h=np.asarray(Image.open(p).convert('HSV').resize((480,270)),float)[...,0]*360/255
    L=a@[.299,.587,.114]*255;c=s>.06;f=lambda x,y:((h>=x)&(h<y)&c).mean()*100
    print(p,'sat %.2f med %d white %.1f%% blue %d violet %d pink %d amber %d dark2%% %d'%(s.mean(),np.median(L),(L>240).mean()*100,f(190,245),f(245,300),(((h>=300)|(h<18))&c).mean()*100,f(18,62),np.percentile(L,2)))
