import re
p='/home/user/prikklok-r2/art/sky/resto_house_tex.py'; t=open(p).read()
def sub(a,b,n=1):
    global t
    assert t.count(a)==n,(a,t.count(a)); t=t.replace(a,b)
i=t.index('def slate():'); j=t.index('def tar():')
t=t[:i]+'''def slate(): # small slates in rows that shift half a stone, blue-grey, each with a thin shadow under it
    R = np.random.default_rng(3); n, r = 64, 10; k = 2; im = Image.new('RGB', (S*k, 256*k)); d = ImageDraw.Draw(im); sx, sy = S*k/n, 256*k/r
    for j in range(r):
        C = [arr('#626974')*(1+R.normal(0, .045))+R.normal(0, 1.6, 3) for _ in range(n)]
        for i in range(-1, n+1):
            c = np.clip(C[i % n], 0, 255); x, y = (i+(j % 2)*.5)*sx, j*sy; q = [(x, y), (x+sx, y), (x+sx, y+sy*.80), (x+sx*.86, y+sy-3), (x+sx*.14, y+sy-3), (x, y+sy*.80)]
            d.polygon([(a, b+5) for a, b in q], fill=rgb('#3E434C')); d.polygon(q, fill=tuple(int(v) for v in c)); d.line([q[0], q[5], q[4], q[3], q[2]], fill=tuple(int(v) for v in c*.80), width=2)
    a = np.asarray(im.resize((S, 256), Image.LANCZOS), float); return a*(1+mixed(256, S, 5, [(7, .05), (40, .05)])[..., None])
'''+t[j:]
sub("row('#8B8A8D', mixed(256, S, 11, [(5, .10), (14, .07), (90, .05)]))","row('#7F848C', mixed(256, S, 11, [(5, .07), (14, .06), (90, .05)]))"); sub("'#737276'","'#686C73'")
sub("row('#D3D6DA', mixed(128, S, 31","row('#BCC5CF', mixed(128, S, 31")
sub("rgb('#6D675D')); d = ImageDraw.Draw(im); y = 0","rgb('#565C58')); d = ImageDraw.Draw(im); y = 0")
sub("['#C9BFA9', '#B5AE9F', '#A9A79F', '#D6CDB9', '#BDA98C']","['#A7ADA6', '#8F978F', '#B9BFB6', '#C6CAC2', '#7F8A86']")
i=t.index('def blind(w, h):'); j=t.index('def door(w, h):')
t=t[:i]+'''def blind(w, h):
    a = arr('#DCDFDC')*(1+mixed(h, w, 71, [(6, .04), (40, .04)])[..., None]); im = Image.fromarray(np.clip(a, 0, 255).astype('u1')).convert('RGBA'); d = ImageDraw.Draw(im); [d.line([(x, 0), (x, h)], fill=(*rgb('#CDD1CF'), 255), width=1) for x in range(6, w, 15)]; d.rectangle([0, h-10, w, h], fill=(*rgb('#C6C9C5'), 255)); d.rectangle([0, h-3, w, h], fill=(*rgb('#9EA3A2'), 255)); return im
'''+t[j:]
i=t.index('def room(w, h):'); j=t.index('def ring(w, h):')
t=t[:i]+'''def room(w, h):
    """what you see through the glass from far, as long as the real rooms are not there: dusk behind glass, tables, chairs, small lamps, and a breath of sky on the pane"""
    im, d = big(w, h, '#2B2324', 2); W, H = im.size; C = lambda c, a=255: (*rgb(c), a); R = np.random.default_rng(9); d.rectangle([0, 0, W, H*.14], fill=C('#4A4442')); d.rectangle([0, H*.14, W, H*.60], fill=C('#33292A')); d.rectangle([0, H*.60, W, H], fill=C('#1F1A1C'))
    for i in range(12): x = (i+.5)/12*W; a = W*.028; d.rectangle([x-a, H*.18, x+a, H*.55], fill=C(['#4B322B', '#3A2B2B', '#573A2F', '#2E2628'][i % 4])); i % 3 == 0 and d.rectangle([x-a*.7, H*.24, x+a*.7, H*.44], fill=C('#6E4A38'))
    for i in range(18):
        x = (i+.3+R.random()*.3)/18*W; y = H*(.66+.05*(i % 3)); s = W*.013; d.rounded_rectangle([x-s, y-H*.16, x+s, y+H*.2], 5, fill=C('#6B6462' if i % 2 else '#4E3B36')); d.rectangle([x+s*.6, y-H*.02, x+s*3.4, y+H*.03], fill=C('#8C7B70')); d.rectangle([x+s*1.8, y+H*.03, x+s*2.2, y+H*.3], fill=C('#2A2223'))
    im = im.filter(ImageFilter.GaussianBlur(2.2)); q = Image.new('RGBA', im.size, (0, 0, 0, 0)); e = ImageDraw.Draw(q)
    for i in range(9): x, y = (i+.35+R.random()*.3)/9*W, H*(.26+.05*(i % 2)); [e.ellipse([x-r, y-r, x+r, y+r], fill=(255, 208, 138, a)) for r, a in ((H*.13, 26), (H*.07, 60), (H*.028, 255))]
    im.alpha_composite(q.filter(ImageFilter.GaussianBlur(1.6))); q = Image.new('RGBA', im.size, (0, 0, 0, 0)); e = ImageDraw.Draw(q)
    for i in range(7): x = i/7*W+R.random()*W*.05; b = W*R.uniform(.03, .08); e.polygon([(x, 0), (x+b, 0), (x+b-H*.45, H), (x-H*.45, H)], fill=(176, 200, 226, 34))
    im.alpha_composite(q.filter(ImageFilter.GaussianBlur(3))); return im.resize((w, h), Image.LANCZOS)
'''+t[j:]
i=t.index('def auto(w, h):'); j=t.index('def noodle(w, h):')
t=t[:i]+'''def auto(w, h): # fat cream letters with a dark side, as if they were cut out of thick board
    im, d = big(w, h, '#0F7A56'); W, H = im.size; c, e = (*rgb('#FBF3D4'), 255), (*rgb('#07452F'), 255); t = int(W*.0125)
    for f, g, o in ((e, e, .012), (c, c, 0)):
        for s, x, y, a, b in (('CHINEES', .055, .43, .48, .25), ('2', .60, .47, .095, .35), ('GO', .765, .43, .18, .28), ('AUTOMAAT', .055, .915, .885, .34)): write(d, s, (W*(x+o*.7), H*(y+o*2.2), W*a, H*b), f, big=range(len(s)), edge=g, wide=t)
    return im.resize((w, h), Image.LANCZOS)
'''+t[j:]
open(p,'w').write(t)
p='/home/user/prikklok-r2/art/sky/resto_house.py'; t=open(p).read()
sub("balls(l, .035, 760)","balls(l, .030, 1300)")
open(p,'w').write(t)
p='/home/user/prikklok-r2/web/sky/places/resto_front.js'; t=open(p).read()
print(re.findall(r'export const (?:LETTERS|RIDGE|EAVE)[^;]*;',t))
