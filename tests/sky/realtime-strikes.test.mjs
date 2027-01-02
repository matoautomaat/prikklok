// STRIKES: the plain blow of an animal, as you see and hear it (combat/view_strike.js, combat/sound_strike.js) and as a friend is told (echo/mates_say.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshBasicMaterial, PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { KINDS, KIND_OF, REACH, WIND, createStrikes, lungeAt, strikeAt, strikeClip, strikeOf } from '../../web/sky/combat/view_strike.js';
import { STRIKES, strike } from '../../web/sky/combat/sound_strike.js';
import { SAY, packEvent, unpackEvent } from '../../web/sky/echo/mates_say.js';
import { classOf } from '../../web/sky/combat/view_numbers.js';
import { KINDS as DEMONS } from '../../web/sky/combat/rt_demons.js';
import '../../web/sky/combat/rt_castle.js';
import { SPECIES, isFoe } from '../../web/sky/echo/rules/species.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
const beasts = await createBeasts({ toon: () => new MeshBasicMaterial(), tier: 'high' });
const ids = Object.keys(KIND_OF), lens = new PerspectiveCamera(); lens.position.set(0, 1, 6); lens.updateMatrixWorld();

test('every kind has a known name, and who strikes with its body has a measured reach', () => {
  for (const id of ids) { assert.ok(SPECIES.some(s => s.id === id) || isFoe(id) || id in DEMONS, id); assert.ok(KINDS.includes(KIND_OF[id]), id); if (KIND_OF[id] !== 'shot') assert.ok(REACH[id].every(r => r > .3 && r < 2.6), id); }
});
test('every demon that is no lord has a strike of its own, those of the demon castle too', () => { for (const [id, K] of Object.entries(DEMONS)) if (K.role !== 'boss') assert.ok(KIND_OF[id], id); assert.ok(DEMONS.halberdier); });
test('every body moves for its strike: it draws back, touches at the contact, and stands as before at the end', async () => {
  await Promise.all(ids.map(id => beasts.load(id)));
  for (const id of ids) {
    const B = beasts.make(id, 1), c = strikeClip(B, KIND_OF[id], false); assert.ok(c, id); B.place(0, 0, 0, 0);
    const at = () => [...B.body.move.gp]; const run = n => { for (let i = 0; i < n; i++) { B.tick?.(1 / 60); beasts.update(1 / 60, 1, lens); } };
    run(3); B.start(c, 'strike'); assert.equal(B.what, 'strike', id); const p0 = at(); run(9); const p1 = at(); run(6); const p2 = at();
    const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))); assert.ok(far(p0, p1) > .02, `${id} winds up ${far(p0, p1)}`); assert.ok(far(p1, p2) > .04, id + ' strikes'); run(60); assert.notEqual(B.what, 'strike', id + ' is done'); beasts.free(B);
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
  S.shot({ species: 'theepo', x: 0, y: 0, z: 0 }, null, { x: 0, y: 0, z: 6 }, .3); let frames = 0; while (S.busy && frames < 60) { S.draw(1 / 60); frames++; } assert.ok(frames >= 17 && frames <= 20, String(frames)); assert.ok(Math.max(...at) > 5); assert.ok(Math.abs(at[0]) < .3, 'its first picture is where it leaves');
  at.length = 0; S.shot({ species: 'theepo', x: 0, y: 0, z: 0 }, null, { x: 0, y: 0, z: 12 }, .3, 9); while (S.busy) S.draw(1 / 60); assert.ok(Math.max(...at) > 8 && Math.max(...at) < 9.6, 'out of its reach it falls short: ' + Math.max(...at));
});
test('six short dull sounds and one that leaves: different, clean, none longer than a quarter of a second', () => {
  assert.deepEqual(STRIKES.slice(0, 6), KINDS); const all = STRIKES.map(k => strike(k, 0));
  for (const [i, o] of all.entries()) { assert.ok(o.length <= 32000 * .25, STRIKES[i]); let m = 0; for (const v of o) { assert.ok(Number.isFinite(v)); m = Math.max(m, Math.abs(v)); } assert.ok(m > .15 && m < .8, STRIKES[i] + ' ' + m); assert.ok(Math.abs(o[0]) < .02 && Math.abs(o.at(-1)) < .02); assert.notDeepEqual(strike(STRIKES[i], 1), o); }
});
test('a friend is told: the word goes round and comes back the same, and only newer words stand after it', () => {
  assert.deepEqual(Object.keys(SAY).slice(Object.keys(SAY).indexOf('grip')), ['grip', 'finale', 'strike', 'epic']); for (const kind of KINDS) { const o = unpackEvent(packEvent('strike', 1234, 2, { kind, side: -1, wind: 250, back: 350 })); assert.deepEqual(o, { type: 'strike', t: 1234, who: 2, kind, side: -1, wind: 250, back: 350 }); }
});
test('its number is a small one', () => { assert.equal(classOf({ type: 'hurt', normal: true }), 'plain'); assert.equal(classOf({ type: 'hurt' }), ''); });
