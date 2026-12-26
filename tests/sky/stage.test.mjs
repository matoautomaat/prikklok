// The living stage: every skill has a short example that really does something, by the real rules, and the world is whole again when you leave.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world } from './_stage.mjs';
const { createStage } = await import('../../web/sky/combat/stage.js'), { SHOWS } = await import('../../web/sky/combat/stage_shows.js');
const { heroOf, statsOf, SPECS } = await import('../../web/sky/echo/rules/hero.js'), { GIFTS, BRANCHES } = await import('../../web/sky/echo/rules/spells.js'), { SKILLS } = await import('../../web/sky/combat/rt_skills.js');
const R = { left: 0, top: 0, width: 420, height: 390 }, hero = (kind = 'sword', shield, tree = {}) => { const h = structuredClone(heroOf({})); h.level = 12; h.tree = tree; h.gear = { ...h.gear, weapon: kind + '0' }; if (shield) h.gear.offhand = 'offhand0'; else delete h.gear.offhand; return h; };
const without = s => { for (const [k, v] of Object.entries(SPECS[0].stats)) s[k] -= v; return s; };
function setup(k, r) { const s = SHOWS[k], root = k.startsWith('root.') && SPECS[BRANCHES.find(b => 'root.' + b.id === k).spec], tree = GIFTS[k] ? { [k]: r } : {}, stats = statsOf(hero(s.kind, s.shield, tree)), bare = statsOf(hero(s.kind, s.shield)); if (root) { without(stats); without(bare); for (const [q, v] of Object.entries(root.stats)) stats[q] += v; } return { stats, bare, rank: r }; }
function run(G, rounds = 1) { const d = G.debug.show, seen = {}; let t = 0; for (let i = 0; i < 60 * 16 * rounds && d.round < rounds; i++) { G.frame(1 / 60, t += 1 / 60, R, { low: true }); for (const e of d.F?.events || []) seen[e.type] = (seen[e.type] || 0) + 1; } assert.ok(d.round >= rounds, d.key + ' never ends'); return { ...d.result, seen }; }
const fresh = () => { const W = world(), G = createStage({ ...W, audio: null, settings: {} }); return { W, G }; };

test('every skill, also the lasting ones and the lessons, has an example that does something', () => {
  const { G } = fresh(); G.enter();
  for (const k of [...BRANCHES.flatMap(b => [...b.spells, ...b.gifts].map(String)), ...BRANCHES.map(b => 'root.' + b.id)]) for (const r of SKILLS[k]?.ranks.length ? [1, 4] : GIFTS[k] ? [1, 3] : [1]) {
    assert.ok(G.show(k, setup(k, r)), k); const { seen } = run(G); if (SKILLS[k]) assert.ok(seen.cast || seen.spell, `${k} is never cast`); else if (!/feet|start|root.wind/.test(k)) assert.ok(Object.keys(seen).length, k + ' shows nothing');
  }
});
test('the skill succeeds in its own example, at every rank: it hits, throws, heals, holds or stays', () => {
  const { G } = fresh(); G.enter(); const how = { 9: 'hit', 20: 'air', 23: 'spell', 25: 'heal', 28: 'air', 33: 'far', 45: 'hit', 46: 'side' };
  for (const k of BRANCHES.flatMap(b => b.spells.map(String))) for (const r of SKILLS[k].ranks.length ? [1, 2, 3, 4] : [1]) {
    G.show(k, setup(k, r)); const d = G.debug.show, got = new Set(); let t = 0, last = 0; for (let i = 0; i < 60 * 12 && d.round < 1; i++) { G.frame(1 / 60, t += 1 / 60, R, { low: true }); const F = d.F, p = G.debug.p; if (!F || d.t === last) continue; last = d.t;
      for (const e of F.events) { if (e.type === 'hit' && (e.skill === +k || !how[k])) got.add('hit'); if (e.type === 'heal') got.add('heal'); if (e.type === 'spell' && e.skill === +k) { got.add('spell'); if (e.stage === 'break') got.add('broken'); if (e.stage === 'land') got.add('side'); if (k === '44') got.add('slow'); } }
      if (p.y > 161) got.add('air'); if (Math.hypot(p.x - 5, p.z + 7) > 3) got.add('far'); }
    assert.ok(got.has(how[k] || 'hit'), `${k} rank ${r}: ${[...got]}`); assert.ok(!got.has('broken'), k + ' is broken off');
  }
});
test('an example waits until whom it hits can be seen, but never for ever', () => {
  const { G, W } = fresh(); let wait = true; W.w.look.isWaiting = () => wait; G.enter(); G.show('8', setup('8', 1)); let t = 0; const go = n => { for (let i = 0; i < n; i++) G.frame(1 / 60, t += 1 / 60, R, { low: true }); };
  go(30); assert.equal(G.debug.show.t, 0); wait = false; go(30); assert.ok(G.debug.show.t > .3);
  const b = fresh(); b.W.w.look.isWaiting = () => true; b.G.enter(); b.G.show('8', setup('8', 1)); for (let i = 0; i < 330; i++) b.G.frame(1 / 60, i / 60, R, { low: true }); assert.ok(b.G.debug.show.t > .3);
});
test('the very first example does not begin before its straw has been in a picture once', () => {
  const { G, W } = fresh(); const known = new Set(); W.w.look.isWaiting = root => known.has(root); const draw = W.w.look.render; W.w.look.render = dt => { draw(dt); if (W.w.log.renders === 1) for (const o of W.w.scene.children) known.add(o); if (W.w.log.renders === 20) known.clear(); };
  G.enter(); G.show('8', setup('8', 1)); for (let i = 0; i < 19; i++) { G.frame(1 / 60, i / 60, R, { low: true }); assert.equal(G.debug.show.t, 0, 'picture ' + i); } for (let i = 19; i < 60; i++) G.frame(1 / 60, i / 60, R, { low: true }); assert.ok(G.debug.show.t > .3);
});
test('you tapped a skill: it is cast at once, on a slow phone at its real speed, and a spell with a model of its own waits for that, never for ever', () => {
  const { G } = fresh(); G.enter(); G.show('8', setup('8', 1)); let t = 0, n = 0; const d = G.debug.show; while (!d.did.size && n < 60) { G.frame(.1, t += .1, R, { low: true }); n++; } assert.ok(n <= 3, n + ' pictures of a tenth of a second'); const was = d.t; for (let i = 0; i < 10; i++) G.frame(.1, t += .1, R, { low: true }); assert.ok(Math.abs(d.t - was - 1) < .05, 'a second is a second: ' + (d.t - was));
  const b = fresh(); b.G.enter(); b.G.show('58', setup('58', 1)); const e = b.G.debug.show; for (let i = 0; i < 30; i++) b.G.frame(1 / 60, i / 60, R, { low: true }); assert.equal(e.t, 0); for (let i = 0; i < 180; i++) b.G.frame(1 / 60, i / 60, R, { low: true }); assert.ok(e.t > .3);
});
test('what a gift or a lesson adds is a real difference in the number you see', () => {
  const { G } = fresh(); G.enter();
  for (const k of [...Object.keys(GIFTS), ...BRANCHES.map(b => 'root.' + b.id)]) { if (!SHOWS[k].two) continue; assert.ok(G.show(k, setup(k, GIFTS[k] ? 3 : 1))); const q = run(G); assert.notEqual(q.after, null, k + ' has no number'); assert.notEqual(q.before, q.after, `${k}: ${q.before} stays ${q.after}`); }
});
test('your rank and the next one play in turn, and the page can see which', () => {
  const { G } = fresh(); G.enter(); G.show('38', { ...setup('38', 2), next: 3 }); const d = G.debug.show, seen = []; let t = 0; for (let i = 0; i < 60 * 40 && !G.resting; i++) { G.frame(1 / 60, t += 1 / 60, R, { low: true }); if (G.rankNow && seen.at(-1) !== G.rankNow) seen.push(G.rankNow); } assert.deepEqual(seen, [2, 3, 2, 3]); assert.ok(d.round <= 4); G.again(); assert.equal(G.resting, false);
});
test('leaving gives the world back whole', () => {
  const { W, G } = fresh(), before = W.w.scene.children.map(o => [o, o.visible]); G.enter(); G.show('8', setup('8', 1)); run(G); G.shine('#fff'); G.frame(1 / 60, 1, R, {}); assert.equal(W.w.land.visible, false); G.leave();
  for (const [o, v] of before) assert.equal(o.visible, v, o.name); for (const o of W.w.scene.children) if (!before.some(q => q[0] === o)) assert.equal(o.visible, false, 'still there: ' + o.name);
});
test('fifty examples make nothing new', () => {
  const { W, G } = fresh(); G.enter(); const K = Object.keys(SHOWS), go = () => { for (const k of K) { G.show(k, setup(k, 1)); let t = 0; for (let i = 0; i < 40; i++) G.frame(1 / 20, t += 1 / 20, R, { low: true }); } }; go(); const n = W.w.scene.children.length; go(); assert.equal(W.w.scene.children.length, n);
});
