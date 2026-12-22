p='/home/user/prikklok/web/sky/echo/resto_in.js'; s=open(p).read()
def R(a,b):
    global s
    assert a in s, a[:80]
    s=s.replace(a,b,1)
R("float nv = max(dot(N, E), 0.0)","float nv = clamp(dot(N, E), 0.0, 1.0)")  if "float nv = max(dot(N, E), 0.0)" in s else R("float nv = max(dot(N, E), 0.0)","")
R("vec3 c = uAmb * 0.75 + uLamp * 0.10 + uWin * min(win, 1.0);","vec3 c = (uAmb * 0.75 + uLamp * 0.10) * mix(0.4, 1.0, smoothstep(-0.5, 0.35, r.y)) + uWin * min(win, 1.0);")
R("col = mix(col, m, gloss * (0.05 + 0.80 * fr)) + m * m * gloss * 0.05; }","col = gloss > 0.97 ? alb * (light * 0.35 + m * 1.25) + m * fr * 0.4 : mix(col, m, gloss * (0.05 + 0.80 * fr)) + m * m * gloss * 0.05; } // metal colours what it mirrors")
R("gloss = 1.0 - line; }","gloss = 0.96 - line; }")
R("[0.40, 0.40, 0.42], [0.15, 0.13, 0.15]","[0.47, 0.46, 0.46], [0.15, 0.13, 0.15]"); R("[0.34, 0.27, 0.17], [1.02","[0.40, 0.31, 0.19], [1.02")
open(p,'w').write(s)
