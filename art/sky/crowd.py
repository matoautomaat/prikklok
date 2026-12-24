"""WOLKENTUIN - everybody in CHEN'S GARDEN: 17 guests and 5 who work there, as figures of the game. Made in code only.
  python art/sky/crowd.py [who ...]    writes web/sky/assets/crowd.pack (shapes) and crowd.webp, crowd_s.webp (pictures; the small one for phones)
crowd_parts/: body_list (how tall, which skin), body_kit (rings and brush), cloth (what clothes are made of), cloth_who (who wears what),
head*, hair*, face_paint (heads), out (puts them together). How it fits together for the game: bones and rest places in the extras of the pack:
  bones = [[name, parent, x, y, z]]   people = { g04: { size, cm, rest: [[x y z] per bone], eye, mouth, lap, sit, skirt } }   white = [u, v]
One mesh per person (g04) and a light one for far away (g04~). Colour of a point = shade (use as it is), its fourth number = cloth 1, shine .8, skin .6."""
import os, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/crowd_parts', HERE + '/people_parts', HERE]; DST = os.path.join(HERE, '..', '..', 'web', 'sky', 'assets')
DST = os.environ.get('CROWD_OUT', DST)
import numpy as np
from concurrent.futures import ProcessPoolExecutor
def kit(): # the fast sums in C (people_parts/kit.c), made on the spot in a folder of its own
    d = os.path.join(tempfile.gettempdir(), 'crowd_kit'); os.makedirs(d, exist_ok=True); os.chdir(d)
    if not os.path.exists('kit.so') or os.path.getmtime('kit.so') < os.path.getmtime(f'{HERE}/people_parts/kit.c'): os.system(f'cc -O3 -shared -fPIC -o kit.{os.getpid()}.so "{HERE}/people_parts/kit.c" -lm && mv kit.{os.getpid()}.so kit.so')
def one(who, size=None):
    kit(); import out; near = out.finish(out.person(who)); return who, near | dict(paint=None), out.finish(out.person(who, True)) | dict(paint=None), out.cell(near, size)
def main(only):
    os.environ['CROWD_FINE'] = '1' # hands with a thumb that moves, a jaw (crowd_parts/hands.py)
    from body_list import IDS, WHO, SHEET, SLOT, slot
    from body_kit import bones, NAMES
    from tight import write
    from PIL import Image
    keep = os.path.join(tempfile.gettempdir(), 'crowd_kit', 'made.npy'); R = {}
    if only and os.path.exists(keep): R = np.load(keep, allow_pickle=True).item()
    with ProcessPoolExecutor(4) as pool:
        for who, a, b, c in pool.map(one, only or IDS): R[who] = (a, b, c); print(who, 'near', len(a['F']), 'of which body', int((a['F'].max(1) < a['nb']).sum()), '| light', len(b['F']), flush=True)
    os.makedirs(os.path.dirname(keep), exist_ok=True); np.save(keep, R, allow_pickle=True); sheet = np.ones((SHEET, SHEET, 3)) * .5; parts, people = [], {}; WHITE = (2040, 2044)
    for who in [w for w in IDS if w in R]:
        x, y = slot(IDS.index(who)); sheet[y:y + SLOT[1], x:x + SLOT[0]] = R[who][2]
        for e, q in zip(('', '~'), R[who]):
            W = q['W']; i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w[w < .02] = 0; o = np.lexsort((np.arange(len(W)),)); parts.append(dict(name=who + e, V=q['V'], N=q['N'], U=(q['U'] * SLOT + (x, y)) / SHEET, F=q['F'], J=i * (w > 0), W=w, C=np.clip(q['C'], 0, 1)))
        q = R[who][0]; I = WHO[who]; people[who] = dict(size=I['size'], cm=I['cm'], rest=np.round(q['rest'], 4).tolist(), eye=np.round(q['eye'], 4).tolist(), mouth=np.round(q['mouth'], 4).tolist(), lap=round(float(q['rest'][10][1]), 4), sit=.10, **({'skirt': True} if who in ('g02', 'g05', 'g08', 'g14', 'g15', 'g17', 's1') else {}))
    sheet[WHITE[1] - 6:, WHITE[0] - 6:] = 1; extras = dict(bones=[[n, p, *np.round(q, 4).tolist()] for n, p, q in bones()], people=people, white=[WHITE[0] / SHEET, WHITE[1] / SHEET]); write(parts, extras, f'{DST}/crowd.pack')
    if os.environ.get('CROWD_GLB'): from pack3d import pack; pack(parts, extras, os.environ['CROWD_GLB']) # the same as a plain GLB, to look at in another program
    im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1'))
    for n, size, most in (('crowd', SHEET, 300), ('crowd_s', SHEET // 2, 150)):
        for quality in (88, 84, 80, 76, 72, 68, 64, 58, 50):
            (im if size == SHEET else im.resize((size, size), Image.LANCZOS)).save(f'{DST}/{n}.webp', 'WEBP', quality=quality, method=6)
            if os.path.getsize(f'{DST}/{n}.webp') <= most * 1000: break
        print(n, size, 'quality', quality, os.path.getsize(f'{DST}/{n}.webp') // 1000, 'kB')
if __name__ == '__main__': main(sys.argv[1:])
