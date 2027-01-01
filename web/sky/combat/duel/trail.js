// THE WAY OF A BLADE: a band of light along the path the blade really went, from the guard to the point. Nobody says when: it is there as soon as the point is quick, and gone a moment later.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const V = () => new T.Vector3(), { min, max } = Math, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, N = 40;
// out: how far past the point it reaches (1: the point itself); body: how full the band is
// life: seconds; from, to: metres a second of the point where it begins and where it is full; inner: where on the blade the band begins
export function createTrail(ink, { life = .16, from = 7, to = 22, inner = .35, most = 1, out = 1.01, body = .6, thin = .55 } = {}) {
  const ring = Array.from({ length: N }, () => ({ a: V(), b: V(), t: -9, k: 0 })), ha = V(), tb = V(), p = V(), q = V(), dir = V(), was = V(), h0 = V(), m0 = V(), m1 = V(); let n = 0, has = false, speed = 0, time = 0;
  return {
    get speed() { return speed; }, reset() { has = false; n = 0; for (const r of ring) r.t = -9; },
    add(hilt, tip, dt) { // once a picture. Between two pictures the blade turns, it does not go straight
      if (!(dt > 0)) return; time += dt; dir.subVectors(tip, hilt); const len = dir.length() || 1; dir.divideScalar(len);
      if (!has) { has = true; h0.copy(hilt); was.copy(dir); speed = 0; return; }
      const d = tb.copy(tip).distanceTo(p.copy(h0).addScaledVector(was, len)); if (d > 9 || h0.distanceTo(hilt) > 3) { h0.copy(hilt); was.copy(dir); return; }
      speed = d / dt; const k = soft((speed - from) / (to - from)), steps = min(6, max(1, Math.ceil(d / .28)));
      for (let i = 1; i <= steps; i++) { const u = i / steps, r = ring[n++ % N]; ha.lerpVectors(h0, hilt, u); q.lerpVectors(was, dir, u); if (q.lengthSq() < .01) q.copy(dir); q.normalize(); r.a.copy(ha).addScaledVector(q, len * inner); r.b.copy(ha).addScaledVector(q, len * out); r.t = time - dt * (1 - u); r.k = k; }
      h0.copy(hilt); was.copy(dir);
    },
    draw(col, edge, strong = 1) {
      for (let i = max(1, n - N + 1); i < n; i++) {
        const A = ring[(i - 1) % N], B = ring[i % N], a0 = 1 - (time - A.t) / life, a1 = 1 - (time - B.t) / life; if (a1 <= 0 || B.t - A.t > .07) continue; const k0 = max(0, a0) * A.k * strong * most, k1 = max(0, a1) * B.k * strong * most; if (k0 + k1 < .02) continue; const k = (k0 + k1) / 2;
        m0.lerpVectors(A.a, A.b, 1 - thin * max(0, a0)); m1.lerpVectors(B.a, B.b, 1 - thin * max(0, a1)); // the band gets narrower towards its end
        ink.quad(m0, m1, B.b, A.b, col, .04 * k, body * k); // from the middle of the blade outward
        p.lerpVectors(A.a, A.b, .93); q.lerpVectors(B.a, B.b, .93); ink.quad(p, q, B.b, A.b, edge, .15 * k, .95 * k);
      }
    },
  };
}
