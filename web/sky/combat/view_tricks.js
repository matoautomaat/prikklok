// The five small effects of things you made better (event trick, rt_tricks.js), each one little sign of at most .4 s and never over the
// face of the animal: spring at your feet, a puff round the animal in the colour of its element, breath that runs to your chest, a small
// open frame on the animal, wind behind your back. Only the picture: nothing here is read back.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { INK } from './view_ink.js';

const { sin, cos, PI, min, max } = Math, TAU = PI * 2, V = () => new T.Vector3();
export const SHOWN = { spring: .32, burst: .38, inhale: .4, opening: .36, tailwind: .4 };
const GOLD = 0xffcf4a, PALE = 0xfff3d6, AIR = 0xa8f5e4, BREATH = 0xbfe9ff;
export function createTricks({ ink, camera }) {
  const list = Array.from({ length: 6 }, () => ({ left: 0, at: V() })), a = V(), b = V(), c = V(), R = V(), U = V(); let next = 0;
  function cue(e, chest) { const life = SHOWN[e.trick]; if (!life) return; const m = list[next++ % list.length]; m.at.copy(chest); Object.assign(m, { left: life, life, id: e.trick, col: INK[e.element] || AIR, reach: e.radius || 1.6, y: e.y || 0 }); }
  function draw(F, dt, { low, reduced } = {}) {
    const p = F.player; R.setFromMatrixColumn(camera.matrixWorld, 0); U.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const m of list) {
      if (!(m.left > 0)) continue; const u = 1 - m.left / m.life, o = min(1, u * 9) * min(1, (1 - u) * 2.4), out = 1 - (1 - u) ** 2, few = low || reduced; m.left -= dt;
      switch (m.id) {
        case 'spring': for (let i = 0; i < 3; i++) ink.loop(p, .06 + (reduced ? .12 : .34 * out) * i, .4 - .07 * i, .05, i ? PALE : GOLD, .9 * o, i * 1.4 + u * 5, 4.4, .05); break; // three turns that let go upwards
        case 'burst': c.set(m.at.x, m.y, m.at.z); ink.loop(c, .1, .5 + (m.reach - .5) * out, .17 * (1 - u) + .025, m.col, .85 * o); if (!few) ink.loop(c, .32, .4 + (m.reach * .7 - .4) * out, .06 * (1 - u) + .015, 0xffffff, .7 * o);
          for (let i = 0, n = few ? 5 : 9; i < n; i++) { const t = i * TAU / n + .3, r = m.reach * out * .92; a.set(c.x + sin(t) * r, m.y + .25 + .5 * sin(PI * u), c.z + cos(t) * r); b.set(c.x + sin(t) * r * .8, m.y + .22 + .42 * sin(PI * u), c.z + cos(t) * r * .8); ink.stroke(a, b, .09 * (1 - u) + .01, m.col, o, .05); } break;
        case 'inhale': c.set(p.x, (p.y || 0) + 1.05, p.z); for (let i = 0, n = few ? 5 : 8; i < n; i++) { const t = i * TAU / n + u * 1.6, r = 1.05 * (1 - out) + .1, x = cos(t), y = sin(t) * .8; a.copy(c).addScaledVector(R, x * r).addScaledVector(U, y * r); b.copy(c).addScaledVector(R, x * (r + .1 + .4 * (1 - u))).addScaledVector(U, y * (r + .1 + .4 * (1 - u))); ink.stroke(a, b, .055, i % 2 ? 0xffffff : BREATH, .9 * o, .04); } break;
        case 'opening': { const r = .85 - .3 * out, l = .24; // four corners that close in on the spot
          for (let i = 0; i < 4; i++) { const x = i % 2 ? 1 : -1, y = i > 1 ? 1 : -1; a.copy(m.at); a.y += .22; a.addScaledVector(R, x * r).addScaledVector(U, y * r * .8); for (const [k, q] of [[1, 0], [0, 1]]) { b.copy(a).addScaledVector(R, -x * l * k).addScaledVector(U, -y * l * q); ink.stroke(a, b, .06, GOLD, o, .3); } } break; }
        case 'tailwind': { const h = p.yaw || 0, x = sin(h), z = cos(h), s = reduced ? .3 : 1; for (let i = -1; i <= 1; i++) for (let j = 0; j < (few ? 2 : 3); j++) { // three lines that come past from behind
          const q = 1.7 - j * .55 - 1.1 * out * s, side = i * .42, up = .75 + (i ? 0 : .45); a.set(p.x - x * q + z * side, (p.y || 0) + up + .05 * sin(q * 5 + i), p.z - z * q - x * side); b.set(p.x - x * (q + .8) + z * side * 1.15, (p.y || 0) + up + .05 * sin(q * 5 + 2.5 + i), p.z - z * (q + .8) - x * side * 1.15); ink.stroke(a, b, .045, j ? 0xffffff : AIR, .75 * o, .04); } break; }
      }
    }
  }
  return { cue, draw, clear() { for (const m of list) m.left = 0; }, get showing() { return list.filter(m => m.left > 0).length; } };
}
