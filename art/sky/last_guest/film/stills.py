import sys, re, subprocess, numpy as np; from PIL import Image
# python3 stills.py video.mp4 out.webp film3.js : one picture for each cut, five beside each other
v, out, js = sys.argv[1:]; C = eval(re.search(r'CUTS = (\[.*?\])', open(js).read()).group(1)); G = 5; W, H = 640, 296; o = Image.new('RGB', (W*G, H*-(-len(C)//G)))
for i, c in enumerate(C):
    n = C[i+1] if i+1 < len(C) else 85; t = c+min(1.6, (n-c)*.6); b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', v, '-frames:v', '1', '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout; o.paste(Image.fromarray(np.frombuffer(b, np.uint8).reshape(H, W, 3)), (i%G*W, i//G*H))
o.save(out, quality=74, method=6); print(o.size)
