// Table tennis: the row of opponents. On 27-12 it stayed on the screen for a whole match, with the wrong name lit, as soon as you had chosen somebody else.
// The real table (echo/ball/table.js) on a glass of a few plain objects.   node --test tests/sky/ball_row.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js'; import { createTable } from '../../web/sky/echo/ball/table.js';

const thing = () => { const o = { dataset: {}, style: { setProperty() {} }, textContent: '', innerHTML: '', hidden: true, children: [{}, {}], firstChild: {}, on: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener(k, f) { o.on[k] = f; }, removeEventListener() {}, remove() {}, append() {}, animate() {} }; return o; };
function open() {
  const things = new THREE.Group(), parts = {}, glass = Object.assign(thing(), { querySelector: k => parts[k.slice(1)] ||= thing() }), was = globalThis.document; globalThis.document = { getElementById: () => ({}), createElement: () => Object.assign(thing(), { querySelector: thing }), head: thing() };
  const scene = { add() {}, remove() {}, traverse() {}, getObjectByName: () => null, children: [] }, T = createTable({ P: { pingpong: { at: [0, 0, 0] } }, F: {}, H: { x: 0, z: 0 }, S: { play() {} }, w: { scene, look: {}, camera: new THREE.PerspectiveCamera(50, 2) }, ui: { layer: () => glass, say() {} }, me: { x: 0, y: 0, z: 0 }, you: {}, at: { yaw: 0 }, out: {}, look: {},
    t: k => k, part: () => ({ group: { visible: true } }), ahead: (q, f, s) => [f, s], world: (x, y, z, o) => Object.assign(o, { x, y, z }), wrap: a => a, prop: () => things, hide() {}, cue() {}, noCue() {}, glow() {}, buzz() {}, burst() {}, crowd: { rival(on, o) { if (o) o.here = true; } } });
  const a = { s: { far: false }, k: 1 }; T.act.go(a); const row = parts['pp-m'], choose = foe => row.on.click({ target: { closest: () => ({ dataset: { foe } }) } }), lit = () => [...row.innerHTML.matchAll(/data-foe="(\w+)" class="is-on"/g)].map(q => q[1]);
  return { T, a, row, choose, lit, close() { globalThis.document = was; } };
}
test('who you choose is lit in the row, and the row is gone after the first stroke', () => {
  const { T, a, row, choose, lit, close } = open(); try {
    assert.equal(row.hidden, false); assert.deepEqual(lit(), ['easy']);
    for (const foe of ['good', 'master', 'easy', 'master']) { choose(foe); assert.equal(T.match.foe, foe); assert.equal(row.hidden, false, 'before the serve you may still choose'); assert.deepEqual(lit(), [foe]); }
    choose('master'); assert.deepEqual(lit(), ['master'], 'the same one again changes nothing');
    const m = T.match; for (let i = 0; i < 240 && m.phase === 'serve'; i++) { if (i === 90) m.swing({ dir: 0, power: .5, lift: 0, late: 0 }); T.act.tick(a, 1 / 60); } assert.equal(m.phase, 'fly'); assert.equal(row.hidden, true, 'the ball flies: the row is away');
  } finally { close(); }
});
