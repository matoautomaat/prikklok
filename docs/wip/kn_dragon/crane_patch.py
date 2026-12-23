p='/home/user/prikklok-kin/web/sky/echo/dragons.js'; s=open(p).read()
def r(a,b):
    global s; assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
r("// ------------------------------------------------------------ the body\n","""// ------------------------------------------------------------ and a line of cranes, high up, by day and when it is dry
export const LINE = { every: 215, last: 118 };
export function cranes(ms, out = []) { // -> [{ x, y, z, dx, dz, beat (their wings), show }]
  out.length = 0; const T = ms / 1000, n = floor(T / LINE.every), R = rng(hash('cranes', n)), t = T - n * LINE.every - R() * 70, k = t / LINE.last; if (k < 0 || k > 1) return out;
  const s = skyAt((n * LINE.every + 80) * 1000); if (s.weather === 'rain' || s.weather === 'storm' || s.hour > 0.74) return out;
  const h = R() * TAU, X = sin(h), Z = cos(h), off = (R() < 0.5 ? 1 : -1) * (165 + R() * 50), y = 50 + R() * 22, all = 7 + floor(R() * 5), side = R() < 0.5 ? 1 : -1, d = (k - 0.5) * 880, show = smooth(k, 0, 0.12) * (1 - smooth(k, 0.88, 1));
  for (let i = 0; i < all; i++) { const b = d - i * 8 + sin(t * 0.4 + i) * 1.2, l = off + side * i * 4.6 + sin(t * 0.31 + i * 0.5) * 1.6; out.push({ x: X * b + Z * l, z: Z * b - X * l, y: y + sin(b * 0.021) * 4 + sin(t * 0.7 + i * 0.9) * 0.7, dx: X, dz: Z, beat: t * 4.6 - i * 0.55, show }); }
  return out;
}

// ------------------------------------------------------------ the body
""")
r("kind 0: a cloud, 1: light, 2: the pearl","kind 0: a cloud, 1: light, 2: the pearl, 3: a crane")
r("m.xy += p * vec2(1.0, c.a < 1.5 ? 0.62 : 1.0) * iP.w;","m.xy += p * vec2(1.0, c.a < 1.5 ? 0.62 : 1.0) * iP.w; if (c.a > 5.0) p.x *= c.g;")
r("fragmentShader: `uniform float t, ff;","fragmentShader: `float seg(vec2 q, vec2 a, vec2 b, float r0, float r1) { vec2 e = b - a; float h = clamp(dot(q - a, e) / dot(e, e), 0.0, 1.0); return length(q - a - e * h) - mix(r0, r1, h); } uniform float t, ff;")
r("else { float s = smoothstep(1.0, 0.94, r);","""else if (c.a > 5.0) { float f = c.r, k = max(fwidth(p.y), 0.02), body = min(seg(p, vec2(-0.20, 0.0), vec2(0.16, 0.02), 0.05, 0.075), min(seg(p, vec2(0.16, 0.03), vec2(0.60, 0.13), 0.045, 0.022), seg(p, vec2(-0.20, 0.0), vec2(-0.66, -0.05), 0.03, 0.012)));
          vec2 e = vec2(0.05, 0.34 * f + 0.10), tip = vec2(-0.22, 0.86 * f), e2 = vec2(0.14, 0.27 * f + 0.10), tip2 = vec2(-0.02, 0.70 * f); float wing = min(seg(p, vec2(0.0, 0.04), e, 0.13, 0.12), seg(p, e, tip, 0.12, 0.02)), back = min(seg(p, vec2(0.05, 0.04), e2, 0.10, 0.09), seg(p, e2, tip2, 0.09, 0.02)); float q = min(min(body, wing), back); a = smoothstep(k, -k, q) * c.b;
          float black = max(smoothstep(0.52, 0.72, abs(p.y)), smoothstep(-0.18, -0.34, p.x) * 0.7); o = mix(lit * 1.04, mid * 0.72, back < min(body, wing) ? 0.75 : smoothstep(0.02, -0.06, p.y) * 0.5); o = mix(o, mid * 0.22, black * 0.8); o = mix(o, vec3(0.75, 0.10, 0.06) * lit, smoothstep(0.10, 0.04, length(p - vec2(0.58, 0.16)))); o = mix(o, mix(fog, low, 0.5), hz * 0.42); }
        else { float s = smoothstep(1.0, 0.94, r);""")
r("pearl: (x, y, z, s, c) => put(x, y, z, s, c.r, c.g, c.b, 4),","pearl: (x, y, z, s, c) => put(x, y, z, s, c.r, c.g, c.b, 4), crane: (x, y, z, s, wing, way, a) => put(x, y, z, s, wing, way, a, 6),")
r("    for (const [k, b] of pool) if (b.seen !== now)","    const ex = cam.matrixWorld.elements; for (const c of cranes(now * 1000, line)) { const v = c.dx * ex[0] + c.dz * ex[2]; F.crane(c.x, c.y, c.z, 4.6, sin(c.beat) * 0.85 + 0.15, (v < 0 ? -1 : 1) / max(0.4, abs(v)), c.show); }\n    for (const [k, b] of pool) if (b.seen !== now)")
r("found = [], list = [],","found = [], list = [], line = [],")
open(p,'w').write(s)
