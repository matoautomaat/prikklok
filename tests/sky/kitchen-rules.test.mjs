// WOK TOGETHER: the rules of the kitchen, one by one, on the real steps; and the shifts, played by bots with the same buttons as a person.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T, HZ, DT, POINTS, FOODS, DISHES, SHIFTS, CART, CALM, stationsOf, cartAt, starsOf, opens } from '../../web/sky/echo/kitchen/plan.js';
import { create, step, copy, target, wants, job, aimed, result, act, isFree, fires, canThrow } from '../../web/sky/echo/kitchen/rules.js';
import { createBot, nextStep } from '../../web/sky/echo/kitchen/bots.js';

const L = { LEARN: 0, FIRE: 1, PLATES: 2, SPLIT: 3, NEW: 4 }, near = (a, b, e = 0.06) => Math.abs(a - b) <= e, food = (f, n = 0, t = 0) => ({ k: 'food', f, n, t }), plate = (...l) => ({ k: 'plate', in: l });
const at = (S, id) => S.pl.findIndex(q => q.id === id), kind = (S, k) => S.pl.findIndex(q => q.kind === k);
const open = (shift = L.FIRE, people = 1, seed = 7) => { const S = create({ shift, people, seed }); while (S.ph === 'count') step(S); return S; };
const run = (S, s, i) => { const ev = []; for (let k = Math.round(s * HZ); k > 0; k--) ev.push(...step(S, i ? [typeof i === 'function' ? i(S) : i] : [])); return ev; };
// puts a cook in front of a place, looking at it
function stand(S, c, id, force) { const s = typeof id === 'string' ? at(S, id) : id, q = S.pl[s], C = S.cooks[c]; let best = 1e9; for (let a = 0; a < 40; a++) for (const d of [0, 0.1, 0.2]) { const x = q.x + Math.sin(a * Math.PI / 20) * (q.hx + 0.35 + d), z = q.z + Math.cos(a * Math.PI / 20) * (q.hz + 0.35 + d); if (!isFree(S, x, z)) continue; const e = Math.min(Math.abs(x - q.x), Math.abs(z - q.z)) + d; if (e < best) { best = e; C.x = x; C.z = z; } } C.vx = C.vz = 0; C.yaw = Math.atan2(q.x - C.x, q.z - C.z); C.busy = 0; C.still = -1; C.s = -1; C.s = target(S, c); if (force) C.s = s; assert.equal(C.s, s, 'the magnet finds ' + q.id); return s; }
const press = (S, k = 'take', p = 0) => { const i = []; i[p] = { [k]: 1 }; return step(S, i); }, does = (S, e) => S.ev.some(q => q.e === e);

// net.js alone draws lots: the name of a table and the seed of a round
test('nothing in the rules that is not the same on every phone', () => {
  for (const f of ['rules', 'bots', 'net', 'plan']) { const src = readFileSync(new URL(`../../web/sky/echo/kitchen/${f}.js`, import.meta.url), 'utf8').replace(/\/\/[^\n]*/g, ''); assert.doesNotMatch(src, f === 'net' ? /Date\b|performance|three/ : /Math\.random|Date\b|performance|three/, f); if (f === 'rules' || f === 'bots') { assert.match(src, /import \{ Math \} from '..\/..\/combat\/rt_exact.js'/); assert.doesNotMatch(src, /\*\*/); } }
});
test('the same start and the same buttons: the same round, also after a copy halfway', () => {
  for (const shift of [0, 1, 2, 3, 4]) {
    const go = cut => { let S = create({ shift, people: 2, seed: 99 }); const talk = new Map(), B = [0, 1].map(p => createBot({ skill: 'okay', seed: p + 3, talk })); let n = 0; while (S.ph !== 'over') { step(S, B.map((b, p) => b(S, p))); if (++n === cut) { const Q = copy(S); assert.deepEqual(Q, S); assert.notEqual(Q.st, S.st); S = Q; } } return S; };
    const a = go(0), b = go(1500); assert.deepEqual(a, b); assert.ok(a.pts > 0); assert.deepEqual(JSON.parse(JSON.stringify(a)), a, 'plain data');
  }
});
test('the count: 3, 2, 1, go, and nobody walks before', () => {
  const S = create({ shift: 0, people: 2, seed: 1 }), x = S.cooks[0].x, said = []; while (S.ph === 'count') for (const e of step(S, [{ mx: 1, mz: 0, take: 1 }])) said.push(e.e === 'count' ? e.n : e.e); assert.deepEqual(said, [3, 2, 1, 'go']); assert.equal(S.cooks[0].x, x); assert.equal(S.cards.length, 0); step(S); assert.equal(S.cards.length, 1); assert.equal(S.cards[0].d, SHIFTS[0].first[0]);
});
test('dumplings: crate, board, steamer, plate, hatch, and the plate comes back', () => {
  const S = open(L.LEARN), C = S.cooks[0], rack = kind(S, 'rack'), n = S.st[rack].n;
  stand(S, 0, 'n4'); assert.equal(wants(S, 0), 'take'); press(S); assert.deepEqual(C.hold, food('dough')); assert.ok(does(S, 'take'));
  const b = stand(S, 0, 'k3'); assert.equal(wants(S, 0), 'put'); press(S); assert.equal(C.hold, null); assert.equal(job(S, 0), 'cut'); assert.equal(C.busy, 0); const ev = run(S, 0.35); assert.equal(C.busy, 1, 'the knife starts by itself'); assert.ok(ev.some(e => e.e === 'auto') && ev.some(e => e.e === 'cutStart'));
  const cut = run(S, T.chop); assert.equal(S.st[b].it.n, 1); assert.equal(C.busy, 0); const hits = cut.filter(e => e.e === 'cut').length; assert.ok(hits > 8 && hits < 14, 'six hits a second: ' + hits); assert.equal(C.n.cut, 1);
  press(S); const s = stand(S, 0, 's2'); press(S); assert.ok(does(S, 'cook')); press(S); assert.ok(does(S, 'no'), 'not while it cooks'); assert.equal(C.hold, null); run(S, FOODS.dough.time); assert.equal(S.st[s].it.n, 2); run(S, 40); assert.equal(S.st[s].it.n, 2, 'steam never burns');
  stand(S, 0, rack); press(S); assert.deepEqual(C.hold, plate()); assert.equal(S.st[rack].n, n - 1); stand(S, 0, 's2'); assert.equal(wants(S, 0), 'plate'); press(S); assert.deepEqual(C.hold, plate('dough')); assert.equal(S.st[s].it, null); assert.equal(C.n.cooked, 1);
  stand(S, 0, 'hatch'); assert.equal(wants(S, 0), 'serve'); const was = S.cards[0]; press(S); const e = S.ev.find(q => q.e === 'serve'); assert.equal(e.id, was.id); assert.equal(e.pay, 20); assert.ok(e.tip > 0 && e.tip <= POINTS.tipMax); assert.equal(S.pts, e.pay + e.tip); assert.equal(S.combo, 2); assert.equal(C.hold, null);
  run(S, T.plateBack - 0.2); assert.equal(S.st[rack].n, n - 1); run(S, 0.4); assert.equal(S.st[rack].n, n, 'clean in the first shift');
});
test('every dish of every shift can be made and served, in any order on the plate', () => {
  SHIFTS.forEach((s, shift) => { for (const d in s.dishes) for (const parts of [DISHES[d].parts, DISHES[d].parts.slice().reverse()]) {
    const S = open(shift); S.cards = [{ id: 900, d, left: 1000, wait: 1000 }]; S.cooks[0].hold = plate(); const l = ['k3', 'k4', 'k2'];
    parts.forEach((f, i) => { assert.ok(S.pl.some(q => q.food === f), 'a crate of ' + f); S.st[at(S, l[i])].it = food(f, FOODS[f].steps.length); stand(S, 0, l[i]); press(S); assert.ok(does(S, 'plated'), `${d} ${f}`); }); if (shift === L.SPLIT) Object.assign(S.cooks[0], { x: -17, z: 0 }); stand(S, 0, 'hatch'); press(S); assert.ok(does(S, 'serve'), d);
  } });
});
test('nothing is ever swapped, lost or wrong by accident', () => {
  const S = open(L.PLATES), C = S.cooks[0], b = at(S, 'k3'), no = why => { const s = C.s, before = JSON.stringify([C.hold, S.st[s]]); step(S, [{ take: 1, s }]); C.s = s; assert.ok(does(S, 'no'), why); assert.equal(JSON.stringify([C.hold, S.st[s]]), before, why); };
  S.st[b].it = food('chicken'); C.hold = food('pepper'); stand(S, 0, 'k3', 1); no('two foods'); C.hold = plate(); no('raw on a plate'); C.hold = plate('dough'); S.st[b].it = food('pepper', 1); no('no dish has these two');
  stand(S, 0, 'w1', 1); C.hold = food('chicken'); no('not cut yet'); C.hold = food('chicken', 1); no('chicken does not go in a pot'); stand(S, 0, 'w3', 1); press(S); assert.ok(does(S, 'put')); stand(S, 0, 'hatch', 1); C.hold = plate(); no('an empty plate'); C.hold = plate('pepper'); press(S); assert.ok(does(S, 'wrong')); assert.deepEqual(C.hold, plate('pepper')); assert.equal(S.pts, 0);
  stand(S, 0, 'n6', 1); C.hold = food('pepper'); press(S); assert.equal(C.hold, null, 'back in the crate'); C.hold = food('chicken'); no('the wrong crate'); stand(S, 0, 'bin', 1); press(S); assert.ok(does(S, 'bin')); C.hold = plate('pepper'); press(S); assert.deepEqual(C.hold, plate()); no('the plate itself stays');
  C.hold = food('pepper', 1); stand(S, 0, 'k1', 1); press(S); assert.deepEqual(C.hold, plate('pepper'), 'the rack gives a plate under it'); S.st[at(S, 'k2')].it = plate('chicken'); stand(S, 0, 'k2', 1); press(S); assert.deepEqual(C.hold, plate('pepper', 'chicken')); assert.deepEqual(S.st[at(S, 'k2')].it, plate());
});
test('stop chopping when you walk, and what you did stays', () => {
  const S = open(L.LEARN), C = S.cooks[0], b = at(S, 'k3'); S.st[b].it = food('dough'); stand(S, 0, 'k3'); press(S, 'work'); run(S, 1); const t = S.st[b].it.t; assert.ok(near(t, 0.5, 0.05)); step(S, [{ mx: 0.2, mz: 0 }]); assert.equal(C.busy, 1, 'a trembling thumb'); step(S, [{ mx: 0, mz: -1 }]); assert.equal(C.busy, 0); run(S, 1); assert.ok(near(S.st[b].it.t, t, 0.06)); stand(S, 0, 'k3'); run(S, 0.6); assert.equal(C.busy, 0, 'only what you just laid down starts by itself'); press(S, 'work'); run(S, 1.05); assert.equal(S.st[b].it.n, 1);
});
test('warning, burnt, fire, spreading, and the extinguisher', () => {
  const S = open(L.FIRE), s = at(S, 'w3'), time = FOODS.egg.time; S.st[s].it = food('egg'); const ev = [], till = t => { while (S.st[s].h < t - 1e-6 && !S.st[s].f) ev.push(...step(S)); };
  till(time); assert.equal(S.st[s].it.n, 1); assert.ok(ev.some(e => e.e === 'ready')); till(time + T.warn - 0.1); assert.ok(!ev.some(e => e.e === 'warn')); till(time + T.burn - 0.1); assert.equal(ev.filter(e => e.e === 'warn').length, (T.burn - T.warn) * 2); assert.equal(S.st[s].it.n, 1); till(time + T.burn); assert.equal(S.st[s].it.n, -1); assert.equal(S.burnt, 1); till(time + T.fire); assert.ok(S.st[s].f > 0); assert.ok(ev.some(e => e.e === 'fire'));
  const C = S.cooks[0]; stand(S, 0, 'w3'); press(S); assert.ok(does(S, 'no'), 'a burning pan gives nothing'); run(S, T.spread + 0.1); assert.equal(fires(S), 2); run(S, 60); assert.equal(fires(S), T.maxFires, 'never more than that');
  C.hold = null; stand(S, 0, 'hook'); press(S); assert.deepEqual(C.hold, { k: 'spray' }); let n = 0; while (fires(S) && n++ < 10) { const i = S.st.findIndex(o => o.f > 0), q = S.pl[i]; let best = 9; for (let a = 0; a < 40; a++) { const x = q.x + Math.sin(a * 0.157) * 1.3, z = q.z + Math.cos(a * 0.157) * 1.3; if (isFree(S, x, z) && best > 1) { best = 0; C.x = x; C.z = z; C.yaw = Math.atan2(q.x - x, q.z - z); } } press(S, 'work'); run(S, 2.4); } assert.equal(fires(S), 0); assert.ok(C.n.fires >= T.maxFires); run(S, 30); assert.equal(fires(S), 0, 'out is out'); assert.equal(C.busy, 0, 'he stops by himself');
  stand(S, 0, 'hook'); press(S); assert.equal(C.hold, null); stand(S, 0, 'w3'); press(S); assert.equal(C.hold.n, -1); stand(S, 0, 'bin'); press(S); assert.equal(C.hold, null);
});
test('no fire in the first shift, and an empty pan never burns', () => { const S = open(L.LEARN); S.st[at(S, 's1')].it = food('dough', 1); run(S, 60); assert.equal(S.st[at(S, 's1')].it.n, 2); assert.equal(fires(S), 0); const Q = open(L.FIRE); run(Q, 100); assert.equal(fires(Q), 0); });
test('dirty plates: they come back together, the sink gives them back one by one', () => {
  const S = open(L.PLATES), C = S.cooks[0], back = kind(S, 'back'), rack = kind(S, 'rack'), sink = kind(S, 'sink'), n = S.st[rack].n = 1; S.back.push(1, 2, 3); run(S, 0.3); assert.equal(S.st[back].n, 3); stand(S, 0, 'back'); press(S); assert.deepEqual(C.hold, { k: 'dirty', n: 3 }); stand(S, 0, 'k0'); press(S); assert.equal(S.st[sink].n, 3); run(S, 0.3); assert.equal(C.busy, 1); const ev = run(S, T.wash * 3 + 0.2); assert.equal(S.st[rack].n, n + 3); assert.equal(ev.filter(e => e.e === 'washDone').length, 3); assert.equal(C.busy, 0);
  S.st[at(S, 'k2')].it = { k: 'dirty', n: 1 }; C.hold = { k: 'dirty', n: 2 }; stand(S, 0, 'k2'); press(S); assert.deepEqual(S.st[at(S, 'k2')].it, { k: 'dirty', n: 3 });
});
test('plates are never lost, whatever happens', () => {
  for (let seed = 1; seed < 7; seed++) for (const shift of [2, 3, 4]) { const S = create({ shift, people: 3, seed }), B = [0, 1, 2].map(p => createBot({ skill: 'learner', seed: seed * 9 + p })), all = () => S.back.length + S.st.reduce((a, o) => a + o.n + (o.it?.k === 'plate' ? 1 : o.it?.k === 'dirty' ? o.it.n : 0), 0) + S.cooks.reduce((a, C) => a + (C.hold?.k === 'plate' ? 1 : C.hold?.k === 'dirty' ? C.hold.n : 0), 0), n = all(); while (S.ph !== 'over') { step(S, B.map((b, p) => b(S, p))); assert.equal(all(), n); assert.equal(S.cooks.filter(C => C.hold?.k === 'spray').length + S.st.filter(o => o.it?.k === 'spray').length, 1); assert.ok(S.cards.length <= POINTS.rail); assert.ok(fires(S) <= T.maxFires); for (const C of S.cooks) assert.ok(isFree(S, C.x, C.z, T.radius - 0.06), `in a wall ${C.x} ${C.z}`); } }
});
test('cards: the first ones fixed, then the bag; late, missed, and the tip chain', () => {
  const S = open(L.FIRE, 2), seen = []; const ev = run(S, SHIFTS[1].gap[1] * 3 + 0.2); for (const e of ev) if (e.e === 'card') seen.push(e.d); assert.deepEqual(seen.slice(0, 2), SHIFTS[1].first); assert.equal(S.cards.length, 4);
  const q = S.cards[0]; q.left = Math.floor(q.wait / 4) + 1; step(S); assert.ok(does(S, 'late')); S.pts = 4; S.combo = 3; q.left = 1; step(S); assert.ok(does(S, 'missed')); assert.equal(S.pts, 0, 'never below nothing'); assert.equal(S.combo, 1); assert.equal(S.missed, 1);
  const T2 = open(L.FIRE, 2), C = T2.cooks[0]; stand(T2, 0, 'hatch'); const serve = d => { C.hold = plate(...DISHES[d].parts); press(T2); return T2.ev.find(e => e.e === 'serve'); }; T2.cards = ['dumplings', 'friedrice', 'dumplings', 'friedrice', 'friedrice'].map((d, i) => ({ id: 50 + i, d, left: 800, wait: 800 }));
  let e = serve('dumplings'); assert.deepEqual([e.combo, e.tip, e.first, T2.combo], [1, 8, true, 2]); e = serve('friedrice'); assert.deepEqual([e.combo, e.tip, T2.combo], [2, 16, 3]); e = serve('friedrice'); assert.deepEqual([e.first, e.combo, T2.combo], [false, 3, 1], 'out of order: the chain begins again'); assert.equal(T2.cards[0].d, 'dumplings');
  const all = []; const Q = open(L.NEW, 4, 3); for (let i = 0; i < 40; i++) { Q.cards = []; step(Q); all.push(Q.cards[0].d); } const w = SHIFTS[4].dishes, sum = Object.values(w).reduce((a, b) => a + b, 0), n = SHIFTS[4].first.length, bag = all.slice(n, n + sum); for (const d in w) assert.equal(bag.filter(x => x === d).length, w[d], 'one bag: ' + d);
});
test('walking: as fast as it says, at once, never through a wall or a friend', () => {
  const S = open(L.FIRE), C = S.cooks[0]; Object.assign(C, { x: -21, z: -3.2 }); S.cooks[1].x = -17; S.cooks[1].z = 0.5; step(S, [{ mx: 1, mz: 0 }]); assert.ok(C.x > -21, 'in the same step'); run(S, 0.2, { mx: 1, mz: 0 }); const x = C.x; run(S, 0.5, { mx: 3, mz: 0 }); assert.ok(near(C.x - x, T.speed * 0.5, 0.08)); run(S, 6, { mx: 1, mz: -1 }); assert.ok(isFree(S, C.x, C.z, T.radius - 0.02));
  const D = S.cooks[1]; Object.assign(C, { x: -19, z: 0.2, vx: 0, vz: 0 }); Object.assign(D, { x: -18.6, z: 0.2, vx: 0, vz: 0 }); run(S, 0.8); assert.ok(Math.hypot(C.x - D.x, C.z - D.z) > T.radius * 1.7);
});
test('dash: farther than a step, a rest after it, a soft push for a friend who keeps what he holds', () => {
  const S = open(L.FIRE), C = S.cooks[0], D = S.cooks[1]; Object.assign(C, { x: -20.5, z: 0.4, yaw: Math.PI / 2 }); Object.assign(D, { x: -16.6, z: -3, hold: plate('dough') }); step(S, [{ mx: 1, dash: 1 }]); assert.ok(does(S, 'dash')); run(S, T.dashFor); assert.ok(C.x + 20.5 > 1.3, String(C.x)); step(S, [{ mx: 1, dash: 1 }]); assert.ok(!does(S, 'dash')); run(S, T.dashRest + 0.1); Object.assign(C, { x: -19.5, z: 0.4 }); Object.assign(D, { x: -18.6, z: 0.4, vx: 0, vz: 0 }); const ev = [...step(S, [{ mx: 1, dash: 1 }]), ...run(S, 0.3)]; assert.equal(ev.filter(e => e.e === 'bump').length, 1); assert.ok(D.x > -18.55); assert.deepEqual(D.hold, plate('dough'));
});
test('throwing: raw and cut only, to empty hands first, then to a place, else on the floor', () => {
  assert.ok(canThrow(food('fish')) && canThrow(food('fish', 1)) && !canThrow(food('fish', 2)) && !canThrow(food('fish', -1)) && !canThrow(plate()) && !canThrow({ k: 'spray' }) && !canThrow(null));
  const S = open(L.SPLIT, 2), C = S.cooks[0], D = S.cooks[1]; Object.assign(C, { x: -18.6, z: -0.4, hold: food('fish') }); Object.assign(D, { x: -21.4, z: -0.4 }); C.yaw = -Math.PI / 2; assert.deepEqual([aimed(S, 0).c, aimed(S, 0).s], [1, -1]); step(S, [{ toss: 1 }]); assert.equal(C.hold, null); assert.equal(S.fly.length, 1); const ev = run(S, 0.8); assert.ok(ev.some(e => e.e === 'caught' && e.c === 1)); assert.deepEqual(D.hold, food('fish'));
  C.hold = food('beef', 1); assert.notEqual(aimed(S, 0).c, 1, 'his hands are full'); C.hold = plate(); step(S, [{ toss: 1 }]); assert.ok(does(S, 'no')); assert.ok(C.hold);
  C.hold = food('fish', 1); const s3 = at(S, 's3'); Object.assign(C, { x: -19, z: -2.6 }); C.yaw = Math.atan2(S.pl[s3].x + 19, S.pl[s3].z + 2.6); C.z = -2.2; if (aimed(S, 0).s !== s3) C.yaw = Math.atan2(S.pl[s3].x - C.x, S.pl[s3].z - C.z); assert.equal(aimed(S, 0).s, s3, 'right into the steamer'); step(S, [{ toss: 1 }]); const e2 = run(S, 1); assert.ok(e2.some(e => e.e === 'landed' && e.s === s3) && e2.some(e => e.e === 'cook'));
  C.hold = food('fish'); Object.assign(C, { x: -17, z: 0 }); C.yaw = Math.PI / 2; step(S, [{ toss: 1 }]); run(S, 1); assert.equal(S.floor.length, 1); const f = S.floor[0]; assert.ok(isFree(S, f.x, f.z, 0.15)); Object.assign(C, { x: f.x, z: f.z + 0.5, yaw: Math.PI, hold: null, s: -1 }); if (!isFree(S, C.x, C.z)) C.z = f.z - 0.5; C.yaw = Math.atan2(f.x - C.x, f.z - C.z); assert.equal(target(S, 0), -2 - f.id); step(S); press(S); assert.deepEqual(C.hold, food('fish')); assert.equal(S.floor.length, 0);
});
test('aiming: you stand still and turn', () => { const S = open(L.SPLIT, 2), C = S.cooks[0]; C.hold = food('fish'); const x = C.x, z = C.z; run(S, 0.6, { aim: 1, mx: 0, mz: -1 }); assert.ok(near(C.x, x) && near(C.z, z)); assert.ok(near(Math.abs(C.yaw), Math.PI, 0.01)); });
test('alone: two cooks, and the one you leave goes on', () => {
  const S = open(L.LEARN), b = at(S, 'k3'); assert.equal(S.cooks.length, 2); S.st[b].it = food('dough'); stand(S, 0, 'k3'); press(S, 'work'); step(S, [{ swap: 1, mx: 1 }]); assert.equal(S.at[0], 1); assert.ok(does(S, 'swap')); const x = S.cooks[0].x; run(S, T.chop + 0.1, { mx: 1, mz: 0 }); assert.equal(S.st[b].it.n, 1); assert.equal(S.cooks[0].x, x); assert.ok(S.cooks[1].x > -21.4); const Q = open(L.LEARN, 2); step(Q, [{ swap: 1 }]); assert.equal(Q.at[0], 0, 'with a friend everybody has one');
});
test('shift 4 is cut in two; in the last shift the carts roll, nobody gets stuck and one way stays open', () => {
  const apart = S => { const seen = new Set(), q = [[-17.6, 0.2]], g = 0.1, key = (x, z) => Math.round(x / g) + ',' + Math.round(z / g); seen.add(key(...q[0])); while (q.length) { const [x, z] = q.pop(); if (x < -21.4 && Math.abs(z + 1) < 1.4) return false; for (const [a, b] of [[g, 0], [-g, 0], [0, g], [0, -g]]) if (!seen.has(key(x + a, z + b)) && isFree(S, x + a, z + b)) { seen.add(key(x + a, z + b)); q.push([x + a, z + b]); } } return true; }; assert.equal(apart(open(L.SPLIT)), true); const S = open(L.NEW, 4), long = SHIFTS[4].long; assert.equal(apart(S), false);
  const i = S.pl.findIndex(q => q.cart === 0), it = plate('dough'); S.st[i].it = it; const from = [S.pl[i].x, S.pl[i].z], ev = []; Object.assign(S.cooks[0], { x: -20.6, z: -2.9 }); Object.assign(S.cooks[1], { x: -20.4, z: 0 }); S.floor.push({ id: 800, it: food('dough'), x: -21.2, z: -2.8 }); while (S.roll < 1) { ev.push(...step(S)); for (const C of S.cooks) assert.ok(isFree(S, C.x, C.z, T.radius - 0.06)); }
  assert.deepEqual(ev.filter(e => e.e.startsWith('roll')).map(e => e.e), ['rollSoon', 'roll', 'rolled']); assert.ok(near(S.t * DT, T.count + long / 2 + T.roll, 0.2)); assert.notDeepEqual([S.pl[i].x, S.pl[i].z], from); assert.deepEqual(S.carts[0], cartAt(4, 0, 1)); assert.equal(S.st[i].it, it, 'what lies on it comes along'); assert.ok(near(S.pl[i].z, S.carts[0][1] + CART.slots[0])); assert.equal(apart(S), false); assert.ok(isFree(S, S.floor[0].x, S.floor[0].z, 0.14));
});
test('the end: one last bell, stars by points, a kind word for everybody and never the same for both', () => {
  const S = create({ shift: 1, people: 2, seed: 5 }), talk = new Map(), B = [0, 1].map(p => createBot({ skill: 'okay', seed: p, talk })), ev = []; while (S.ph !== 'over') ev.push(...step(S, B.map((b, p) => b(S, p)))); assert.equal(ev.filter(e => e.e === 'last').length, 1); assert.equal(ev.filter(e => e.e === 'over').length, 1); const r = result(S); assert.equal(r.points, S.pts); assert.equal(r.stars, starsOf(1, 2, S.pts)); assert.equal(r.people.length, 2); assert.notEqual(r.people[0].word, r.people[1].word); for (const p of r.people) assert.ok(['knife', 'plates', 'fire', 'server', 'thrower', 'steady'].includes(p.word) && p.n > 0); const pts = S.pts; step(S); assert.equal(S.pts, pts); assert.deepEqual(S.ev, []); assert.equal(result(create({ shift: 0, people: 1, seed: 1 })).people[0].word, 'steady'); assert.equal(opens(1, { learn: 0 }), false); assert.equal(opens(1, { learn: 1 }), true); assert.equal(opens(1, { fire: 1 }), true, 'earned with a friend'); assert.equal(opens(2, { learn: 1 }), false);
});
test('the extinguisher turns to the fire by itself, also when it burns behind your back', () => {
  const S = open(L.FIRE), C = S.cooks[0], i = at(S, 'w3'), q = S.pl[i]; stand(S, 0, 'w3'); C.hold = { k: 'spray' }; S.st[i].f = 1; S.st[i].b = 0; C.yaw = Math.atan2(C.x - q.x, C.z - q.z);
  press(S, 'work'); run(S, 2.4); assert.equal(S.st[i].f, 0); assert.equal(C.n.fires, 1);
});
test('walking along the counter: the crate you stand before is the one you get, whichever way you came', () => {
  for (const [mx, mz] of [[-1, 0], [-0.985, -0.174], [1, 0], [0.985, -0.174]]) for (let x = -19.8; x <= -15.9; x += 0.1) {
    const S = open(L.NEW), C = S.cooks[0]; S.cooks[1].x = -23; C.x = x - mx * 0.8; C.z = -4.16; let n = 0; while ((x - C.x) * mx > 0.1 && n++ < 40) step(S, [{ mx, mz }]); run(S, 0.2);
    const front = S.pl.map((q, i) => [Math.abs(q.x - C.x), i]).filter(q => S.pl[q[1]].kind === 'crate').sort((q, r) => q[0] - r[0])[0][1]; assert.equal(C.s, front, `${mx} ${mz} at ${C.x.toFixed(2)}`);
  }
});
test('who is quick has the next order soon, and never waits without work', () => {
  for (const [shift] of SHIFTS.entries()) { const S = open(shift), C = S.cooks[0]; run(S, 1); assert.equal(S.cards.length, 1); C.hold = plate(...DISHES[S.cards[0].d].parts); stand(S, 0, 'hatch'); press(S); assert.ok(does(S, 'serve')); run(S, T.soon + 0.1); assert.ok(S.cards.length >= 1, SHIFTS[shift].id); run(S, T.soon + 0.1); assert.ok(S.cards.length >= 2, SHIFTS[shift].id + ' the second'); }
});
test('odd input does nothing bad', () => { const S = open(L.FIRE, 2); for (const i of [null, {}, { mx: NaN, mz: Infinity }, { mx: 'x' }, { mx: 1e9, mz: -1e9, take: 1, work: 1, dash: 1, toss: 1, swap: 1, aim: 1 }, { take: 1, s: 999 }, { take: 1, s: -999 }]) { step(S, [i, i]); for (const C of S.cooks) assert.ok(Number.isFinite(C.x + C.z + C.yaw)); } });

// ---------------------------------------------------------------- the shifts, played
const play = (shift, people, skill, seed) => { const S = create({ shift, people, seed }), talk = new Map(), B = Array.from({ length: people }, (_, p) => createBot({ skill, seed: seed * 31 + p, talk })); while (S.ph !== 'over') step(S, B.map((b, p) => b(S, p))); return result(S); }, many = (shift, people, skill, n = 10) => Array.from({ length: n }, (_, i) => play(shift, people, skill, i * 577 + 11));
test('stars are fair: a beginner alone gets one in the first shift, a good pair gets three everywhere', () => {
  assert.ok(many(0, 1, 'learner').filter(r => r.stars >= 1).length >= 9); SHIFTS.forEach((s, i) => { for (const n of [2, 3, 4]) assert.ok(many(i, n, 'good').filter(r => r.stars === 3).length >= 8, `${s.id} ${n}`); assert.ok(many(i, 1, 'good').every(r => r.stars >= 2), s.id); assert.ok(many(i, 2, 'learner').filter(r => r.stars >= 1).length >= 8, s.id + ' the next one opens'); }); for (const i of [3, 4]) assert.ok(many(i, 2, 'learner').every(r => r.stars < 3));
});
test('no card is impossible: a beginner alone brings every dish in time', () => {
  SHIFTS.forEach((s, shift) => { for (const d in s.dishes) for (let seed = 1; seed < 4; seed++) { const S = open(shift, 1, seed), b = createBot({ skill: 'learner', seed }); step(S); S.cards = [{ id: 700, d, left: 1e5, wait: 1e5 }]; S.next = 1e6; let t = 0; while (!S.served && t < 9999) { step(S, [b(S, 0)]); t++; if (S.left < 100) S.left = 1000; } assert.ok(t * DT < DISHES[d].wait * CALM[0], `${s.id} ${d}: ${t * DT} s of ${DISHES[d].wait * CALM[0]}`); } });
});
test('the arrow of the first shift always points somewhere useful', () => { const S = open(L.LEARN); assert.equal(S.pl[nextStep(S, 0)?.s ?? -1], undefined); step(S); assert.deepEqual([S.pl[nextStep(S, 0).s].food, nextStep(S, 0).what], ['dough', 'take']); S.cooks[0].hold = food('dough'); assert.equal(S.pl[nextStep(S, 0).s].kind, 'board'); S.cooks[0].hold = plate('dough'); assert.deepEqual([S.pl[nextStep(S, 0).s].kind, nextStep(S, 0).what], ['hatch', 'serve']); });
