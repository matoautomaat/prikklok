// The entrances of seven giants: what each does before the fight (combat/entrance_lands.js), its words (entrance_words.js) and its roar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { ENTRANCE, repose } from '../../web/sky/combat/entrance_lands.js';
import { KNOWN, word, voiced, call } from '../../web/sky/combat/entrance_words.js';
import { compile, sample, CH } from '../../web/sky/echo/beasts/_move.js';
import { FILES } from '../../web/sky/files.js';

const IDS = ['ashyoke', 'empress', 'bellhart', 'croaker', 'plough', 'skerrok', 'uninvited'], at = (c, t) => { const o = new Float32Array(CH.length); sample(compile(c), t, o); return o; };
const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]) / (Math.abs(v) + Math.abs(b[i]) > 3 ? 20 : .3)));

test('all seven are there, and each has everything', () => {
  assert.deepEqual(Object.keys(ENTRANCE).sort(), [...IDS].sort());
  for (const [id, E] of Object.entries(ENTRANCE)) {
    if (id === 'uninvited') assert.equal(E.wake.dur, 8); /* the last of a story: the owner asked for about eight */ else assert.ok(E.wake.dur >= 4 && E.wake.dur <= 6, `${id}: ${E.wake.dur} s`); assert.equal(E.quick.dur, 1.5, id); assert.equal(E.end, E.wake.dur, id);
    assert.ok(0 < E.sees && E.sees < E.up && E.up < E.roar && E.roar < E.end - 1, `${id}: eyes, feet, roar, done`); assert.ok(E.at > .2 && E.at < .7, id);
    assert.ok(E.rest.loop && E.rest.mood === 'closed', `${id} sleeps`);
  }
});
test('the long one starts in the sleep and ends where the fight begins; the sleep goes round without a jump', () => {
  for (const [id, E] of Object.entries(ENTRANCE)) {
    const bed = at(E.rest, E.rest.loop[0]), again = at(E.rest, E.rest.loop[1]); assert.ok(apart([...bed], [...again]) < 1e-3, `${id}: the round closes`);
    const first = at(E.wake, 0); assert.ok(apart([...bed], [...first]) < .02, `${id}: starts as it lies`);
    for (const c of ['wake', 'quick']) at(E[c], E[c].dur).forEach((v, i) => assert.ok(Math.abs(v) < 1e-4, `${id} ${c}: ${CH[i]} ends at ${v}`));
  }
});
test('no pose jumps: between two pictures nothing turns more than a blow would', () => {
  for (const [id, E] of Object.entries(ENTRANCE)) { let was = at(E.wake, 0); for (let t = 1 / 60; t <= E.wake.dur; t += 1 / 60) { const now = at(E.wake, t); now.forEach((v, i) => { const big = /^(up|fwd|side|y|z|x|sq|glow|lid|open|race)$|^[fh][lr][xyz]$/.test(CH[i]) ? .75 : 24; assert.ok(Math.abs(v - was[i]) < big, `${id} at ${t.toFixed(2)} s: ${CH[i]} ${was[i].toFixed(2)} -> ${v.toFixed(2)}`); }); was = now; } }
});
test('each is clearly another one: no two sleep, stand up or roar alike', () => {
  for (const a of IDS) for (const b of IDS) if (a < b) { assert.ok(apart([...at(ENTRANCE[a].rest, 1)], [...at(ENTRANCE[b].rest, 1)]) > .3, `${a} and ${b} lie alike`); assert.ok(apart([...at(ENTRANCE[a].wake, ENTRANCE[a].roar + .3)], [...at(ENTRANCE[b].wake, ENTRANCE[b].roar + .3)]) > .3, `${a} and ${b} roar alike`); }
});
test('every word is known, in order, and draws with half the bits on a weak phone', () => {
  for (const [id, E] of Object.entries(ENTRANCE)) for (const l of E.does) { assert.ok(KNOWN.includes(l[1]), `${id}: ${l[1]}`); assert.ok(l[0] >= 0 && l[0] <= E.end, `${id}: ${l[0]}`); }
  const run = low => { let n = 0; const P = { set() { return P; }, x: 0, y: 0, z: 0 }, K = { low, p: P, bone: () => P, dust() {}, feather() { n++; }, quake() {}, sound: { play() {} } }; for (const id of IDS) for (const l of ENTRANCE[id].does) word(K, { id, root: { position: { x: 0, y: 0, z: 0 } } }, l); return n; };
  const all = run(false), few = run(true); assert.ok(few <= all * .56 && few > 0, `${few} of ${all}`); word({}, { id: 'x' }, [0, 'nothing']);
});
test('each has a roar of its own, small enough for a phone and in the list of files', () => {
  const seen = new Set(); for (const [id, E] of Object.entries(ENTRANCE)) { const f = new URL(`../../web/sky/assets/roar/${E.voice}.mp3`, import.meta.url), n = statSync(f).size; assert.ok(n > 8000 && n < 45000, `${id}: ${n} bytes`); assert.ok(FILES[`roar/${E.voice}.mp3`], id); seen.add(readFileSync(f).toString('base64').slice(2000, 2400)); } assert.equal(seen.size, 7);
});
test('the roar waits for nobody: not there yet is a no, and a failed one is asked again', async () => {
  let asked = 0; const tap = { ctx: { decodeAudioData: async () => ({ duration: 2 }) }, loud: 1 }; call(tap, 'plough', async () => { asked++; throw new Error('away'); }); await new Promise(r => setTimeout(r, 5)); call(tap, 'plough', async () => { asked++; return new ArrayBuffer(8); }); await new Promise(r => setTimeout(r, 5)); assert.equal(asked, 2);
  assert.equal(voiced(null, 'plough'), false); assert.equal(voiced(tap, 'nobody'), false);
});
test('a body lies down with its own pose; one without a shape yet does not', () => {
  const said = [], B = { body: { form: { acts: {} } }, do(n) { said.push(n); } }; assert.equal(repose(B, 'croaker'), true); assert.deepEqual(said, ['repose']); assert.ok(B.body.form.acts.repose.tracks); assert.equal(repose({}, 'croaker'), false); assert.equal(repose(B, 'nobody'), false);
});
test('nothing creeps: what comes later in the film does not begin at its first second', () => {
  const v = (id, c, t) => at(ENTRANCE[id].wake, t)[CH.indexOf(c)];
  for (const t of [.6, 1.2, 1.9]) assert.ok(Math.abs(v('croaker', 'up', t)) < 1e-6, `the toad lies in the water until it leaps (${t} s)`); assert.ok(v('croaker', 'up', 2.4) > 1);
  assert.ok(Math.abs(v('plough', 'open', 3)) < 1e-6 && Math.abs(v('skerrok', 'open', 2.9)) < 1e-6, 'a mouth stays shut until the roar'); assert.ok(v('plough', 'open', 3.45) > 1);
});
