import sys; from PIL import Image
o, *f = sys.argv[1:]; I = [Image.open(q).convert('RGB') for q in f]; c = 3 if len(I) > 4 else 2; w, h = I[0].size; W = Image.new('RGB', (w*c, h*((len(I)+c-1)//c))); [W.paste(i, ((n % c)*w, (n//c)*h)) for n, i in enumerate(I)]; W.thumbnail((2000, 2000)); W.save(o, quality=88)
