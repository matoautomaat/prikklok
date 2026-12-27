// Alone and without a clock you always come back to where you last stood safely: not at the next checkpoint after some falls (that carried you
// 240 metres off in a big land), not inside a wall, not on something that moves away and not among wild creatures. A race keeps its own rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, newRunner, floorAt, inside, camped } from '../../web/sky/sim.js';

const LANDS = {}; for (const k of ['isles', 'bellwater', 'skerry', 'haunt', 'peak']) LANDS[k] = (await import(`../../web/sky/places/${k}.js`)).makeCourse({ level: 1 });
const still = { me: { x: 0, z: 0, jump: false, slide: false } };
const world = C => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.clock = 0; return { p, W }; };
const put = (p, x, y, z) => Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, ground: null, dead: 0, calm: 0, back: 0 });
const steps = (W, n) => { for (let i = 0; i < n; i++) { W.step(still); W.ev.length = 0; } };
function fall(W, p) { const was = p.falls; p.ground = null; p.calm = 0; p.dead = 0.1; for (let i = 0; i < 60 && p.falls === was; i++) W.step(still); W.ev.length = 0; return { x: p.x, z: p.z }; }
// open flat ground, away from creatures and walls: up to n places far from each other
function places(C, n) {
  const out = []; for (let r = 4; r < 70 && out.length < n; r += 6) for (let a = 0; a < 12 && out.length < n; a++) {
    const x = C.start.x + Math.sin(a) * r, z = C.start.z - r * Math.cos(a), y = floorAt(C, x, z, 3); if (!(y > -1 && y < 3) || camped(C, x, y, z) || inside(C, x, y, z) || out.some(q => Math.hypot(q.x - x, q.z - z) < 9)) continue;
    const { p, W } = world(C); put(p, x, y + 0.05, z); steps(W, 20); const g = p.ground; if (!g || g.move || g.turns || g.crumble || !p.last || Math.hypot(p.last.x - x, p.last.z - z) > 0.6) continue; out.push({ x, y, z });
  } return out;
}
for (const [k, C] of Object.entries(LANDS)) test(`${k}: six falls in six places bring you back to those six places`, () => {
  const l = places(C, 6), { p, W } = world(C); assert.equal(l.length, 6, 'places found: ' + l.length); const cp = p.cp;
  for (const q of l) { put(p, q.x, q.y + 0.05, q.z); steps(W, 20); const b = fall(W, p); assert(Math.hypot(b.x - q.x, b.z - q.z) < 1.5, `fell at ${[q.x, q.z].map(Math.round)}, came back at ${[b.x, b.z].map(Math.round)}`); }
  assert(p.cp >= cp);
});
test('nobody is put back among wild creatures or before a guard', () => {
  let n = 0; for (const [k, C] of Object.entries(LANDS)) { const from = places(C, 1)[0]; for (const h of [...C.homes, ...(C.guards || [])]) {
    const { p, W } = world(C); put(p, from.x, from.y + 0.05, from.z); steps(W, 20); put(p, h.x, h.y + 0.05, h.z); steps(W, 20); if (!p.ground) continue; const b = fall(W, p); n++; assert(!camped(C, b.x, p.y - 1.2, b.z), `${k} ${h.id}: back in the camp`); assert(Math.hypot(b.x - from.x, b.z - from.z) < 1.5, `${k} ${h.id}: not back at the last safe place`);
  } } assert(n > 100, 'camps looked at: ' + n);
});
test('a place inside a wall or on something that moves is not remembered', () => {
  const C = LANDS.bellwater, a = places(C, 1)[0], { p, W } = world(C); put(p, a.x, a.y + 0.05, a.z); steps(W, 20); const l = { ...p.last };
  let walls = 0, moves = 0; for (const [k, D] of Object.entries(LANDS)) for (const s of D.solids) { if (!s.move && !(s.kind === 'box' && s.h > 2)) continue; const v = world(D); v.p.last = { x: 1e3, y: 0, z: 1e3 }; put(v.p, s.x, s.y + 0.05, s.z); for (let i = 0; i < 15; i++) { v.W.step(still); v.W.ev.length = 0; const q = v.p.last; if (q.x === 1e3) continue; assert(!inside(D, q.x, q.y, q.z), `${k} ${s.name || s.kind} ${[q.x, q.y, q.z].map(Math.round)}: inside a wall`); } if (s.move) moves++; else walls++; if (s.move && v.p.ground === s) assert.equal(v.p.last.x, 1e3, k + ': remembered on something that moves'); }
  assert(walls > 20 && moves > 0, `walls ${walls}, moving ${moves}`); assert(!inside(C, l.x, l.y, l.z));
});
test('fallen again without touching anything: that place is no good, back to the checkpoint', () => {
  const C = LANDS.isles, { p, W } = world(C); p.last = { x: 5000, y: 0, z: 5000 }; let b = fall(W, p); assert.equal(b.x, 5000); for (let i = 0; i < 900 && p.falls < 2; i++) { W.step(still); W.ev.length = 0; } assert.equal(p.falls, 2); assert(Math.hypot(p.x - C.checkpoints[0].x, p.z - C.checkpoints[0].z) < 3);
});
test('a race keeps its rule: with a clock the fourth fall in one place brings you further', () => {
  const C = LANDS.isles, { p, W } = world(C); W.timed = true; put(p, C.start.x, C.start.y + 0.05, C.start.z); steps(W, 20); for (let i = 0; i < 4; i++) fall(W, p); assert.equal(p.cp, 1); assert(p.penalty > 0);
});
