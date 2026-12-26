// Bellwater: the reed boat on the river. Step on and it goes, down to the wharf or up to the waterfall; step off wherever you like. When you wait on the
// bank it comes to you. It is a floor that moves (places/bellwater_country.js: C.raft), so it carries whoever stands on it and you can jump from it.
//   const B = createBoat({ C, w, me, p, play })      B.update(dt)      B.on: you stand on it      B.at: metres from the waterfall      B.long: the whole way
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from './build.js';
const { hypot, atan2, min, max, abs, sin, cos, PI } = Math, FAST = 7.5, CALL = 13; // metres a second with you, and when it comes to you
export function createBoat({ C, w, me, p, play }) {
  const R = C.raft, way = R.way, sums = [0]; for (let i = 1; i < way.length; i++) sums.push(sums[i - 1] + hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const long = sums.at(-1), low = w.tier === 'low', M = maker(low), n = low ? 9 : 14, straw = new T.CylinderGeometry(.17, .17, 1, low ? 5 : 8);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * (R.r - .16), l = 2 * Math.sqrt(R.r * R.r - x * x); M.put(straw, i % 3 ? 0xc9a659 : 0xb58d45, x, -.13, 0, { rx: PI / 2, s: [1, l, 1] }); } // reeds side by side
  for (const z of [-.8, .8]) M.beam(0x7a4a2c, [-1.45, .05, z], [1.45, .05, z], .06); // the ropes that hold them
  M.beam(0x7a4a2c, [0, -.2, 1.35], [0, 1.75, 1.45], .07); M.beam(0x7a4a2c, [0, 1.7, 1.45], [0, 1.72, 1.95], .05); M.lamp(0, 1.36, 1.9, .5); straw.dispose();
  const g = M.done(), o = new T.Mesh(g, w.look.toon({ kind: 'wood', vertexColors: true, gloss: .15 })); o.name = 'bw-raft'; o.castShadow = !low; w.scene.add(o);
  let at = 0, v = 0, to = 0, yaw = 0, wait = 0, time = 0, was = false;
  const spot = d => { let i = 1; while (i < way.length - 1 && sums[i] < d) i++; const k = (d - sums[i - 1]) / (sums[i] - sums[i - 1] || 1), [a, b] = way[i - 1], [c, e] = way[i]; return [a + (c - a) * k, b + (e - b) * k, atan2(c - a, e - b)]; };
  const nearest = () => { let best = 1e9, d = 0; for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], u = way[i][0] - a, z = way[i][1] - b, l = u * u + z * z || 1, k = max(0, min(1, ((me.x - a) * u + (me.z - b) * z) / l)), e = hypot(a + u * k - me.x, b + z * k - me.z); if (e < best) { best = e; d = sums[i - 1] + k * (sums[i] - sums[i - 1]); } } return [best, d]; };
  function put() { const [x, z, a] = spot(at); R.x = x; R.z = z; const e = atan2(sin(a - yaw), cos(a - yaw)); yaw += e * .08; o.position.set(x, R.y + sin(time * 1.7) * .025, z); o.rotation.set(sin(time * 1.3) * .015, yaw, 0); }
  const B = { on: false, long, get at() { return at; }, object: o, update(dt) {
    time += dt; B.on = p.ground === R.solid; o.visible = hypot(me.x - R.x, me.z - R.z) < 110; let top = 0;
    if (B.on) { if (!was) { to = at > long / 2 ? 0 : long; wait = .7; play('splash', { vol: .25 }); } if ((wait -= dt) < 0) top = FAST; } // a moment to stand still, then the longer way
    else { const [d, where] = nearest(); if (was) wait = 1.5; if ((wait -= dt) < 0 && d < 9 && d > R.r && me.y < 2 && p.ground && abs(where - at) > 4) { to = where; top = CALL; } } // you wait on the bank: it comes
    was = B.on; const left = abs(to - at); top = min(top, .4 + left * 1.1); v += max(-9 * dt, min(4 * dt, top - v)); if (v > 0 && left > .02) at += Math.sign(to - at) * min(left, v * dt); put();
  }, dispose() { w.scene.remove(o); g.dispose(); o.material.dispose?.(); } };
  yaw = spot(0)[2]; put(); return B;
}
