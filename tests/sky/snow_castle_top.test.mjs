// The top of the palace of ice: what you see is what you stand on, the picture does not switch before your eyes, and the lens never leaps.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { newRunner, createRace } from '../../web/sky/sim.js';
import { lensAt } from '../../web/sky/lens.js';
import { place, eaveAt, ROOFS, WELL } from '../../web/sky/echo/snow/castle_plan.js';
import { H } from '../../web/sky/echo/snow/places.js';
import { build, NAMES, createCastle } from '../../web/sky/echo/snow/castle.js';

const C = makeCourse(), put = place(H).map(s => C.more(s)), G = Object.fromEntries(NAMES.map(n => [n, build(n)]));
const drop = (x, y, z, n = 200) => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, { x: H.x + x, y, z: H.z + z }); for (let i = 0; i < n; i++) W.step({ me: { x: 0, z: 0 } }); return p; };
const tris = (g, f) => { const P = g.attributes.position, I = g.index; for (let i = 0; i < I.count; i += 3) f([0, 1, 2].map(k => { const v = I.getX(i + k); return [P.getX(v), P.getY(v), P.getZ(v)]; })); };

test('the great roof does not go through the round stair', () => {
  let n = 0; tris(G.roofs, t => { const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3, z = (t[0][2] + t[1][2] + t[2][2]) / 3; if (y > 13 && y < 18.5 && Math.hypot(x - WELL.x, z - WELL.z) < WELL.r - .35) n++; }); assert.equal(n, 0, n + ' faces of the roof in the shaft of the stair');
});
test('the great roof carries you where you see it', () => {
  let n = 0; for (const x of [-11, -9, 9, 11]) for (const z of [-7.4, -3.6, 3.2]) { const y = eaveAt(ROOFS.great, x, z); if (y === null) continue; const p = drop(x, y + 1.4, z, 90); assert.ok(p.y > y - .5, `${x},${z}: through the roof at ${y.toFixed(1)}, now ${p.y.toFixed(1)}`); n++; } assert.ok(n >= 10, n + ' places');
});
test('nobody stands on air inside a tower', () => {
  for (const s of [-1, 1]) for (const [x, z] of [[13.5, 6], [9.3, -9.1]]) { const p = drop(s * x, 24, z); assert.ok(Math.hypot(p.x - H.x - s * x, p.z - H.z - z) > .8 || p.y > 28, `inside the tower at ${x},${z}: ${p.y}`); }
});
test('what is drawn: all of it on the sky terrace, in the stair and at the gate, and no switching to and fro on a border', () => {
  const K = { w: { scene: new THREE.Scene() }, look: { toon: () => new THREE.MeshLambertMaterial({ vertexColors: true }) }, low: true, places: { H } }, c = createCastle(K);
  const at = (x, y, z) => ({ x: H.x + x, y, z: H.z + z }), see = (e, p) => { const m = c.seenBy(e, p, c.inside(p.x, p.y, p.z)); c.view(m); return m; };
  c.view('out'); assert.equal(see(at(0, 6, 1), at(0, 4.2, -2)), 'in'); assert.equal(see(at(0, 6, 9), at(0, 4.2, 4)), 'door'); assert.equal(see(at(2, 19, -13), at(-1.6, 17.6, -11)), 'door'); assert.equal(see(at(0, 29, 9), at(0, 26.2, 1.6)), 'out'); assert.equal(see(at(6, 7, -13), at(4, 4.2, -11.6)), 'door', 'behind the stair you see its floor');
  // a lens that trembles by half a metre on every border changes at most once
  for (const [e, p] of [[[0, 6, 6], [0, 4.2, 2]], [[0, 4, 21], [0, .2, 16]], [[5, 20, -10.5], [4, 17.5, -7]], [[0, 11.5, -11], [0, 10.9, -12]]]) { c.view('out'); let last = null, n = 0; for (let i = 0; i < 40; i++) { const k = i % 2 ? .2 : -.2, m = see(at(e[0], e[1] + k, e[2] + k), at(...p)); if (last && m !== last) n++; last = m; } assert.ok(n <= 1, `${e}: ${n} switches`); }
});
test('on the terrace nothing presses the lens down from one picture to the next', () => {
  const walls = put.filter(s => s.wall || s.lens), O = {}; let worst = 0, at = ''; for (const [x, z] of [[-5.6, -6.8], [5.6, -6.8], [-5.2, -6.4], [-6, -7.2], [0, -8]]) { let last = null; for (let a = 0; a < 6.3; a += .02) { lensAt(walls, H.x + x, 18.8, H.z + z, a, 2.4, 6, O); if (last !== null && Math.abs(O.rise - last) > worst) { worst = Math.abs(O.rise - last); at = `${x},${z} ${a.toFixed(2)}`; } last = O.rise; } } assert.ok(worst < .6, `${worst.toFixed(2)} m at ${at}`);
});
