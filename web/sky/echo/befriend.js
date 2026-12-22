// WOLKENTUIN, making friends: a song of three notes. Rings of light close round the creature in the world itself; tap when
// a ring touches it. Every rhythm is good, a nice one is better. Then a crystal flies over, the creature becomes light in it,
// it turns with rising tension, and lights up, or lets go again and the creature says a friendly goodbye. About ten seconds.
// What the server answers comes in while the crystal flies and turns: nobody ever sees it as waiting.
//
//   const song = createBefriend({ w, beasts, ui, audio, fx, cam, me, C })
//   await song.play(wild, B, { taps: list => store.do('befriend', { wild: wild.id, taps: list }) })   -> the answer ({ ok, turns, ... })
//       list: three numbers, ms beside the right moment (null: not tapped), what rules/core.js wants
//       taps says no (no connection): the creature is free again, nothing is lost, and play() says no too
//   song.update(dt, t)   every picture, before w.update; while song.on the camera is ours: no cam.follow. Nobody calls it? Then it looks after itself
//   song.on, song.tap() (the whole screen taps by itself), song.stop()
//
// charms(w, nav): small things all of life uses, each kind in one stroke: soft shadows under feet, hearts, butterflies.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { TAU, clamp, createNav, ease } from './nav.js';
import { BY_ID, FAMILIES } from './rules/species.js';

// ------------------------------------------------------------------ small things that everybody uses
const made = new WeakMap(), none = { update() {}, join: () => 0, flit: () => -1, hearts() {}, heart() {}, dispose() {} };
export function charms(w, nav) {
  if (!w?.scene?.add || !w.look?.toon) return none; let c = made.get(w); if (!c) made.set(w, c = make(w, nav, () => made.delete(w))); c.users++; return c;
}
const HEART = () => { const s = new THREE.Shape(); s.moveTo(0, -0.95); s.bezierCurveTo(-0.5, -0.5, -1.05, -0.12, -1.0, 0.38); s.bezierCurveTo(-0.95, 0.95, -0.25, 1.05, 0, 0.45); s.bezierCurveTo(0.25, 1.05, 0.95, 0.95, 1.0, 0.38); s.bezierCurveTo(1.05, -0.12, 0.5, -0.5, 0, -0.95); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 3, curveSegments: 9 }).translate(0, 0, -0.15); };
function make(w, nav, gone) {
  const U = w.look.U, scene = w.scene, own = [], keep = o => { own.push(o); return o; }, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const many = (g, m, n, name) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.name = name; o.count = 0; o.visible = false; scene.add(o); return o; };
  // ---- soft shadows: feet that touch the grass
  const SN = 40, sg = keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), dark = new THREE.InstancedBufferAttribute(new Float32Array(SN), 1).setUsage(THREE.DynamicDrawUsage); sg.setAttribute('dark', dark);
  const shade = many(sg, keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { fogNear: U.fogNear, fogFar: U.fogFar },
    vertexShader: 'attribute float dark; varying vec2 q; varying float d, k; void main() { q = position.xz; k = dark; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float fogNear, fogFar; varying vec2 q; varying float d, k; void main() { float r = length(q); if (r > 1.0) discard; gl_FragColor = vec4(0.09, 0.12, 0.2, k * smoothstep(1.0, 0.2, r) * (1.0 - smoothstep(fogNear, fogFar, d)));\n#include <colorspace_fragment>\n}' })), SN, 'feet'); shade.renderOrder = 1;
  function feet() {
    let n = 0; if (nav) for (let i = 0; i < nav.bodies.length && n < SN; i++) { const b = nav.bodies[i], o = b.o; if (!o || !o.B || o.shown < 0.02) continue; const up = b.y - b.base, k = o.shown * clamp(1 - up * 0.28); if (k < 0.02) continue; const s = b.r * (1.25 + up * 0.12); m4.compose(p3.set(b.x, b.base + 0.035, b.z), q4.setFromEuler(e3.set(-(up > 0.1 ? 0 : b.pitch), b.yaw, 0)), s3.set(s * 0.86, 1, s * 1.12)); shade.setMatrixAt(n, m4); dark.array[n++] = 0.42 * k; }
    shade.count = n; shade.visible = n > 0; if (n) { shade.instanceMatrix.needsUpdate = true; dark.needsUpdate = true; }
  }
  // ---- hearts
  const HN = 30, H = Array.from({ length: HN }, () => ({ t: 9, T: 1, x: 0, y: 0, z: 0, a: 0, r: 0, s: 0, up: 0 })), love = many(keep(HEART()), w.look.toon({ kind: 'plain', color: '#f2647c', glow: 0.55, rim: 0.5 }), HN, 'hearts'); let hn = 0, hot = 0;
  function heart(x, y, z, o = {}) { const h = H[hn++ % HN]; h.t = -(o.wait || 0); h.T = o.T || 1.25; h.x = x; h.y = y; h.z = z; h.a = o.a ?? Math.random() * TAU; h.r = o.r ?? 0.25; h.s = o.s || 0.075; h.up = o.up || 0.75; hot = 3; }
  const hearts = (x, y, z, n = 5, r = 0.3, s = 0.075) => { for (let i = 0; i < n; i++) heart(x, y, z, { wait: i * 0.13, a: i / n * TAU * 1.6, r: r * (0.7 + Math.random() * 0.6), s: s * (0.8 + Math.random() * 0.5), up: 0.6 + Math.random() * 0.4 }); };
  function rise(dt) {
    if (hot <= 0) { love.visible = false; return; } hot -= dt; let n = 0; const e = w.camera?.matrixWorld?.elements, yaw = e ? Math.atan2(e[8], e[10]) : 0;
    for (const h of H) { if (h.t > h.T) continue; h.t += dt; if (h.t < 0) { hot = Math.max(hot, 1.5); continue; } const u = h.t / h.T; if (u >= 1) continue; const s = h.s * Math.min(1, u * 6) * (u < 0.18 ? 1.25 - u : 1) * (u > 0.72 ? (1 - u) / 0.28 : 1), a = h.a + u * 1.4, r = h.r * (0.5 + 0.6 * u); m4.compose(p3.set(h.x + Math.sin(a) * r, h.y + h.up * (1 - (1 - u) ** 2), h.z + Math.cos(a) * r), q4.setFromEuler(e3.set(0, yaw + Math.sin(h.t * 5 + h.a) * 0.45, Math.sin(h.t * 4 + h.a) * 0.18)), s3.setScalar(Math.max(0.0001, s))); love.setMatrixAt(n++, m4); }
    love.count = n; love.visible = n > 0; love.instanceMatrix.needsUpdate = true;
  }
  // ---- butterflies to run after: one wing, drawn twice
  const FN = 6, F = Array.from({ length: FN }, () => ({ on: false, k: 0, x: 0, y: 0, z: 0, yaw: 0, t: 0 })), fg = keep(new THREE.BufferGeometry()), rz = new THREE.Matrix4();
  { const pos = [], col = [], up = []; for (const [x, z, c] of [[0, 0.2, 0.3], [1, 0.62, 1], [0.95, -0.02, 0.95], [0, -0.14, 0.3], [0.66, -0.6, 0.8]]) { pos.push(x, 0, z); up.push(0, 1, 0); col.push(c, c, c); } fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); }
  const wings = many(fg, w.look.toon({ kind: 'plain', color: '#ffd977', vertexColors: true, side: THREE.DoubleSide, glow: 0.3 }), FN * 2, 'flit');
  function flit(i, on, x, y, z) { // -1: give me one. It goes where you say, and flutters away when you let it go
    if (i < 0) { i = F.findIndex(f => !f.on && f.k <= 0); if (i >= 0) { F[i].on = true; F[i].x = NaN; } return i; }
    const f = F[i]; f.on = on; if (on && x !== undefined) { const dx = x - f.x, dz = z - f.z; if (dx * dx + dz * dz > 1e-6) f.yaw = Math.atan2(dx, dz); f.x = x; f.y = y; f.z = z; } return i;
  }
  function flap(dt) {
    let n = 0; for (const f of F) { f.k = clamp(f.k + (f.on ? dt : -dt)); if (f.k <= 0 || f.x !== f.x) continue; if (!f.on) f.y += dt * 1.4; f.t += dt; rz.makeRotationZ(Math.sin(f.t * 21) * 0.95 + 0.25); q4.setFromEuler(e3.set(0, f.yaw, 0));
      for (let m = -1; m < 2; m += 2) { const s = 0.1 * f.k; m4.compose(p3.set(f.x, f.y, f.z), q4, s3.set(s * m, s, s)).multiply(rz); wings.setMatrixAt(n++, m4); } }
    wings.count = n; wings.visible = n > 0; if (n) wings.instanceMatrix.needsUpdate = true;
  }
  let ids = 0, lead = 0, miss = 0;
  const c = { users: 0, join: () => ++ids, heart, hearts, flit,
    update(dt, id = 0) { if (id !== lead) { if (++miss < 5) return; lead = id; } miss = 0; feet(); rise(dt); flap(dt); }, // everybody calls it, it works once a picture
    dispose() { if (--c.users > 0) return; for (const o of [shade, love, wings]) { scene.remove(o); o.dispose(); } for (const o of own) o.dispose(); gone(); } };
  return c;
}

// ------------------------------------------------------------------ the song
const BEAT = [2.3, 3.3, 4.3], CLOSE = 1.7, SEND = 0.42, LATE = 0.6; // when each ring is there, how long it takes to close, how long after the last note the crystal goes, how far beside the note a tap still counts
const TURN = 0.78, FLY = 0.75, IN = 0.55, NOTE = [1, 1.25, 1.5]; // one turn of the crystal, its flight, how long the creature takes to become light
const RINGS = 8; // the band round the creature, three notes, and what a hit leaves behind

export function createBefriend({ w, beasts, ui = null, audio = null, fx = w?.fx, cam = w?.cam, me = null, C = null, nav = null }) {
  nav ||= C?.solids ? createNav(C) : null; const charm = charms(w, nav), id = charm.join(), scene = w?.scene, R = Array.from({ length: RINGS }, () => ({ r: 1, wide: 0.1, a: 0, hot: 0, c: new THREE.Color('#fff') }));
  let on = false, T = 0, phase = '', o = null, gem = null, rings = null, seen = 0, tick0 = 0;
  const snd = (n, p) => audio?.play?.(n, p), burst = (k, x, y, z, p) => fx?.burst?.(k, x, y, z, p), now = () => globalThis.performance?.now() ?? 0;

  // the rings lie in the air round the creature: its back half goes behind it, its front half before it
  function build() {
    if (rings || !scene?.add) return; const n = 72, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; for (const s of [-1, 1]) pos.push(Math.sin(a), s, Math.cos(a)); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('ring', new THREE.InstancedBufferAttribute(new Float32Array(RINGS * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.InstancedBufferAttribute(new Float32Array(RINGS * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = RINGS;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
      vertexShader: `attribute vec4 ring; attribute vec3 col; uniform float t; varying vec3 c; varying vec4 q; varying float s, an;
        void main() { s = position.y; q = ring; c = col; an = atan(position.x, position.z); float wave = sin(an * 7.0 + t * 5.0) * 0.022 + sin(an * 4.0 - t * 3.1) * 0.018; vec3 p = vec3(position.x, 0.0, position.z) * (ring.x + s * ring.y); p.y = wave * (0.5 + ring.w) * min(1.0, ring.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float t; varying vec3 c; varying vec4 q; varying float s, an;
        void main() { float d = abs(s), w = fwidth(d) + 0.001, core = 1.0 - smoothstep(0.30 - w, 0.30 + w, d), halo = pow(max(0.0, 1.0 - d), 2.2); float glint = 0.75 + 0.25 * sin(an * 3.0 - t * 4.0);
          vec3 col = mix(c, vec3(1.0, 0.99, 0.94), core * (0.62 + 0.38 * q.w)); float a = max(core, halo * (0.42 + 0.5 * q.w) * glint) * q.z; if (a < 0.004) discard; gl_FragColor = vec4(col * (1.0 + 0.5 * q.w), a);\n#include <colorspace_fragment>\n}` });
    rings = new THREE.Mesh(g, m); rings.frustumCulled = false; rings.renderOrder = 6; rings.name = 'song'; rings.visible = false; scene.add(rings);
    gem = w.pieces?.has?.('f_crystal') ? w.pieces.make('f_crystal') : new THREE.Mesh(new THREE.OctahedronGeometry(0.25).scale(0.7, 1, 0.7), w.look.toon({ kind: 'metal', color: '#8feaff', glow: 0.5 })); gem.visible = false; gem.name = 'crystal'; scene.add(gem);
  }
  function paint() { if (!rings) return; const a = rings.geometry.attributes.ring, c = rings.geometry.attributes.col; R.forEach((r, i) => { a.setXYZW(i, r.r, r.wide, r.a, r.hot); c.setXYZ(i, r.c.r, r.c.g, r.c.b); }); a.needsUpdate = c.needsUpdate = true; rings.material.uniforms.t.value = T; rings.position.set(o.x, o.y + o.mid, o.z); }

  // ------------------------------------------------------------ taps: the whole screen, a key, or tap()
  const press = e => { if (!on || e.target?.closest?.('button, a, [data-ui]')) return; if (e.type === 'keydown') { if (e.repeat || !['Space', 'Enter', 'KeyE'].includes(e.code)) return; } if (phase === 'song') { e.preventDefault?.(); e.stopPropagation?.(); tap(); } };
  const ears = add => { const t = globalThis.window; if (!t?.addEventListener) return; for (const k of ['pointerdown', 'keydown']) add ? t.addEventListener(k, press, { capture: true, passive: false }) : t.removeEventListener(k, press, { capture: true }); };
  function tap() {
    if (!on || phase !== 'song') return false; let best = -1, m = LATE; for (let i = 0; i < 3; i++) { if (o.taps[i] !== undefined) continue; const d = Math.abs(T - BEAT[i]); if (d < m) { m = d; best = i; } }
    if (best < 0) { burst('puff', o.x, o.y + o.mid + 0.3, o.z, { n: 2, scale: 0.4 }); return false; } // much too early: nothing lost
    note(best, (T - BEAT[best]) * 1000); return true;
  }
  function note(i, ms) { // ms null: it went by
    o.taps[i] = ms === null ? null : Math.round(ms); const r = R[1 + i], q = ms === null ? 0 : Math.abs(ms) <= 90 ? 3 : Math.abs(ms) <= 180 ? 2 : 1; o.good += q; r.a = 0;
    if (!q) { snd('song_miss', { pitch: NOTE[i], vol: 0.5 }); return; }
    const p = R[4 + i]; p.r = o.r; p.a = 1; p.hot = q / 3; p.c.copy(r.c); p.t = 0; R[0].hot = 1; o.glow = Math.max(o.glow, 0.2 + 0.16 * (i + 1) * (q / 3 + 0.3)); snd('song_note', { pitch: NOTE[i], vol: 0.75 + q * 0.08, n: i, q }); // each note leaves a ring that runs outward
    const y = o.y + o.mid; if (q === 3) { burst('stars', o.x, y + o.h * 0.4, o.z, { n: 9, scale: 0.8 }); charm.hearts(o.x, o.y + o.h, o.z, 2, 0.2); } else if (q === 2) burst('sparks', o.x, y, o.z, { n: 9, scale: 0.8 }); else burst('petals', o.x, y, o.z, { n: 5 });
    o.B.mood?.(q > 1 ? 'happy' : 'keen'); o.nod = 0.35; if (q > 1 && i < 2) o.B.do?.('hop'); else if (i < 2) o.B.do?.('look');
  }

  // ------------------------------------------------------------ the whole thing, on one clock
  function play(wild, B, { taps } = {}) {
    if (on) return Promise.reject(new Error('busy')); build(); const p = B.root?.position || { x: 0, y: 0, z: 0 }, s = BY_ID[wild.species], fam = FAMILIES[s?.family] || FAMILIES.tide, h = B.h || 0.5, r = (B.r || 0.35) + 0.42, m = me || { x: p.x, y: p.y, z: p.z + 3 }, a = Math.atan2(p.x - m.x, p.z - m.z);
    o = { wild, B, x: p.x, y: p.y, z: p.z, yaw: B.root?.rotation?.y || 0, h, r, mid: Math.max(0.24, h * 0.42), taps: [], good: 0, glow: 0, nod: 0, turns: 0, spin: 0, ask: taps, ans: null, err: null, sent: false, at: 0, a, mx: m.x, my: m.y, mz: m.z, side: 0, k: 1, gx: m.x, gy: m.y + 1, gz: m.z, lit: 0, step: 0, tall: (w.camera?.aspect ?? 1) < 0.85 };
    o.side = open(o, 0.62) >= open(o, -0.62) ? 1 : -1; const c = new THREE.Color(fam.color), warm = new THREE.Color('#ffd98a'); R.forEach((q, i) => { q.a = 0; q.hot = 0; q.t = 9; q.wide = i ? 0.085 : 0.12; q.c.copy(c).lerp(warm, i === 1 ? 0.15 : i === 2 ? 0.45 : i === 3 ? 0.75 : 0.3); }); R[0].r = r;
    if (nav) nav.song = { x: p.x, y: p.y, z: p.z }; // your companions step back and watch
    on = true; T = 0; phase = 'song'; ears(true); cam?.glide?.(1.25); if (rings) rings.visible = true; ui?.song?.(true); snd('song_start'); B.lookAt?.(m.x, m.y + 1.1, m.z); B.do?.('look'); seen = now() - 260; tick0 = now(); if (globalThis.requestAnimationFrame) requestAnimationFrame(care);
    return new Promise((yes, no) => { o.yes = yes; o.no = no; });
  }
  function open(q, d) { // which side of you has the free view
    if (!C?.near || !w.free) return 0; const a = q.a + d; return w.free(q.x, q.y + 1, q.z, q.x - Math.sin(a) * 5, q.y + 2.4, q.z - Math.cos(a) * 5);
  }
  function send() { o.sent = true; let p; try { p = Promise.resolve(o.ask ? o.ask(o.taps.map(v => v ?? null)) : { ok: true, turns: 3 }); } catch (e) { p = Promise.reject(e); } const q = o; p.then(v => { q.ans = v || { ok: false, turns: 1 }; }, e => { q.err = e || new Error('no answer'); }); }
  const S = new THREE.Vector3();
  function step(dt) {
    T += dt; const B = o.B, k0 = o.k;
    // the rings
    if (phase === 'song') {
      R[0].a = clamp(T / 0.9) * 0.62; R[0].hot = Math.max(0, R[0].hot - dt * 2.2);
      for (let i = 0; i < 3; i++) { const r = R[1 + i], d = BEAT[i] - T; if (o.taps[i] !== undefined) continue; if (d > CLOSE) { r.a = 0; continue; } const u = clamp(1 - d / CLOSE, 0, 1.4); r.r = d > 0 ? o.r + (3.3 + o.r * 0.5) * (d / CLOSE) ** 1.12 : Math.max(0.05, o.r + d * 0.9); r.a = clamp(u * 3.2) * (d < 0 ? clamp(1 + d / LATE) : 1); r.hot = d < 0.16 && d > -0.16 ? 1 : 0.15 + 0.35 * u; if (!r.said && d < CLOSE - 0.02) { r.said = true; snd('song_ring', { pitch: NOTE[i], vol: 0.35 }); } if (T - BEAT[i] > LATE) note(i, null); }
      if (T > BEAT[2] + SEND && o.taps.length === 3 && o.taps[2] !== undefined || T > BEAT[2] + LATE + 0.05) { phase = 'fly'; o.at = T; for (const r of R) r.said = false; send(); snd('crystal_fly'); if (gem) { gem.visible = true; gem.scale.setScalar(0.001); } o.gx = o.mx; o.gy = o.my + 1.05; o.gz = o.mz; }
    } else { R[0].a = Math.max(0, R[0].a - dt * 1.4); R[0].r += dt * 0.6; for (let i = 1; i < 4; i++) R[i].a = Math.max(0, R[i].a - dt * 3); }
    for (let i = 4; i < RINGS; i++) { const r = R[i]; if (r.t > 2) continue; r.t += dt; r.r += dt * 2.6 * Math.exp(-r.t * 1.6); r.a = Math.max(0, 1 - r.t / 0.95); r.wide = 0.085 + r.t * 0.05; }
    const u = T - o.at, cy = o.y + o.mid + 0.42 + o.h * 0.35;
    if (phase === 'fly') { // from your hand, in an arc, over the creature
      const k = clamp(u / FLY), e = ease(k); S.set(o.mx + (o.x - o.mx) * e, o.my + 1.05 + (cy - o.my - 1.05) * e + 1.3 * 4 * e * (1 - e) * 0.6, o.mz + (o.z - o.mz) * e); if ((o.tr = (o.tr || 0) - dt) <= 0) { o.tr = 0.05; burst('fireflies', S.x, S.y, S.z, { n: 1 }); } o.spin += dt * 9; gemAt(S.x, S.y, S.z, o.spin, 0.55 + 0.45 * e);
      B.lookAt?.(S.x, S.y, S.z); if (k >= 1) { phase = 'in'; o.at = T; ring(1, 0.8); burst('glow', o.x, cy, o.z, { scale: 1.2 }); snd('crystal_in'); B.mood?.('happy'); }
    } else if (phase === 'in') { // the creature becomes light, and the light goes into the crystal
      const k = clamp(u / IN), e = k * k; o.glow = Math.min(1, o.glow + dt * 3.2); o.k = 1 - 0.93 * e; if (B.root) B.place?.(o.x, o.y + (cy - o.y) * e, o.z, o.yaw + e * 3.4); B.fade?.(1 - clamp((k - 0.55) / 0.45)); gemAt(o.x, cy + Math.sin(T * 6) * 0.02, o.z, o.spin += dt * (4 + 8 * k), 1 + 0.2 * k); if ((o.tr = (o.tr || 0) - dt) <= 0) { o.tr = 0.07; burst('sparks', o.x, cy - 0.1, o.z, { n: 3, scale: 0.6 }); }
      if (k >= 1) { phase = 'turn'; o.at = T; o.turns = 0; if (B.root) B.root.visible = false; }
    } else if (phase === 'turn') { // three turns: each a little higher, faster and brighter
      const n = o.turns, long = TURN - Math.min(2, n) * 0.06, k = clamp(u / long), e = ease(clamp(k / 0.72)), lift = Math.sin(clamp(k / 0.72) * Math.PI) * (0.1 + 0.05 * Math.min(n, 2)), wob = Math.sin(clamp((k - 0.72) / 0.28) * TAU * 1.5) * 0.16 * (1 - k); o.lit = Math.min(1, (Math.min(n, 2) + e) / 3); gemAt(o.x, cy + lift + Math.sin(T * 2.4) * 0.015, o.z, o.spin0 + e * TAU, 1.12 + lift * 0.9, wob);
      if (!o.beat && k > 0.02) { o.beat = true; snd('crystal_turn', { pitch: 1 + Math.min(n, 3) * 0.12, vol: 0.6 + 0.12 * Math.min(n, 3), n }); ring(0.35 + 0.2 * Math.min(n, 2), 0.35); }
      if (k >= 1) { o.beat = false; o.turns++; o.at = T; o.spin0 = 0; const a = o.ans, want = a ? (a.ok ? 3 : clamp(a.turns ?? 2, 1, 3)) : 99; if (o.err || o.turns >= want) finish(!o.err && a.ok); else if (o.turns > 14) { o.err = new Error('no answer'); finish(false); } else burst('sparks', o.x, cy, o.z, { n: 4 + o.turns * 2, scale: 0.6 }); }
    } else if (phase === 'yes' || phase === 'no') {
      const k = clamp(u / 0.45), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; o.k = Math.max(0.06, e); o.glow = Math.max(0, 1 - u * 1.5); B.place?.(o.x, o.y + (cy - o.y) * (1 - ease(k)), o.z, o.yaw); B.fade?.(clamp(u / 0.16));
      if (phase === 'yes') { gemAt(o.x, cy + u * 1.1, o.z, o.spin += dt * 14, Math.max(0, 1.15 - u * 1.3)); if (!o.joy && u > 0.42) { o.joy = true; B.do?.('happy'); B.mood?.('happy'); charm.hearts(o.x, o.y + o.h * 0.9, o.z, 7, 0.45, 0.085); snd('friend'); } if (!o.joy2 && u > 1) { o.joy2 = true; burst('petals', o.x, o.y + o.h + 0.6, o.z, { n: 12 }); } if (u > 1.9) end(); }
      else { gemAt(o.x + u * 0.5 * o.side, cy - u * u * 0.6, o.z, o.spin += dt * 5, Math.max(0, 1 - u * 1.5)); if (!o.joy && u > 0.4) { o.joy = true; B.do?.('look'); B.mood?.('calm'); } if (u > 1.05) end(); }
    }
    if (!on) return; if (o.k !== k0) B.scale?.(o.k); if (o.glow !== o.was) { o.was = o.glow; B.glow?.(o.glow); } if (o.nod > 0) o.nod -= dt; paint(); look(dt); charm.update(dt, id);
  }
  function ring(hot, wide) { const r = R[7]; r.r = 0.3; r.t = 0; r.a = 1; r.hot = hot; r.wide = wide * 0.2; r.c.set('#bff4ff'); }
  function gemAt(x, y, z, a, s, tilt = 0) { if (!gem) return; gem.position.set(x, y, z); gem.rotation.set(tilt, a, tilt * 0.7); gem.scale.setScalar(Math.max(0.001, s * 0.9)); gem.visible = s > 0.02; }
  function finish(ok) { phase = ok ? 'yes' : 'no'; o.at = T; const y = o.y + o.mid + 0.5; if (o.B.root) o.B.root.visible = true; if (ok) { ring(1, 1.1); burst('stars', o.x, y, o.z, { n: 14, scale: 1.4 }); burst('glow', o.x, y, o.z, { scale: 1.8 }); burst('ring', o.x, o.y, o.z, { scale: 1.3 }); snd('crystal_yes'); } else { ring(0.3, 0.5); burst('puff', o.x, y - 0.2, o.z, { n: 6, scale: 0.8 }); snd('crystal_no'); } }
  // over your shoulder, a little to the side; with every turn of the crystal a bit closer
  const V = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dist: 0, fov: 50, side: 0, up: 0, look: 0, shift: 0 };
  function look(dt) {
    if (!cam?.orbit) return; const near = phase === 'song' ? 0 : phase === 'yes' ? 1.15 : phase === 'no' ? 0.5 : phase === 'turn' ? 0.45 + 0.17 * Math.min(3, o.turns) : 0.3, big = 1 + o.h * 0.42 + o.r * 0.3;
    V.x = o.x; V.y = o.y; V.z = o.z; V.yaw = o.a + (o.tall ? 0.42 : 0.62) * o.side; V.pitch = 0.5 - near * 0.12; V.dist = (o.tall ? 6.3 : 4.9) * big - near * 1.35; V.fov = o.tall ? 58 : 44; V.up = 0.35 + o.h * 0.4 + near * 0.12; cam.orbit(V, dt, 2.6);
  }
  function end() { const q = o, B = q.B; on = false; if (nav) nav.song = null; phase = ''; ears(false); if (rings) rings.visible = false; if (gem) gem.visible = false; for (const r of R) { r.said = false; r.a = 0; } B.scale?.(1); B.glow?.(0); B.fade?.(1); B.lookAt?.(null); if (B.root) B.root.visible = true; B.place?.(q.x, q.y, q.z, q.yaw); ui?.song?.(false); cam?.glide?.(1.1); o = null; if (q.err) q.no(q.err); else q.yes(q.ans ?? { ok: false, stopped: true, turns: 1 }); }
  function care() { if (!on) return; const n = now(); if (n - seen > 250) step(Math.min(0.05, Math.max(0, n - tick0) / 1000)); tick0 = n; if (on) requestAnimationFrame(care); }
  return {
    play, tap, get on() { return on; }, get phase() { return phase; }, get time() { return T; }, BEAT,
    update(dt) { if (!on) return; seen = now(); step(Math.min(dt, 0.1)); },
    stop() { if (on) end(); },
    dispose() { if (on) end(); for (const m of [rings, gem]) if (m) { scene.remove(m); if (m === rings) { m.geometry.dispose(); m.material.dispose(); } } charm.dispose(); },
  };
}
