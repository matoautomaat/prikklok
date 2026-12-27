// WOLKENTUIN: the furniture of the haunted house opens when it stands before you or before the one you fight: a barrel in the attic hid a small animal
// (seen on 27-12-2026). The furniture is one mesh with its room, so what opens is a box in the shader: what lies in the box of that piece goes thin, never the floor.
//   const G = createCover(THINGS)     THINGS: [name, x, z, half x, half z, foot, height] (places/haunt.js)
//   G.uniforms, G.frag(source, even)  what the material of the rooms needs. even: thin through the samples of a dot, otherwise with dots
//   G.step(dt, eye, list)             every picture. list: who has to be seen, [{ x, y, z }] (their feet)
// Numbers only, no three.js: a uniform takes a plain array of four times MOST numbers.
export const MOST = 4, AIR = .06, LEFT = .22; // how many pieces at once, how much wider than the piece, how much of it you still see
const LOOK = [.2, .75]; // the feet and the middle of a small one
export function covers(t, eye, p) {
  const [, x, z, hx, hz, y, h] = t;
  for (const up of LOOK) {
    const dx = p.x - eye.x, dy = p.y + up - eye.y, dz = p.z - eye.z; let a = 0, b = 1;
    for (const [o, d, m, r] of [[eye.x, dx, x, hx], [eye.z, dz, z, hz]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o - m) > r) a = 2; continue; } const u = (m - r - o) / d, v = (m + r - o) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
    if (a >= b) continue; const lo = Math.min(eye.y + dy * a, eye.y + dy * b), hi = Math.max(eye.y + dy * a, eye.y + dy * b); if (lo < y + h && hi > y) return true;
  }
  return false;
}
export function createCover(THINGS) {
  const box = new Float32Array(MOST * 4), top = new Float32Array(MOST * 4), any = { value: 0 }, on = []; // on: { t, k, want }
  return {
    uniforms: { uBox: { value: box }, uTop: { value: top }, uCover: any }, on,
    frag(s, even) {
      s = s.replace(/void\s+main\s*\(\s*\)\s*\{/, `uniform vec4 uBox[${MOST}], uTop[${MOST}]; uniform float uCover;\nfloat covered() { float k = 0.0; for (int i = 0; i < ${MOST}; i++) { vec2 q = abs(vW.xz - uBox[i].xy) - uBox[i].zw; if (q.x < 0.0 && q.y < 0.0 && vW.y > uTop[i].x && vW.y < uTop[i].y) k = max(k, uTop[i].z); } return k; }\nvoid main() {`);
      const i = s.lastIndexOf('}'); return s.slice(0, i) + (even ? '  if (uCover > 0.0) gl_FragColor.a *= 1.0 - covered();\n' : '  if (uCover > 0.0) { vec2 c = floor(mod(gl_FragCoord.xy, 4.0)); if (fract(dot(c, vec2(0.25, 0.5)) + 0.5 * mod(c.x * floor(c.y * 0.5) + c.y * floor(c.x * 0.5), 2.0) + 0.03125 + fract(c.x * 0.5) * 0.375) < covered()) discard; }\n') + s.slice(i);
    },
    step(dt, eye, list) {
      for (const o of on) o.want = 0;
      for (const p of list) for (const t of THINGS) { if (Math.abs(t[5] - p.y) > 1.5 || !covers(t, eye, p)) continue; const o = on.find(q => q.t === t); if (o) o.want = 1; else if (on.length < MOST) on.push({ t, k: 0, want: 1 }); }
      for (let i = on.length; i--;) { const o = on[i]; o.k = Math.max(0, Math.min(1, o.k + (o.want ? 6 : -3) * dt)); if (!o.want && !o.k) on.splice(i, 1); }
      top.fill(0); on.forEach((o, i) => { const [, x, z, hx, hz, y, h] = o.t; box.set([x, z, hx + AIR, hz + AIR], i * 4); top.set([y + .012, y + h + .12, o.k * o.k * (3 - 2 * o.k) * (1 - LEFT)], i * 4); }); any.value = on.length;
    },
  };
}
