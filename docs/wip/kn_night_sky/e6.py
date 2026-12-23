p='/home/user/prikklok-kin/web/sky/nature.js'; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
rep("dress('water', { color: '#ffffff', kind: 'plain' }, { clear: true,","dress('water', { color: '#ffffff', kind: 'plain' }, { clear: true, keep: true,")
rep("uniform vec3 nMoonAt; uniform float nMoon, nNight;', colour: `","uniform vec3 nMoonAt; uniform float nMoon, nNight, nStars;', colour: `")
rep("nMoon * mix(0.40, 0.85, ink) * (1.0 - foam); d = max(d, ink); }","nMoon * mix(0.40, 0.85, ink) * (1.0 - foam); d = max(d, ink);\n        if (nStars > 0.05) { vec3 u = normalize(rr + vec3((a.r - b.g) * 0.03, 0.0, (a.b - b.r) * 0.03)); vec2 g = vec2(atan(u.x, u.z) * 26.0, u.y * 34.0), id = floor(g); float h = nDots(id + 3.0), h2 = nDots(id * 1.3 + 41.0), q = length(g - id - 0.25 - 0.5 * vec2(h2, fract(h * 57.0))); // the stars in still water: they tremble\n          nShine += mix(vec3(0.70, 0.82, 1.0), vec3(1.0, 0.84, 0.62), h2) * step(0.66, h) * smoothstep(0.16, 0.03, q) * (0.25 + 0.75 * h2) * (0.7 + 0.3 * sin(t * 2.3 + h * 60.0)) * nStars * mix(0.42, 0.75, ink) * (1.0 - foam) * smoothstep(0.02, 0.2, u.y); } }")
rep("glow: 'totalEmissiveRadiance += nShine + diffuseColor.rgb * 0.10;' });","glow: 'totalEmissiveRadiance += nShine + diffuseColor.rgb * 0.10 * (1.0 - 0.94 * skNight);' });")
rep("nMoon: U.moon || { value: 0 },","nMoon: U.moon || { value: 0 }, nStars: U.stars || { value: 0 },")
rep("c = vec3(1.0, 0.99, 0.95) * mix(1.0, 0.62, nNight); }","c = vec3(1.0, 0.99, 0.95) * mix(1.0, 0.22, nNight); }")
rep("c = nSkyLow * 0.5 + 0.45; }","c = nSkyLow * 0.5 + 0.45 * mix(1.0, 0.24, nNight); }")
open(p,'w').write(s)
