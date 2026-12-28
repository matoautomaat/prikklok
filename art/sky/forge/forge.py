#!/usr/bin/env python3
"""FORGE: one command, one new body for the game. No paid service, no generator.
    /home/user/tools/paintenv/bin/python art/sky/forge/forge.py gong              everything: shape, measuring, paint, pack, pictures
    ... gong --fast          coarse and quick, to look at the shape
    ... gong --from paint    only paint, pack, pictures again   (--from pack, --from look)
    ... gong --light         also a light copy for crowds
    ... gong --game          write the pack into web/sky/assets/beasts of this project (then: node art/sky/files.mjs)
A recipe is a file in made/ (or a path). It has  shape(s)  paint(B)  PACK  and may have SEED CELL SIZE. Work and pictures go to $FORGE_OUT/<name>.
Set by the surroundings: BLENDER, FORGE_LIBS (folders with scipy and PIL for Blender's python), FORGE_PARTS (the private parts library)."""
import os, sys, subprocess, importlib.util, time, argparse, tempfile, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
A = argparse.ArgumentParser(); A.add_argument('recipe'); A.add_argument('--fast', action='store_true'); A.add_argument('--from', dest='start', default='shape', choices=('shape', 'paint', 'pack', 'look')); A.add_argument('--light', action='store_true'); A.add_argument('--game', action='store_true'); A.add_argument('--size', type=int); A.add_argument('--samples', type=int, default=16); A.add_argument('--turns', default='.35,2.5,3.6'); a = A.parse_args()
f = a.recipe if a.recipe.endswith('.py') else f'{HERE}/made/{a.recipe}.py'; id = os.path.basename(f)[:-3]; out = os.environ.get('FORGE_OUT', f'{tempfile.gettempdir()}/forge'); work = f'{out}/{id}'; os.makedirs(work, exist_ok=True); t0 = time.time(); order = ('shape', 'paint', 'pack', 'look'); todo = order[order.index(a.start):]
import scipy, PIL; libs = os.environ.get('FORGE_LIBS') or ':'.join(dict.fromkeys(os.path.dirname(os.path.dirname(m.__file__)) for m in (scipy, PIL))); R = importlib.util.module_from_spec(q := importlib.util.spec_from_file_location('recipe', f)); q.loader.exec_module(R); size = a.size or (512 if a.fast else getattr(R, 'SIZE', 1024)); say = lambda w: print(f'{w}: {time.time()-t0:.0f} s', flush=True)
def run(cmd, **e): subprocess.run(['nice', '-n', '10', *map(str, cmd)], check=True, env={**os.environ, **e})
if 'shape' in todo:
    for g in ('bare.npz', 'bake.npz'): os.path.exists(f'{work}/{g}') and os.remove(f'{work}/{g}')
    run([os.environ.get('BLENDER', '/home/user/tools/blender/blender'), '-b', '--factory-startup', '--python-exit-code', '1', '-P', f'{HERE}/build.py', '--', os.path.abspath(f), work, size, 6 if a.fast else a.samples, int(a.fast)], FORGE_LIBS=libs); say('shape and measuring')
    from paint_clay import clay; clay(work)
if 'paint' in todo: from coat import Coat; B = Coat(work, size); B.done(R.paint(B)); say('paint')
dst = os.path.abspath(f'{HERE}/../../..') if a.game else work; pack = f'{dst}/web/sky/assets/beasts/{id}.pack'
if 'pack' in todo: from packer import pack as p; pack = p(work, dst, id, dict(R.PACK), a.light); say('pack')
node = dict(NODE_PATH=os.environ.get('NODE_PATH', '/opt/node22/lib/node_modules')); run(['node', f'{HERE}/see.cjs', pack, f'{work}/game.jpg', a.turns], **node); say('done'); print(f'{work}/clay.jpg (fine and light shape)  {work}/game.jpg (in the game, three levels below)')
