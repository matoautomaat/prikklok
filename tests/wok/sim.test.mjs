// WOK WARS without a picture: does every course work, is it fair, and is it the
// same course on every phone? Run: node --test tests/wok/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, poseCourse, there, solidAt } from '../../web/wok/course.js';
import { createRace, newRunner, DT, P } from '../../web/wok/sim.js';

const race = (seed, level, skills) => {
  const rs = skills.map((skill, i) => newRunner('b' + i, { bot: { skill } })), W = createRace({ seed, level, runners: rs, countdown: 0 });
  while (W.clock < 300 && rs.some(p => !p.done)) { W.step({}); W.ev.length = 0; }
  return rs;
};
// one person in one section; at(x, y, z) puts them somewhere, run(seconds, input) plays on and says what happened
const alone = (only, level = 2, seed = 1) => {
  const me = newRunner('me'), W = createRace({ seed, level, only: [only], runners: [me], countdown: 0 }), ev = [];
  const run = (s, inp = () => ({ x: 0, z: 0 }), stop = () => false) => { for (let i = 0; i < s / DT && !stop(); i++) { W.step({ me: inp(W.t) }); ev.push(...W.ev); W.ev = []; } };
  const at = (x, y, z) => Object.assign(me, { x, y, z, vx: 0, vy: 0, vz: 0, stun: 0, safe: 0, dead: 0, hits: 0, ground: null });
  return { me, W, C: W.C, ev, run, at };
};
const average = a => a.reduce((x, y) => x + y, 0) / a.length;

const times = [];
for (const level of [1, 2, 3]) test(`level ${level}: a beginner, a good one and an expert finish 40 courses`, () => {
  const all = [[], [], []];
  for (let seed = 1; seed <= 40; seed++) race(seed * 31, level, [0.2, 0.6, 1.1]).forEach((p, i) => { assert.ok(p.done > 45 && p.done < 260, `seed ${seed * 31} ${p.id}: ${p.done}, at ${p.x | 0},${p.z | 0} cp ${p.cp}`); all[i].push(p.done); });
  const [slow, , fast] = all.map(average); times.push(slow / fast);
  assert.ok(fast > 70 && fast < 125, `a good player: ${fast | 0} s`);
});
test('a beginner takes about a third longer', () => { const k = average(times); assert.ok(k > 1.2 && k < 1.55, k.toFixed(2)); });

test('one seed gives one course and one race, everywhere', () => {
  const a = makeCourse({ seed: 77, level: 2 }), b = makeCourse({ seed: 77, level: 2 }), c = makeCourse({ seed: 78, level: 2 });
  const print = (C, t) => { poseCourse(C, t); return JSON.stringify([C.length, C.solids.map(s => [s.kind, s.look, s.cx, s.cy, s.cz, s.cyaw, s.gone, s.show, s.warn]), C.hazards.map(h => (h.ang ? h.ang(t) : [h.pos(t, h.o), { ...h.o }])), C.winds.map(w => [w.push(t), w.warn(t)]), C.items.map(i => [i.x, i.z]), C.finish.x]); };
  poseCourse(b, 3); poseCourse(b, 71); // what came before makes no difference
  assert.equal(print(a, 12.3), print(b, 12.3)); assert.notEqual(print(a, 12.3), print(c, 12.3));
  assert.deepEqual(race(5, 1, [0.3, 0.6, 0.9]).map(p => p.done), race(5, 1, [0.3, 0.6, 0.9]).map(p => p.done));
});
test('six zones in order, with checkpoints that only go forward', () => {
  for (const level of [1, 2, 3]) for (let seed = 1; seed < 30; seed++) {
    const C = makeCourse({ seed, level }), z = C.checkpoints.map(k => k.zone);
    assert.deepEqual([...new Set(z)], [0, 1, 2, 3, 4, 5]); assert.ok(z.every((k, i) => !i || k >= z[i - 1])); assert.ok(z.length > 9);
    assert.ok(C.checkpoints.every((k, i) => !i || k.s > C.checkpoints[i - 1].s)); assert.ok(C.finish.s > C.checkpoints.at(-1).s);
    assert.ok(C.sections.every((s, i) => Math.abs(C.checkpoints[i + 1].z - C.checkpoints[i + 1].hz - s.z) < 0.01), 'a checkpoint at the start of every section');
  }
});
test('one straight climb: always the same way, never down, the finish on the top', () => {
  for (const level of [1, 2, 3]) for (let seed = 1; seed < 40; seed++) {
    const C = makeCourse({ seed, level }), K = C.checkpoints;
    assert.ok(K.every((k, i) => k.fx === 0 && k.fz === -1 && (!i || (k.z < K[i - 1].z && k.y >= K[i - 1].y))));
    assert.ok(C.finish.y > 85 && C.finish.y >= Math.max(...K.map(k => k.y)), `top ${C.finish.y}`);
    assert.ok(C.solids.every(s => Math.abs(s.x) + (s.kind === 'cyl' ? s.r : s.hx) < 14), 'inside the gorge');
    for (let z = 10; z > C.finish.z; z -= 1) assert.ok(C.level(z - 1) >= C.level(z) - 1e-9);
  }
});
test('many different climbs, and a short way for who dares in half of the sections', () => {
  for (const level of [1, 2, 3]) {
    const seen = new Set(); let n = 0, two = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const C = makeCourse({ seed, level }); seen.add(C.sections.map(s => s.key).join());
      C.sections.slice(0, -2).forEach((s, i) => { n++; if (C.nodes.slice(C.checkpoints[i + 1].node, C.checkpoints[i + 2].node).some(q => q.alt)) two++; });
    }
    assert.ok(seen.size > 36, `${seen.size} of 40`); assert.ok(two / n >= 0.5, `${two} of ${n}`);
  }
});

test('a player who does nothing stays put, and one who runs gets somewhere', () => {
  const p = newRunner('me'), W = createRace({ seed: 3, level: 1, runners: [p], countdown: 0 }), x = p.x;
  for (let i = 0; i < 120; i++) W.step({}); assert.ok(Math.abs(p.x - x) < 0.1 && p.falls === 0);
  const z = p.z; for (let i = 0; i < 60; i++) W.step({ me: { x: 0, z: -1 } }); assert.ok(z - p.z > 5.5 && z - p.z < P.RUN + 0.1);
});
test('alone in Mild you come back where you last stood, never in the air beside it', () => {
  for (const only of ['ladles', 'rams', 'bridge', 'posts']) {
    const { me, C, run, at, W } = alone(only, 1), a = C.sections[0].z;
    const s = C.solids.find(q => q.z < a - 5 && !q.move && !q.crumble && !q.push && q.look !== 'rail'), top = s.kind === 'ramp' ? (s.y0 + s.y1) / 2 : s.y;
    at(s.x, top, s.z); run(0.3); assert.ok(me.ground === s, only); me.cp = 1; at(12, me.y, me.z); run(6, undefined, () => me.falls && me.ground);
    assert.equal(me.falls, 1); assert.equal(me.ground, s, only); assert.ok(me.safe > 0, 'nothing hits you right away'); assert.equal(W.level, 1);
  }
});
test('when people play together the host decides who gets an ingredient', () => {
  const p = newRunner('me'), W = createRace({ seed: 3, level: 1, runners: [p], countdown: 0 }); W.online = true;
  const it = W.C.items[0]; Object.assign(p, { x: it.x, y: it.y - 0.6, z: it.z }); W.step({});
  assert.equal(p.power, null); assert.ok(W.ev.some(e => e.type === 'claim' && e.i === 0));
});

// ------------------------------------------------------------ the dangers: each one hits, each one can be passed
test('what rolls down: it hits in its lane, not beside it, and you see it coming', () => {
  for (const [only, look] of [['onions', 'boulder'], ['ridge', 'snowball']]) {
    const { me, C, run, at } = alone(only), h = C.hazards.find(q => q.look === look), s = C.solids.find(q => q.kind === 'ramp' && q.z < C.sections[0].z && h.z0 === q.z + q.hz && q.look !== 'rail'), o = {}; assert.ok(s, only);
    h.pos(0, o); const z = s.z, y = (s.y0 + s.y1) / 2; at(o.x, y, z); run(12, undefined, () => me.hits > 0); assert.equal(me.hits, 1, look);
    let seen = 0, wait = 0; for (let t = 0; t < 40; t += DT) { h.pos(t, o); if (o.on && o.vz === 0) seen += DT; else { if (seen) wait = seen; seen = 0; } } assert.ok(wait > 1.2, `${look} lies at the top for ${wait.toFixed(2)} s`);
    // there is always a free lane next to one that comes
    const X = [...new Set(C.hazards.filter(q => q.kind === 'ball' && q.z0 === h.z0).map(q => (q.pos(0, o), o.x)))];
    for (let t = 0; t < 20; t += 0.1) { const busy = new Set(C.hazards.filter(q => q.kind === 'ball' && q.z0 === h.z0 && (q.pos(t, o), o.on && Math.abs(o.z - z) < 2.2)).map(q => (q.pos(t, o), o.x))); assert.ok(busy.size < X.length, 'a way through'); }
  }
});
test('turning poles: jump over the low one, slide under the high one', () => {
  const start = () => { const r = alone('sweepers', 2, 3); return { ...r, bars: r.C.hazards.filter(h => h.kind === 'bar' && h.z > r.C.checkpoints[2].z) }; }, { bars } = start(), one = q => bars.filter(b => b.z === q.z).length === 1;
  for (const high of [false, true]) {
    const i = bars.findIndex(h => !!h.high === high && one(h)); assert.ok(i >= 0);
    const go = (T, key) => { const { me, W, run, at, bars: l } = start(), h = l[i]; at(h.x + 3.4, h.floor, h.z); run(T ? T.at + 0.25 : 6, t => ({ x: 0, z: 0, [key]: !!T && t > T.at - T.lead }), () => me.hits); return me.hits ? W.t : 0; };
    const hit = go(null); assert.ok(hit > 0, 'who stands still gets it');
    const helps = key => [0.12, 0.18, 0.24, 0.3].some(lead => !go({ at: hit, lead }, key));
    assert.ok(helps(high ? 'slide' : 'jump'));
  }
});
test('rams: they hit in the middle, and you can wait right in front of them', () => {
  const { me, C, run, at } = alone('rams'), h = C.hazards.find(q => q.look === 'ram'), floor = h.y - 7.95;
  at(h.x, floor, h.z); run(8, undefined, () => me.hits); assert.equal(me.hits, 1); assert.equal(Math.abs(me.vz) < 2, true, 'to the side');
  at(h.x, floor - 0.3, h.z + 2.2); me.falls = 0; run(8); assert.equal(me.hits, 0); assert.equal(me.falls, 0);
});
test('stone blocks: they sweep the ledge, and between two it is quiet', () => {
  const { me, C, run, at, ev } = alone('pistons'), l = C.solids.filter(s => s.look === 'piston'), q = l[2], ledge = C.solids.find(s => s.look === 'rock' && s.kind === 'ramp' && s.name !== 'wall'), top = z => ledge.y0 + (ledge.y1 - ledge.y0) * ((ledge.z - z) / (2 * ledge.hz) + 0.5);
  at(ledge.x, top(q.z), q.z); run(8, undefined, () => me.hits); assert.equal(me.hits, 1); assert.ok(ev.some(e => e.type === 'hit' && e.by === 'piston'));
  const z = (l[1].z + l[2].z) / 2; at(ledge.x, top(z), z); run(8); assert.equal(me.hits, 0, 'between two blocks it is quiet');
});
// how long each warning lasts, one by one: from the first sign until it is over
const warnings = (sign, T = 24) => { const all = []; let from = null; for (let i = 0; i * DT < T; i++) { const on = sign(i * DT); if (on && from == null) from = i; if (!on && from != null) { if (from > 0) all.push((i - from) * DT); from = null; } } return all; };
test('you always see it coming, at every level: at least 1.2 seconds, every time', () => {
  const kinds = new Set(), o = {}, long = (what, l) => { kinds.add(what); for (const s of l) assert.ok(s > 1.18, `${what}: ${s.toFixed(2)} s`); }; // one step less is fine
  for (const level of [1, 2, 3]) for (let seed = 1; seed <= 12; seed++) {
    const C = makeCourse({ seed, level });
    for (const s of C.solids) if (s.tell) long(s.look, warnings(t => s.tell(t) > 0));
    for (const h of C.hazards) if (h.kind === 'ball') long('ball', warnings(t => (h.pos(t, o), o.on && o.vz === 0)));
    for (const w of C.winds) long('wind', warnings(t => w.warn(t) > 0 && !w.push(t)));
  }
  for (const k of ['steamer', 'icicle', 'piston', 'ball', 'wind']) assert.ok(kinds.has(k), k);
});
test('icicles and steamers: they shake, fall, and hit only who stands below', () => {
  for (const [only, look] of [['icicles', 'icicle'], ['steamers', 'steamer']]) {
    const { me, C, run, at } = alone(only), s = C.solids.find(q => q.look === look), o = {};
    at(s.x, s.floor, s.z); run(8, undefined, () => me.hits); assert.equal(me.hits, 1, look);
    let shake = 0, high = solidAt(s, 0, o).y; for (let t = 0; t < 12; t += DT) { const w = s.tell(t), y = solidAt(s, t, o).y; high = Math.max(high, y); if (w > 0) { shake++; assert.ok(y > s.y + 3, 'still up'); } } assert.ok(shake > 0 && high - s.y > 4);
    at(s.x, s.floor, s.z + s.r + 0.9); run(8); assert.equal(me.hits, 0);
  }
});
test('wind: it warns, blows from both sides, and you can lean against it', () => {
  const { me, C, run, at } = alone('ridge', 3), w = C.winds[0], beam = C.solids.filter(s => s.look === 'beam' && s.kind === 'ramp' && s.z < w.z1 && s.z > w.z0)[1]; assert.ok(beam);
  let last = 0, left = 0, right = 0; for (let t = 0; t < 40; t += DT) { const p = w.push(t); if (p && !last) assert.ok(w.warn(t - 0.05) > 0.9 && w.warn(t - 1) > 0 && Math.sign(p) === w.side(t - 0.5), 'you hear it first'); if (p > 1) right++; if (p < -1) left++; last = p; } assert.ok(left > 50 && right > 50);
  const y = (beam.y0 + beam.y1) / 2; at(beam.x, y, beam.z); run(9, undefined, () => me.falls || me.dead); assert.ok(me.dead > 0 || me.falls, 'who does nothing goes');
  at(beam.x, y, beam.z); me.dead = 0; run(9, () => ({ x: Math.max(-1, Math.min(1, (beam.x - me.x) * 3)), z: 0 })); assert.ok(me.ground === beam);
});
test('logs on the way: jump over the low one, slide under the high one', () => {
  for (const [name, key, other] of [['low', 'jump', 'slide'], ['high', 'slide', 'jump']]) for (const [k, through] of [[key, true], [other, false]]) {
    let found = 0; for (let seed = 1; seed < 40 && !found; seed++) {
      const { me, C, run, at } = alone('jars', 2, seed), s = C.solids.find(q => q.name === name && !C.solids.some(r => r !== q && r.name && Math.abs(r.z - q.z) < 3)); if (!s) continue; found = 1; C.hazardsAt = () => [];
      const f = C.solids.find(q => (q.look === 'stairs' || q.look === 'counter') && Math.abs(q.z - s.z) < q.hz), z = s.z + 2.4, y = f.kind === 'ramp' ? f.y0 + (f.y1 - f.y0) * ((f.z - z) / (2 * f.hz) + 0.5) : f.y; at(s.x, y + 0.05, Math.min(z, 1e9));
      let go = 0; run(0.1); run(1.3, () => { const d = me.z - s.z - s.hz; if (d < (k === 'jump' ? 1.4 : 1.1)) go++; return { x: 0, z: -1, [k]: go > 0 && go < 25 }; }); assert.equal(me.z < s.z - 0.3, through, `${k} at the ${name} log`);
    }
    assert.ok(found, name);
  }
});

// ------------------------------------------------------------ what does not stay
test('old planks: they shake, fall and come back, and only when somebody steps on them', () => {
  const { me, W, C, run, at, ev } = alone('bridge'), s = C.crumbles[4], far = C.crumbles[12], { hold, back } = s.crumble;
  run(5); assert.ok(C.crumbles.every(q => !q.gone && q.show === 1 && !q.warn), 'nobody, nothing');
  at(s.x, s.y + 0.02, s.z); run(0.1); assert.equal(me.ground, s); assert.ok(s.warn > 0.3 && !s.gone); const t = W.t;
  run(3, undefined, () => s.gone); assert.ok(Math.abs(W.t - t - hold) < 0.15); run(0.05); assert.equal(me.ground, null, 'no floor any more'); run(0.3); assert.ok(me.y < s.y - 0.5 && s.show < 0.7 && s.show > 0);
  run(back + 1, undefined, () => !s.gone); assert.ok(Math.abs(W.t - t - hold - back) < 0.2); assert.equal(s.show, 1); assert.ok(!far.gone && far.trod == null);
  assert.ok(ev.some(e => e.type === 'creak' && e.s === s.id) && ev.some(e => e.type === 'crack' && e.s === s.id));
  // somebody on another phone breaks it here too
  const you = newRunner('you'); Object.assign(you, { remote: true, x: far.x, y: far.y, z: far.z, ground: { cx: 0, cy: 0, cz: 0 } }); W.runners.push(you); run(0.1); assert.ok(far.trod != null); you.ground = null; run(hold + 0.1); assert.ok(far.gone);
});
test('lotus pads: they come and go by the clock, and there is always one of the two', () => {
  const { C, run, W } = alone('lotus'), l = C.solids.filter(s => s.blink); assert.ok(l.length > 8);
  let changes = 0, was = l.map(s => s.gone); for (let i = 0; i < 400; i++) { run(DT); l.forEach((s, k) => { assert.equal(!s.gone, there(s, W.t)); assert.ok(s.show >= 0 && s.show <= 1 && (s.gone || s.show === 1)); if (s.gone && !was[k]) { changes++; } }); was = l.map(s => s.gone); }
  assert.ok(changes > 8);
  for (let t = 0; t < 12; t += 0.05) for (const s of l) assert.ok(there(s, t) || l.some(q => q !== s && q.z === s.z && there(q, t)), 'one of the two');
  const s = l[0], b = s.blink, off = (b.period - b.phase % b.period) % b.period + b.on; poseCourse(C, off - 0.3); assert.ok(s.warn > 0.5 && !s.gone, 'it shakes before it goes'); poseCourse(C, off + 0.05); assert.ok(s.gone);
});

test('nobody goes faster than the referee of net.js allows', () => {
  let up = 0, far = 0;
  for (const level of [1, 3]) {
    const rs = [0.3, 0.7, 1.1].map((skill, i) => newRunner('b' + i, { bot: { skill } })), W = createRace({ seed: 9 + level, level, runners: rs, countdown: 0 }), old = rs.map(() => []);
    while (W.clock < 90) { W.step({}); const back = W.ev.filter(e => e.type === 'respawn').map(e => e.id); W.ev.length = 0; rs.forEach((p, i) => { up = Math.max(up, p.vy); const o = old[i]; if (back.includes(p.id)) o.length = 0; o.push([p.x, p.z]); if (o.length > 60) { const [x, z] = o.shift(); far = Math.max(far, Math.hypot(p.x - x, p.z - z)); } }); }
  }
  assert.ok(up < 20, `up ${up.toFixed(1)}`); assert.ok(far < 17, `far ${far.toFixed(1)}`);
});
