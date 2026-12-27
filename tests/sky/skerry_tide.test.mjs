// Ebbstone Coast, the Ebb Rocks: the sea over the ways comes and goes, and nobody is ever shut in or kept waiting. node --test tests/sky/skerry_tide.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { EBB } from '../../web/sky/places/skerry_plan.js';
import { createTide } from '../../web/sky/echo/skerry/tide.js';
const { hypot, abs } = Math, C = makeCourse({ level: 0 }), L = C.solids[0], along = (w, f) => { for (let i = 1; i < w.length; i++) for (let k = 0; k <= 10; k++) f(w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k / 10, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * k / 10); };
function make(x, z) { const told = [], me = { x, y: C.ground(x, z), z }, camera = new THREE.PerspectiveCamera(), X = { C, me, w: { tier: 'low', camera, scene: new THREE.Scene(), look: { glsl: { uniforms: {}, pars: '', end: '' } } }, ui: { say: s => told.push(s) }, t: k => k, save: { told: k => told.includes(k), tell: () => {} } }; const D = createTide(X), go = (s, f = () => {}) => { for (let i = 0; i < s * 10; i++) { D.update(.1); f(); } }, to = (a, b) => Object.assign(me, { x: a, z: b, y: C.ground(a, b) }); return { D, go, to, told }; }
test('the ways lie under the sea when it is in, bare when it is out; the rocks are always dry; land all the way, without a step too high', () => {
  for (const w of EBB.ways) { let last = null; along(w, (x, z) => { const y = C.ground(x, z); assert.ok(L.sd(x, z) < -1.4, `${x} ${z}: too narrow`); if (last) assert.ok(abs(y - last[2]) < .9 * hypot(x - last[0], z - last[1]) + .02, `${x} ${z}: too steep`); last = [x, z, y]; }); let deep = 9; along(w, (x, z) => { deep = Math.min(deep, C.ground(x, z)); }); assert.ok(deep < EBB.high - .8 && deep > EBB.low + .3, deep); }
  for (const [x, z] of EBB.rocks) for (let a = 0; a < 6.3; a += .5) assert.ok(C.ground(x + 8 * Math.sin(a), z + 8 * Math.cos(a)) > EBB.high + .4); assert.ok(C.surf.length === 2 && C.surf.every(s => s.gone), 'open for whoever reads the land without the picture: service, tests');
});
test('it comes and goes by itself, and shuts the ways while it is in', () => {
  const { D, go } = make(200, 20); let up = 0, down = 0; go(170, () => { if (D.k > .99) { up++; assert.ok(C.surf.every(s => !s.gone)); } if (D.k < .01) { down++; assert.ok(C.surf.every(s => s.gone)); } }); assert.ok(up > 200 && down > 300, up + ' ' + down); D.dispose(); assert.ok(C.surf.every(s => s.gone));
});
test('who is out there is never shut in, wherever on rock or way; it draws back at once', () => {
  const at = EBB.rocks.map(q => q.slice(0, 2)); for (const [n, w] of EBB.ways.entries()) along(w, (x, z) => { if (n === 2 || hypot(x - w[0][0], z - w[0][1]) > hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]) + 1.5) at.push([x, z]); });
  for (const [x, z] of at) { const { D, go, to } = make(200, 20); D.turn(1); go(8); assert.ok(D.k > .99); to(x, z); go(.2); assert.ok(C.surf.every(s => s.gone), `shut in at ${x} ${z}`); go(9); assert.ok(D.k < .01, `${x} ${z}`); go(120, () => assert.ok(D.k < .01)); D.dispose(); }
});
test('who waits on the shore waits less than twenty seconds, and then has the time to go; it says so once', () => {
  for (const [x, z] of [[242, 9], [221, 30]]) { const { D, go, to, told } = make(200, 20); D.turn(1); go(8); to(x, z); let s = 0; while (!C.surf.every(q => q.gone)) { go(.1); s += .1; assert.ok(s < 20); } assert.ok(s > 2); go(6); assert.ok(C.surf.every(q => q.gone)); assert.equal(told.filter(k => k === 'sk.flood').length <= 1, true); D.dispose(); }
});
