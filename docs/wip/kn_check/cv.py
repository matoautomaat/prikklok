from PIL import Image
S='/tmp/claude-0/s/315604982439/scratchpad/'
for n,f in ((1,'shots/E1.jpg'),(2,'shots/S2b.jpg'),(3,'show3.jpg'),(4,'show4.jpg')):
    im=Image.open(S+'kn_check/'+f).convert('RGB'); print(n,im.size); im.resize((780,1688),Image.LANCZOS).save(S+f'kn/show/life_{n}.png')
