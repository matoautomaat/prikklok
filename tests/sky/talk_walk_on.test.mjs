// A question of a princess goes away when you walk on, also when she walks with you.
import test from 'node:test';
import assert from 'node:assert/strict';
const el = () => { const e = { kids: [], style: {}, classList: { toggle() {}, add() {}, remove() {} }, append(...k) { e.kids.push(...k); }, remove() { e.gone = true; }, offsetWidth: 100, offsetHeight: 40 }; return e; };
globalThis.document = { createElement: el, head: el() }; globalThis.innerWidth = 390; globalThis.innerHeight = 844;
const { createTalk } = await import('../../web/sky/echo/tales/talk.js'); const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js');
const make = (o = {}) => { const me = { x: 0, y: 0, z: 0 }, layer = el(), K = createTalk({ ui: { layer: () => layer }, t: { of: l => l[0], lang: 'en' }, w: { camera: new THREE.PerspectiveCamera(50, .46, .1, 100) }, me, ...o }); return { me, layer, K }; };
test('she walks with you: the question ends seven metres on, as "you walked on"', async () => {
  const { me, K } = make(), who = { get x() { return me.x + 1.5; }, y: 0, get z() { return me.z; }, at() { return { x: this.x, y: 1.5, z: this.z }; } }; const a = K.ask(who, ['Shall we?', '走吗?'], [['Yes', '好'], ['No', '不']]);
  me.x = 5; K.update(.016); assert.equal(K.asks, true, 'a few steps do not end it'); me.x = 7.5; K.update(.016); assert.equal(K.asks, false); assert.equal(await a, null);
});
test('she stands still and you stay: the question stays, and a tap answers it', async () => {
  const { layer, K } = make(), a = K.ask({ x: 1, y: 0, z: 1 }, ['Shall we?', '走吗?'], [['Yes', '好'], ['No', '不']]); for (let i = 0; i < 100; i++) K.update(.016); assert.equal(K.asks, true); layer.kids.at(-1).kids[1].onclick({ stopPropagation() {} }); assert.equal(await a, false);
});
test('a hall where a name can be tapped from far off (reach 17): beside him seven metres is walking on, and from far off you can walk up to him', async () => {
  const { me, K } = make({ reach: 17 }), who = { x: 1, y: 0, z: 0 }, ask = () => K.ask(who, ['Shall we?', '走吗?'], [['Yes', '好'], ['No', '不']]); let a = ask();
  me.x = 7.5; K.update(.016); assert.equal(K.asks, true); me.x = 8.5; K.update(.016); assert.equal(K.asks, false); assert.equal(await a, null);
  me.x = 15; a = ask(); for (let x = 15; x > 2; x--) { me.x = x; K.update(.016); assert.equal(K.asks, true, 'walking up to him, at ' + x); } me.x = 15; K.update(.016); assert.equal(K.asks, true); me.x = 18.5; K.update(.016); assert.equal(K.asks, false); assert.equal(await a, null);
});
test('three answers give their number, two give yes or no', async () => {
  const { layer, K } = make(), who = { x: 1, y: 0, z: 1 }, l = ['a', 'b']; for (const i of [0, 1, 2]) { const a = K.ask(who, l, [l, l, l]); layer.kids.at(-1).kids[i].onclick({ stopPropagation() {} }); assert.equal(await a, i); } for (const i of [0, 1]) { const a = K.ask(who, l, [l, l]); layer.kids.at(-1).kids[i].onclick({ stopPropagation() {} }); assert.equal(await a, i === 0); }
});
