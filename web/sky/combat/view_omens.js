// How a heavy blow gathers in the body, for the ones without their own first move (those are in view_own.js): light that runs together
// at the mouth or the breast before magic, feet that dig in before a run, small stones that jump before the ground gives way.
// All of it hangs on the body, so you look at the animal. Runs on the clock of the rules, nothing is read back.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { INK } from './view_ink.js';

const { sin, cos, PI, min, max, random } = Math, TAU = PI * 2, V = () => new T.Vector3();
const clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const MOUTH = new Set(['breath', 'beam', 'bolt']), LOOSE = new Set(['slam', 'wave', 'blast']), DUST = 0xe9c69a, STONE = 0xb7a384;

export function createOmens(ink, k) {
  const a = V(), b = V(), c = V(), d = V(), p = V(), v = V(), was = new WeakMap(); let age = 0;
  // A round light towards the lens, soft at its rim.
  function orb(at, r, color, a0, a1 = 0, n = 10) {
    const R = k.right(), U = k.up();
    for (let i = 0; i < n; i++) { const s = i * TAU / n, t = s + TAU / n; c.copy(at).addScaledVector(R, cos(s) * r).addScaledVector(U, sin(s) * r); d.copy(at).addScaledVector(R, cos(t) * r).addScaledVector(U, sin(t) * r); ink.quad(at, at, c, d, color, a0, a1); }
  }
  function show(B, e, low, reduced, dt) {
    const q = e.cue; if (!q || q.light || !(e.hp > 0)) return; age += dt;
    const u = q.t / q.duration, lock = q.lock, x = sin(e.yaw), z = cos(e.yaw), size = B.size * .5; if (u >= 1) return;
    const set = u >= lock, first = set && was.get(e) !== q; if (first) was.set(e, q);
    if (q.element !== 'physical') {
      const col = INK[q.element], g = smooth(u), last = clamp((u - .8) / .2);
      if (MOUTH.has(q.move)) { k.bone(a, B, 'head', 'chest', 'hips'); a.x += x * size * .75; a.z += z * size * .75; } else { k.bone(a, B, 'chest', 'hips'); a.y += size * .45; a.x += x * size * .5; a.z += z * size * .5; }
      const r = size * (.1 + .13 * g + .09 * last); // never so large that it hides the face
      orb(a, r * 2.4, col, .6 * g); orb(a, r, 0xffffff, .95 * g, .4 * g);
      // It runs together from round the body: long threads at first, short and quick at the end.
      for (let i = 0, n = low || reduced ? 5 : 9; i < n; i++) {
        const f = reduced ? .5 : (age * (1.1 + u * 1.6) + i * .37) % 1, w = i * 2.399 + (reduced ? 0 : age * 1.4), l = size * 2.3 * (1 - f);
        b.set(a.x + cos(w) * l, a.y + sin(i * 1.9) * l * .6, a.z + sin(w) * l); p.copy(b).lerp(a, .3); ink.stroke(p, b, size * .075, i % 3 ? col : 0xffffff, .85 * g * min(1, l * 3), .1);
      }
      if (set && (q.move === 'beam' || q.move === 'bolt')) { // no longer turning: the light stretches out in front of it, short, that way
        const s = clamp((u - lock) / .12), l = size * (.7 + .9 * s + .5 * last); b.set(a.x + x * l, a.y - l * .06, a.z + z * l); ink.stroke(a, b, r * 1.1, col, .7 * s, .05); ink.stroke(a, b, r * .45, 0xffffff, .95 * s, .05);
      }
    }
    if (q.move === 'charge') {
      if (first) for (const side of ['l', 'r']) for (const leg of ['f', 'h']) { k.bone(p, B, leg + side + '3', leg + side + '2', 'hips'); p.y = e.y + .1; k.ground(p); k.kick(p, e.yaw + PI, low ? 2 : 4, 1.7, DUST, .8); }
      else if (set && u > .7 && random() < dt * 22) { k.bone(p, B, random() < .5 ? 'hl3' : 'hr3', 'hips'); p.y = e.y + .08; k.kick(k.ground(p), e.yaw + PI, 1, 1.5, DUST, .5); }
    } else if (LOOSE.has(q.move) && q.element === 'physical' && !reduced && random() < dt * (low ? 14 : 34) * u) {
      const w = random() * TAU, r = q.range * (q.move === 'wave' ? .22 : 1) * Math.sqrt(random()) * min(1, u / lock); p.set(e.x + sin(w) * r, (e.y || 0) + .1, e.z + cos(w) * r); k.ground(p); ink.speck(p, v.set(0, 1 + random() * 1.6 * u, 0), STONE, .32, .06, 8);
    }
  }
  return { show };
}
