# makes the new head_hair.py out of the old one: hairdos as volumes, hats and small things stay
p='/home/user/prikklok-r2/art/sky/crowd_parts/head_hair.py'; t=open('/tmp/claude-0/s/315604982439/scratchpad/r2_head/old_0325/head_hair.py').read()
i=t.index('def lathe('); j=t.index('def hijab('); k=t.index('def glasses('); n=t.index('STYLE = dict(')
open(p,'w').write(open('/tmp/claude-0/s/315604982439/scratchpad/r2_head/new_do.py').read()+t[i:j]+open('/tmp/claude-0/s/315604982439/scratchpad/r2_head/new_hijab.py').read()+t[k:n]+t[n:])
