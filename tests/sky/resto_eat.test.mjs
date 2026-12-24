// CHEN'S GARDEN: does everybody really eat? The point of the sticks is in the food, then in the mouth, the bite hangs on it, the plate gets emptier,
// nobody eats like a machine; and the same for you, tap by tap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';

const stub = `import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; export const got = {}, slow = () => {}, within = p => p; export async function bytes(u) { const b = await readFile(fileURLToPath(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } export async function picture() { return { width: 64, height: 64 }; } export const LIMIT = 1, once = t => t, sheet = url => ({ url, most: 0 }), squeeze = i => i;`;
register('data:text/javascript,' + encodeURIComponent(`const S = ${JSON.stringify(stub)}; export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'stub:fetch', shortCircuit: true } : n(s, c); } export async function load(u, c, n) { if (u === 'stub:fetch') return { format: 'module', shortCircuit: true, source: S }; if (/web.(sky|vendor).*[.]js$/.test(u)) return { format: 'module', shortCircuit: true, source: await (await import('node:fs/promises')).readFile(new URL(u)) }; return n(u, c); }`));
globalThis.self ??= globalThis;
const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createCrowd } = await import('../../web/sky/echo/crowd.js'), { foodOf } = await import('../../web/sky/echo/crowd_eat.js'), { createEater, roundAt, AT, ROUND } = await import('../../web/sky/echo/resto_eat.js');
const look = { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: new Set(), U: {} }, A = plan.AT, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const make = () => createCrowd({ look, at: { ...A }, seats: plan.SEATS, plan, yard, food() {} });

test('a mouthful: the point is in the food and then in the mouth, at every age and with sticks, spoon and fork', async () => {
  const C = await make(), cam = new THREE.PerspectiveCamera(60, 0.6, 0.1, 200), me = { x: 99, y: 0, z: 99 }, run = n => { for (let i = 0; i < n; i++) C.update(1 / 30, me, cam, 0); }, by = id => C.people.find(P => P.r.id === id); for (const q of C.parties) { q.fun = q.cheer = q.tea = q.talk = 999; q.stay = 9999; }
  const see = P => { cam.position.set(A.x + P.x + Math.sin(P.yaw + 0.8) * 2, A.y + P.y + 1.4, A.z + P.z + Math.cos(P.yaw + 0.8) * 2); cam.lookAt(A.x + P.x, A.y + P.y + 0.8, A.z + P.z); cam.updateMatrixWorld(); };
  for (const [id, kind] of [['g03', 'duck'], ['g12', 'soup'], ['g08', 'rice'], ['g07', 'dumplings'], ['g16', 'noodles']]) {
    const P = by(id); see(P); run(40); C.now.dish(P.at.id, kind, 1); C.now.eat(P); let bowl = false, food = 9, mouth = 9, was = null, had = false, most = 0; const [H] = foodOf(kind), s = P.at, d = s.far, plate = [s.x + Math.sin(s.yaw) * d, s.y + plan.TABLE_H + 0.006 + H, s.z + Math.cos(s.yaw) * d];
    for (let f = 0; f < 30 * 14 && P.act === 'eat'; f++) {
      run(1); const t = C.now.point(P, P.tool), c = Math.cos(P.yaw), n = Math.sin(P.yaw), m = P.mouth, z = P.size, lip = [P.x + (m[0] * c + m[2] * n) * z, P.y + m[1] * z, P.z + (m[2] * c - m[0] * n) * z], on = P.things.bite.at; if (P.has.has('bowl') && P.things.bowl.at === 'L') bowl = true;
      assert.ok(Object.values(P.things).filter(e => e.at).length <= 7, id + ': not more things than there is room for'); if (t && !on) food = Math.min(food, dist(t, plate)); if (on && on[0] === 'on') had = true; if (t && had) mouth = Math.min(mouth, dist(t, lip)); if (t && was) most = Math.max(most, dist(t, was) * 30); was = t;
    }
    if (!bowl) assert.ok(food < 0.075, `${id}: in the food, ${(food * 100).toFixed(1)} cm from the middle of the plate`); assert.ok(had, id + ' had something on it'); assert.ok(mouth < 0.02, `${id}: at the mouth, ${(mouth * 100).toFixed(1)} cm`); assert.ok(most < 2.6, `${id}: calm, ${most.toFixed(2)} m/s`);
  } C.dispose();
});
test('two minutes at the table: bites 5 to 25 seconds apart, plates get emptier, neighbours do not eat in step', async () => {
  const C = await make(), cam = new THREE.PerspectiveCamera(60, 0.6, 0.1, 200), me = { x: 99, y: 0, z: 99 }, at = new Map(); for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; } const G = C.parties.filter(q => Math.abs(q.who[0].x - C.parties[0].who[0].x) < 5).flatMap(q => q.who), P0 = G[0]; cam.position.set(A.x + P0.x, A.y + 1.7, A.z + P0.z + 2); cam.lookAt(A.x + P0.x, A.y + 1, A.z + P0.z); cam.updateMatrixWorld();
  for (const P of G) C.now.dish(P.at.id, 'curry', 1); const has = new Map(); let same = 0, all = 0; for (let f = 0; f < 120 * 30; f++) { C.update(1 / 30, me, cam, 0); for (const P of G) { const on = !!P.things.bite.at; if (on && !has.get(P)) { const l = at.get(P) || at.set(P, []).get(P); l.push(f / 30); all++; for (const Q of P.party.who) if (Q !== P && at.get(Q) && Math.abs(at.get(Q).at(-1) - f / 30) < 0.12) same++; } has.set(P, on); } }
  const gaps = [...at.values()].flatMap(l => l.slice(1).map((t, i) => t - l[i])).sort((a, b) => a - b), mid = gaps[gaps.length >> 1]; assert.ok(all > G.length * 3, 'they do eat: ' + all); assert.ok(mid > 4 && mid < 25, 'a bite every ' + mid?.toFixed(1) + ' s'); assert.ok(same < all * 0.06, `in step: ${same} of ${all}`); C.dispose();
});
test('you: one tap is one round, the bite leaves the plate at the pick, fast taps are all eaten', () => {
  assert.ok(roundAt(0.6).have && roundAt(AT.mouth + 0.05).up > 0.99 && roundAt(AT.mouth).open && !roundAt(AT.down).have && !roundAt(0).open); assert.equal(roundAt(ROUND + 1).up, 0);
  const o = (p, v) => { const b = new THREE.Object3D(); b.position.set(...v); p?.add(b); return b; }, by = {}; by.hips = o(null, [0, 0.55, 0]); by.spine = o(by.hips, [0, 0.09, 0]); by.chest = o(by.spine, [0, 0.105, 0]); by.neck = o(by.chest, [0, 0.135, -0.012]); by.head = o(by.neck, [0, 0.053, 0.008]); by.shoulder_r = o(by.chest, [-0.03, 0.105, -0.006]); by.upperarm_r = o(by.shoulder_r, [-0.10, 0, 0]); by.forearm_r = o(by.upperarm_r, [-0.14, -0.17, 0]); by.hand_r = o(by.forearm_r, [-0.13, -0.156, 0]);
  const E = createEater({ thing: () => new THREE.Mesh(new THREE.BufferGeometry()), reach() {} }); let left = 9, faces = new Set(); E.begin('rice', [0, 0.76, 0.47]); for (let k = 0; k < 9; k++) { E.bite(() => left--); for (let i = 0; i < 12; i++) { const q = E.tick(1 / 30); faces.add(q.face); E.bend(by); assert.ok([...E.tip.toArray(), q.lean, q.nod].every(Number.isFinite)); } }
  for (let i = 0; i < 300; i++) { E.tick(1 / 30); E.bend(by); } assert.equal(left, 0, 'nine taps, nine bites'); assert.ok(faces.has('hup'), 'the mouth opens'); E.bite(() => {}); for (let t = 0; t < 1; t += 1 / 60) { E.tick(1 / 60); E.bend(by); } assert.ok(E.tip.distanceTo(E.lips) < 0.015, 'the point is in the mouth'); E.end(); assert.equal(E.on, null);
});

test('the arm of the player is really set in the game: the line that bends the body is code, not swallowed by a comment', async () => { // it happened once: nobody ate, and all sums were green
  const { readFileSync } = await import('node:fs'), code = readFileSync(new URL('../../web/sky/echo/resto_play.js', import.meta.url), 'utf8').split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  assert.match(code, /e\?\.bend\?\.\(you\.bones\)/); assert.match(code, /dine\.bend\(by\)/); assert.match(code, /m\.bent = true/);
});
