// What you see and hear before a blow, and what you get after the last one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { clipOf, createTells } from '../../web/sky/combat/view_tells.js';
import { createFarewell, createWinCard, PUFF, LIGHTS } from '../../web/sky/combat/view_win.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { CH, sample } from '../../web/sky/echo/beasts/_move.js';

const flat = () => 0;
function ink() { const log = []; const note = k => (...a) => log.push([k, ...a.map(v => v?.isVector3 ? v.clone() : v)]); return { log, stroke: note('stroke'), loop: note('loop'), speck: note('speck'), burst: note('burst') }; }
function body(names) {
  const root = new Group(), mesh = new Mesh(); root.add(mesh); const by = Object.fromEntries(names.map((n, i) => [n, i]));
  return { root, size: 1, plays: [], body: { mesh, form: { rig: { by } }, move: { gp: new Float64Array(names.length * 3).map((_, i) => i % 3 === 1 ? .4 : .1) } }, stop() {}, start(clip, name) { this.plays.push([clip, name]); } };
}
const young = () => body(['hips', 'hr2', 'hr3', 'tail1', 'tail2', 'tail4', 'x_flame', 'pr1', 'pr2', 'pr3', 'x_vase']), old = () => body(['hips', 'fr1', 'fr2', 'fr3', 'hr3', 'tail1', 'x_flame']);
const at = (clip, t) => { const o = new Float32Array(CH.length); sample(clip, t, o); return Object.fromEntries(CH.map((k, i) => [k, o[i]])); };
const fight = species => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: flat, stats: { skills: [1, 6, 7, 23] }, enemies: [{ species, id: 'a', x: 0, y: 0, z: 2.4, max: 400, drill: true }] });

test('the wick folds flat exactly when the line stops turning, and stays flat until the dash', () => {
  const F = fight('vonkel'), B = young(); while (!F.primary.cue) F.step({}); const q = F.primary.cue; assert.equal(q.id, 'wick');
  const clip = clipOf(B, F.primary), before = at(clip, q.lock - .04), lock = at(clip, q.lock + .001);
  assert.ok(before.tail > 15 && lock.tail < -15 && lock.tail > -30, `${before.tail} ${lock.tail}`); for (let t = q.lock + .01; t < 1; t += .05) assert.ok(at(clip, t).tail < -15 && at(clip, t).tail > -30); // lower, and it sinks into the grass
  assert.equal(clipOf(B, F.primary), clip); assert.notEqual(clipOf(old(), F.primary), clip); // on four legs the front paw scrapes
  assert.ok(Math.max(...[.1, .2, .3, .4].map(t => at(clip, t).hry)) > .05); assert.ok(Math.max(...[.1, .2, .3, .4].map(t => at(clipOf(old(), F.primary), t).fry)) > .05);
});

test('three scrapes and one plant, each heard once, the plant on the tick of the lock', () => {
  for (const every of [1, 7]) {
    const F = fight('vonkel'), B = young(), i = ink(), heard = [], T = createTells(i, { cue: e => heard.push([e.type, F.primary.cue?.t]) }, flat); let locked;
    for (let n = 0; n < 260 && !(locked && !F.primary.cue); n++) { F.step({}); const s = F.warnings[0]; if (s?.locked && locked === undefined) locked = F.primary.cue.t; if (n % every === 0) T.show(B, F.primary, false); }
    assert.deepEqual(heard.map(h => h[0]), ['scrape', 'scrape', 'scrape', 'plant']); assert.ok(Math.abs(heard[3][1] - locked) < every / 60 + .001, `${heard[3][1]} ${locked}`);
    assert.ok(i.log.every(l => l.flat().every(v => typeof v !== 'number' || Number.isFinite(v))));
  }
});

test('Porsela clicks twice before the snap', () => {
  const F = fight('porsela'), heard = [], T = createTells(ink(), { cue: e => heard.push(e.type) }, flat), B = young();
  for (let n = 0; n < 200; n++) { F.step({}); if (F.primary.cue && F.primary.cue.id !== 'snap') break; T.show(B, F.primary, false); }
  assert.deepEqual(heard, ['click', 'click']);
});

test('the vase tips and the water reaches the ground at the place you left, then it is over', () => {
  const i = ink(), T = createTells(i, { cue() {} }, flat), B = young(); T.pour({ x: 2, y: 0, z: 1 }, B); assert.equal(B.plays[0][1], 'pour');
  for (let n = 0; n < 12; n++) T.draw(1 / 60); const splash = i.log.find(l => l[0] === 'burst'); assert.ok(splash && splash[1].distanceTo(new Vector3(2, .08, 1)) < .01);
  for (let n = 0; n < 60; n++) T.draw(1 / 60); const all = i.log.length; T.draw(1 / 60); assert.equal(i.log.length, all); assert.equal(i.log.filter(l => l[0] === 'burst').length, 1);
  T.pour({ x: 2, y: 0, z: 1 }, null); T.draw(1 / 60); // the companion is still loading: only the water
});

test('a win: a puff where the animal stood, lights to the hero, nothing before it and nothing left', () => {
  const i = ink(), W = createFarewell(i), e = { x: 0, y: 0, z: 3, hp: 0 }, F = { enemies: [e], primary: e, result: null }, o = { low: false, reduced: false, height: () => .6, chest: new Vector3(0, .96, 0) };
  for (let n = 0; n < 60; n++) W.draw(F, 1 / 60, o); assert.equal(i.log.length, 0);
  F.result = 'win'; let seen = 0, near = 9; for (let t = 0; t < 1.2; t += 1 / 60) { const was = i.log.length; W.draw(F, 1 / 60, o); if (t < PUFF - .03) assert.equal(i.log.length, was); for (const l of i.log.slice(was)) if (l[0] === 'stroke') { seen++; near = Math.min(near, l[2].distanceTo(o.chest)); } }
  assert.ok(seen > LIGHTS * 10); assert.ok(near < .35, String(near)); const all = i.log.length; for (let n = 0; n < 30; n++) W.draw(F, 1 / 60, o); assert.equal(i.log.length, all);
  const stay = ink(), S = createFarewell(stay); for (let n = 0; n < 90; n++) S.draw(F, 1 / 60, { ...o, leaves: () => false }); assert.ok(stay.log.length && stay.log.every(l => l[0] === 'stroke')); // it hops home itself
  const calm = ink(), C = createFarewell(calm); for (let n = 0; n < 80; n++) C.draw(F, 1 / 60, { ...o, reduced: true }); assert.ok(calm.log.length && calm.log.every(l => l[0] === 'loop'));
});

test('the card: experience, equipment you can open, at most two materials; safe text; it goes by itself', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const set = new Set(), kid = () => ({ style: { setProperty() {} } }), button = {}, had = globalThis.document;
  const el = { classList: { add: k => set.add(k), remove: k => set.delete(k), toggle: (k, v) => v ? set.add(k) : set.delete(k) }, set innerHTML(v) { this.html = v; this.lastChild = { children: [kid(), kid()] }; }, querySelector: () => /<button/.test(el.html) ? button : null, remove() {} };
  globalThis.document = { createElement: () => el };
  try {
    const opened = []; const card = createWinCard({ box: { append() {} }, t: { of: p => p[0] }, word: a => a, settings: {}, open: id => opened.push(id) });
    const m = n => ({ id: n, n: 2, name: n, color: '#c9b46a' });
    card.show({ xp: 48, item: { id: 'sword1', name: ['<b>Zwaard', '剑'], rarity: 2, family: 'blade' }, materials: [m('Reed'), m('Was'), m('Glas')] });
    assert.equal(el.hidden, false); assert.match(el.html, /You won/); assert.match(el.html, /\+48/); assert.match(el.html, /Reed/); assert.match(el.html, /Was/); assert.doesNotMatch(el.html, /Glas/); assert.doesNotMatch(el.html, /<b><b>/); assert.doesNotMatch(el.html, /catch|crystal/i);
    button.onclick(); assert.deepEqual(opened, ['sword1']); assert.equal(el.hidden, true);
    card.show({ xp: 5 }); assert.doesNotMatch(el.html, /button/); t.mock.timers.tick(4300); t.mock.timers.tick(500); assert.equal(el.hidden, true);
  } finally { globalThis.document = had; }
});

test('a perfect dodge says which part it was and how many are still to come: hail, stamps, flames, and one for a flood', () => {
  const find = (species, slot, id, marks) => {
    const seen = new Map();
    for (let press = 1; press < 130; press++) {
      const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: flat, seed: 17, stats: { hp: 9000, crit: 0, skills: [1, 6, 7, 23] }, enemies: [{ species, id: 'a', x: 0, y: 0, z: 3, temper: 'calm', drill: true }] }), e = F.primary;
      e.rest = 0; e.sequence = 12 + slot; let tick = 0, q = null, got = 0;
      for (let i = 0; i < 260; i++) {
        if (q) tick++; F.step(q && tick === press ? { dodge: true, move: Math.PI } : {}); if (!q && e.cue) { q = e.cue; assert.equal(q.id, id); assert.equal(q.marks.length, marks); }
        for (const v of F.events) if (v.type === 'perfect') { got++; assert.equal(v.part, q.marks.indexOf(v.shape) + 1); assert.equal(v.left, marks - v.part); seen.set(v.part, v.left); assert.ok(q.marks.slice(v.part).every(m => !m.done), 'the later ones stay'); }
        if (q && !e.cue) break;
      }
      assert.ok(got <= 1, 'one reward for one dodge');
    }
    return seen;
  };
  for (const [species, slot, id, marks] of [['tingel', 2, 'hail', 3], ['snippo', 0, 'stamps', 3], ['vonkel', 3, 'flames', 3], ['porsela', 3, 'flood', 1]]) {
    const seen = find(species, slot, id, marks); assert.ok(seen.size, id); assert.equal(seen.get(1), marks - 1, id);
  }
});
