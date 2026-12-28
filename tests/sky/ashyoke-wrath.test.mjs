// The owner, 27-12-2026: the specials of Warlord Ashyoke punish, more in every act, and at half his life he calls three Mooguards out of the slag. Whole fights, real rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { WRATH, THROW } from '../../web/sky/combat/rt_wrath.js';
import { HERD3 } from '../../web/sky/combat/rt_slagherd.js';

const R = await load(), ID = 'ashyoke', W = WRATH[ID], seen = { share: { 1: [], 2: [], 3: [], great: [] }, tale: [], fights: [] };
for (const [kind, n] of [['good', 30], ['normal', 30], ['careless', 30]]) for (let i = 1; i <= n; i++) {
  const o = { kind, climbs: [], cows: new Set(), most: 0, reds: 0, begun: new Map(), early: 0, calls: 0, half: null, gaps: [], last: null, heavy: [], hard: null, near: 0, killed: 0, story: i % 2 === 0, moved: 0, breath: 0, wrong: 0 }; let was = null, F0;
  o.end = R.fight(ID, kind, { seed: i, story: o.story, him: o.story ? 24 : 0, above: o.story ? -2 : 0, watch(F) {
    F0 = F; const h = F.hero, live = F.enemies.filter(e => e.hp > 0), herd = live.filter(e => e.slag);
    if (herd.length) { o.most = Math.max(o.most, live.filter(e => e.cue).length); o.reds = Math.max(o.reds, live.filter(e => e.cue && !e.cue.plain).length); }
    for (const e of herd) { if (!o.begun.has(e)) o.begun.set(e, F.t); if (e.cue && F.t - o.begun.get(e) < HERD3.calm) o.early++; }
    for (const v of F.events) {
      if (v.type === 'anvilcall') { o.calls++; o.half = F.primary.hp / F.primary.max; }
      if (v.type === 'climb') { o.climbs.push(F.t); o.near = Math.max(o.near, 1 / Math.hypot(F.enemies.at(-1).x - F.player.x, F.enemies.at(-1).z - F.player.z)); }
      if (v.type === 'knock') { (o.story && v.great ? seen.tale : seen.share[v.great ? 'great' : v.act]).push(v.share); if (o.last !== null) o.gaps.push(F.t - o.last); o.last = F.t; }
      if (v.type === 'hurt' && v.from === F.primary && v.amount >= .2 * h.max) { if (o.hard !== null) o.heavy.push(F.t - o.hard); o.hard = F.t; }
      if (v.type === 'hurt' && v.from === F.primary && was >= h.max - 1 && !(h.hp > 0)) o.wrong++;
    }
    if (h.winded > 0) o.breath = Math.max(o.breath, h.winded); was = h.hp;
  } });
  o.F = F0; seen.fights.push(o);
}

// The great blow by hand: somebody stands still in his last act and is healed every time.
{ const { D } = R.walk(ID, 3), F = D.F, e = F.primary; e.summoned = { left: 0 }; for (let i = 0; i < 60 * 80 && !F.result; i++) { F.hero.hp = F.hero.max; e.hp = Math.round(e.max * .3); D.advance({}); for (const v of F.events) if (v.type === 'knock' && v.great) seen.share.great.push(v.share); } }

test('a special takes about a quarter, a third, a half; the great blow more; and never from full to dead', () => {
  const s = seen.share, say = JSON.stringify(Object.fromEntries(Object.entries(s).map(([k, l]) => [k, [l.length, Math.min(...l).toFixed(2), Math.max(...l).toFixed(2)]])));
  assert.ok(s[1].length > 10 && s[2].length > 10 && s[3].length > 5 && s.great.length > 1, say);
  for (const [k, lo, hi] of [[1, .18, .27], [2, .27, .38], [3, .42, .57], ['great', .55, W.most]]) for (const v of s[k]) assert.ok(v >= lo && v <= hi + 1e-6, `${k} ${v} ${say}`);
  for (const v of seen.tale) assert.ok(Math.abs(v - W.tale.hammers * 1.06) < .02, `his great blow in the story ${v}`); assert.ok(W.most < .7); assert.equal(seen.fights.reduce((n, o) => n + o.wrong, 0), 0);
});
test('never two in a row without time to get away, and you have your breath back long before the next', () => {
  const gaps = seen.fights.flatMap(o => o.gaps); assert.ok(gaps.length > 10); assert.ok(Math.min(...gaps) >= W.spare - .02, String(Math.min(...gaps))); assert.ok(Math.max(...THROW.breath, THROW.gasp) < W.spare - .4);
  assert.ok(seen.fights.some(o => o.breath > .5)); assert.ok(seen.fights.every(o => o.breath <= THROW.gasp + .02));
});
test('and no two heavy blows of any kind within a second and a half: his plain fists count too', () => {
  const l = seen.fights.flatMap(o => o.heavy);
  // At level 5 in the story form his two fists in the last act came .72 s after each other, 40% each, in these very fights.
  for (const seed of [12, 13, 29, 32]) { let last = null; R.fight(ID, 'normal', { seed, story: true, him: 7, above: -2, watch(F) { for (const v of F.events) if (v.type === 'hurt' && v.from === F.primary && v.amount >= .2 * F.hero.max) { if (last !== null) l.push(F.t - last); last = F.t; } } }); }
  assert.ok(l.length > 40, String(l.length)); assert.ok(Math.min(...l) >= W.spare - .02, String(Math.min(...l)));
});
test('every big blow has a warning you can answer: from the moment its mark is there to the hit, for each of his blows, the red ones and the great one', () => {
  // Whoever is slow to dodge takes them all. big: a fifth of your life or more. What the glowing ground takes stays under that (floor).
  const by = {}; let small = 0;
  for (const [him, story] of [[7, true], [24, true], [0, false]]) for (const kind of ['normal', 'careless']) for (let seed = 1; seed <= 24; seed++) { const born = new Map(); R.fight(ID, kind, { seed, him, story, above: him ? -2 : 0, watch(F) {
    const e = F.primary; for (const m of e.cue?.marks || []) if (!born.has(m)) born.set(m, [F.t, e.cue.id]);
    for (const v of F.events) if (v.type === 'hurt' && v.from === e) {
      const [t, id] = born.get(v.shape) || [F.t, 'unseen ' + v.shape?.id], big = v.amount >= .2 * F.hero.max, seen = F.t - t; if (!big) { if (id === 'claw' || id === 'back') small++; continue; }
      const q = by[id] ??= { n: 0, least: 9 }; q.n++; q.least = Math.min(q.least, seen);
    } } }); }
  const say = JSON.stringify(by); if (process.env.SAY) console.log('SAY', say);
  for (const id of ['brunt', 'stamp', 'cracks', 'hook', 'anvil']) assert.ok(by[id]?.n > 5, `${id} was never big: ${say}`);
  for (const [id, q] of Object.entries(by)) assert.ok(q.least >= (id === 'anvil' ? 3 : 1), `${id} warns ${q.least.toFixed(2)} s: ${say}`);
  assert.ok(small > 5, `${small} quick fists`);
});
test('once, at half his life, three of them, one after another; and none of them strikes at once', () => {
  let n = 0; for (const o of seen.fights) { assert.ok(o.calls <= 1); if (!o.calls) { assert.equal(o.climbs.length, 0); continue; } assert.ok(o.half <= HERD3.at && o.half > .2, String(o.half)); if (o.climbs.length < 3) { assert.ok(o.F.result); continue; } n++;
    assert.equal(o.climbs.length, 3); for (const i of [1, 2]) assert.ok(Math.abs(o.climbs[i] - o.climbs[i - 1] - HERD3.every) < .05, String(o.climbs)); assert.equal(o.early, 0); assert.ok(1 / o.near > HERD3.clear - .1 || o.near < .5, String(1 / o.near)); }
  assert.ok(n >= 15, `${n} fights came so far`);
});
test('of all four at most two strike at a time, and at most one red', () => { for (const o of seen.fights) { assert.ok(o.most <= 2, `${o.most} at once`); assert.ok(o.reds <= 1, `${o.reds} red at once`); } });
test('if he falls first they fall apart, and they never count as somebody you beat', () => {
  let left = 0; for (const o of seen.fights) if (o.end.result === 'win') { assert.ok(o.F.enemies.every(e => !(e.hp > 0)), 'one of them stands there still'); assert.ok(o.F.enemies.slice(1).every(e => e.slag && e.called && !e.leads)); left++; } assert.ok(left > 5);
});
test('his story form: softer in act 2 and 3 than he himself, and after two hits in a row the third never lands', () => {
  const T = W.tale; assert.equal(T.share[0], W.share[0]); for (const i of [1, 2]) assert.ok(T.share[i] < W.share[i] && T.share[i] > T.share[i - 1]);
  const rows = o => { let n = 0; for (let seed = 1; seed <= 60; seed++) { const l = [], had = new Set(); R.fight(ID, 'normal', { seed, as: 22, live: true, ...o, watch: F => { for (const v of F.events) if (v.type === 'hurt' && v.from?.boss === ID && !had.has(v)) { had.add(v); if (v.amount >= T.hard * F.hero.max + 1) l.push(F.t); } } }); for (let i = 2; i < l.length; i++) if (l[i] - l[i - 1] < T.rest - .02 && l[i - 1] - l[i - 2] < T.within - .02) n++; } return n; };
  assert.equal(rows({ story: true }), 0);
  const great = o => { const l = []; for (let seed = 1; seed <= 60; seed++) R.fight(ID, 'normal', { seed, as: 24, live: true, ...o, watch: F => { for (const v of F.events) if (v.type === 'knock' && v.great) l.push(v.share); } }); assert.ok(l.length, 'he never hit with it'); return Math.max(...l); };
  assert.ok(Math.abs(great({ story: true }) - T.hammers * 1.06) < .02 && T.hammers > T.share[2], 'his great blow in the story, two levels above you as it always is: a little over half of your life, still the heaviest'); assert.ok(Math.abs(great({}) - W.hammers) < .08, 'he himself: as it was');
});
