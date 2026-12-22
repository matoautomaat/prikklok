D='/home/user/prikklok/'
def patch(p, L):
    s=open(D+p).read()
    for a,b,*n in L:
        assert a in s, a[:90]
        s=s.replace(a,b) if n else s.replace(a,b,1)
    open(D+p,'w').write(s)
patch('art/sky/resto_in_tex.py',[("a[(y > 40) & (y < 44)] *= .78; a[(y > 84) & (y < 88)] *= .80; a[:3] *= .8; a[-3:] *= .7; return a",
 "a *= (1-.20*np.exp(-((x-96)/2.5)**2)+.05*np.exp(-((x-90)/5.)**2)-.12*ss(np.minimum(np.minimum(x, n-1-x), np.minimum(y, n-1-y)), 6, 0))[..., None]; return a                # white cloth with one soft fold")])
patch('art/sky/resto_in.py',[
("'napkin', faces='xXYzZ'); box(n0, (.006, .022, .002), (.044, .006, .103), 'napkin', faces='xXYzZ')","'white', faces='xXYzZ', rs={'Y': 'napkin'}); box(n0, (.006, .022, .002), (.044, .006, .103), 'white', faces='xXYzZ', rs={'Y': 'napkin'})"),
("(rad*1.6, TOP-.05)], seg, (at[0], 0, at[2]), 'carve', shiny(.4))","(rad*1.6, TOP-.05)], seg, (at[0], 0, at[2]), 'cherryd', shiny(.6))"),
("[.036, .034, .026, .022], 4, 'carve', shiny(.4))","[.036, .034, .026, .022], 4, 'cherryd', shiny(.6))"),
])
patch('web/sky/echo/resto_in.js',[
("gloss * (0.05 + 0.80 * fr)) + m * m","gloss * (BASE + 0.80 * fr)) + m * m"),
("uniform sampler2D map; uniform vec3 uAmb","#ifdef FLOOR\n  #define BASE 0.11\n#else\n  #define BASE 0.05\n#endif\nuniform sampler2D map; uniform vec3 uAmb"),
("  if (r.y > 0.05) { vec3 q","  #ifndef LEAN\n  if (r.y > 0.05) { vec3 q"),
("c += uBulb * 0.5 * exp(-dot(d, d) * 9.0); } }\n","c += uBulb * 0.5 * exp(-dot(d, d) * 9.0); } }\n  #endif\n"),
("uniforms: { ...look.glsl.uniforms, ...U }, defines, ...more","uniforms: { ...look.glsl.uniforms, ...U }, defines: low ? { ...defines, LEAN: 1 } : defines, ...more"),
])
