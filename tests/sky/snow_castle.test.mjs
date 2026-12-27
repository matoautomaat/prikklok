// The palace of ice: you can really walk to the top and back, slide down, and everything grows out of what was there before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFar, buildFar } from '../../web/sky/echo/snow/far.js';
import { planes, pick, createBeside, createSlices } from '../../web/sky/echo/snow/seen.js';
import { MARKS } from '../../web/sky/echo/snow/ice.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { newRunner, createRace, DT } from '../../web/sky/sim.js';
import { lensAt } from '../../web/sky/lens.js';
import { solids, place, WELL } from '../../web/sky/echo/snow/castle_plan.js';
import { H } from '../../web/sky/echo/snow/places.js';
import { GROW, LIFT } from '../../web/sky/echo/snow/cues.js';
import { build, NAMES, createCastle } from '../../web/sky/echo/snow/castle.js';

const D = Math.PI / 180, C = makeCourse(), put = place(H).map(s => C.more(s));
const G = Object.fromEntries(NAMES.map(n => [n, build(n)]));
function walk(pts, from, each = () => {}) { // local x, z, and the height you should have there
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, { x: H.x + from[0], y: from[1], z: H.z + from[2] }); let i = 0, n = 0, stuck = 0;
  while (i < pts.length && n < 60 * 60) { const [x, z, y] = pts[i], dx = H.x + x - p.x, dz = H.z + z - p.z, d = Math.hypot(dx, dz); if (d < .45 && (y === undefined || Math.abs(p.y - y) < .6)) { i++; stuck = 0; continue; } const a = p.x, b = p.z; W.step({ me: { x: dx / (d || 1), z: dz / (d || 1) } }); n++; each(p); if (Math.hypot(p.x - a, p.z - b) < .01 && ++stuck > 90) break; }
  return { ok: i >= pts.length, at: i, s: n * DT, x: p.x - H.x, y: p.y, z: p.z - H.z, ground: p.ground?.name };
}
const step = i => { const a = (-45 + 30 * i) * D; return [WELL.x + 2.3 * Math.sin(a), WELL.z + 2.3 * Math.cos(a), 4.2 + .36 * i]; }, steps = (a, b) => { const l = []; for (let i = a; a < b ? i <= b : i >= b; i += a < b ? 1 : -1) l.push(step(i)); return l; };
const UP = [[0, 9, 4.2], [0, 3, 4.2], [0, -8.6, 4.2], ...steps(1, 14), [0, -8.3, 9.4], ...steps(15, 37), [0, -8, 17.5], ...steps(38, 61), [0, -8, 26.2], [0, 1.6, 26.2]];

test('on foot from the snow to the sky terrace and back down', () => {
  const up = walk(UP, [0, .3, 21]); assert.ok(up.ok, JSON.stringify(up)); assert.ok(up.s < 40, up.s + ' s'); assert.ok(Math.abs(up.y - 26.2) < .1);
  const down = walk([...UP].reverse().slice(1).concat([[0, 21]]), [0, 26.25, 1.6]); assert.ok(down.ok, JSON.stringify(down)); assert.ok(down.y < 1, 'on the snow ' + down.y);
});
test('along both galleries, and the slide brings you out beside the palace but never up', () => {
  for (const s of [-1, 1]) { const r = walk([[s * 6, -8.2, 9.4], [s * 8.4, -7.6, 9.4], [s * 8.4, 4.6, 9.4]], [0, 9.5, -8.2]); assert.ok(r.ok, JSON.stringify(r)); }
  const r = walk([[9, -6], [16.6, -6], [17.1, -4], [17.1, 3.4], [18.6, 4.1], [28.6, 4.1]], [5, 17.6, -6]); assert.ok(r.ok, JSON.stringify(r)); assert.ok(r.s < 12, r.s + ' s'); assert.ok(r.y < 1.2, 'down ' + r.y);
  const back = walk([[19, 4.1, 8]], [28.8, .5, 4.1]); assert.ok(!back.ok, 'nobody climbs the slide');
});
test('in the spiral the lens stays within the posts', () => {
  const walls = put.filter(s => s.wall || s.lens), O = {}; let far = 0, n = 0; walk(steps(15, 36), [step(14)[0], step(14)[2] + .1, step(14)[1]], p => { if (n++ % 6) return; const a = Math.atan2(p.vx, p.vz); lensAt(walls, p.x, p.y + 1.32, p.z, a, .5, 2.4, O); const x = p.x - Math.sin(a) * O.back - H.x, z = p.z - Math.cos(a) * O.back - H.z - WELL.z; if (Math.abs(Math.atan2(x, z)) > 34 * D) far = Math.max(far, Math.hypot(x, z)); }); /* in front the four doorways are open: there it looks out into the hall or over the terrace */ assert.ok(n > 60); assert.ok(far < 3.35, 'lens at ' + far);
});
test('the ice hooks into the light of the game', () => { const f = readFileSync(new URL('../../web/sky/look.js', import.meta.url), 'utf8'); for (const m of MARKS) assert.equal(f.split(m).length, 2, m); });
test('few solids, and none of them where somebody stands or sings', () => {
  const L = solids(); assert.ok(L.length <= 182, L.length) /* with the foot in the sea and its bridge */; for (const [x, z, r] of [[0, 21, 1.5], [1.8, 24.5, 1.5], [2, 22.5, 1.5], [5, 22, 1.5]]) for (const s of L) { if (s.name === 'shelf' || s.name === 'feathers') continue; const d = s.kind === 'cyl' ? Math.hypot(x - s.x, z - s.z) - s.r : Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hx), Math.max(0, Math.abs(z - s.z) - s.hz)); assert.ok(d > r, `${s.name} ${d}`); }
});
test('every moment of the song has its part; everything grows from its own foot or from below', () => {
  const ids = new Set(); for (const n of NAMES) for (const id of Object.keys(G[n].userData.parts)) ids.add(id); for (const [id] of GROW) assert.ok(ids.has(id), id);
  for (const n of NAMES) { const g = G[n], P = g.attributes.position, A = g.attributes.aAnchor, box = new Map(), key = i => A.getX(i).toFixed(2) + A.getY(i).toFixed(2) + A.getZ(i).toFixed(2); for (let i = 0; i < P.count; i++) { const k = key(i), y = P.getY(i); assert.ok(Number.isFinite(y + P.getX(i) + P.getZ(i)), n); box.set(k, Math.max(box.get(k) ?? -99, y)); } for (let i = 0; i < P.count; i++) assert.ok(A.getY(i) <= box.get(key(i)) + 1.9, `${n}: a root above its part at ${A.getY(i)}`); } // chains and petals hang from what is just above them
});
test('light enough: triangles of each zone and of what is seen together', () => {
  const t = Object.fromEntries(NAMES.map(n => [n, G[n].index.count / 3])), all = Object.values(t).reduce((a, b) => a + b); assert.ok(all - t.hall <= 50000, JSON.stringify(t)); assert.ok(t.foot + t.hall + t.spiral <= 45000, JSON.stringify(t)); for (const n of NAMES) { const w = G[n].userData.when; for (let i = 1; i < w.length; i++) assert.ok(w[i] >= w[i - 1], 'in the order of birth'); assert.equal(G[n].userData.lite.full, G[n].index.count); }
});
test('time is pure, the disc rises with the song, nothing stays behind', async () => {
  const scene = new THREE.Scene(), look = { toon: () => new THREE.MeshLambertMaterial({ vertexColors: true }) }, P = createCastle({ w: { scene }, look, low: true, places: { H } }); await P.build(); P.view('film'); const say = () => JSON.stringify([P.tris, P.calls, P.disc(), ...Object.values(P.mesh).map(o => [o.visible, o.geometry.drawRange.count])]);
  P.time(0); P.time(50); const a = say(); P.time(96); P.time(50); assert.equal(say(), a); P.time(20); const few = P.tris; P.time(96); assert.ok(few < P.tris * .2, 'what is not there yet costs nothing'); P.time(LIFT.t1); assert.ok(Math.abs(P.disc().y - LIFT.y1) < .01);
  assert.equal(P.inside(H.x, 5, H.z), 1); assert.equal(P.inside(H.x, 5, H.z + 12), 0); for (const n of ['door', 'hall', 'lamp', 'sky', 'eira', 'pal', 'slide']) assert.ok(Number.isFinite(P.point(n).x)); for (const [id, t0, s] of GROW) { const f = P.part(id); assert.ok(f.front(t0).y <= f.front(t0 + s).y || id === 'slide', id); }
  let freed = 0; for (const o of Object.values(P.mesh)) o.geometry.addEventListener('dispose', () => freed++); P.dispose(); assert.equal(scene.children.length, 0); assert.equal(freed, Object.keys(P.mesh).length);
});
test('from far away: light, as high as the real one, and it goes away clean', () => {
  const g = buildFar(), top = n => { let y = 0; const P = n.attributes.position; for (let i = 0; i < P.count; i++) { assert.ok(Number.isFinite(P.getX(i) + P.getY(i) + P.getZ(i))); y = Math.max(y, P.getY(i)); } return y; }; assert.ok(g.index.count / 3 <= 6000, g.index.count / 3); assert.ok(Math.abs(top(g) - Math.max(...NAMES.map(n => top(G[n])))) < 1);
  const scene = new THREE.Scene(), F = createFar({ w: { scene }, look: { toon: () => new THREE.MeshLambertMaterial({ vertexColors: true }) }, places: { H } }); assert.equal(F.calls, 0); F.lit(1); F.show(1); assert.ok(F.calls > 0 && F.calls <= 3); F.melt(1); F.show(0); assert.equal(F.calls, 0); F.dispose(); assert.equal(scene.children.length, 0);
});
test('what is left out looks away from every place you can reach before it is sorted again', () => {
  let all = 0, kept = 0; for (const [x, y, z] of [[0, 1.7, 24], [-30, 22, -46], [40, 12, 10], [0, 19, 3], [0, 6, 0]]) for (const n of ['foot', 'rock', 'front', 'roofs', 'crown']) {
    const I = G[n].index.array, O = planes(G[n]), to = new I.constructor(I.length), k = pick(I, O, to, x, y, z), in_ = new Set(); for (let i = 0; i < k; i += 3) in_.add(`${to[i]} ${to[i + 1]} ${to[i + 2]}`); all += I.length; kept += k;
    for (const [a, b, c] of [[0, 0, 0], [5, 5, 5], [-5, 5, -5], [5, -5, -5], [-5, -5, 5]]) for (let i = 0; i < O.length / 4; i++) if (O[i * 4] * (x + a) + O[i * 4 + 1] * (y + b) + O[i * 4 + 2] * (z + c) - O[i * 4 + 3] > 0) assert.ok(in_.has(`${I[i * 3]} ${I[i * 3 + 1]} ${I[i * 3 + 2]}`), n); }
  assert.ok(kept < all * .8, 'and it helps ' + kept / all); console.log('kept', (kept / all).toFixed(2));
});
test('beside the picture it is left out, before you it is drawn, also after it was warmed up far below the sea', () => {
  const root = new THREE.Object3D(), list = NAMES.map(n => { const o = new THREE.Mesh(G[n]); root.add(o); return o; }), beside = createBeside(root), cam = new THREE.PerspectiveCamera(50, .46, .1, 900), on = () => list.filter(o => o.layers.isEnabled(0)).length;
  const look = (x, z) => { cam.position.set(H.x, 3, H.z + 32); cam.lookAt(H.x + x, 6, H.z + 32 + z); cam.updateMatrixWorld(); beside(list, cam); return on(); };
  root.position.set(H.x, -400, H.z); beside(list, null); assert.equal(on(), NAMES.length); assert.equal(look(0, -30), 0, 'far below: nothing to see');
  root.position.y = 0; assert.ok(look(0, -30) >= NAMES.length - 1, 'it stands: ' + on()); assert.equal(look(0, 30), 0, 'behind you'); beside(list, null); assert.equal(on(), NAMES.length);
});
test('the hall in slices: what the gate and the picture show is always drawn, the rest mostly not', () => {
  const root = new THREE.Object3D(); root.position.set(H.x, 0, H.z); const hall = new THREE.Mesh(G.hall); root.add(hall); const L = createSlices(root); L.add(hall); const cam = new THREE.PerspectiveCamera(50, 2.16, .1, 900), v = new THREE.Vector3(), P = G.hall.attributes.position.array, I = G.hall.index.array; let kept = 0, all = 0, looked = 0;
  for (const [x, y, z] of [[-4, 6.2, 7.8], [4, 6.5, 7.2], [0, 6.7, 9], [-2, 6, 6.5], [0, 6, 12], [2.7, 6.1, 1], [-6, 6.5, -3], [0, 6.6, 3]]) for (let q = 0; q < 12; q++) {
    cam.position.set(H.x + x, y, H.z + z); cam.lookAt(H.x + x + Math.sin(q * Math.PI / 6), y - .2, H.z + z + Math.cos(q * Math.PI / 6)); cam.updateMatrixWorld(); L.update(cam, { x, y, z }, true); const on = new Set();
    for (const o of root.children) if (o.visible) { const g = o.geometry, J = g.index.array, r = g.drawRange; kept += r.count; for (let i = r.start; i < r.start + r.count; i += 3) on.add(`${J[i]} ${J[i + 1]} ${J[i + 2]}`); } all += I.length;
    for (let i = 0; i < I.length; i += 3) { let X = 0, Y = 0, Z = 0; for (let c = 0; c < 3; c++) { X += P[I[i + c] * 3] / 3; Y += P[I[i + c] * 3 + 1] / 3; Z += P[I[i + c] * 3 + 2] / 3; } if (z > 5.4) { if (Z >= 5.4) continue; const k = (z - 5.4) / (z - Z), gx = x + (X - x) * k, gy = y + (Y - y) * k; if (Math.hypot(gx, gy - 5.73) > 2.7) continue; } v.set(X + H.x, Y, Z + H.z).project(cam); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) continue; looked++; assert.ok(on.has(`${I[i]} ${I[i + 1]} ${I[i + 2]}`), `from ${x}, ${y}, ${z} at ${q * 30}: ${X.toFixed(1)}, ${Y.toFixed(1)}, ${Z.toFixed(1)}`); }
  }
  assert.ok(looked > 20000, 'looked at ' + looked); assert.ok(kept < all * .55, 'and it helps ' + kept / all); L.update(null, null, false); assert.equal(hall.geometry, G.hall); assert.equal(root.children.filter(o => o.visible).length, 1); L.dispose(); assert.equal(root.children.length, 1); console.log('hall kept', (kept / all).toFixed(2));
});
