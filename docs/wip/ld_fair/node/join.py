import sys
from PIL import Image,ImageDraw
F=["wheel_low","wheel_side","wheel_top","caro","swing","gh7","gh12","gh17","gh22","gh27","ghost_me","boats","sailing","calm_me","fast_me","station"];c=8;w=150;h=int(w*844/390)
o=Image.new('RGB',(w*min(c,len(F)),h*((len(F)+c-1)//c)))
for k,f in enumerate(F):
 i=Image.frombytes('RGB',(390,844),open('/tmp/claude-0/s/315604982439/scratchpad/ld_fair/node/'+f+'.raw','rb').read()).resize((w,h),Image.LANCZOS);o.paste(i,(w*(k%c),h*(k//c)));ImageDraw.Draw(o).text((w*(k%c)+4,h*(k//c)+h-14),f,fill=(255,255,255))
o.save('/tmp/claude-0/s/315604982439/scratchpad/ld_fair/shots/v2.jpg',quality=88);print(o.size)