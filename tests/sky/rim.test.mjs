// The mossy hedge around a turtle land is as solid as it looks: you do not walk through it and off the world. node --test tests/sky/rim.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRace, newRunner, DT } from '../../web/sky/sim.js'; import { moor } from '../../web/sky/places/wharf.js'; import { rimAt } from '../../web/sky/places/rim.js';
const { sin, cos, hypot, PI } = Math, LANDS = ['castle', 'haunt', 'fair', 'peak', 'bellwater', 'skerry', 'park'];
const ground = (C, x, z) => { let y = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && !s.wall && s.name !== 'moss' && s.sd(x, z) < 0) y = Math.max(y, s.top(x, z)); return y; };
for (const land of LANDS) test(`${land}: who runs at the hedge stays on the land, and nothing lives in it`, async () => {
  const { makeCourse } = await import(`../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle;
  for (const k of ['homes', 'finds', 'spots', 'stones', 'checkpoints', 'guards', 'wonders', 'treasures']) for (const q of C[k] || []) for (const o of [q, q.stand]) if (o && isFinite(o.x) && isFinite(o.z)) { const d = rimAt(C, o.x, o.z), y = o.y ?? 0; assert.ok(d > 0.3 || y > T.y + 5 || y < T.y - 5, `${k} ${q.id || q.kind || ''} at ${o.x} ${y} ${o.z} is in the hedge (${d.toFixed(2)})`); }
  const p = newRunner('me'), I = { x: 0, z: 0, jump: false, slide: false, use: false }, W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), bad = []; let n = 0;
  const high = (x, z) => { const l = C.near(x, z).filter(q => q.name === 'rim' && q.sd(x, z) < 0); return l.length ? Math.max(...l.map(q => q.top(x, z))) : T.y + 1.35; };
  const wall = (s, c) => { for (let r = 30; r < 460; r += 0.5) if (rimAt(C, T.x + s * r, T.z + c * r) < 0) return r; return 0; };
  for (let i = 0; i < 72; i++) { const a = i * PI / 36 + 0.02, s = sin(a), c = cos(a), w = wall(s, c); if (!w) continue; let r = w; while (r > w - 12 && ground(C, T.x + s * r, T.z + c * r) < -3) r -= 0.5; r -= 2; const x = T.x + s * r, z = T.z + c * r, y = ground(C, x, z); if (y < -3 || y > 4) continue;
    if (rimAt(C, x, z) < 1) continue; Object.assign(p, newRunner('me')); Object.assign(p, { x, y: y + 0.1, z, last: { x, y, z } }); Object.assign(I, { x: 0, z: 0, jump: false }); C.tend?.(p); for (let k = 0; k < 20; k++) W.step({ me: I }); if (!p.ground || hypot(p.x - x, p.z - z) > 1) continue; n++; I.x = s; I.z = c; let low = 0, through = 0; for (let t = 0; t < 5 && !(p.dead > 0); t += DT) { W.step({ me: I }); low = Math.min(low, p.y); if (low < -6) break; if (rimAt(C, p.x, p.z) < -0.5 && p.y > T.y - 2 && p.y < high(p.x, p.z) - 0.45) through = 1; } if (through) bad.push(`${x.toFixed(0)},${z.toFixed(0)}`); }
  /* where the hedge ends, at the harbour, you may still step off: there you see the edge */ assert.ok(n >= 10, `${n} tries`); assert.ok(!bad.length, `through the hedge at ${bad.length} of ${n}: ${bad.slice(0, 8).join(' ')}`);
});
// Where the hedge is open, all the way round. Bellwater missed 153 degrees of it, though it was drawn: the tool had measured while the phone held only what the lens saw. A new gap belongs in here only when you SEE it.
const OPEN = { castle: [[348, 366]], haunt: [[342, 369]], fair: [[111, 132], [345, 369]], peak: [[54, 126], [171, 195], [246, 303], [348, 366]], bellwater: [[342, 369]], skerry: [[18, 102], [195, 258], [306, 330], [342, 369]], park: [[348, 372]] }; // harbours; the rides of the fair, the yards of two giants with the Horned Gate and its camp, the neck to the daughter's back, the beach; Ebbstone: the open sea with the Ebb Rocks, and the ice bay
test('the hedge is open only where you see it open', async () => {
  for (const land of LANDS) { const { makeCourse } = await import(`../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); const T = C.turtle, bad = [];
    for (let a = 0; a < 360; a += 3) { const s = sin(a * PI / 180), c = cos(a * PI / 180); if (OPEN[land].some(([p, q]) => a >= p - 3 && a <= q + 3 || a + 360 <= q + 3)) continue; let shut = false; for (let r = 30; r < 460 && !shut; r += 0.4) shut = rimAt(C, T.x + s * r, T.z + c * r) < 0; if (!shut) bad.push(a); }
    assert.deepEqual(bad, [], land); }
});
