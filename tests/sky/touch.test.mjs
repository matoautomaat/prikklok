// CLOUD GARDEN: stroking an animal, measured. The real bodies, the real hands: how far the hand is from the skin, whether it goes in,
// whether feet slide, for every creature young and grown, and that you can always walk away.  node --test tests/sky/touch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const R = new URL('../../web/sky/', import.meta.url).href;
globalThis.fetch = async u => { try { return new Response(readFileSync(new URL(u))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} }); globalThis.self ||= globalThis;
const warn = console.warn; console.warn = (...a) => (/sky: people without|THREE/.test(String(a[0])) ? 0 : warn(...a));
const THREE = await import(R + '../vendor/three-0.188.0/three-wok.min.js'), { createBeasts } = await import(R + 'echo/beasts.js'), { SPECIES } = await import(R + 'echo/rules/species.js'), { createPeople } = await import(R + 'people.js'), { createTouch } = await import(R + 'echo/touch.js');
const { wondersOf } = await import(R + 'echo/touch_wonder.js'), { Vector3: V3 } = THREE;
class Mat extends THREE.MeshToonMaterial { get sk() { return { u: { skQ: { value: { x: 0 } } } }; } }
const look = { U: { night: { value: 0 }, fogNear: { value: 50 }, fogFar: { value: 90 } }, Q: {}, toon: () => new Mat() }, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 0.46, 0.1, 100); camera.position.set(3, 1.5, 3); camera.updateMatrixWorld(true);
const people = await createPeople(scene, look), beasts = await createBeasts(look); await Promise.all(SPECIES.map(s => beasts.load(s.id)));
const settle = () => new Promise(r => setTimeout(r, 5));
export async function rig(who) {
  const you = people.make('me', { who }, { me: true }); for (let i = 0; i < 400 && (you.who !== who || !you.model); i++) await settle();
  const p = { x: 0, y: 0, z: 2, yaw: Math.PI, vx: 0, vy: 0, vz: 0, ground: { look: 'grass' }, dead: 0, wnx: 0, wnz: 0 }, X = {}, G = { turn: null };
  const T = createTouch({ w: { scene, look, camera }, W: {}, C: null, cam: null, you, p, X, beasts, fx: null, audio: null, input: null, turn: a => { G.turn = a; }, nav: () => null, goal: () => null });
  let t = 0; const s = { you, p, X, T, G, get t() { return t; }, step(dt = 1 / 30) { t += dt; const d = T.steer({ x: 0, z: 0 }); p.vx = d.x * 5.6; p.vz = d.z * 5.6; p.x += p.vx * dt; p.z += p.vz * dt; if (Math.hypot(p.vx, p.vz) > 0.3) p.yaw = Math.atan2(p.vx, p.vz); if (G.turn != null) { let q = G.turn - p.yaw; while (q > Math.PI) q -= 2 * Math.PI; while (q < -Math.PI) q += 2 * Math.PI; p.yaw += q * Math.min(1, dt * 9); if (Math.abs(q) < 0.03) G.turn = null; } people.pose(you, p, p.x, p.y, p.z, p.yaw, dt, t, X); T.update(dt, t); beasts.update(dt, t, null); T.late(dt); } };
  return s;
}
// ---- the skin and the hand as they are now
function skinOf(T, B) { const F = T.F; F.read(B); const n = F.points, P = new Float32Array(n * 3), o = {}; for (let i = 0; i < n; i++) { F.vertex(i, o); P[i * 3] = o.x; P[i * 3 + 1] = o.y; P[i * 3 + 2] = o.z; } return { P, I: B.body.mesh.geometry.index.array, n: B.body.mesh.geometry.drawRange.count === Infinity ? B.body.mesh.geometry.index.count : B.body.mesh.geometry.index.count }; }
const handOf = new Map();
function hand(you, arm) {
  const g = you.body.geometry, B = you.skeleton.bones, k = `${you.who}${arm}`; let l = handOf.get(k), x = arm > 0 ? 'l' : 'r'; if (!l) { const J = g.attributes.skinIndex, W = g.attributes.skinWeight, on = new Set([`hand_${x}`, `fingers_${x}`].map(q => B.indexOf(you.bones[q]))); l = []; for (let i = 0; i < g.attributes.position.count; i++) { let w = 0; for (let e = 0; e < 4; e++) if (on.has(J.getComponent(i, e))) w += W.getComponent(i, e); if (w > 0.9) l.push(i); } l = l.filter((_, i) => i % Math.ceil(l.length / 110) === 0); handOf.set(k, l); }
  you.root.updateMatrixWorld(true); you.skeleton.update(); return l.map(i => { const v = new V3().fromBufferAttribute(g.attributes.position, i); you.body.applyBoneTransform(i, v); return v.applyMatrix4(you.body.matrixWorld); });
}
const { max, min, sqrt, hypot } = Math;
function near(H, S) { // for each point of the hand: how far to the skin, below zero = inside
  let x0 = 9, y0 = 9, z0 = 9, x1 = -9, y1 = -9, z1 = -9; for (const h of H) { x0 = min(x0, h.x); x1 = max(x1, h.x); y0 = min(y0, h.y); y1 = max(y1, h.y); z0 = min(z0, h.z); z1 = max(z1, h.z); } const e = 0.05, { P, I } = S, l = [];
  for (let t = 0; t < S.n; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if (max(P[a], P[b], P[c]) < x0 - e || min(P[a], P[b], P[c]) > x1 + e || max(P[a + 1], P[b + 1], P[c + 1]) < y0 - e || min(P[a + 1], P[b + 1], P[c + 1]) > y1 + e || max(P[a + 2], P[b + 2], P[c + 2]) < z0 - e || min(P[a + 2], P[b + 2], P[c + 2]) > z1 + e) continue; l.push(a, b, c); }
  const all = H.map(h => { let best = 9, s = 0; for (let t = 0; t < l.length; t += 3) { const a = l[t], b = l[t + 1], c = l[t + 2], ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, px = h.x - ax, py = h.y - ay, pz = h.z - az, uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, pu = px * ux + py * uy + pz * uz, pv = px * vx + py * vy + pz * vz, D = uu * vv - uv * uv; if (D < 1e-14) continue; let m = (pu * vv - pv * uv) / D, n = (pv * uu - pu * uv) / D;
      if (m < 0 || n < 0 || m + n > 1) { let bd = 9e9, bm = 0, bn = 0; for (const [m0, n0, dm, dn] of [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, -1, 1]]) { const ex = dm * ux + dn * vx, ey = dm * uy + dn * vy, ez = dm * uz + dn * vz, qx = px - m0 * ux - n0 * vx, qy = py - m0 * uy - n0 * vy, qz = pz - m0 * uz - n0 * vz, k = max(0, min(1, (qx * ex + qy * ey + qz * ez) / (ex * ex + ey * ey + ez * ez))), d = (qx - k * ex) ** 2 + (qy - k * ey) ** 2 + (qz - k * ez) ** 2; if (d < bd) { bd = d; bm = m0 + k * dm; bn = n0 + k * dn; } } m = bm; n = bn; }
      const dx = px - m * ux - n * vx, dy = py - m * uy - n * vy, dz = pz - m * uz - n * vz, d = hypot(dx, dy, dz); const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, w = (nx * dx + ny * dy + nz * dz) / (sqrt(D) * d || 1); // on an edge two triangles are as near: the one that looks at the point counts
        if (d < best - 2e-5 || d < best + 2e-5 && Math.abs(w) > Math.abs(s)) { best = min(best, d); h.t = l[t] / 3; s = w; } } s = s >= 0 ? 1 : -1; return best * s; }); H.forEach((h, i) => { h.d = all[i]; }); all.sort((x, y) => x - y); return { min: all[0], low: all[Math.floor(all.length * 0.05)] };
}
export async function run(s, id, stage, { side = 1, temper = 'calm', hearts = 0, every = 6, max = 16, from = 2.2, yaw = 0, deep = true, stop = 99 } = {}) {
  const B = beasts.make(id, stage); scene.add(B.root); B.place(0, 0, 0, yaw); s.p.x = Math.sin(yaw + side * 1.1) * from; s.p.z = Math.cos(yaw + side * 1.1) * from; s.p.y = 0; s.p.yaw = Math.atan2(-s.p.x, -s.p.z); for (let i = 0; i < 6; i++) s.step(); let r = null, n = 0; const t0 = s.t, out = { gap: [], deep: [], far: [], slide: 0, reach: [], phases: {} }, feet = [new V3(), new V3()], was = [new V3(), new V3()]; const wasAir = [false, false]; let had = false;
  s.T.play({ B, id, stage, temper, hearts }).then(a => { r = a; }); await settle(); let ph = '';
  while (!r && s.t - t0 < max) { s.step(); if (s.t - t0 > stop) s.T.leave(); const T = s.T; if (T.phase !== ph) { ph = T.phase; out.phases[ph] ||= +(s.t - t0).toFixed(2); } if (n++ % 30 === 0) await settle();
    if (T.S.on > 0) { for (const i of [0, 1]) { T.S.feet(i, feet[i]); if (had && !T.S.air[i] && !wasAir[i]) out.slide = Math.max(out.slide, Math.hypot(feet[i].x - was[i].x, feet[i].z - was[i].z)); was[i].copy(feet[i]); wasAir[i] = T.S.air[i]; } had = true; } else had = false;
    if (T.phase === 'stroke' && T.touch > 0.9 && deep && n % every === 0) { const H = hand(s.you, T.S.arm), m = near(H, skinOf(T, B)); out.gap.push(m.low); out.deep.push(m.min); out.far.push(T.S.far); if (process.env.WHERE) { const N = T.S.n, F = T.S.f, S3 = new V3().crossVectors(N, F), pm = T.S.palmAt(), w = H.slice().sort((a, b) => a.d - b.d)[0], bd = B.body.mesh.geometry.attributes, nm = B.body.form.rig.names; if (w.d < -0.015) { const v = w.clone().sub(pm); let q = 0, m0 = -1; for (let e = 0; e < 4; e++) if (bd.skinWeight.getComponent(w.t, e) > m0) { m0 = bd.skinWeight.getComponent(w.t, e); q = bd.skinIndex.getComponent(w.t, e); } console.log('   ', T.row.toFixed(1), 'd', (w.d * 100).toFixed(1), 'x', (v.dot(F) * 100).toFixed(1), 'y', (v.dot(S3) * 100).toFixed(1), 'z', (v.dot(N) * 100).toFixed(1), 'on', nm[q], 'lift', (T.H.lift * 100).toFixed(1), 'tilt', T.H.tilt.toFixed(2), 'bend', T.S.bend.toFixed(2)); } } } }
  const seat = s.T.seat; for (let i = 0; i < 30; i++) s.step(); beasts.free(B); return { ...out, r, seat, time: s.t - t0 };
}
export { SPECIES, beasts, people, scene };
if (process.env.TOUCH === 'probe') { const s = await rig(process.env.WHO || 'lan'); for (const sp of SPECIES) { if (process.env.ONLY && !process.env.ONLY.split(',').includes(sp.id)) continue; for (const st of [0, 1]) for (const side of [1, -1]) { try { const o = await run(s, sp.id, st, { side }), f = v => (v * 100).toFixed(1), S = o.seat; console.log(sp.id.padEnd(8), st, side > 0 ? '+' : '-', S ? `low${S.low} lean${S.lean} d${S.d.toFixed(2)} psi${S.psi} row${S.from}-${S.to} hit${S.hit.toFixed(2)}` : 'NO SEAT', '| n', o.gap.length, 'gap max', f(Math.max(...o.gap)), 'med', f(o.gap.slice().sort((a, b) => a - b)[o.gap.length >> 1] ?? 9), 'deepest', f(Math.min(...o.deep)), 'far', Math.max(...o.far).toFixed(2), 'slide', f(o.slide), JSON.stringify(o.r), o.time.toFixed(1), JSON.stringify(o.phases)); } catch (e) { console.log(sp.id, st, side, 'ERROR', e.stack.split('\n').slice(0, 3).join(' ')); } } } }
else test('later', () => { assert.ok(wondersOf('vonkel')); });
