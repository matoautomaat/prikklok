# The edit of film 2. python3 edit.py <folder with ours, 0224.png ...> <folder with pieces of the others, 13-1119.mp4 ...> <folder with stills> <sound, begins .2 s early> <out.mp4> [end: number of the last picture]
# What is not there yet: the nearest picture of the same shot, or else the still. It says so.
import glob, os, re, shutil, subprocess as sp, sys
from PIL import Image, ImageOps
ours, pieces, stills, sound, out = sys.argv[1:6]; END = int(sys.argv[6]) if len(sys.argv) > 6 else 1727  # 72.0 s: she sings her last word (69.95), then the light stays and the sound goes out in the last 2 s
SHOTS = [('1', 0, 119, 'painted-leaf.webp'), ('2', 120, 223, 'painted-drop.webp'), ('3', 224, 309, ''), ('4', 310, 501, ''), ('5', 502, 580, ''), ('6', 581, 676, 'painted-bud-open.webp'), ('7', 677, 719, ''), ('8', 720, 761, ''), ('9a', 762, 810, 'painted-morning.webp'), ('9', 811, 902, ''), ('10', 903, 981, 'painted-bark.webp'), ('11', 982, 1063, '11-deer.jpg'), ('12', 1064, 1118, '12-kingfisher.jpg'), ('13', 1119, 1245, '13-she-sings.jpg'), ('14', 1246, 1305, ''), ('15', 1306, 1478, '15-glide.jpg'), ('16', 1479, 1595, '16-her-hand.jpg'), ('17', 1596, 1727, '')]
W = os.path.join(os.path.dirname(os.path.abspath(out)), 'work'); shutil.rmtree(W, ignore_errors=True); os.makedirs(W); have = {}
for f in glob.glob(ours + '/[0-9][0-9][0-9][0-9].png'): have[int(os.path.basename(f)[:4])] = f
for f in sorted(glob.glob(pieces + '/*.mp4')):
    a = int(re.search(r'(\d{4})\.mp4$', f)[1]); d = W + '/p%04d' % a; os.makedirs(d); sp.check_call(['ffmpeg', '-loglevel', 'error', '-i', f, '-start_number', str(a), d + '/%04d.png'])
    for g in glob.glob(d + '/*.png'): have[int(os.path.basename(g)[:4])] = g
for n, a, b, s in SHOTS:
    own = [i for i in range(a, b + 1) if i in have]; print('shot %-3s %4d pictures, %4d there%s' % (n, b - a + 1, len(own), '' if len(own) == b - a + 1 else ', the rest filled' if own else ', a still'))
    if not own: ImageOps.fit(Image.open(stills + '/' + s).convert('RGB'), (1280, 592), Image.LANCZOS).save(W + '/s%s.png' % n)
    for i in range(a, b + 1): os.symlink(os.path.abspath(have[min(own, key=lambda q: (abs(q - i), q))] if own else W + '/s%s.png' % n), W + '/f%04d.png' % i)
v = ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '24', '-i', W + '/f%04d.png']; o = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'slower', '-tune', 'animation', '-b:v', '745k', '-maxrate', '2400k', '-bufsize', '4800k', '-g', '48', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-passlogfile', W + '/log']
sp.check_call(v + o + ['-pass', '1', '-an', '-f', 'null', '/dev/null']); sp.check_call(v + ['-ss', '0.2', '-i', sound] + o + ['-pass', '2', '-af', 'afade=t=out:st=%.3f:d=2' % ((END + 1) / 24 - 2), '-c:a', 'aac', '-b:a', '112k', '-t', '%.4f' % ((END + 1) / 24), '-movflags', '+faststart', out]); print(out, round(os.path.getsize(out) / 1e6, 2), 'MB')
