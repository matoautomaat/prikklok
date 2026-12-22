import sys; from PIL import Image
S='/tmp/claude-0/s/315604982439/scratchpad/cast'
ids=sys.argv[2].split(','); vs=sys.argv[3].split(',') if len(sys.argv)>3 else ['v000','v090','v180']
H=int(sys.argv[4]) if len(sys.argv)>4 else 420
o=Image.new('RGB',(len(ids)*len(vs)*int(H*.62),H),(214,210,204)); x=0
for g in ids:
    for v in vs:
        im=Image.open(f'{S}/{g}/{v}.png').convert('RGBA'); im=im.resize((round(im.width*H/im.height),H)); o.paste(im,(x+int(H*.31)-im.width//2,0),im); x+=int(H*.62)
o.save(sys.argv[1],quality=88)
