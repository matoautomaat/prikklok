// THE HUNDRED WICKS: what a fallen demon leaves: sparks that jump up, and drops of light that hang a moment and then fly to you. Only a picture:
// the experience was counted when it fell. Everything goes into the batch of light of the hall, so it costs no strokes.
import { SPRITE } from './light.js';
const MOST = 60, HANG = .28, FLY = .5, COLORS = ['#ffd27a', '#ff9a4a', '#ffe9b0'];
export function createOrbs() {
  const orbs = [], sparks = []; let n = 0; const dice = () => { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; };
  return {
    get size() { return orbs.length; }, clear() { orbs.length = sparks.length = 0; },
    fell(e, now) {
      const many = e.boss ? 18 : e.role === 'elite' ? 7 : 2, y = (e.y || 0) + (e.boss ? 1.8 : .6);
      for (let i = 0; i < many && orbs.length < MOST; i++) { const a = dice() * 6.283, r = (e.boss ? 1.6 : .7) * (.4 + dice()); orbs.push({ x: e.x, y, z: e.z, ox: Math.sin(a) * r, oy: .5 + dice() * 1.1, oz: Math.cos(a) * r, t: now, wait: HANG + dice() * .25, c: COLORS[i % 3], s: e.boss ? .34 : .24 }); }
      for (let i = 0; i < (e.boss ? 26 : 6) && sparks.length < 90; i++) { const a = dice() * 6.283, v = 2 + dice() * (e.boss ? 6 : 3); sparks.push({ x: e.x, y, z: e.z, vx: Math.sin(a) * v, vy: 3 + dice() * 3, vz: Math.cos(a) * v, t: now, life: .35 + dice() * .3 }); }
    },
    draw(S, now, you) { // -> how many reached you in this picture
      let got = 0; for (let i = sparks.length; i--;) { const o = sparks[i], t = now - o.t; if (t > o.life) { sparks.splice(i, 1); continue; } S.put(SPRITE.star, o.x + o.vx * t, Math.max(.05 + you.y, o.y + o.vy * t - 9 * t * t), o.z + o.vz * t, .17 * (1 - t / o.life) + .05, '#ffcf80', 1); }
      for (let i = orbs.length; i--;) {
        const o = orbs[i], t = now - o.t, h = Math.min(1, t / o.wait), e = 1 - (1 - h) * (1 - h), k = Math.max(0, (t - o.wait) / FLY), f = k * k; if (k >= 1) { orbs.splice(i, 1); got++; continue; }
        const x = o.x + o.ox * e, y = o.y + o.oy * e, z = o.z + o.oz * e, at = q => [x + (you.x - x) * q, y + (you.y + 1 - y) * q + Math.sin(q * Math.PI) * .7, z + (you.z - z) * q], p = at(f); S.put(SPRITE.soft, ...p, o.s * 1.7, o.c, .8); S.put(SPRITE.star, ...p, o.s * .8, '#fffbe8', 1); if (k > .1) S.put(SPRITE.soft, ...at(f * .82), o.s, o.c, .45);
      } return got;
    },
  };
}
