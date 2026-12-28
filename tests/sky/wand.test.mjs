// The wand (combat/rt_wand.js) and Skyhold (56: rt_does_sky.js, rt_aloft.js): what they do in a fight, in the browser and the same on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { WAND, comboOf, lightOf } from '../../web/sky/combat/rt_wand.js';
import { ALOFT } from '../../web/sky/combat/rt_aloft.js';
import { heroOf, statsOf, mendHero, ITEMS, PERSONS } from '../../web/sky/echo/rules/hero.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { force } from './tools/wand-force.mjs';

const make = (more = {}, enemies = [{ z: 4 }], create = createCombat) => {
  const F = create({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 7,
    stats: { hp: 1000, crit: 0, family: 'wand', skills: [56, 38, 1, 48], ...more }, enemies: enemies.map((e, i) => ({ species: 'dakko', id: 'e' + i, level: 1, x: 0, y: 0, yaw: Math.PI, ...e })) });
  for (const e of F.enemies) { e.hp = e.max = 5000; e.rest = 999; } for (const id of F.stats.skills) F.hero.charge[id] = 400; return F;
};
const run = (F, n, I = () => ({})) => { const all = []; for (let i = 0; i < n; i++) { F.step(I(i)); all.push(...F.events.map(e => ({ ...e, t: F.t }))); } return all; };
const hold = i => ({ attack: i % 3 === 0 });
const hits = l => l.filter(e => e.type === 'hit');

test('a chain of four: three quick bolts of the same strength, then the great one, about five times as hard, after 1.6 seconds; and again from the first', () => {
  const l = run(make(), 260, hold), h = hits(l).slice(0, 5); assert.deepEqual(h.map(e => e.bolt), [1, 2, 3, 4, 1]); assert.deepEqual(h.map(e => e.combo), [1, 2, 1, 3, 1]);
  assert.ok(h[3].amount > 4 * h[0].amount && h[3].amount < 6.5 * h[0].amount, h.map(e => e.amount).join()); assert.ok(h[1].t - h[0].t > .38 && h[1].t - h[0].t < .48); assert.ok(h[3].t > 1.45 && h[3].t < 1.8, h[3].t);
  assert.deepEqual([1, 2, 3, 4].map(comboOf), [1, 2, 1, 3]);
});
test('a small bolt finds one, the great one goes through all in its way and throws who is small, never a giant', () => {
  const P = make({}, [{ z: 3 }, { z: 6.5 }]), l = run(P, 105, i => { P.enemies.forEach((e, n) => Object.assign(e, { x: 0, z: n ? 6.5 : 3 })); return hold(i); }), at = n => new Set(hits(l).filter(e => e.bolt === n).map(e => e.to.id)).size; assert.equal(at(1), 1); assert.equal(at(4), 2);
  const F = make({}, [{ z: 4 }]); let up = 0; for (let i = 0; i < 150; i++) { F.step(hold(i)); up = Math.max(up, F.enemies[0].lift); } assert.ok(up > .3, up);
  const G = make({}, [{ z: 4, boss: true, species: 'nian' }]); let high = 0; for (let i = 0; i < 150; i++) { G.step(hold(i)); high = Math.max(high, G.enemies[0].lift); } assert.equal(high, 0);
});
test('its light is the element of who holds it, starlight for somebody you made yourself; it reaches as far as a staff and no further', () => {
  for (const [who, el] of Object.entries({ lan: 'wind', asami: 'water', xin: 'fire', bo: 'gravity', masker: 'shadow', own: 'light' })) { assert.equal(lightOf({ who }), el); assert.equal(hits(run(make({ who }), 20, hold))[0].element, el); }
  assert.equal(Object.keys(PERSONS).length, 5); assert.equal(hits(run(make({}, [{ z: WAND.reach + 2 }]), 60, hold)).length, 0);
});
test('you may walk while you cast, a dodge breaks it off, and a shield goes with it', () => {
  const F = make(); F.step({ attack: true }); assert.equal(F.hero.action.kind, 'swing'); F.step({ dodge: true, x: 1 }); assert.ok(F.hero.dodge > 0 && !F.hero.action);
  const h = heroOf({}); h.level = 10; h.gear = { weapon: 'wand0', offhand: 'offhand0' }; const s = statsOf(h); assert.equal(s.family, 'wand'); assert.ok(s.shield);
});
test('everybody has a first wand: a new save, and an old one once, also not again after it was taken apart', () => {
  assert.ok(heroOf({}).bag.includes('wand0')); const h = heroOf({}); h.bag = h.bag.filter(i => i !== 'wand0'); h.found = h.found.filter(i => i !== 'wand0');
  const old = JSON.parse(JSON.stringify(h)); assert.equal(mendHero(old), 'more', 'something to tell the phone, but no crown'); assert.ok(old.bag.includes('wand0') && old.found.includes('wand0')); assert.equal(old.gear.weapon, h.gear.weapon, 'what you hold stays');
  old.bag = old.bag.filter(i => i !== 'wand0'); mendHero(old); assert.ok(!old.bag.includes('wand0'));
  assert.equal(ITEMS.comet.family, 'wand'); assert.equal(Array.from({ length: 7 }, (_, i) => ITEMS['wand' + i]).filter(Boolean).length, 7);
});
test('Falling Star: the great bolt breaks into sparks for two others', () => {
  const l = run(make({ perk: 'comet' }, [{ z: 3 }, { z: 4, x: 4 }, { z: 4, x: -4 }]), 120, hold), s = hits(l).filter(e => e.to.id !== 'e0'); assert.deepEqual(new Set(s.map(e => e.to.id)), new Set(['e1', 'e2']));
});
test('as strong as a sword within a tenth, with the weapon alone, for every person, and not behind a staff', () => {
  // A staff hits a little softer since HEAVY (spells.js), because its fights end soonest; whole fights: tools/tree-force.mjs and realtime-kinds.test.mjs.
  for (const [level, tier] of [[1, 0], [25, 3], [45, 5]]) for (const who of ['own', 'lan', 'xin', 'bo']) {
    const all = kind => [1, 2, 3, 4, 5, 6].reduce((n, seed) => n + force(kind + tier, who, level, { spells: false, seed }), 0), w = all('wand'), sword = all('sword'), staff = all('staff'); // PLAIN: six fights instead of one, one alone swings by a tenth
    assert.ok(w / sword > .9 && w / sword < 1.1 && w / staff > .9, [who, level, w / sword, w / staff].join(' '));
  }
});

// ---- Skyhold
const S = SPELLS[56], cast = i => ({ skill: i ? 0 : 56 });
test('Skyhold: two hang for a moment and cannot act, the third stays; then they come down hard, lie and get up, all within about two seconds', () => {
  const F = make({}, [{ z: 3 }, { z: 4, x: 1 }, { z: 6, x: -1 }]); let up = 0, high = 0, down = 0; const l = [];
  for (let i = 0; i < 420; i++) { F.step(cast(i)); l.push(...F.events); const n = F.enemies.filter(e => e.aloft).length; up = Math.max(up, n); if (F.enemies[0].aloft) { high++; assert.ok(F.enemies[0].stun > 0 && !F.enemies[0].cue); } if (F.enemies[0].down > 0) down++; assert.ok(!F.enemies[2].aloft); }
  assert.equal(up, 2); assert.ok(high > 60 * 1.1 && high < 60 * 1.4, high); assert.ok(down > 27 && down < 33, down); assert.ok(F.enemies.every(e => !e.lift && !e.aloft && !e.down && !e.stun));
  assert.equal(l.filter(e => e.type === 'spell' && e.stage === 'land').length, 2); assert.equal(l.filter(e => e.type === 'spell' && e.stage === 'end').length, 1);
  assert.equal(l.filter(e => e.type === 'hit' && e.skill === 56).length, 4, 'one blow going up and one coming down, for each');
});
test('everything of yours lands a quarter harder on it and keeps it up a little, never more than a tenth; swords reach it too', () => {
  for (const family of ['wand', 'sword', 'greatsword']) {
    const at = lift => { const F = make({ family }, [{ z: 1.8 }]); if (lift) run(F, 30, cast); else run(F, 30); const l = hits(run(F, 30, hold)); return l[0].amount; }, r = at(true) / at(false); assert.ok(r > 1.15 && r < 1.4, family + ' ' + r);
  }
  const F = make({}, [{ z: 4 }]); run(F, 30, cast); let n = 0; for (let i = 0; i < 400 && F.enemies[0].aloft; i++, n++) F.step(hold(i)); assert.ok(n < 60 * (ALOFT.up + S.lasts[0] / 60 + ALOFT.most + ALOFT.fall) + 2, n); assert.ok(n > 60 * 1, n);
});
test('SHORT (the owner, 28-12): at every rank, with ice and blow after blow, nobody is out for longer than about two seconds', async () => {
  const { hit } = await import('../../web/sky/combat/rt_hits.js');
  for (const rank of [1, 2, 3, 4]) { const F = make({ ranks: { 56: rank } }, [{ z: 4 }]), e = F.enemies[0]; let n = 0, most = 0; for (let i = 0; i < 300; i++) { F.step(cast(i)); if (i > 25 && i % 8 === 0 && e.aloft) hit(F, e, 5, 'ice', 38, { from: F.player }); n = e.aloft || e.down > 0 || e.stun > 0 ? n + 1 : 0; most = Math.max(most, n); } assert.ok(most > 60 * 1.6 && most <= 60 * 2.15, rank + ' ' + most / 60); }
});
test('a giant, an old one and a heavy one do not float: only a short shake; and nobody hangs twice in a row', () => {
  for (const e of [{ z: 4, boss: true, species: 'nian' }, { z: 4, elder: true }]) { const F = make({}, [e]); let top = 0; for (let i = 0; i < 120; i++) { F.step(cast(i)); top = Math.max(top, F.enemies[0].lift); assert.ok(!F.enemies[0].aloft || F.enemies[0].aloft.brief); } assert.ok(top <= ALOFT.hop + .01, top); assert.ok(!F.enemies[0].lift && F.enemies[0].stagger > 0); }
  const F = make({}, [{ z: 4 }]); run(F, 180, cast); F.hero.charge[56] = 400; let again = false; for (let i = 0; i < 100; i++) { F.step(cast(i)); again ||= F.enemies[0].aloft && !F.enemies[0].aloft.brief; } assert.ok(!again);
});
test('with nobody near it costs nothing', () => { const F = make({}, [{ z: 20 }]), was = F.hero.charge[56]; run(F, 60, cast); assert.ok(F.hero.charge[56] >= was && !F.hero.action); });
test('fire bursts, ice holds on, lightning jumps to the other one: once each', async () => {
  const { hit } = await import('../../web/sky/combat/rt_hits.js');
  for (const el of ['fire', 'ice', 'lightning']) {
    const F = make({}, [{ z: 4 }, { z: 4.6, x: 1.2 }]); run(F, 40, cast); const [a, b] = F.enemies, hp = b.hp, stay = a.aloft.longer; F.events.length = 0; hit(F, a, 20, el, 38, { from: F.player }); const told = F.events.filter(e => e.type === 'spell' && e.stage === 'peak').length; assert.equal(told, 1, el);
    F.events.length = 0; hit(F, a, 20, el, 38, { from: F.player }); assert.equal(F.events.filter(e => e.type === 'spell' && e.stage === 'peak').length, 0, 'once ' + el); run(F, 20);
    if (el === 'ice') assert.ok(a.aloft.longer > stay + .04); else assert.ok(b.hp < hp, el);
    const G = make({}, [{ z: 4 }, { z: 4.6, x: 1.2 }]); G.events.length = 0; hit(G, G.enemies[0], 20, el, 38, { from: G.player }); assert.equal(G.events.filter(e => e.type === 'spell').length, 0, 'not on the ground');
  }
});
test('the server sees the same fight to the last digit', () => {
  const play = create => { const F = make({ who: 'xin', perk: 'comet' }, [{ z: 4 }, { z: 5, x: 1.4 }, { z: 6, x: -2 }], create); for (const e of F.enemies) e.rest = .5; run(F, 1500, i => ({ attack: i % 4 === 0, skill: i % 400 === 5 ? 56 : i % 400 === 120 ? 38 : 0, x: i % 90 < 20 ? .4 : 0 })); return JSON.stringify([F.hero.hp, F.player, F.enemies.map(e => [e.hp, e.x, e.y, e.z, e.lift, e.stun])]); };
  assert.equal(play(createCombat), play(server.createCombat)); assert.equal(S.class, 'medium');
});

// ---- the picture
test('the attack button has another sign for every kind of weapon', async () => {
  const { glyph } = await import('../../web/sky/combat/glyph.js'), { KINDS } = await import('../../web/sky/echo/rules/spells.js'); assert.equal(new Set(KINDS.map(k => glyph(k))).size, KINDS.length);
});
test('one too heavy to float shakes for a moment, for everybody the same short time, and then stands still again', async () => {
  const { quake, quaked } = await import('../../web/sky/combat/view_quake.js'), { CH } = await import('../../web/sky/echo/beasts/_move.js'), e = { hp: 9 }, pose = () => new Float32Array(CH.length + 8); assert.equal(quaked(e, pose(), 1, .016, 0), false);
  quake(e); let n = 0, most = 0; for (let i = 0; i < 200; i++) { const A = pose(); if (!quaked(e, A, 1, 1 / 60, i / 60)) break; assert.ok(A.every(Number.isFinite)); most = Math.max(most, ...A.map(Math.abs)); n++; } assert.ok(n > 50 && n < 80, n); assert.ok(most > 5, most); assert.equal(quaked(e, pose(), 1, .016, 9), false);
});
test('the light lands on the front of a giant, and one that is too far away is not reached by it either', async () => {
  const { createWand } = await import('../../web/sky/combat/view_wand.js'), T = await import('../../web/vendor/three-0.188.0/three-wok.min.js'); const camera = new T.PerspectiveCamera(); camera.position.set(0, 4, -8); camera.lookAt(0, 1, 6); camera.updateMatrixWorld();
  const far = (z, boss) => { let most = -99; const see = v => { most = Math.max(most, v.z); }, ink = { stroke(a, b) { see(a); see(b); }, loop() {} }, m = new T.Object3D(); m.userData.length = .6; m.position.set(0, 1, .4); m.updateMatrixWorld();
    const w = createWand(ink, camera), target = { x: 0, y: 0, z, hp: 9, boss }; w.draw({ player: { x: 0, y: 0, z: 0, yaw: 0 }, target, hero: { action: { kind: 'swing', bolt: 1, t: .19, contact: .19, duration: .42, yaw: 0 } } }, m, new T.Vector3(), new T.Vector3(0, 1.7, z), {}, true); return most; };
  assert.ok(far(6) > 5 && far(6) < 7, far(6)); assert.ok(far(6, 'nian') < 5, 'before its body'); assert.ok(far(12) < 8, 'it goes out on the way');
});
