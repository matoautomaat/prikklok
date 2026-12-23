"""CLOUD GARDEN - the two couriers, their clothes and their paper umbrellas, for web/sky/people.js.

    python people.py <folder with lan.glb and bo.glb> [--work folder] [--draft] [--from step]     (python with bpy and Pillow, a C compiler; about 12 minutes)
Out: web/sky/assets/people.pack (shapes, bones, weights) and web/sky/assets/people/*.webp (pictures).
The raw shapes are lumps of a million points made after our own drawings: nothing of them is used as it is. The steps, in people_parts/:
    raw km cls      points, colours, and what every point is made of (skin, hair, the green of the sash ...)
    pre parts split fewer points; head, hair, body, scarf, gourd and lid apart, holes closed
    warp            from the pose of the drawing to the bones of rig.py, with weights
    low             the light shapes: hands, folds and hems keep their triangles. head.py makes a clean head, own.py what hangs loose
    atlas           the map: charts without a seam in sight, packed in one square
    bake            colours and folds from the raw shape to the map; hem.py corrects what was painted in the wrong place
    paint           clean colour areas, painted folds, embroidery; once for every palette (out). facepaint: eight faces. silk: six umbrellas
    skin            bones for hair, braid, sash, bell, scarf, gourd and skirt; the umbrella; writes the pack
Every step reads and writes files in the work folder, so with the same --work a later step can be done again: --from paint.
The map of the clothes comes out a little different every time: the pack and the pictures of one run belong together.
"""
import os, subprocess, sys, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__)); PARTS = os.path.join(HERE, 'people_parts')
STEPS = [('raw', 'raw lan', 'raw bo'), ('km', 'km'), ('cls', 'cls'), ('pre', 'pre lan', 'pre bo'), ('parts', 'parts'), ('split', 'split lan bo'), ('warp', 'warp'), ('low', 'low'),
         ('atlas', 'atlas lan 0', 'atlas lan 1', 'atlas bo 0', 'atlas bo 1'), ('bake', 'bake lan {ssn}', 'bake bo {ssn}'), ('paint', 'facepaint', 'silk', 'out lan', 'out bo', 'out faces,silk'), ('skin', 'skin')]
def main(a):
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    work = os.path.abspath(opt('--work') or tempfile.mkdtemp(prefix='people-')); os.makedirs(work, exist_ok=True); first = opt('--from', 'raw'); env = {**os.environ, 'PEOPLE_RAW': os.path.abspath(a[0]), 'PYTHONPATH': PARTS, 'PYTHONDONTWRITEBYTECODE': '1'}
    for n in ('kit', 'qem'): subprocess.run([os.environ.get('CC', 'cc'), '-O3', '-shared', '-fPIC', '-o', f'{work}/{n}.so', f'{PARTS}/{n}.c', '-lm'], check=True)
    on = False
    for name, *runs in STEPS:
        on |= name == first
        for r in runs if on else (): # each step is its own program: Blender keeps its memory otherwise
            t = time.time(); f, *x = r.format(ssn=1 if '--draft' in a else 2).split(); subprocess.run([sys.executable, f'{PARTS}/{f}.py', *x], cwd=work, env=env, check=True); print(f'== {f} {" ".join(x)}: {time.time() - t:.0f} s', flush=True)
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(sys.argv[1:])
