// The sky is four drawings in the open world: the air, the sea of clouds, everything endlessly far in one, the clouds that rise. In that one the order is the order of painting.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
const say = console.warn; console.warn = () => {}; test.after(() => { console.warn = say; }); globalThis.fetch = async () => { throw new Error('no pictures here'); };
const { createLook } = await import('../../web/sky/look.js');
const renderer = { shadowMap: {}, debug: {}, info: { render: {}, programs: [] }, capabilities: {}, setPixelRatio() {}, setSize() {}, getDrawingBufferSize: v => v.set(844, 390), getPixelRatio: () => 1, render() {}, setRenderTarget() {}, domElement: {} };
const make = open => { const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 2, .1, 900), look = createLook(renderer, scene, camera, { tier: 'low' }), a = { key: 'a', mood: 'clear', x: 0, z: 0, r: 90 }; look.places(open ? { open: true, areas: [a], areaAt: () => a, start: a } : { open: false }); return look; };
const sky = l => l.sky.children.filter(m => m.isMesh && m.visible && m.material.transparent !== undefined && !m.name).sort((a, b) => a.renderOrder - b.renderOrder), kinds = m => { const g = m.geometry, k = g.attributes.kind, r = g.drawRange, o = []; if (!k) return null; for (let i = r.start; i < Math.min(g.index.count, r.start + r.count); i++) { const q = k.getX(g.index.getX(i)); if (o.at(-1) !== q) o.push(q); } return o; };

test('the open world: four drawings, and what is far lies in the right order', () => {
  const l = make(true), s = sky(l).filter(m => m.renderOrder !== 60); assert.equal(s.length, 4, s.map(m => m.renderOrder).join()); const far = s.filter(kinds); assert.equal(far.length, 1); assert.deepEqual(kinds(far[0]), [0, 1, 4, 3, 2]); l.dispose();
});
test('the old gardens: the front wall comes after the hills, and once', () => {
  const l = make(false), s = sky(l), far = s.filter(kinds); assert.equal(far.length, 2); assert.deepEqual(far.map(kinds), [[0, 1, 4, 3], [2]]); assert.equal(far[0].material.uniforms.wide.value, 0); assert.ok(s.some(m => m.renderOrder > far[0].renderOrder && m.renderOrder < far[1].renderOrder), 'hills in between'); l.dispose();
});
test('from the inside every piece looks at you', () => {
  const l = make(true), g = sky(l).find(kinds).geometry, p = g.attributes.position, k = g.attributes.kind, v = [0, 1, 2].map(() => new T.Vector3()), n = new T.Vector3(), m = new T.Vector3();
  for (let i = 0; i < g.index.count; i += 3) { const q = [0, 1, 2].map(j => g.index.getX(i + j)); if (k.getX(q[0]) === 3) continue; q.forEach((x, j) => v[j].fromBufferAttribute(p, x)); T.Triangle.getNormal(...v, n); m.copy(v[0]).add(v[1]).add(v[2]); assert.ok(n.dot(m) < 0, 'triangle ' + i / 3); } l.dispose();
});
