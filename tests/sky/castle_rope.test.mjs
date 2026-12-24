// WOLKENTUIN, the sky castle: the rope, tried by somebody who never saw it. He follows the arrows, jumps at the edge, does nothing but hold the stick to the
// stone, and presses once when the bow turns gold (echo/castle_guide.js), with a slow thumb. The rules are those of sim.js.
//   node tests/sky/castle_rope.test.mjs --show
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, W, p, I, step, place, run, DT } from './castle_walker.mjs';
import { bowOf, goodAt, createRopeGuide } from '../../web/sky/echo/castle_guide.js';
const SHOW = process.argv.includes('--show'), R = C.plan.rope, { v, from: B, to } = R, rng = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const still = () => { I.x = I.z = 0; I.jump = false; };
// from the middle of the roof with the arrows; how: 'one' jump, 'two' jumps, 'hold' = two and the umbrella. wait: he stands at the edge till the ring is bright
function grab(clock, how, off, wait) {
  W.t = clock; place(B.x, B.y, B.z); still(); const ax = v.x + off - B.x, az = v.z - B.z; let t = 0, up = false, air = 0;
  while (t < 14) { const d = Math.hypot(p.x - B.x, p.z - B.z), edge = d > B.r - 0.7; if (!up && p.ground && edge && wait && Math.sin(v.ang(W.t)) > -0.05) still(); else run(ax, az); if (!up && p.ground && edge && (I.x || I.z)) { I.jump = up = true; } else if (up) { air += DT; I.jump = air < 0.12 || how === 'two' && air > 0.4 && air < 0.55 || how === 'hold' && air > 0.4; } step(); t += DT; if (p.vine === v) return true; if (p.y < 55) return false; } return false;
}
function over(slow) { // he hangs, waits for gold, and presses once
  still(); let t = 0, seen = 0; while (t < 13 && !(seen > slow)) { step(); t += DT; seen = goodAt(R, W.t) ? seen + DT : seen > 0 ? seen + DT : 0; } let air = 0; while (air < 5) { const x = to.x - p.x, z = to.z - p.z; if (Math.hypot(x, z) > 0.5) run(x, z); else I.x = I.z = 0; I.jump = air < 0.1; step(); air += DT; if (p.ground) return p.ground === to; if (p.y < 50) return false; } return false;
}
test('the first time: jump when the ring is bright and you hold the rope', () => {
  const D = rng(7); for (const [how, wait, least] of [['one', true, 0.9], ['two', true, 0.9], ['hold', true, 0.95], ['two', false, 0.55], ['hold', false, 0.9]]) { let ok = 0; const n = 60; for (let i = 0; i < n; i++) if (grab(6 * i + D() * 6, how, (D() - 0.5) * 2, wait)) ok++; if (SHOW) console.log('grab', how, wait ? 'waits for the ring' : 'just goes', `${ok}/${n}`); assert.ok(ok / n >= least, `${how} ${wait}: ${ok}/${n}`); }
});
test('one press when the bow is gold brings you to the stone, also with a slow thumb', () => {
  const D = rng(11); let ok = 0; const n = 60; for (let i = 0; i < n; i++) { let k = 0; while (!grab(6 * i + D() * 6 + k, 'hold', 0, true) && k++ < 5); assert.equal(p.vine, v); if (over(0.12 + D() * 0.4)) ok++; } if (SHOW) console.log('over with one press, 0.12 to 0.52 s after the gold', `${ok}/${n}`); assert.ok(ok / n >= 0.95, `${ok}/${n}`);
});
test('hanging on for ever is no harm: the rope never drops you', () => { let k = 0; while (!grab(3 + k, 'hold', 0, true) && k++ < 6); still(); for (let i = 0; i < 60 * 40; i++) step(); assert.equal(p.vine, v); });
test('the wide grab pulls you in softly: never a jump in the picture', () => { let most = 0; for (let i = 0; i < 20; i++) { W.t = i * 1.7; place(B.x, B.y, B.z); still(); let up = false, air = 0, z = 0, on = 0; for (let j = 0; j < 400 && on < 40; j++) { const d = Math.hypot(p.x - B.x, p.z - B.z); run(v.x - B.x, v.z - B.z); if (!up && p.ground && d > B.r - 0.7) I.jump = up = true; else if (up) { air += DT; I.jump = air < 0.12 || air > 0.4; } const a = [p.x, p.y, p.z]; step(); if (p.vine) { on++; most = Math.max(most, Math.hypot(p.x - a[0], p.y - a[1], p.z - a[2])); } if (p.y < 55) break; } } if (SHOW) console.log('most in one step on the rope', most.toFixed(2), 'm'); assert.ok(most < 0.45 && most > 0, most); });
test('the bow that is drawn is the bow you fly', () => { const l = bowOf(R, 1.2 + 60, 30); assert.ok(Math.hypot(l.at(-1)[0] - to.x, l.at(-1)[2] - to.z) < 0.5); assert.ok(Math.max(...l.map(q => q[1])) < to.y + 6); assert.equal(1440 % R.sec, 0); });
test('the guide: tells it once, lights at the right moment, and goes away', async () => {
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), told = new Set(), said = [], scene = new THREE.Scene(), G = createRopeGuide({ C, p, w: { scene, camera: new THREE.PerspectiveCamera() }, save: { told: k => told.has(k), tell: k => told.add(k) } }, { say: (who, k) => said.push(k) });
  place(B.x, B.y, B.z); W.t = 60; still(); for (let i = 0; i < 90; i++) { step(); G.update(DT, W.t); } assert.deepEqual(said, ['cs.rope1']); assert.ok(G.group.visible); let k = 0; while (!grab(66 + k, 'hold', 0, true) && k++ < 6); G.update(DT, W.t); assert.ok(said.includes('cs.rope2')); let lit = 0, dark = 0; still(); for (let i = 0; i < 360; i++) { step(); G.update(DT, W.t); if (v.good) lit++; else dark++; } assert.ok(lit > 40 && dark > 200, `${lit} ${dark}`);
  assert.ok(over(0.2)); G.update(DT, W.t); G.update(DT, W.t); assert.ok(told.has('cs.rope'), 'he knows it now'); G.dispose(); assert.equal(scene.children.length, 0); assert.equal(v.good, undefined);
});
