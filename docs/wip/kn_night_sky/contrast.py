# python contrast.py picture x,y,r x,y,r ... : lightness (0..100) of round spots, and the ratio between each pair as seen on a phone at half brightness in a lit room (2 % of white comes back from the glass)
import sys, numpy as np
from PIL import Image
im=np.asarray(Image.open(sys.argv[1]).convert('RGB'))/255.; Y=(np.where(im<.04045,im/12.92,((im+.055)/1.055)**2.4)@[.2126,.7152,.0722]); L=lambda v:116*np.cbrt(v)-16 if v>.008856 else 903.3*v
o=[]; print('whole picture: mean L %.1f, 5%% %.1f, 95%% %.1f'%(L(Y.mean()),L(np.percentile(Y,5)),L(np.percentile(Y,95))))
for s in sys.argv[2:]:
    x,y,r=map(int,s.split(',')); p=Y[max(0,y-r):y+r+1,max(0,x-r):x+r+1]; v=float(np.median(p)); o.append(v); print(s,'L %.1f'%L(v))
for i in range(len(o)):
    for j in range(i): a,b=max(o[i],o[j])*.5+.02,min(o[i],o[j])*.5+.02; print(sys.argv[2+j],sys.argv[2+i],'ratio %.2f, dL %.1f'%(a/b,abs(L(o[i])-L(o[j]))))
