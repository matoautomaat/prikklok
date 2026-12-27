// CHEN'S GARDEN: what stands between you and the lens fades as a whole: a chair, a lamp, a plant, a person. No holes and no dots: the
// graphics card lets the thing cover only one of the four samples of a dot (alpha to coverage), so it is an even veil and nothing has to be sorted.
//   const F = createFade(w)      F.over(material)          makes a material listen to it (any material, once)
//   F.set('chairs', [{ x, z, hx, hz, yaw, y0, y1 }])       boxes round one loose thing each, in metres of the world; people: { who: true, x, z, y0, y1, r }, kept up to date by who gave them; thin: a door or a counter, it fades also when you stand right against it. Nothing of it stays: a quarter of a person is a ghost of glass
//   F.update(dt, me, eye, sit)   me.plate: [x, y, z] what you want to see too; which of them are in the way now.  At most MANY at a time; the test is per corner of the model, so a wall behind a chair stays whole, and so does the floor under it (what lies low and looks up)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

const MANY = 12, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const HEAD = `uniform vec4 fdA[${MANY}], fdB[${MANY}]; uniform float fdK[${MANY}]; uniform mat4 fdI; uniform int fdN; varying float vFade;\n`;
const BODY = `\n#ifdef USE_SKINNING\nconst vec2 fdM = vec2( 0.12, 0.3 );\n#elif defined( FD_LEAF )\nconst vec2 fdM = vec2( 0.45, 0.5 );\n#else\nconst vec2 fdM = vec2( 0.0 );\n#endif\nvFade = 1.0; if (fdN > 0) { vec4 fp = fdI * gl_Position; vec3 fw = fp.xyz / fp.w; bool fdUp = normal.y > 0.8 * length(normal); for (int i = 0; i < ${MANY}; i++) { if (i >= fdN) break; vec4 a = fdA[i], b = fdB[i]; bool fdWho = b.x < 0.0; b.x = abs(b.x);\n#ifndef USE_SKINNING\nif (fdWho) continue;\n#endif\nvec2 d = fw.xz - a.xy; if (abs(d.x * a.w - d.y * a.z) < b.x + fdM.x && abs(d.x * a.z + d.y * a.w) < b.y + fdM.x && fw.y > b.z - 0.04 && fw.y < b.w + fdM.y && (fdWho || !(fw.y < b.z + 0.08 && fdUp))) vFade = min(vFade, fdK[i]); } }\n`;
// fdM: people lean forward and have hair, so of them a bit more goes; leaves (FD_LEAF) stick out of their box even further
const DOTS = '\nif (vFade < 0.99) { vec2 fc = floor(mod(gl_FragCoord.xy, 4.0)); float fo = fract(dot(fc, vec2(0.25, 0.5)) + 0.5 * mod(fc.x * floor(fc.y * 0.5) + fc.y * floor(fc.x * 0.5), 2.0) + 0.03125 + fract(fc.x * 0.5) * 0.375); if (vFade < fo) discard; }\n'; // no samples on this machine
const last = (s, add) => { const i = s.lastIndexOf('}'); return s.slice(0, i) + add + s.slice(i); };

// is something of this box between the lens and this point? m: a little wider than it is
export function between(b, ax, ay, az, bx, by, bz, m) {
  const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), hx = (b.hx ?? b.r) + m, hz = (b.hz ?? b.r) + m, px = ax - b.x, pz = az - b.z, qx = bx - b.x, qz = bz - b.z; let u = 0, v = 1;
  for (const [p, q, lo, hi] of [[px * c - pz * s, qx * c - qz * s, -hx, hx], [px * s + pz * c, qx * s + qz * c, -hz, hz], [ay, by, b.y0, b.y1 + m]]) { const d = q - p; if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } const g = (lo - p) / d, h = (hi - p) / d; u = Math.max(u, Math.min(g, h)); v = Math.min(v, Math.max(g, h)); if (u > v) return false; }
  return true;
}

export function createFade(w) {
  const A = [], B = [], K = new Float32Array(MANY).fill(1), inv = new THREE.Matrix4(), N = { value: 0 }, done = new WeakSet(), sets = new Map(), on = new Map(); for (let i = 0; i < MANY; i++) { A.push(new THREE.Vector4()); B.push(new THREE.Vector4()); }
  const U = { fdA: { value: A }, fdB: { value: B }, fdK: { value: K }, fdI: { value: inv }, fdN: N };
  function over(m) {
    if (!m || done.has(m) || m.userData?.whole) return m; done.add(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) { was?.call(this, s, r); Object.assign(s.uniforms, U); s.vertexShader = HEAD + last(s.vertexShader, BODY); s.fragmentShader = 'varying float vFade;\n' + last(s.fragmentShader, w.veiled === false && !m.transparent ? DOTS : '\nif (vFade < 0.24) discard; gl_FragColor.a *= vFade;\n'); };
    m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|fade'; }; if (!m.transparent) m.alphaToCoverage = true; m.needsUpdate = true; return m;
  }
  // right before the picture is drawn: where everything is comes back out of its place on the screen
  w.scene.onBeforeRender = (r, s, c) => { if (N.value && c.isPerspectiveCamera) inv.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); };

  let list = [];
  function update(dt, me, e, k = 1) { // e: the lens; k: 0 = nothing fades
    list.length = 0; const reach = Math.hypot(e.x - me.x, e.z - me.z) + 1.2, mx = (e.x + me.x) / 2, mz = (e.z + me.z) / 2;
    if (k > 0) for (const l of sets.values()) for (const b of l) {
      const r = b.r ?? Math.max(b.hx, b.hz); if (b.off || Math.abs(b.x - mx) > reach / 2 + r || Math.abs(b.z - mz) > reach / 2 + r) continue;
      const dx = me.x - b.x, dz = me.z - b.z, mine = !b.thin && Math.hypot(dx, dz) < Math.max(0.3, r) && b.y0 < me.y + 1.6; if (mine) continue; // your own chair, or what you stand under
      const o = b.y0 > me.y - 0.5, t = me.sit ? [0.75, 1.1, 1.25] : [0.6, 1.0, 1.35], near = Math.hypot(Math.max(0, Math.abs(e.x - b.x) - r), Math.max(0, Math.abs(e.z - b.z) - r), Math.max(0, b.y0 - e.y, e.y - b.y1)) < 0.3;
      if (near) { list.push([b, 0]); continue; } if (o) for (const h of t) if (between(b, e.x, e.y, e.z, me.x, me.y + h, me.z, 0.05) || me.plate && between(b, e.x, e.y, e.z, ...me.plate, 0.05)) { list.push([b, 0]); break; }
    }
    for (const q of on.values()) if ((q.hold -= dt) < 0) q.to = 1; for (const [b, to] of list) { const q = on.get(b); if (q) { q.to = to; q.hold = 0.2; } else if (on.size < MANY) on.set(b, { a: 1, to, hold: 0.2 }); }
    let i = 0; for (const [b, q] of on) { q.a = q.to < q.a ? Math.max(q.to, q.a - dt * 3.6) : Math.min(q.to, q.a + dt * 2.6); if (q.a >= 1 && q.to >= 1) { on.delete(b); continue; } const w_ = b.yaw || 0; A[i].set(b.x, b.z, Math.sin(w_), Math.cos(w_)); B[i].set(b.who ? -b.r : b.hx ?? b.r /* below 0: somebody. Then only people go, shoes and all, not the chair beside them */, b.hz ?? b.r, b.y0, b.y1); K[i] = q.a; i++; } N.value = i;
  }
  return { over, update, U, veil: b => on.get(b)?.a ?? 1 /* how much of it is still there */, set(n, l) { if (l) sets.set(n, l); else sets.delete(n); }, get now() { return [...on.keys()]; }, clear() { sets.clear(); on.clear(); N.value = 0; }, dispose() { w.scene.onBeforeRender = () => {}; } };
}
