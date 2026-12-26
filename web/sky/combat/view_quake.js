// Skyhold (56) on one that is too heavy to float: the ground lifts round it, stones hang in the air for a moment, and the body itself shakes.
// Only a picture; what it does to the animal: rt_aloft.js. Called by view_more_sky.js, the body by view_impact.js.
import { CH } from '../echo/beasts/_move.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
const { sin, cos, PI, max } = Math, TAU = PI * 2, LONG = 1.15, EDGE = 0x6d5cff, CORE = 0xe6dcff, DEEP = 0x9a62ff;
const C = Object.fromEntries(CH.map((k, i) => [k, i]));
const since = new WeakMap(); // whose body shakes, and for how long already
export const quake = e => since.set(e, 0);
// The body, once a picture: it is heaved up a little, trembles from side to side and drops back on its feet.
export function quaked(e, A, m, dt, age, reduced) {
  let t = since.get(e); if (t === undefined) return false; t += dt; if (t >= LONG || !(e.hp > 0)) { since.delete(e); return false; } since.set(e, t);
  const n = reduced ? .3 : 1, up = smooth(t / .16) * smooth((.78 - t) / .16), drop = sin(PI * clamp((t - .74) / .36)), j = sin(age * 52) * up * n, big = clamp(1 / max(.2, m), .6, 2.4);
  A[C.up] += .16 * big * m * up * n; A[C.lean] += 5.5 * j; A[C.twist] += 4 * sin(age * 41 + 1) * up * n; A[C.side] += .05 * big * m * j; A[C.hr] += 9 * sin(age * 47 + 2) * up * n; A[C.hp] -= 10 * up; A[C.pitch] -= 5 * up * n;
  A[C.sq] -= .13 * drop * n; A[C.y] -= .05 * big * m * drop * n; A[C.hp] += 12 * drop * n; A[C.wide] += .9 * up; A[C.ear] -= 26 * up; A[C.tail] += 20 * up; return true;
}
export function createQuakes(kit) {
  const { V, style } = kit, a = V(), b = V(); let list = [];
  return {
    add(e) { quake(e); list = list.filter(o => o.e !== e); list.push({ e, t: 0, s: list.length * 7 + 3 }); if (list.length > 3) list.shift(); },
    step(dt) {
      list = list.filter(o => (o.t += dt) < LONG);
      for (const { e, t, s } of list) {
        const y = kit.ground(e.x, e.z, e.y), r = Math.min(3.4, kit.broad(e) + .55), h = kit.tall(e), k = smooth(t / .14) * smooth((LONG - t) / .3), up = smooth(t / .2) * (1 - clamp((t - .72) / .3) ** 2);
        style(EDGE, CORE, .75 * k, .45).flat('glow', e.x, y, e.z, r * 1.7); style(0x2a1c3c, 0xb79cff, .85 * k, .12).flat('b_web', e.x, y, e.z, r * 1.45, s, .06);
        style(0x5b4632, 0xc7a673, .95 * k, 0).hoop('b_teeth', e.x, y, e.z, r * 1.02, r * 1.16, { h0: 0, h1: .15 + .3 * r * up, times: 6 }); // the ground itself comes up in a torn edge
        a.set(e.x, y + .1, e.z); b.set(e.x, y + h * .75, e.z); style(EDGE, CORE, .34 * k, .4).beam('glow', a, b, r * 2.1, r * 2.3);
        const u = clamp(t / .6); style(DEEP, 0xffffff, (1 - u) * .95, .5).hoop('line', e.x, y, e.z, r * (.7 + 1.1 * u), r * (.7 + 1.1 * u) + .2, { times: 1 });
        const n = kit.low ? 9 : 14; for (let i = 0; i < n; i++) { // stones: each a little later and higher than the last, they hang, turn and fall
          const z = noise(i + s), late = z * .12, lift = smooth((t - late) / .3) * (1 - clamp((t - .72 - late) / .28) ** 2), w = i / n * TAU + t * .5, R = r * (1 + .22 * noise(i * 3 + s)), size = (.2 + .26 * noise(i * 5 + s)) * mix(1, 2.1, clamp(h / 4));
          a.set(e.x + sin(w) * R, y + size * .3 + (.5 + 1.1 * z) * Math.min(1.7, .5 + h * .35) * lift, e.z + cos(w) * R); style(0x6a4fae, CORE, .5 * k * lift, .5).board('glow', a, size * 2.1); style(0x3d3347, 0xd8cbb4, k, 0).board('b_rock', a, size, size, z * 6 + t * (z - .5) * 5);
        }
        kit.tint(e, DEEP, .5 * k * (.75 + .25 * sin(kit.age * 40)));
      }
    },
    clear() { for (const o of list) since.delete(o.e); list = []; },
  };
}
