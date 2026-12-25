// A short strip swept out by the actual hand socket. Every section shares its
// two edges with the previous one. Age, not sample count, controls the taper.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';

const vec = () => new Vector3();
const clamp = x => Math.min(1, Math.max(0, x));
const glow = 0xfffcc9, frost = 0xebffff;
export function bladeTrail(ink) {
  const ring = Array.from({ length: 32 }, () => ({ top: vec(), base: vec(), at: 0 }));
  const pivot = vec(), head = vec(), tail = vec(), a = vec(), b = vec(), c = vec(), d = vec();
  const edge = vec(), line = vec(), oldEdge = vec(), oldLine = vec();
  let end = 0, stroke, weight, tint, hot;
  function reset() { end = 0; stroke = null; }
  function draw(hilt, tip, root, hero, time, fire, reduced, thrust) {
    const A = hero.action;
    if (thrust && A?.kind === 'swing') { // DODGE: a spear or a fist goes straight: a line behind its point, no fan
      const u = (A.t - A.contact * .55) / .13; if (u <= 0 || u >= 1) return;
      const big = A.combo === 3 ? 1 : .6, k = Math.sin(u * Math.PI), long = (thrust === 'spear' ? 1.7 : .95) * (.6 + .4 * big);
      a.copy(tip); b.set(tip.x - Math.sin(A.yaw) * long, tip.y + .1, tip.z - Math.cos(A.yaw) * long);
      ink.stroke(a, b, .26 * big * k, A.answer ? 0xffc53d : 0x33cbeb, .6 * k * (reduced ? .6 : 1), .05); ink.stroke(a, b, .1 * big * k, frost, .95 * k, .05);
      return;
    }
    if (hero.dodge && !A) { reset(); return; }
    if (A?.kind === 'swing' && A.t >= A.contact * .21 && A.t < A.contact + .116) {
      if (A !== stroke) {
        stroke = A; end = 0; weight = A.combo === 3 ? 1 : .62; // DODGE: a light cut is a thin line, a heavy one a wide band
        hot = fire; tint = hot ? 0xff711a : A.answer ? 0xffc53d /* DODGE: gold: the blow after a perfect dodge */ : A.combo === 2 ? 0x4ab4ff : 0x33eacb;
      }
      // Ignore duplicate draws of the same instant, for example on pause.
      if (!end || ring[(end - 1) & 31].at < time) {
        const s = ring[end++ & 31]; s.at = time;
        s.base.lerpVectors(hilt, tip, .34);
        s.top.lerpVectors(hilt, tip, weight === 1 ? 1.07 : 1.03);
      }
    }
    const life = (weight === 1 ? .143 : .111) * (reduced ? .78 : 1);
    if (end < 2 || time - ring[(end - 1) & 31].at >= life) return;
    pivot.copy(root); pivot.y += .98;
    const alpha = (reduced ? .56 : 1) * weight;
    for (let j = 1; j < Math.min(end, ring.length); j++) {
      const current = ring[(end - j) & 31], prev = ring[(end - j - 1) & 31];
      const k = 1 - (time - current.at) / life;
      if (k <= 0) break;
      head.subVectors(current.top, pivot); tail.subVectors(prev.top, pivot);
      // Subdivide angular travel at 30 Hz to follow a curve instead of cutting
      // through the wrist. The inner edge and the glint follow the same curve.
      const n = Math.min(12, Math.max(1, Math.ceil(head.angleTo(tail) / .123)));
      const r = head.length(), delta = tail.length() - r;
      const span = (current.at - prev.at) / life;
      for (let i = 0; i <= n; i++) {
        const t = i / n, fade = clamp(k - t * span);
        const width = fade * (2 - fade);
        b.lerpVectors(head, tail, t).setLength(r + t * delta).add(pivot);
        c.lerpVectors(current.base, prev.base, t).lerp(b, 1 - width);
        edge.lerpVectors(b, c, .095); line.lerpVectors(b, c, .34);
        if (i) {
          const strength = alpha * clamp(fade + span / (2 * n));
          ink.quad(a, b, c, d, tint, strength * .91, 0, hot ? 0xef3213 : tint === 0xffc53d ? 0xe07a1a : 0x2257c9);
          ink.quad(a, b, edge, oldEdge, hot ? glow : frost, strength, strength * .49);
          if (!reduced) ink.stroke(oldLine, line, strength * .026, hot ? glow : frost, strength * .87);
        }
        a.copy(b); d.copy(c); oldEdge.copy(edge); oldLine.copy(line);
      }
    }
  }
  return { draw, reset };
}
