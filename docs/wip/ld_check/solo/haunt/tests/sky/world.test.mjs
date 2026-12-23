// CLOUD GARDEN: the world itself. Hands made of small moves run the real rules through the real garden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, SIZE, WORLD } from '../../web/sky/places.js';
import { createRace, newRunner, floorAt, DT, P } from '../../web/sky/sim.js';
import { PIECES } from '../../web/sky/pieces.js';
import { NATURE } from '../../web/sky/nature.js';
import { rng } from '../../web/sky/kit.js';

const TAU = Math.PI * 2, C2 = makeCourse({ level: 2 }), lands = C => C.solids.filter(s => s.kind === 'land');
const at = (x, z) => `at ${x.toFixed(1)}, ${z.toFixed(1)}`;

// ------------------------------------------------------------ hands
// Every move gives one input for one step of the rules, until it is there.
const to = (p, x, z) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), m = Math.min(1, l / 0.6); return l < 0.05 ? { x: 0, z: 0 } : { x: dx / l * m, z: dz / l * m }; }; // go and stay there
const full = (p, x, z, k = 1) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l * k, z: dz / l * k }; }; // full speed
const near = (p, x, z, r) => Math.hypot(x - p.x, z - p.z) < r;
const push = function* (p, x, z) { if (p.held) yield full(p, x, z); yield { ...full(p, x, z), jump: true }; yield { ...full(p, x, z), jump: true }; }; // a jump needs a fresh press
const M = {
  *run(p, W, x, z, r = 0.8) { while (!near(p, x, z, r)) yield full(p, x, z); },
  *hop(p, W, x, z) { yield* push(p, x, z); while (!p.ground) yield { ...to(p, x, z), jump: true }; },
  *two(p, W, x, z) { yield* push(p, x, z); while (p.vy > 0.5 && !p.ground) yield { ...to(p, x, z), jump: p.vy > 1.5 }; yield to(p, x, z); let n = 0; while (!p.ground) yield { ...to(p, x, z), jump: n++ < 6 }; },
  *fall(p, W, x, z) { while (p.ground) yield full(p, x, z); while (!p.ground) yield to(p, x, z); },
  *glide(p, W, x, z) { if (p.ground) yield* push(p, x, z); while (p.vy > 0.3) yield { ...full(p, x, z), jump: p.vy > 1.3 }; yield full(p, x, z); while (!p.ground) yield { ...to(p, x, z), jump: Math.hypot(x - p.x, z - p.z) > 1 }; },
  *dive(p, W, x, z) { yield* push(p, x, z); while (p.vy > 2) yield { ...full(p, x, z), jump: true }; while (!p.ground) yield { ...full(p, x, z), slide: true }; },
  *twodive(p, W, x, z) { yield* push(p, x, z); while (p.vy > 0.5) yield { ...full(p, x, z), jump: p.vy > 1.5 }; yield* push(p, x, z); while (p.vy > 0) yield { ...full(p, x, z), jump: true }; while (!p.ground) yield { ...full(p, x, z), slide: true }; },
  *spring(p, W, x, z) { yield full(p, x, z); yield { ...full(p, x, z), jump: true }; let n = 0; while (!p.ground || n++ < 2) yield { ...full(p, x, z), jump: p.vy > 1 }; }, // a jump right after a dive goes further
  *springtwo(p, W, x, z) { yield full(p, x, z); yield { ...full(p, x, z), jump: true }; while (p.vy > -3.5) yield { ...full(p, x, z), jump: p.vy > 0 }; let n = 0; while (!p.ground) yield { ...to(p, x, z), jump: n++ < 8 }; },
  *slide(p, W, x, z, r = 0.8) { while (!near(p, x, z, r) && p.z > z - 1) yield { ...full(p, x, z), slide: true }; },
  *long(p, W, x, z) { if (p.held) yield { ...full(p, x, z), slide: true }; yield { ...full(p, x, z), jump: true }; yield { ...full(p, x, z), jump: true }; while (!p.ground) yield { ...full(p, x, z), jump: true }; },
  *rail(p) { while (!p.rail) yield { x: 0, z: -1 }; while (p.rail) yield { x: 0, z: -1 }; },
  *railhop(p, W, z) { while (!p.rail) yield { x: 0, z: -1 }; while (p.rail && p.z > z) yield { x: 0, z: -1 }; yield { x: 0, z: -1, jump: true }; while (!p.ground) yield { x: 0, z: -1, jump: true }; }, // from one rail to the next
  // up between two walls: jump against one of them, then from wall to wall
  *walls(p, W, y, z) { while (p.y < y) yield { x: p.ground || (p.wallT <= 0 && p.kick <= 0) ? 1 : 0, z: Math.max(-1, Math.min(1, z - p.z)) * 0.4, jump: p.ground ? !p.held : p.wallT > 0 ? p.vy < 4 && !p.held : p.vy > 5 }; while (!p.ground) yield { x: 1, z: -0.6 }; },
  *up(p, W, x, z, X, Z, y, more) { while (!p.lift && !near(p, x, z, 0.3)) yield to(p, x, z); while (p.y < y) yield to(p, x, z); if (more) { while (p.vy > 0) yield to(p, X, Z); yield* push(p, X, Z); } while (!p.ground) yield to(p, X, Z); }, // steam, and a second jump out of it
  *drum(p, W, x, z, X, Z) { const n = W.log.length; while (!W.log.slice(n).includes('bounce')) yield full(p, x, z); while (p.vy > 0.3) yield full(p, X, Z); yield* M.glide(p, W, X, Z); },
  *until(p, W, f) { while (!f(p, W)) yield {}; },
  *off(p, W, x, z) { yield* push(p, x, z); while (!p.lift && !p.ground) yield { ...to(p, x, z), jump: true }; }, // a jump into the steam
  // past a pole that turns: jump when it comes
  *mind(p, W, x, z, r = 0.8) { let hold = 0; while (!near(p, x, z, r) || !p.ground) { let j = false; if (p.ground) for (const h of W.C.hazards) if (h.kind === 'bar' && Math.abs(h.y - p.y) < 1.5) for (let k = 0; k < h.arms; k++) for (const dt of [0.12, 0.2, 0.28]) { const a = h.ang(W.t + dt) + k * TAU / h.arms, rx = p.x + p.vx * dt - h.x, rz = p.z + p.vz * dt - h.z, u = Math.max(h.r0, Math.min(h.len, rx * Math.cos(a) + rz * Math.sin(a))); if (Math.hypot(rx - Math.cos(a) * u, rz - Math.sin(a) * u) < 0.8) j = true; } if (j && !p.held) hold = 14; yield { ...full(p, x, z), jump: hold-- > 0 }; } },
  // past a ladle: wait until it will be somewhere else
  *past(p, W, x, z) { const h = W.C.hazards.find(q => q.kind === 'swing' && q.z < p.z && q.z > z), x0 = p.x, z0 = p.z, free = () => { for (let q = Math.max(0, (p.z - h.z - 1.6) / P.RUN); q <= (p.z - h.z + 1.6) / P.RUN; q += 0.05) if (Math.abs(h.x + Math.sin(h.ang(W.t + q)) * h.L - p.x - (x - p.x) * q * P.RUN / Math.max(0.1, p.z - z)) < h.r + 0.8) return false; return true; }; while (h && !free()) yield to(p, x0, z0); while (!near(p, x, z, 0.5)) yield full(p, x, z); },
};
function play(plan, { level = 2, cp = 0, from = null, max = 60 } = {}) {
  const C = makeCourse({ level }), me = newRunner('me'), W = createRace({ course: C, runners: [me], level, countdown: 0 }), out = { C, W, me, path: [], got: { coin: 0 }, why: '' }; W.online = true; W.t0 = 0; W.log = [];
  if (cp || from) { const k = C.checkpoints[cp]; me.cp = cp; [me.x, me.y, me.z] = from || [k.x, k.y + 0.1, k.z]; me.ground = null; }
  for (const [k, ...a] of plan) {
    const g = M[k](me, W, ...a), t0 = W.t; let r;
    while (!(r = g.next()).done && !me.done) {
      W.step({ me: { x: 0, z: 0, ...r.value } }); W.log.push(...W.ev.map(e => e.type)); out.cut ||= W.ev.some(e => e.cut); W.ev = []; out.path.push([me.x, me.y, me.z, W.t]);
      if (me.dead > 0 || me.stun > 0 || W.t - t0 > 12 || W.t > max) { out.why = `${me.dead > 0 ? 'fell' : me.stun > 0 ? 'hit' : 'stuck'} in ${k} ${a.filter(v => typeof v === 'number')} at ${me.x.toFixed(1)} ${me.y.toFixed(1)} ${me.z.toFixed(1)}, level ${level}`; return out; }
    }
  }
  out.t = me.done || W.t; return out;
}

// ------------------------------------------------------------ the lines
const SAFE = [ // [checkpoint, moves to the next one]: only run, jump and second jump
  [['run', 0, -5.9, 0.4], ['hop', 0, -10], ['run', 0, -21]],
  [['run', -2.4, -26.3, 0.5], ['hop', -3.4, -30.6], ['hop', -7.4, -36], ['run', -7.5, -40]],
  [['run', -7.5, -44], ['run', -6.4, -50, 0.5], ['two', -4.6, -60], ['run', -5.6, -61, 0.5]],
  [['run', -7.6, -65], ['run', -9, -69, 0.6], ['hop', -12.8, -74.4], ['run', -13.6, -75.6, 0.4], ['hop', -17.4, -80], ['run', -16.2, -86.6, 0.6], ['hop', -14.8, -91], ['run', -14.2, -92.6, 0.4], ['hop', -11, -99.4], ['run', -7, -98.5]],
  [['run', -11, -104], ['run', -11, -112], ['run', -11, -124], ['run', -12, -130]],
  [['run', -12, -132], ['hop', -14.4, -138], ['run', -15.4, -138, 0.5], ['hop', -18.4, -142], ['run', -17, -143.2, 0.5], ['hop', -13.8, -146.4], ['hop', -13, -151.6]],
  [['run', -14, -158], ['run', -17, -164, 0.5], ['run', -17, -171, 0.6], ['run', -14.6, -175.4, 0.5], ['run', -14.6, -184], ['run', -12, -186.2]],
  [['mind', 0, -192], ['mind', 0, -200]],
];
const END = SAFE[7], LINES = {
  safe: SAFE.flatMap((s, i) => s.filter(m => !(i === 3 && m[1] === -7 && m[2] === -98.5))),
  balanced: [['run', 0, -5.9, 0.4], ['hop', 0, -10], ['run', 1, -21], ['run', 3.6, -26.2, 0.5], ['hop', 4.2, -30.8], ['hop', 6.2, -36.8], ['hop', 4, -42.8], ['hop', 5.8, -48.9], ['two', 5, -57.4], ['run', 4.5, -70], ['run', 4.5, -79.6, 0.4], ['glide', 1.5, -97.4], ['run', 1, -101], ['slide', 2, -110], ['slide', 1, -117.6, 0.6], ['long', 1, -128], ['run', 0.4, -139], ['up', 0.4, -141.6, 0.4, -149, 5.1], ['run', 1, -152], ['mind', 3, -159], ['mind', 0.4, -164.4, 0.5], ['hop', -0.8, -168.2], ['past', 1, -173.4], ['hop', 2.2, -176.4], ['run', 2.2, -177.6, 0.6], ['hop', 1, -183], ['mind', 0, -200]],
  short: [['run', 5, -8.6], ['run', 12, -17.6], ['twodive', 13, -30.4], ['springtwo', 12.4, -43.8], ['run', 11.8, -44.9, 0.5], ['twodive', 11, -58], ['spring', 11, -66], ['drum', 9, -73.4, 12.6, -101.8], ['run', 12.6, -102.8, 0.5], ['rail'], ['run', 13, -137.6, 0.5], ['walls', 6.25, -139.8], ['hop', 13.6, -143.4], ['run', 15, -145, 0.4], ['railhop', -158.8], ['rail'], ['mind', 6.4, -190.5], ['mind', 5, -200]],
};
const done = {}; const line = n => done[n] ||= play(LINES[n]);

test('three lines finish the garden: safe, balanced, short; the short cut is clearly quicker', () => {
  for (const level of [1, 2, 3]) for (const n in LINES) {
    const r = level === 2 ? line(n) : play(LINES[n], { level }); assert.equal(r.why, '', n); assert.ok(r.me.done, n + ' has not finished'); assert.ok(!r.cut, n + ' has skipped too much'); assert.equal(r.me.falls, 0);
    if (level === 2) done[n + '_t'] = r.me.done;
  }
  const s = done.safe_t, b = done.balanced_t, c = done.short_t; assert.ok(s > b + 1 && b > c + 3, `safe ${s.toFixed(1)}, balanced ${b.toFixed(1)}, short ${c.toFixed(1)}`); assert.ok(c > 22 && c < 29 && s < 38);
});

test('the lines part and meet again, at least three times', () => {
  // where one line passes a z, how far are the others to the side?
  const xs = n => { const m = new Map(); for (const [x, , z] of line(n).path) if (!m.has(Math.round(z))) m.set(Math.round(z), x); return m; }, a = xs('safe'), b = xs('balanced'), c = xs('short'); let apart = false, parts = 0, meets = 0;
  for (let z = -2; z > -194; z--) { const l = [a, b, c].map(m => m.get(z)).filter(v => v != null); if (l.length < 3) continue; const s = [...l].sort((p, q) => p - q), w = s[2] - s[0], two = Math.min(s[1] - s[0], s[2] - s[1]); if (!apart && w > 9) { apart = true; parts++; } else if (apart && two < 2.4 ) { apart = false; meets++; } }
  assert.ok(parts >= 3 && meets >= 3, `apart ${parts} times, together ${meets} times`);
});

test('every resting place is reached from the one before with run, jump and second jump', () => {
  SAFE.forEach((plan, i) => { const r = play(plan, { cp: i }); assert.equal(r.why, '', `from ${i}`); assert.ok(i === 7 ? r.me.done : r.me.cp === i + 1, `from ${i} to ${r.me.cp}`); });
  const z = C2.checkpoints.map(k => k.z); for (let i = 1; i < z.length; i++) assert.ok(z[i - 1] - z[i] >= 16 && z[i - 1] - z[i] <= 38, `${z[i - 1]} to ${z[i]}`);
  for (const k of C2.checkpoints) for (const x of [-1.5, 0, 1.5]) for (const dz of [-1, 0, 1]) { const y = floorAt(C2, k.x + x, k.z + dz, k.y + 1.2); assert.ok(y != null && y > k.y - 1.2 && y < k.y + 0.9, `ground of the resting place at z ${k.z}`); }
});

test('who falls beside the way gets back up', () => {
  const back = (from, plan, y) => { const r = play(plan, { cp: 1, from }); assert.equal(r.why, ''); assert.ok(r.me.y > y, `still at ${r.me.y}`); };
  back([-3, -2.4, -55], [['run', -0.6, -55.6, 0.5], ['hop', 1, -55.9], ['hop', 3.9, -55.6], ['hop', 3.4, -58.6]], 0.3); // under the first gap
  back([1.4, -1.2, -173], [['run', 3, -173.4], ['up', 5.9, -175.2, 4, -185, 6, true]], 4.3); // under the gears
});

// ------------------------------------------------------------ people
// somebody who plays this for the first time: thinks before a jump, looks around, lets go too early, presses the second jump at any moment
function beginner(seed) {
  const R = rng(seed), C = makeCourse({ level: 1 }), p = newRunner('me'), W = createRace({ course: C, runners: [p], level: 1, countdown: 0 }); let seg = 0, i = 0, tries = 0; W.online = true; W.t0 = 0;
  function* wait(s) { for (let t = 0; t < s; t += DT) yield {}; }
  function* todo() {
    yield* wait(1 + R());
    while (!p.done) {
      if (i >= SAFE[seg].length) { seg++; i = 0; yield* wait(0.8 + R() * 1.4); continue; } // a new view: look around
      const [k, x, z, r0 = 0.8] = SAFE[seg][i++], sway = R() * 6, next = SAFE[seg][i]?.[0], r = r0 + (next === 'hop' || next === 'two' ? R() ** 3 * 1.8 : 0); // now and then a jump starts too early
      if (k === 'run' || k === 'mind') { let still = 0; while (!near(p, x, z, r)) { still = Math.hypot(p.vx, p.vz) < 1 && p.ground ? still + DT : 0; if (still > 0.5) { still = 0; yield* M.two(p, W, x, z); continue; } const s = full(p, x, z, 0.92), w = near(p, x, z, 2.5) ? 0 : 0.3 * Math.sin(W.t * 2 + sway); yield { x: s.x - s.z * w, z: s.z + s.x * w }; } continue; }
      yield* wait(0.45 + R() * 0.5); const need = k === 'two' || Math.hypot(x - p.x, z - p.z) > 5.4 || R() < 0.3, hold = 0.12 + R() * 0.3, when = 3 - R() * 6; let t = 0, again = 0; const e = (R() - 0.5) * 0.4, x0 = p.x, z0 = p.z, dx = x - x0, dz = z - z0, x1 = x + dz * e * 0.5 + (R() - 0.5) * 1.2, z1 = z - dx * e * 0.5 + (R() - 0.5) * 1.2; // aims a little beside it
      if (R() < 0.12) { for (let q = 0; q < 0.9 && p.ground && !near(p, x1, z1, 1); q += DT) yield full(p, x1, z1); yield* wait(0.1); } // and now and then too late: over the edge
      else while (t < 0.12) { t += DT; yield full(p, x1, z1); } t = 0; do { t += DT; if (need && p.vy < when && t > hold + 0.05) again++; yield { ...to(p, x1, z1), jump: t < hold || (again > 1 && again < 12) }; } while (!p.ground);
      if (Math.hypot(p.x - x, p.z - z) > 2.6 || (p.y < p.ground?.y - 9)) i--; // did not get there: again
    }
  }
  let g = todo(), falls = 0; while (!p.done && W.t < 200) {
    if (p.dead > 0 || p.idle > 0) { W.step({ me: { x: 0, z: 0 } }); W.ev = []; if (!(p.dead > 0)) { falls++; seg = p.cp; i = 0; tries++; g = todo(); while (p.dead > 0) W.step({ me: { x: 0, z: 0 } }); } continue; }
    const v = g.next().value || {}; if (p.y < -2 && p.z < -52 && p.z > -58 && p.ground) { g = (function* () { yield* wait(0.6); yield* M.run(p, W, -0.6, -55.6, 0.5); yield* M.hop(p, W, 1, -55.9); yield* wait(0.4); yield* M.hop(p, W, 3.9, -55.6); yield* wait(0.4); yield* M.hop(p, W, 3.4, -58.8); seg = 3; i = 0; yield* todo(); })(); continue; }
    W.step({ me: { x: 0, z: 0, ...v } }); W.ev = [];
  }
  return { t: p.done || 999, falls: p.falls };
}
test('a beginner finishes by the safe line, without rage', () => {
  const l = []; for (let s = 1; s <= 24; s++) l.push(beginner(s * 7919)); l.sort((a, b) => a.t - b.t); const mid = l[12].t, falls = l.reduce((n, r) => n + r.falls, 0) / l.length; if (process.env.SHOW) console.log(l.map(r => `${r.t.toFixed(0)}/${r.falls}`).join(' '), 'falls', falls.toFixed(1));
  assert.ok(l.every(r => r.t < 150), 'somebody never comes home'); assert.ok(mid > 55 && mid < 95, `the one in the middle needs ${mid.toFixed(0)} s`); assert.ok(falls < 3, `${falls} falls each`);
});

test('the runners of the machine finish on every level', () => {
  for (const level of [1, 2, 3]) { const skills = [0.9, 0.6, 0.35, 0.75], runners = skills.map((skill, i) => newRunner('b' + i, { bot: { skill } })), W = createRace({ course: makeCourse({ level }), runners, level, countdown: 0 }); while (runners.some(p => !p.done) && W.t < 90) { W.step({}); W.ev = []; } for (const p of runners) assert.ok(p.done, `level ${level}: ${p.id} stands at z ${p.z.toFixed(0)}`); }
});

// ------------------------------------------------------------ what lies in it
const over = (s, x, z, m) => s.kind === 'cyl' ? Math.hypot(x - s.x, z - s.z) < s.r + m : s.kind === 'land' ? s.sd(x, z) < m : Math.abs(x - s.x) < s.hx + m && Math.abs(z - s.z) < s.hz + m;
const topOf = (s, x, z) => s.kind === 'land' ? s.top(x, z) : s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * ((s.z - z) / (2 * s.hz) + 0.5) : s.y;

test('as much as there should be of everything', () => {
  assert.ok(C2.coins.length >= 110 && C2.coins.length <= 145, `${C2.coins.length} coins`); assert.equal(C2.gems.length, 6); assert.ok(C2.lanterns.length >= 14 && C2.lanterns.length <= 18, `${C2.lanterns.length} lanterns`); assert.equal(C2.checkpoints.length, 8); assert.ok(C2.water.length >= 4 && C2.falls.length >= 5 && C2.paths.length >= 10);
  assert.equal(C2.seed, WORLD);
});

test('nothing you can pick up is inside something', () => {
  for (const [k, l, dy] of [['coin', C2.coins, 0], ['dumpling', C2.gems, 0], ['lantern', C2.lanterns, 0.6]]) for (const c of l) for (const s of C2.solids) if (!s.move && s.look !== 'jar' && over(s, c.x, c.z, 0.15)) { const t = topOf(s, c.x, c.z); assert.ok(c.y + dy > t + 0.2 || c.y + dy < t - s.h - 0.1, `${k} ${at(c.x, c.z)} is in ${s.look}`); }
});

test('coins and lanterns can be reached: from the ground with two jumps, or on a way that is flown', () => {
  const tracks = Object.keys(LINES).map(n => line(n).path).concat(SECRETS.map(s => secret(s).path)).flat(), all = tracks.filter((_, i) => i % 3 === 0);
  for (const c of C2.coins) { let ok = all.some(q => Math.hypot(q[0] - c.x, q[2] - c.z) < 0.95 && Math.abs(c.y - q[1] - 0.65) < 1.2); for (let a = 0; !ok && a < 8; a++) for (const r of [0, 1.2, 2.4]) { const y = floorAt(C2, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, c.y); if (y != null && c.y - y < 4.4) ok = true; } assert.ok(ok, `coin ${at(c.x, c.z)}, y ${c.y.toFixed(1)}`); }
  for (const l of C2.lanterns) assert.ok(all.some(q => Math.abs(q[0] - l.x) < 1.7 && Math.abs(q[2] - l.z) < 1.7 && Math.abs(q[1] - l.y) < 2.4), `no line lights the lantern ${at(l.x, l.z)}`);
  for (const n in LINES) assert.ok(line(n).me.coins >= 18 && line(n).me.lights >= 5, `${n}: ${line(n).me.coins} coins, ${line(n).me.lights} lanterns`);
});

// the six golden dumplings, each with the way to it
const SECRETS = [
  ['beyond the pavilion', 0, [['run', 5, -8.6], ['run', 9, -16], ['run', 19.6, -13.4], ['run', 21, -12.6, 0.4], ['two', 29, -13.2]]],
  ['up from the drum by the pond', 2, [['run', -8.4, -46], ['run', -12, -46], ['drum', -15, -46, -18.4, -51.4]]],
  ['with the boat', 3, [['run', 3, -73], ['run', 2.8, -79.4, 0.5], ['until', (p, W) => { const b = W.C.solids.find(q => q.look === 'boat'); return b.cx > -1.4 && b.cx > b.px; }], ['fall', 0.4, -86.3], ['until', p => p.x > 0.8], ['hop', 5, -87.2], ['run', 5.6, -87.9, 0.4], ['off', 9.4, -89.6], ['up', 9.6, -89.6, 9, -99, 3]]],
  ['behind the waterfall', 5, [['run', -6, -137.6], ['run', -6, -150.2, 0.5]]],
  ['over the gears', 6, [['mind', 4, -157], ['drum', 5, -161.8, 8.6, -175]]],
  ['behind the door', 6, [['run', 6, -151], ['run', 9.6, -151.4, 0.5], ['dive', 10.6, -157], ['run', 10.6, -160]]],
];
const found = new Map(), secret = s => { if (!found.has(s)) found.set(s, play(s[2], { cp: s[1] })); return found.get(s); };
test('all six golden dumplings can be had, and none of them on the way', () => {
  const which = new Set(); for (const s of SECRETS) { const r = secret(s); assert.equal(r.why, '', s[0]); assert.equal(r.me.gems, 1, s[0]); r.C.gems.forEach((g, i) => { if (g.got || g.by || r.path.some(q => Math.hypot(q[0] - g.x, q[2] - g.z) < 1.1 && Math.abs(g.y - q[1] - 0.7) < 1.3)) which.add(i); }); }
  assert.equal(which.size, 6); for (const n in LINES) assert.equal(line(n).me.gems, 0, n);
  const w = secret(SECRETS[2]); assert.ok(w.me.y > 0 && w.me.z < -94, 'the steam brings you back up');
});

// ------------------------------------------------------------ how it is built
test('the same islands on every level; only the dangers change', () => {
  const sig = level => makeCourse({ level }).solids.map(s => s.kind === 'land' ? [s.x, s.y, s.z, ...[0, 1, 2, 3, 4, 5].map(a => s.sd(s.x + Math.cos(a) * 5, s.z + Math.sin(a) * 5).toFixed(4))].join() : `${s.look} ${s.x.toFixed(3)} ${s.y.toFixed(3)} ${s.z.toFixed(3)}`).filter(s => !s.startsWith('hub')); const a = sig(1); assert.deepEqual(sig(2), a); assert.deepEqual(sig(3), a);
  const bars = l => makeCourse({ level: l }).hazards.length; assert.ok(bars(3) > bars(2));
});

test('the sizes here are the sizes of the models', () => {
  for (const [n, s] of Object.entries(SIZE)) { const q = PIECES[n]; assert.ok(q, `no model ${n}`); const want = s.length === 3 ? [q.hx, q.hz, q.h] : [q.r, q.h]; assert.deepEqual(s, want, n); }
  for (const d of C2.decor) assert.ok(PIECES[d.name] || NATURE.includes(d.name), `nobody makes ${d.name}`); for (const s of C2.solids) assert.ok(s.look === 'none' || s.look === 'grass' || s.kind === 'land' || PIECES[s.look] || NATURE.includes(s.look), `nobody makes ${s.look}`);
});

test('everything stands on something, hangs on something, or is made to float', () => {
  const FLOATS = new Set(['lily', 'raft', 'boat', 'bucket', 'none', 'gear', 'gear_l']); // leaves, cloud rafts, buckets of the wheel, gears on their pillar
  for (const s of C2.solids) { if (s.kind === 'land' || FLOATS.has(s.look)) continue;
    if (s.look === 'rail') { for (const e of [-1, 1]) { const z = s.z + e * s.hz; assert.ok(C2.solids.some(g => g !== s && over(g, s.x, z + e * 2, g.look === 'rail' ? 4.2 : 1.6) && g.y > s.y - 6), `the end of a rail ${at(s.x, z)} is far from everything`); } continue; } const l = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], pts = s.kind === 'cyl' ? [[0, 0]] : l.flatMap(a => l.map(b => [a * (s.hx + 0.35), b * (s.hz + 0.35)])); const lo = s.y - s.h;
    const ok = pts.some(([a, b]) => C2.solids.some(g => g !== s && over(g, s.x + a, s.z + b, 0.05) && topOf(g, s.x + a, s.z + b) > lo - 0.15 && topOf(g, s.x + a, s.z + b) - (g.h || 1) < s.y + 0.1)); assert.ok(ok, `${s.look} ${at(s.x, s.z)} stands on nothing`); }
  for (const s of C2.solids) if (s.look === 'gear' || s.look === 'gear_l') assert.ok(C2.solids.some(g => g.look === 'pillar' && Math.hypot(g.x - s.x, g.z - s.z) < 0.1), 'a gear without a pillar');
  const TALL = { tree_round: 0.25, tree_gold: 0.3, tree_maple: 0.3, bamboo: 0.5, bush: 0.3, reeds: 0.1, flowers: 0.1, lantern_stone: 0.4, signpost: 0.1, banner: 0.1, rock_a: 0.8, rock_b: 0.5, rock_c: 0.4 };
  for (const d of C2.decor) if (TALL[d.name]) { const l = lands(C2).filter(s => s.sd(d.x, d.z) < -TALL[d.name] * d.s && Math.abs(s.top(d.x, d.z) - d.y) < 0.3); assert.ok(l.length, `${d.name} ${at(d.x, d.z)} has no ground`); }
});

test('no tree, rock or post stands in a line', () => {
  for (const n in LINES) for (const [x, y, z] of line(n).path) for (const d of C2.decor) if (/^(tree|bamboo|rock|signpost|banner|lantern_stone)/.test(d.name)) assert.ok(Math.abs(d.x - x) > 0.9 || Math.abs(d.z - z) > 0.9 || y > d.y + 3 || y < d.y - 2, `${d.name} ${at(d.x, d.z)} on the ${n} line`);
});

test('the golden tree stays in sight, and nothing big comes between you and the camera', () => {
  // the camera: 9 m behind and 3.4 m above you, looking along the way; the tree is so wide that one of three looks is enough
  const CROWN = { tree_round: [4.4 * 0.68, 1.9], tree_gold: [4.9 * 0.68, 2], tree_maple: [4 * 0.7, 2] }, crowns = C2.decor.filter(d => CROWN[d.name]).map(d => [d.x, d.y + CROWN[d.name][0] * d.s, d.z, CROWN[d.name][1] * d.s]);
  const blocked = (a, b, s) => { for (let u = 0.12; u < 0.97; u += 0.03) { const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u; if (s) for (const g of C2.solids) { if (g.move || !over(g, x, z, 0)) continue; const t = topOf(g, x, z); if (y < t && y > t - g.h) return true; } for (const c of crowns) if (Math.hypot(x - c[0], y - c[1], z - c[2]) < c[3]) return true; } return false; };
  for (const n in LINES) { let all = 0, hidden = 0, dark = 0; const path = line(n).path; for (let i = 60; i < path.length; i += 12) { const [x, y, z] = path[i]; if (z < -192) break; const eye = [x * 0.9, y + 3.6, z + 9]; all++; if (blocked(eye, [x, y + 1.2, z], true)) hidden++; if ([[-9, 13], [3, 17], [15, 13]].every(([a, b]) => blocked(eye, [eye[0] + a, eye[1] + b, eye[2] - 90], true))) dark++; }
    if (process.env.SHOW) console.log(n, all, 'you are hidden', hidden, 'tree hidden', dark); assert.ok(hidden / all < 0.12, `${n}: you are behind something ${hidden} of ${all} times`); assert.ok(dark / all < 0.05, `${n}: the golden tree is hidden ${dark} of ${all} times`); }
});

test('something happens all the time: a surprise at least every 8 seconds', () => {
  // machines, drums, jars, water, steam, secrets, rails, leaves: what a line passes within 7 m
  const nice = [...C2.solids.filter(s => ['jar', 'drumskin', 'lily', 'vent', 'gear', 'gear_l', 'boat', 'raft', 'door', 'bucket', 'hub', 'roof'].includes(s.look)), ...C2.falls, ...C2.gems, ...C2.decor.filter(d => ['moongate', 'pavilion', 'teapot_giant', 'gong', 'millwheel', 'bridge', 'arch_small'].includes(d.name)), ...C2.hazards];
  for (const n in LINES) { let last = 0; for (const [x, , z, t] of line(n).path) { if (nice.some(q => Math.hypot(q.x - x, q.z - z) < 7)) last = t; assert.ok(t - last < 8, `${n}: nothing happens for 8 seconds ${at(x, z)}`); } }
});
