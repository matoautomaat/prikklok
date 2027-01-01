# python3 join.py out.mp4 width crf, in a folder with guest2.mp3 (the guest.mp3 of the game), words/ (words.cjs) and full/ (film.cjs with NOWORDS=1): pictures full/ + words + sound -> one film
import sys, json, subprocess, numpy as np; from PIL import Image
out, W, q = sys.argv[1], int(sys.argv[2]), sys.argv[3]; H = round(W*592/1280/2)*2; L = json.load(open('words/lines.json')); P = [np.asarray(Image.open(f'words/{i}.png').convert('RGBa').resize((W, H), Image.LANCZOS)).astype(np.float32) for i in range(len(L))]
a = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-ss', '0.2', '-i', 'guest2.mp3', '-t', '85', '-c:v', 'libx264', '-preset', 'slow', '-crf', q, '-x264-params', 'aq-mode=3', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'hqdn3d=1.2:1.2:4:4,scale=out_color_matrix=bt709', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]
p = subprocess.Popen(a, stdin=subprocess.PIPE); lum = []
for n in range(2040):
    t = n/24; im = np.asarray(Image.open(f'full/f{n:05d}.jpg').convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.float32); lum.append(im.mean())
    for l, w in zip(L, P):
        if l['from'] <= t < l['to']: k = min(1, max(0, (t-l['from'])/.35))*min(1, max(0, (l['to']-t)/.3)); im = im*(1-w[..., 3:]/255*k)+w[..., :3]*k
    p.stdin.write(np.clip(im+.5, 0, 255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); d = np.abs(np.diff(lum)); print('brightest mean', round(max(lum), 1), 'jumps over 12:', [(round((i+1)/24, 2), round(float(d[i]), 1)) for i in np.where(d > 12)[0]])
