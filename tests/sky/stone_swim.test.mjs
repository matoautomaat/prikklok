// The stone lion turtle of Bellwater flies: her legs are laid out for flight and swim slowly (web/sky/echo/stone_swim.js); out of view nothing is worked out (stone_body.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { reach, stroke, SECONDS } from '../../web/sky/echo/stone_swim.js';
const read = f => readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8');

test('a leg in flight: long and flat, the paw wide and swept back, the shoulder where it was', () => {
  for (const back of [false, true]) {
    const f = reach(back), [s, e, w, t] = f.joints; assert.deepEqual(s, [0, 0, 0]); assert.ok(e[0] > 10 && w[0] > e[0] + 15 && t[0] > w[0] + 5, 'each joint further out'); assert.ok(t[1] / t[0] > -0.62, 'it reaches out more than it hangs down (standing: -1.1; the shoulder lifts it 10 degrees more): ' + t[1] / t[0]); assert.ok(t[2] > 3, 'curved back to the paw');
    const p = f.at(-8, 3, 4); assert.ok(Math.hypot(p[0] + 8, p[1] - 3, p[2] - 4) < 0.01, 'the shoulder stays in the shell');
    const a = f.at(26, -27, 7), b = f.at(26, -27, -7); assert.ok(Math.hypot(...a.map((q, i) => q - b[i])) > 18, 'a wide paw');
  }
});
test('the skin is nowhere torn or turned inside out', () => {
  const way = [[-6, 2], [4, -2], [12, -7], [13, -13], [14, -20], [19, -26], [26, -27], [32, -28]], h = 0.05;
  for (const back of [false, true]) { const f = reach(back).at; for (const [x, y] of way) for (const z of [-7, -2.4, 2.4, 7]) /* over the toes; between two toes there is no skin */ { const o = f(x, y, z), [a, b, c] = [f(x + h, y, z), f(x, y + h, z), f(x, y, z + h)].map(p => p.map((q, i) => (q - o[i]) / h)), det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); assert.ok(det > 0.02 && det < 6, `${x} ${y} ${z}: ${det}`); } }
});
test('a slow heavy stroke that goes round without a jump, left the mirror of right, the paw after the arm', () => {
  assert.ok(SECONDS >= 6 && SECONDS <= 9); const peak = k => { let b = -9, at = 0; for (let u = 0; u < 1; u += 0.002) { const q = stroke(u)[k]; if (q > b) { b = q; at = u; } } return at; };
  for (const back of [false, true]) for (let u = 0; u < 1; u += 0.005) { const p = stroke(u, 1, back), q = stroke(u + 0.005, 1, back), r = stroke(u + 1, 1, back), m = stroke(u, -1, back); for (const k in p) { assert.ok(Math.abs(p[k] - q[k]) < 0.05, k); assert.ok(Math.abs(p[k] - r[k]) < 1e-9, k); assert.ok(Math.abs(p[k]) < 0.4 || k === 'pull'); } for (const k of ['yaw', 'twist', 'elbow']) assert.ok(Math.abs(p[k] + m[k]) < 1e-9); }
  assert.ok(peak('elbow') > peak('yaw') % 1 && peak('curl') > peak('wrist') && peak('wrist') > 0.05);
});
test('out of the picture nothing is worked out, and the ferry may still hide her legs', () => {
  const s = read('stone_body.js'), i = s.indexOf('if (!inView())'); assert.ok(i > 0 && i < s.indexOf('pose(t, dt); hold')); assert.ok(s.includes('if (!limbs.userData.away) limbs.visible = l')); const p = read('turtle_pass.js'); assert.ok(p.includes('o.userData.away = true') && p.includes('legs.userData.away = false'));
});
