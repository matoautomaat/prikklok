// Nine homes of visitors (rules/homes_b.js): what they are built of, what they cost, and whether somebody on two feet can do everything in them. The
// hero here is the real one (sim.js): it walks round what is built, it may jump when something is in the way, and nothing is ever put in its place.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { HOMES_B } from '../../web/sky/echo/rules/homes_b.js';
import { stepsOf } from '../../web/sky/echo/rules/habitat.js';
import { DT, createRace, floorAt, newRunner } from '../../web/sky/sim.js';

const lands = {}, course = async land => (await (lands[land] ??= import(`../../web/sky/places/${land}.js`))).makeCourse({ level: 2 });
async function home(row, low = false) {
  const C = await course(row.land), U = { time: { value: 0 }, night: { value: 0 }, fogNear: { value: 60 }, fogFar: { value: 220 }, fogCol: { value: new THREE.Color('#cfe') } }, mats = [], look = { U, tier: 'medium', toon: o => { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.glow = o.glow; mats.push(m); return m; } }, ground = (x, z) => floorAt(C, x, z, (row.y ?? 0) + 3);
  const { build } = await import(`../../web/sky/echo/habitat/${row.id}.js`), A = build({ row, look, U, C, w: null, fx: null, low, THREE, ground, step: k => row.steps.find(s => s.kind === k) }); return { C, A, ground, mats, more: q => C.more({ kind: 'cyl', look: 'none', h: 0.4, ...q }) };
}
const count = A => { let n = 0, t = 0, bad = 0; A.group.traverseVisible(o => { if (!o.isMesh) return; n++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1); for (const v of g.attributes.position.array) if (!Number.isFinite(v)) bad++; if (o.isInstancedMesh) for (const v of o.instanceMatrix.array) if (!Number.isFinite(v)) bad++; if (![o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.scale.x].every(Number.isFinite)) bad++; }); return { n, t, bad }; };
const mid = (row, s, end) => s.kind === 'turn' ? s.parts.map((p, i) => (end || i === 0 ? p.goal : p.from)) : s.kind === 'place' ? s.things.map((_, i) => (end || i === 0 ? i : null)) : end ? (s.points ?? s.spots ?? s.tune ?? []).map((_, i) => i) : [0];

test('there are ten of them, each with its own picture, and none is a copy of another', async () => {
  assert.equal(HOMES_B.length, 10); const seen = new Set(); for (const row of HOMES_B) { const { A } = await home(row), q = count(A), key = q.n + ' ' + q.t; assert.ok(!seen.has(key), row.id); seen.add(key); assert.equal(row.art, undefined, `${row.id} has a picture of its own`); A.dispose(); }
});
for (const row of HOMES_B) {
  test(`${row.id}: built, at every step, by day and at night, without a mistake and not too heavy`, async () => {
    for (const low of [false, true]) { const { A } = await home(row, low); for (const s of row.steps) { const of = { turn: s.parts, place: s.things, light: s.spots, repeat: s.spots }[s.kind]; if (of) assert.equal(A.things?.[s.kind]?.length, of.length, `${s.kind}: one thing for each`); if (s.keeps) assert.equal(typeof A.keep[s.keeps], 'function', s.keeps); }
      assert.ok(A.pin, 'something small it gives you'); assert.deepEqual(Object.keys(A.keep).sort(), row.steps.filter(s => s.keeps).map(s => s.keeps).sort()); let T = 0, worst = { n: 0, t: 0 };
      const look = (night, step, now, state, me = { x: row.at[0], y: 0, z: row.at[1] }) => { for (let i = 0; i < 12; i++) A.update(T += 0.1, 0.1, { near: false, d: 6, night, step, now, play: now ? { state, held: null } : null, me }); const q = count(A); assert.equal(q.bad, 0, `${now?.kind}: a number that is none`); worst = { n: Math.max(worst.n, q.n), t: Math.max(worst.t, q.t) }; };
      for (const night of [0, 1]) for (const [i, s] of row.steps.entries()) { look(night, i, s, []); if (i) look(night, i, s, mid(row, s, false)); if (i) look(night, i, s, mid(row, s, true)); } look(0, 99, undefined, []);
      for (const s of row.steps) if (s.keeps) for (const k of [0.02, 0.5, 1]) { A.keep[s.keeps](k, 0.1); look(0, 99, undefined, []); look(1, 99, undefined, []); } for (let i = 0; i < 6; i++) for (const kind of ['light', 'repeat']) A.lit?.(i, 1, kind); look(1, 99, undefined, []);
      for (let v = 1; v < 4; v++) for (const [i, s] of stepsOf(row, v).entries()) { look(0, 99, s, []); if (i) look(0, 99, s, mid(row, s, true)); }
      assert.ok(worst.n <= 12, `${worst.n} strokes`); assert.ok(worst.t <= 25000, `${worst.t} triangles`); A.dispose(); }
  });
  test(`${row.id}: the hero walks to everything on its own two feet, also when all that stays is there`, async () => {
    const { C, A, more } = await home(row), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; for (const b of A.bodies ?? []) more(b); const marks = row.steps[0].marks, put = ([x, z]) => Object.assign(p, { x, z, y: floorAt(C, x, z, (row.y ?? 0) + 3) + 0.05, vx: 0, vy: 0, vz: 0, cp: 0 }); put(marks[0]);
    const go = ([x, z], near, what) => { let still = 0, bx = p.x, bz = p.z, jump = 0, side = 1; for (let i = 0; i < 14 / DT; i++) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < near) return; if (i % 30 === 29) { if (Math.hypot(p.x - bx, p.z - bz) < 0.4) { still++; jump = 26; side = still % 4 < 2 ? 1 : -1; } bx = p.x; bz = p.z; } if (jump) jump--; const a = Math.atan2(dx, dz) + (jump > 4 && still > 1 ? side * 1.1 : 0); W.step({ me: { x: Math.sin(a), z: Math.cos(a), jump: jump > 8 } }); W.ev.length = 0; assert.ok(p.y > (row.y ?? 0) - 4, `${what}: fell off`); } assert.fail(`${what}: stays ${Math.hypot(x - p.x, z - p.z).toFixed(1)} m away at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); };
    const round = (steps, name) => { for (const [i, s] of steps.entries()) { const say = `${name}, step ${i} (${s.kind})`; if (s.kind === 'follow') for (const q of s.marks) go(q, s.r ?? 2, say); else if (s.kind === 'still') go(s.at, (s.r ?? 1.4) * 0.8, say); else if (s.kind === 'route') for (const q of s.points) go(q, (s.r ?? 1.4) * 0.9, say); else for (const q of [...(s.things ?? s.parts ?? s.spots), ...(s.holes ?? [])]) go(q.at, Math.max(0.6, (s.r ?? 2) - 0.25), `${say} ${q.at}`); if (s.keeps && name === 'first') for (const q of A.solids?.[s.keeps] ?? []) more(q); } };
    round(row.steps, 'first'); go(row.steps.at(-1).stand ?? row.wait, 2.4, 'to say yes'); go(marks.at(-1), 2, 'away again'); for (let v = 1; v < 4; v++) round(stepsOf(row, v), 'visit ' + v); A.dispose();
  });
}
test('Kwaki: the hero may get wet, Kwaki does not: over the leaves you walk with dry feet to its island', async () => {
  const row = HOMES_B.find(q => q.id === 'kwaki'), { C, A, more } = await home(row), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; for (const b of [...A.bodies, ...A.solids.bridge]) more(b); const way = row.steps.find(s => s.kind === 'route').points; Object.assign(p, { x: 12.9, z: -46.2, y: floorAt(C, 12.9, -46.2, 3) + 0.05 }); let low = 9;
  for (const [x, z] of way) for (let i = 0; i < 5 / DT; i++) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 0.35) break; W.step({ me: { x: dx / d * 0.8, z: dz / d * 0.8 } }); W.ev.length = 0; low = Math.min(low, p.y); } assert.ok(Math.hypot(p.x - way.at(-1)[0], p.z - way.at(-1)[1]) < 0.5, `${p.x.toFixed(1)},${p.z.toFixed(1)}`); assert.ok(low > -0.32, `lowest ${low.toFixed(2)}`); A.dispose();
});
