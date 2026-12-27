// STRIKES: the plain blow of an animal, as you see and hear it (combat/view_strike.js, combat/sound_strike.js) and as a friend is told (echo/mates_say.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshBasicMaterial, PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { FLIGHT, KINDS, KIND_OF, REACH, WIND, afterOf, createStrikes, lungeAt, strikeAt, strikeClip, strikeOf, struckBy } from '../../web/sky/combat/view_strike.js';
import { STRIKES, strike } from '../../web/sky/combat/sound_strike.js';
import { SAY, packEvent, unpackEvent } from '../../web/sky/echo/mates_say.js';
import { classOf } from '../../web/sky/combat/view_numbers.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
const beasts = await createBeasts({ toon: () => new MeshBasicMaterial(), tier: 'high' });
const ids = Object.keys(KIND_OF), lens = new PerspectiveCamera(); lens.position.set(0, 1, 6); lens.updateMatrixWorld();

test('every kind has a known name, and who strikes with its body has a measured reach', () => {
  for (const id of ids) { assert.ok(SPECIES.some(s => s.id === id) || id.startsWith('wick'), id); assert.ok(KINDS.includes(KIND_OF[id]), id); if (KIND_OF[id] !== 'shot') assert.ok(REACH[id].every(r => r > .3 && r < 2.6), id); }
});
test('every body moves for its strike: it draws back, touches at the contact, and stands as before at the end', async () => {
  await Promise.all(ids.map(id => beasts.load(id)));
  for (const id of ids) {
    const B = beasts.make(id, 1), c = strikeClip(B, KIND_OF[id], false); assert.ok(c, id); B.place(0, 0, 0, 0);
    const at = () => [...B.body.move.gp]; const run = n => { for (let i = 0; i < n; i++) { B.tick?.(1 / 60); beasts.update(1 / 60, 1, lens); } };
    run(3); B.start(c, 'strike'); assert.equal(B.what, 'strike', id); const p0 = at(); run(9); const p1 = at(); run(6); const p2 = at();
    const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))); assert.ok(far(p0, p1) > .02, id + ' winds up'); assert.ok(far(p1, p2) > .04, id + ' strikes'); run(60); assert.notEqual(B.what, 'strike', id + ' is done'); beasts.free(B);
  }
});
test('the step: nothing before the last tenth, all of it at the contact, back again; a stunned or dead animal does not strike', () => {
  const s = t => strikeOf({ species: 'vonkel', hp: 5, strike: { kind: 'bite', t, wind: .25, back: .35, side: 1 } });
  assert.equal(lungeAt(s(.1)), 0); assert.equal(lungeAt(s(.25)), 1); assert.equal(lungeAt(s(.65)), 0); assert.equal(strikeAt(s(.25)), WIND); assert.equal(lungeAt({ ...s(.25), kind: 'shot' }), 0);
  for (const no of [{ hp: 0 }, { stun: 1 }, { broken: 1 }]) assert.equal(strikeOf({ species: 'vonkel', hp: 5, strike: { t: 0 }, ...no }), null);
});
test('the mark is small, on your side, gone within a third of a second, and has no ring on the ground', () => {
  const seen = []; let n = 0; const ink = { stroke(a, b, w) { n++; seen.push(a.clone(), b.clone()); assert.ok(w < .2); }, quad(a, b, c, d) { n++; seen.push(a.clone()); }, loop() { assert.fail('no ring'); }, burst() { assert.fail('no burst'); } };
  const S = createStrikes({ ink, bone: o => o.set(0, .7, .9), right: () => new Vector3(1, 0, 0), up: () => new Vector3(0, 1, 0) }), you = { x: 0, y: 0, z: 1.4 };
  for (const kind of KINDS) { S.clear(); n = 0; seen.length = 0; S.land(null, { x: 0, y: 0, z: 0, species: 'vonkel' }, kind, you, false); S.draw(1 / 60); S.draw(1 / 60); assert.ok(n > 0 && n < 60, kind + ' ' + n); for (const p of seen) assert.ok(Math.hypot(p.x - you.x, p.z - you.z) < 1 && p.y > 0 && p.y < 1.9, kind); for (let i = 0; i < 20; i++) S.draw(1 / 60); assert.equal(S.busy, false, kind); }
});
test('a shot flies to you, seen all the way', () => {
  const at = []; const ink = { stroke: a => at.push(a.z), quad: a => at.push(a.z) }, S = createStrikes({ ink, bone: o => o.set(0, .7, 0), right: () => new Vector3(1, 0, 0), up: () => new Vector3(0, 1, 0) });
  S.shot({ species: 'theepo', x: 0, y: 0, z: 0 }, null, { x: 0, y: 0, z: 6 }, .3); let frames = 0; while (S.busy && frames < 60) { S.draw(1 / 60); frames++; } assert.ok(frames >= 17 && frames <= 20, String(frames)); assert.ok(Math.max(...at) > 5);
});
test('six short dull sounds and one that leaves: different, clean, none longer than a quarter of a second', () => {
  assert.deepEqual(STRIKES.slice(0, 6), KINDS); const all = STRIKES.map(k => strike(k, 0));
  for (const [i, o] of all.entries()) { assert.ok(o.length <= 32000 * .25, STRIKES[i]); let m = 0; for (const v of o) { assert.ok(Number.isFinite(v)); m = Math.max(m, Math.abs(v)); } assert.ok(m > .15 && m < .8, STRIKES[i] + ' ' + m); assert.ok(Math.abs(o[0]) < .02 && Math.abs(o.at(-1)) < .02); assert.notDeepEqual(strike(STRIKES[i], 1), o); }
});
test('a friend is told: the word goes round and comes back the same, and it is the last one', () => {
  assert.equal(Object.keys(SAY).at(-1), 'strike'); for (const kind of KINDS) { const o = unpackEvent(packEvent('strike', 1234, 2, { kind, side: -1, wind: 250, back: 350 })); assert.deepEqual(o, { type: 'strike', t: 1234, who: 2, kind, side: -1, wind: 250, back: 350 }); }
});
test('its number is a small one', () => { assert.equal(classOf({ type: 'hurt', plain: true }), 'plain'); assert.equal(classOf({ type: 'hurt' }), ''); });
test('the real rules: every kind strikes with its body or shoots, as the rules say, and the picture ends when the blow lands', () => {
  for (const id of Object.keys(KITS)) {
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0 }, stats: { level: 12, vitality: 100, power: 10, armor: 5 }, enemies: [{ id, species: id, level: 10, x: 0, y: 0, z: KITS[id].plain.far ? 6 : 2.2 }], seed: 7 }), e = F.enemies[0]; let last = null, seen = 0, back = 0;
    for (let i = 0; i < 1500 && seen < 3; i++) {
      F.step({}); F.hero.hp = F.hero.max; const s = strikeOf(e);
      if (e.cue && !e.cue.plain) assert.equal(s, null, id + ': a red one is not a strike');
      if (s) { assert.equal(s.kind === 'shot', KITS[id].plain.far, id); assert.ok(s.wind >= .12 && s.wind <= .62, id); last = s; }
      for (const v of F.events) if (v.type === 'hurt' && v.plain) { seen++; const h = struckBy(v); assert.equal(h.kind, last.kind, id); assert.equal(h.side, last.side, id + ': the same paw'); const a = afterOf(last, e, 1 / 60); assert.ok(a && a.t > a.wind, id + ' goes back'); back++; if (last.kind === 'shot') assert.ok(Math.abs(e.done - F.t) < .02 && last.t - last.wind > FLIGHT - .04, id + ' was on its way'); }
    }
    assert.ok(seen >= 3 && back === seen, id + ' ' + seen);
  }
});
test('broken off before it landed: its body does not go on', () => {
  const s = strikeOf({ species: 'vonkel', hp: 5, cue: { plain: true, move: 'tail', t: .1, duration: .4 } }); assert.equal(s.wind, .4); assert.equal(afterOf(s, { hp: 5 }, .02), null); assert.equal(afterOf({ ...s, t: .39 }, { hp: 5, stun: 1 }, .02), null); assert.ok(afterOf({ ...s, t: .39 }, { hp: 5 }, .02));
  assert.equal(strikeOf({ species: 'vonkel', hp: 5, cue: { move: 'tail', t: .1, duration: .4 } }), null);
});
