// The two great spells of a friend that fill the field (64 Starless Hour, 65 Altar of Still Water, echo/mates_vast.js), without a screen: the picture runs on the beats, the blow waits for his word, and it always goes away.
//   node --test tests/sky/mates-vast.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
const paper = new Proxy({}, { get: (o, k) => o[k] ?? (k === 'canvas' ? null : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 1 }) : () => {}), set: (o, k, v) => (o[k] = v, true) });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => paper }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) };
const { createVast, BLOW, WAIT, REST } = await import('../../web/sky/echo/mates_vast.js');
const { SPELLS } = await import('../../web/sky/echo/rules/spells.js');
const K = 1 / 60;

function stage() {
  const camera = new T.PerspectiveCamera(50, 844 / 390, .1, 300), scene = new T.Scene(); camera.position.set(0, 4, -10); camera.lookAt(0, 1, 3); camera.updateMatrixWorld(); const V = createVast({ scene, camera }, () => 0), foe = { i: 0, id: 'giant', boss: true, seen: true, life: 1, x: 0, y: 0, z: 4, lift: 0 };
  const friend = (x = 0) => ({ x, y: 0, z: 0, fight: { foes: [foe], over: null }, c: { bones: null, root: { parent: { visible: true } } } }), tell = (F, skill, stage, q = {}) => V.event(F, { type: 'spell', skill, stage, rank: 2, yaw: 0, x: F.x, y: 0, z: 0, targets: 1, ...q }, F.fight?.foes || [], 'Lan');
  return { V, foe, friend, tell, scene, run: (n, shown = () => true) => { for (let i = 0; i < n; i++) V.draw(K, shown, false); }, marks: () => V.kit?.marks || 0 };
}
for (const id of [64, 65]) test(`${id}: seen from the call to the end, the blow on his word, and then nothing is left`, () => {
  const s = stage(), F = s.friend(), wind = SPELLS[id].wind; assert.equal(s.tell(F, id, 'start'), true); s.run(60); assert.ok(s.marks() > 10, 'nothing to see'); assert.ok(s.tell(F, id, 'pulse', { n: 0 }));
  s.run(BLOW[id] - wind - 60 + 20); assert.ok(s.V.film.n < BLOW[id], 'it struck before he did'); assert.ok(s.V.on, 'it did not wait'); s.tell(F, id, 'peak'); assert.equal(s.V.film.n, BLOW[id]); s.run(8); assert.ok(s.marks() > 10, 'no blow');
  F.fight.over = 'win'; s.run(4); assert.ok(s.V.on, 'the fire is cut off when the last one falls'); s.run(90 + REST * 60 + 5); assert.equal(s.V.on, null); s.V.dispose(); assert.equal(s.scene.children.length, 0, 'something stays behind');
});
test('his word never comes, it is broken off, he is beaten, he is too far, his long film begins: it goes', () => {
  const s = stage(), F = s.friend(); s.tell(F, 65, 'start'); s.run(BLOW[65] + WAIT * 60 + 5); assert.equal(s.V.on, null, 'it stands for ever');
  s.tell(F, 65, 'start'); s.run(80); s.tell(F, 65, 'break'); assert.equal(s.V.on, null); s.tell(F, 64, 'start'); s.run(80); F.fight.over = 'lose'; s.run(1); assert.equal(s.V.on, null); F.fight.over = null;
  s.tell(F, 64, 'start'); s.run(10); s.run(1, () => false); assert.equal(s.V.on, null); s.tell(F, 65, 'start'); s.run(10); F.film = {}; s.run(1); assert.equal(s.V.on, null); F.film = null;
  s.tell(F, 65, 'start'); s.run(10); F.c.root.parent.visible = false; s.run(1); assert.equal(s.V.on, null); F.c.root.parent.visible = true; s.tell(F, 65, 'start'); s.run(10); s.V.drop(F); assert.equal(s.V.on, null); s.V.dispose();
});
test('one at a time: a second friend gets the rings, and so does every other spell', () => {
  const s = stage(), F = s.friend(), G = s.friend(5); assert.equal(s.tell(F, 65, 'start'), true); assert.equal(s.tell(G, 64, 'start'), false); assert.equal(s.tell(G, 64, 'peak'), false); assert.equal(s.V.on.F, F); assert.equal(s.tell(F, 9, 'start'), false); assert.equal(s.tell(G, 65, 'pulse'), false); s.V.dispose();
});
