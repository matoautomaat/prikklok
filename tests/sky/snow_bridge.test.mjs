// The long bridge to the palace of ice: you run over it in fifteen to twenty seconds, two beside each other; nobody hangs on its railing; who falls stands on it again; and the slide leads back to it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/skerry.js'; import { newRunner, createRace, DT, P } from '../../web/sky/sim.js';
import { H, SHORE, PLACES, SCREEN, onShore } from '../../web/sky/echo/snow/places.js'; import { place, solids as palace } from '../../web/sky/echo/snow/castle_plan.js';
import { Z0, Z1, L, W, STOPS, FLOE, RAIL, SEA, solids, midOf, highOf, wideOf, onBridge, backTo, nearIt } from '../../web/sky/echo/snow/bridge_plan.js'; import { buildBridge, LAMPS, GROWS, CHUNKS } from '../../web/sky/echo/snow/bridge.js'; import { END } from '../../web/sky/echo/snow/cues.js'; import { LAND, shore } from '../../web/sky/places/skerry_bay.js';
const C = makeCourse(); for (const s of [...place(H, palace()), ...solids()]) C.more({ look: 'none', ...s });
function run(from, { to, sec = 40, each, still = false }) { // to: [[x, z], ...] world
  const p = newRunner('me'), R = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); Object.assign(p, { x: from[0], y: from[1], z: from[2], ...(from[3] || {}) }); let i = 0, t = 0, air = 0, low = 9;
  for (; t < sec && i < to.length; t += DT) { const [x, z] = to[i], d = Math.hypot(x - p.x, z - p.z); if (d < .6) { i++; continue; } const inp = { x: still ? 0 : (x - p.x) / d, z: still ? 0 : (z - p.z) / d, jump: false, slide: false, use: false }; each?.(inp, p, t); R.step({ me: inp }); if (!p.ground) air++; low = Math.min(low, p.y); if (p.dead > 0) break; }
  return { p, t, ok: i >= to.length, air, low };
}
const line = (z0, z1, side = 0) => { const n = Math.ceil(Math.abs(z1 - z0) / 4); return Array.from({ length: n + 1 }, (_, i) => { const z = z0 + (z1 - z0) * i / n; return [midOf(z) + side, z]; }); };

test('far out: the palace stands on the open sea, the song, the lantern and the screen stay on the shore', () => {
  assert.ok(SHORE.z - H.z > 100); assert.ok(L >= 80 && L <= 110, 'metres: ' + L); for (const q of [PLACES.open, PLACES.lantern, PLACES.player, SCREEN]) assert.ok(Math.hypot(q.x - SHORE.x, q.z - SHORE.z) < 27 && !onBridge(q.x, q.z) && onShore(q.x, q.z), JSON.stringify(q)); /* onShore: nobody starts a fight there */ assert.ok(Z0 - SHORE.z > shore(0), 'it begins on the snow'); void LAND;
});
test('from the shore to her door and back: 15 to 20 seconds of running, never in the air, along the middle and two beside each other', () => {
  for (const side of [0, -1.5, 1.5]) { const r = run([PLACES.player.x, .1, PLACES.player.z], { to: [...line(Z0 - 1, Z1 + 1, side), [H.x + side, H.z + 7.3]] }); assert.ok(r.ok, side + ' at ' + [r.p.x, r.p.y, r.p.z].map(v => v.toFixed(1))); assert.ok(r.t > 14 && r.t < 22, 'seconds: ' + r.t); assert.ok(r.air < 8, 'in the air: ' + r.air); assert.ok(Math.abs(r.p.y - 4.2) < .05, 'before her door'); }
  const b = run([H.x, 4.21, H.z + 7.3], { to: [...line(Z1 + 1, Z0 - 1), [PLACES.player.x, PLACES.player.z]] }); assert.ok(b.ok); assert.ok(b.air < 8, 'back, in the air: ' + b.air);
});
test('a slow curve: high over the water, never steep, wide enough', () => {
  let top = 0; for (let z = Z1; z < Z0; z += .5) { top = Math.max(top, highOf(z)); assert.ok(Math.abs(highOf(z + .5) - highOf(z)) / .5 < .42, 'steep at ' + z); assert.ok(wideOf(z) >= W - 1e-6); assert.ok(highOf(z) > SEA + 1); } assert.ok(top > 7); assert.equal(STOPS.length, 3);
});
test('the railing holds whoever walks against it, and nobody hangs on it', () => {
  for (const t of [.1, .3, .45, .7]) for (const s of [-1, 1]) { const z = Z0 - t * L, r = run([midOf(z), highOf(z) + .1, z], { to: [[midOf(z) + s * 30, z]], sec: 3 }); assert.ok(onBridge(r.p.x, r.p.z, .1), `${t} ${s}`); assert.ok(r.p.ground); }
  const z = Z0 - .4 * L; let hung = 0; run([midOf(z), highOf(z) + .1, z], { to: [[midOf(z) + 30, z]], sec: 3, each: (i, p, t) => { i.jump = t % 1 < .05; if (p.mantle > 0 || p.wallT > 0) hung++; } }); assert.equal(hung, 0);
});
test('who falls into the sea stands on the bridge again, at the height of the fall, or on the floe: always on something', () => {
  let n = 0; for (let z = H.z - 30; z < Z0; z += 3) for (const x of [-40, -20, -8, 8, 24, 40]) { const X = H.x + x; if (!nearIt(X, z)) continue; n++; const q = backTo(X, z), r = run([q.x, q.y + .05, q.z], { to: [[q.x + 9, q.z]], sec: .5, still: true }); assert.ok(r.p.ground && Math.abs(r.p.y - q.y) < .1, [x, z, r.p.y, q.y].join()); if (z > Z1 + 2 && z < Z0 - 3) assert.ok(Math.abs(q.z - z) < .01 || q.z < H.z + 5, 'not at the start of the land'); } assert.ok(n > 150, 'places: ' + n);
});
test('the slide ends on the floe, however fast, and from there a short way leads back to the bridge', () => {
  for (const vx of [4, 17]) { const r = run([H.x + 27, 1.3, H.z + 4.1, { vx }], { to: [[H.x + 99, H.z]], sec: 3, still: true }); assert.ok(r.p.ground && r.low > -.2 && Math.hypot(r.p.x - H.x - FLOE.x, r.p.z - H.z - FLOE.z) < FLOE.r, 'on the floe: ' + (r.p.x - H.x)); }
  const r = run([H.x + 30, .2, H.z + 4.1], { to: [[33, 8], [28, 17], [19.5, 23], [9.5, 25.2], [1, 24.6]].map(([x, z]) => [H.x + x, H.z + z]).concat([[H.x, H.z + 8.4]]) }); assert.ok(r.ok, [r.p.x - H.x, r.p.y, r.p.z - H.z].join()); assert.ok(r.t < 11, 'short: ' + r.t);
});
test('the picture: light, all of it there when her song ends, and the lanterns stand along it', () => {
  const g = buildBridge(true), n = g.reduce((a, q) => a + q.index.count / 3, 0); assert.equal(g.length, CHUNKS); assert.ok(n < 15000, 'triangles: ' + n); assert.ok(GROWS.t1 < END); for (const q of g) assert.ok(Math.max(...q.userData.when) + GROWS.sec <= END + .5); for (const q of g) { const N = q.attributes.normal; let flat = 0; for (let i = 0; i < N.count; i++) if (Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) < .5) flat++; assert.equal(flat, 0, 'no side without a direction: at night it is black'); } for (const [x, y, z] of LAMPS) assert.ok(onBridge(x, z, .5) && y - highOf(z) > RAIL);
});
