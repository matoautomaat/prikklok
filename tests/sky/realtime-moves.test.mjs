// Every kind has a body for every quick blow, no two kinds of blow look the same on one animal, and it is given back clean.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshBasicMaterial } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { poseOf, notice, threat, recoverOf, createMoves } from '../../web/sky/combat/view_moves.js';
globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
const beasts = await createBeasts({ toon: () => new MeshBasicMaterial(), tier: 'high' });
const KINDS = 'vonkel theepo porsela zijdra bambas lumi mosso vliero tingel dakko geodor inkra kwaki zegella lotil snippo trommo oeli lampio sleet'.split(' ');
const BLOWS = 'nip claw back shove dash pounce spit puff line thump lob ripple'.split(' ');
await Promise.all(KINDS.map(k => beasts.load(k)));
const sound = B => B.body.frame.boneMatrices.every(Number.isFinite);

test('20 kinds, 12 quick blows: each has its own movement and the bones stay whole', () => {
  for (const kind of KINDS) {
    const B = beasts.make(kind, 1), seen = new Map();
    for (const id of BLOWS) {
      const clip = poseOf(B, { cue: { id, light: true, t: 0, duration: .5 } });
      assert.ok(clip?.dur > 0, `${kind} ${id}`);
      const print = JSON.stringify(clip, (k, v) => ArrayBuffer.isView(v) ? [...v] : typeof v === 'function' ? String(v) : v);
      assert.ok(!seen.has(print), `${kind}: ${id} is the same as ${seen.get(print)}`); seen.set(print, id);
      B.stop(); B.start(clip, 'test'); for (let i = 0; i < 40; i++) { B.tick(1 / 60, true, false); assert.ok(sound(B), `${kind} ${id} ${i}`); }
    }
    assert.ok(recoverOf(B)); beasts.free(B);
  }
});
test('noticing you and threatening: every kind, and a body that is not there is no trouble', () => {
  notice(null); threat({});
  for (const kind of KINDS) { const B = beasts.make(kind, 1); for (const f of [notice, threat]) { f(B); assert.equal(B.what, f === notice ? 'notice' : 'threat'); for (let i = 0; i < 90; i++) B.tick(1 / 60, true, false); assert.ok(sound(B)); } beasts.free(B); }
});
test('after a fight the body has no layer of ours left', () => {
  const B = beasts.make('vonkel', 1), before = B.touch, M = createMoves(), e = { id: 'a', species: 'vonkel', hp: 9, x: 0, y: 0, z: 0, yaw: 0 }, F = { player: { x: 0, y: 0, z: 2 }, hero: {}, enemies: [e] };
  M.stand(B, e, F, 1 / 60); B.tick(1 / 60, true, false); assert.ok(B.touch); M.clear(); assert.equal(B.touch || null, before || null); beasts.free(B);
});
