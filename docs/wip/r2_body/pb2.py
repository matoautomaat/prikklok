exec(open('/tmp/claude-0/s/315604982439/scratchpad/r2_head/patch3.py').read().split("edit(D+'hair_volume.py'")[0])
edit(D+'cloth.py',[
("r = r * .90; wide = wide * .90 if wide else r * .88;","r = r * .86; wide = wide * .82 if wide else r * .86;"),
("k = k * 1.08; n0 = PALM;","k = k * 1.13; n0 = PALM;"),
])
edit(D+'cloth_who.py',[("O_ = '#6B6443'; TL = leg(.082, .086, .092, .058, stack=.7, deep=.98)","O_ = '#5D5738'; TL = leg(.082, .093, .104, .062, stack=.75, deep=.98)")])
