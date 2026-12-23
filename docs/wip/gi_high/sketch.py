from PIL import Image, ImageDraw; import math
W, H = 1500, 760; im = Image.new('RGB', (W, H), '#8493ad'); d = ImageDraw.Draw(im); g = 700; K = 48  # px a metre
for y in range(H): d.line([(0, y), (W, y)], fill=tuple(int(a+(b-a)*y/H) for a, b in zip((52, 64, 98), (176, 186, 196))))
d.rectangle([0, g, W, H], fill='#30343f')
def man(x): d.ellipse([x-6, g-82, x+6, g-68], fill='#f3d9a0'); d.polygon([(x-11, g-66), (x+11, g-66), (x+9, g), (x-9, g)], fill='#f3d9a0')
P = lambda cx, pts: [(cx+x*K, g-y*K) for x, y in pts]; both = lambda cx, pts, c: [d.polygon(P(cx, [(x*s, y) for x, y in pts]), fill=c) for s in (1, -1)]
INK, L = '#0d0f1a', '#ffe98a'; cx = 400  # donderwiek: a mantle with two high peaks, the head low between them
arm = [(0, 5.6), (2.6, 7.6), (5.6, 9.0), (7.4, 8.4)]; both(cx, arm+[(6.2, 6.6), (3, 5.2), (0, 4)], INK)
for i in range(9): a = math.radians(-8-i*11); x0, y0 = 7.3-i*.42, 8.3-i*.2; l = 5.2-i*.22; w = .32; both(cx, [(x0, y0+w), (x0+l*math.cos(a)*.6-w*math.sin(a), y0+l*math.sin(a)*.6+w), (x0+l*math.cos(a), y0+l*math.sin(a)), (x0+l*math.cos(a)*.6, y0+l*math.sin(a)*.6-w), (x0, y0-w)], INK)
for i in range(8): x0, y0 = 4.2-i*.45, 7.6-i*.3; both(cx, [(x0-.3, y0), (x0+.35, y0), (x0+.25, 2.3+.25*(i % 3)), (x0-.05, 1.5+.3*(i % 3))], INK)
d.polygon(P(cx, [(-1.5, 6.6), (1.5, 6.6), (1.25, 3), (0, 1.4), (-1.25, 3)]), fill='#161a2a'); both(cx, [(.4, 3), (1.4, 3), (1.2, .5), (.8, .5)], INK)
for s in (1, -1):
    for t in (-.7, 0, .7): d.polygon(P(cx, [(s*1+t*.4, .6), (s*1+t*1.4, 0), (s*1+t*1.2+.15, 0), (s*1+t*.4+.3, .6)]), fill=INK)
for i in range(7): t = (i-3)/3; d.polygon(P(cx, [(t*.5-.12, 7.2), (t*1.9, 9.4-abs(t)*1.0), (t*.5+.12, 7.2)]), fill=INK)
d.ellipse(P(cx, [(-.85, 7.6), (.85, 5.9)]), fill=INK); d.polygon(P(cx, [(-.42, 6.7), (.42, 6.7), (.2, 5.2), (0, 4.7), (-.2, 5.2)]), fill='#39405c')
both(cx, [(.3, 6.75), (.78, 7.1), (.66, 6.72)], L); d.line(P(cx, [(0, 4.9), (.15, 4.4), (-.12, 4.0), (.1, 3.5), (-.05, 2.7)]), fill=L, width=5); both(cx, [(.05, 4.0), (.5, 4.5), (.12, 3.9)], L); both(cx, [(.05, 3.4), (.45, 3.7), (.1, 3.3)], L)
man(cx-250)
cx = 1120; J, M = '#10161a', '#dfe9ff'  # holle: a mountain of coil, a king of plates, a face that is not there
for r, y, h in ((4.3, 1.5, 1.6), (3.5, 2.7, 1.4)): d.rounded_rectangle(P(cx, [(-r, y), (r, y-h)]), 34, fill=J); [d.line(P(cx, [(x*r/5, y), (x*r/5+.15, y-h)]), fill=M, width=3) for x in range(-4, 5)]
for i in range(5): w = 1.15+i*.28; y = 2.9+i*.62; d.polygon(P(cx, [(-w, y+.62), (w, y+.62), (w-.35, y), (-w+.35, y)]), fill=J); d.line(P(cx, [(-w+.4, y), (w-.4, y)]), fill=M, width=4)
both(cx, [(1.7, 6.6), (3.9, 7.5), (4.3, 6.1), (3.4, 5.2), (1.9, 5.5)], J); both(cx, [(3.1, 5.0), (3.9, 5.2), (3.7, 3.7), (3.2, 3.8)], J); both(cx, [(3.1, 3.5), (3.9, 3.5), (4.3, 2.0), (3.8, 2.7), (3.6, 1.7), (3.4, 2.7), (3.0, 2.0)], J)
d.ellipse(P(cx, [(-1.3, 6.9), (1.3, 6.1)]), fill=M); d.ellipse(P(cx, [(-1.1, 6.75), (1.1, 6.25)]), fill='#7f9ad0')
d.polygon(P(cx, [(-.95, 8.9), (.95, 8.9), (.8, 7.4), (0, 7.0), (-.8, 7.4)]), fill=J); d.polygon(P(cx, [(-.62, 8.5), (.62, 8.5), (.5, 7.5), (0, 7.2), (-.5, 7.5)]), fill='#020308'); both(cx, [(.12, 8.0), (.46, 8.16), (.42, 7.98)], M)
both(cx, [(.8, 8.7), (1.5, 9.4), (2.1, 10.9), (1.0, 9.6), (.6, 9.0)], J); d.polygon(P(cx, [(-1.6, 9.35), (1.6, 9.35), (1.45, 9.1), (-1.45, 9.1)]), fill=J)
for i in range(9): x = (i-4)*.34; d.line(P(cx, [(x, 9.1), (x, 8.0-.12*(i % 2))]), fill='#8fc9b4', width=3)
d.line([(cx+x*K, g-y*K) for x, y in [(3.6, 1), (5.6, 1.6), (6.3, 3.8), (5.6, 6.3), (4.9, 7.6)]], fill=J, width=30); d.polygon(P(cx, [(5.3, 6.9), (4.6, 7.4), (3.2, 9.8), (5.2, 8.3)]), fill='#2b3a3c')
man(cx-330); im.save('/tmp/claude-0/s/315604982439/scratchpad/gi_high/shots/sketch.jpg', quality=85)
