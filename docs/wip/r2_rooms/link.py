"""The overlay: every file of the game as a link, my own files as real copies. Only adds links that are missing."""
import os
R='/home/user/prikklok-r2/web'; O='/tmp/claude-0/s/315604982439/scratchpad/r2_rooms/web'; n=0
for d,ds,fs in os.walk(R):
    if 'node_modules' in d: continue
    o=O+d[len(R):]
    if os.path.islink(o): ds[:]=[]; continue
    os.makedirs(o,exist_ok=True)
    for f in fs:
        if not os.path.lexists(f'{o}/{f}'): os.symlink(f'{d}/{f}',f'{o}/{f}'); n+=1
print('new links',n)
