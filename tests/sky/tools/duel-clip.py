#!/usr/bin/env python3
"""Cuts a film of duel.cjs (--film 1) into a short clip, picture and sound together. Needs ffmpeg.
   python3 tests/sky/tools/duel-clip.py <folder> <out.mp4> enter:4.5 8:12.5 18:23 ...
   enter:4.5 = the last 4.5 seconds of the entrance; a:b = second a to b of the fight. --list: what happened when."""
import json, os, subprocess, sys
D, rest = sys.argv[1], sys.argv[2:]
F = json.load(open(f'{D}/film.json')); E = [f for f in F if f[2] == 'enter']; B = [f for f in F if f[2] == 'fight']
if rest[0] == '--list':
    L = {q['n']: q for q in json.load(open(f'{D}/log.json'))}; n0 = B[0][3]; was = None; at = lambda n: next((i for i, f in enumerate(B) if f[3] >= n), len(B)) / 24  # a picture of the clock may hold more than one step of the page
    for n in sorted(L):
        q = L[n]; st = (q.get('st') or [None, None])[:2]; ev = [e for e in q['ev'] if e.split('>')[0] in ('perfect', 'hurt', 'knock', 'phase', 'win')]
        if n >= n0 and (st != was or ev): print(round(at(n), 2), *[s for s in st if s], *ev, q.get('hp'))
        if n >= n0: was = st
    print('pictures of the fight:', len(B), '=', len(B) / 24, 's'); sys.exit()
out, cuts, take = rest[0], rest[1:], []
for c in cuts:
    a, b = c.split(':'); take.append(E[-round(float(b) * 24):] if a == 'enter' else B[round(float(a) * 24):round(float(b) * 24)])
with open(f'{D}/list.txt', 'w') as f:
    for t in take:
        for q in t: f.write(f"file '{os.path.abspath(D)}/film/{q[0]:04d}.jpg'\nduration {1 / 24:.6f}\n")
G = []  # every piece of sound fades in and out a moment, so that a cut does not click
for i, t in enumerate(take):
    s = len(t) / 24; a = max(0, t[0][1] - 1 / 24); last = i == len(take) - 1; G.append(f'[1:a]atrim={a:.4f}:{a + s:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.06,afade=t=out:st={s - (.9 if last else .08):.4f}:d={0.9 if last else 0.08}[a{i}]')
G.append(''.join(f'[a{i}]' for i in range(len(take))) + f'concat=n={len(take)}:v=0:a=1[a]')
S = sum(map(len, take)) / 24
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{D}/list.txt', '-i', f'{D}/film.wav', '-filter_complex', ';'.join(G), '-map', '0:v', '-map', '[a]', '-vf', f'fps=24,fade=t=out:st={S - .5:.3f}:d=0.5', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', f'{S:.3f}', out], check=True)
print(out, round(S, 2), 's', round(os.path.getsize(out) / 1e6, 2), 'MB')
