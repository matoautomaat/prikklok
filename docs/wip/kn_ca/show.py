import sys; from PIL import Image
S='/tmp/claude-0/s/315604982439/scratchpad/'
for i,n in enumerate(sys.argv[1:],1): im=Image.open(f'{S}kn_ca/shots/{n}.jpg'); im.save(f'{S}kn/show/animals_{i}.png'); print(i,n,im.size)
