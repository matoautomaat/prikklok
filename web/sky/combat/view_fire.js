// Fire that looks like fire: torn tongues that are born pale and low, rise, turn orange and red and are eaten away from above,
// and a little smoke. Nothing is remembered: where a tongue is follows from the time and its number. Tools: spell_kit.js.
import { cell, noise, smooth, mix } from './spell_kit.js';
const { sin, cos, min, max, floor, PI, sqrt } = Math, TAU = PI * 2;
export const HEAT = { white: 0xfffbe0, yellow: 0xffdf5e, orange: 0xff8a1e, red: 0xd8330a, dark: 0x5a1206, smoke: 0x4a3a34 };
// soft noise in two directions, for the torn edges
const hash = (x, y, s) => noise(x * 7.13 + y * 57.7 + s * 3.31), soft = (x, y, s) => { const i = floor(x), j = floor(y), u = smooth(x - i), v = smooth(y - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
export const TONGUES = ['fire1', 'fire2', 'fire3'];
TONGUES.forEach((name, s) => cell(name, 80, 144, (g, w, h) => { // tip above, foot below: a body bent by the draught, holes and loose shreds near the tip
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
    const v = 1 - j / h, bend = (soft(v * 2.6, 1, s + 4) - .5) * .34 * v, x = (i / w - .5 - bend) * 2, wide = sqrt(max(0, sin(min(1, v * 1.02 + .1) ** .62 * PI))) * (.95 - .42 * v);
    const torn = soft(i / 9, j / 17, s) * .6 + soft(i / 4.5, j / 9, s + 9) * .4, a = (1 - Math.abs(x) / max(.05, wide)) * 1.5 - (torn * (.35 + 1.25 * v)) + .25;
    if (a > 0) { g.globalAlpha = min(1, a) * min(1, v * 9); g.fillRect(i, j, 2, 2); }
  }
}));
export function createFire(kit) {
  const p = kit.V(), q = kit.V(), side = kit.V(), { style } = kit;
  // One tongue in its life u (0..1), foot on p. wind: where it leans (a vector, metres at the tip).
  function tongue(i, p, size, u, k, wind) {
    const w = size * (.75 + .5 * noise(i + 3)) * (u < .25 ? .6 + 1.6 * u : 1.1 - .45 * u), l = size * (1.25 + .8 * noise(i + 8)) * (.55 + .75 * u), cut = max(0, u - .32) * .95;
    if (u < .34) style(HEAT.orange, HEAT.white, k, .62, cut); else if (u < .68) style(HEAT.red, HEAT.yellow, k * .95, .42, cut); else style(HEAT.dark, HEAT.orange, k * (1 - u) * 2.6, .2, cut);
    q.copy(p).addScaledVector(kit.up, l * .55); q.y += l * .5; if (wind) q.addScaledVector(wind, l); kit.beam(TONGUES[i % 3], p, q, w, w * .9);
  }
  // A burning heap round p. r: how wide, power: how high, n tongues, k: how full.
  function burn(p0, r, power, n, k = 1, wind = null, seed = 0) {
    for (let i = 0; i < n; i++) { const rate = 1.7 + noise(i + seed) * 1.1, a = kit.age * rate + noise(i * 1.7 + seed), u = a % 1, turn = noise(i + floor(a) * 7.3 + seed) * TAU, d = r * sqrt(noise(i * 3 + floor(a) * 2.1 + seed)) * (1 - .35 * u);
      p.set(p0.x + sin(turn) * d, p0.y + u * power * .55, p0.z + cos(turn) * d); tongue(i + floor(a), p, power, u, k, wind); }
    style(HEAT.orange, HEAT.yellow, .3 * k * (.88 + .12 * sin(kit.age * 27 + seed)), .8).board('glow', p.set(p0.x, p0.y + power * .35, p0.z), (r + power) * 2.6);
  }
  // A ball of it: white hot in the middle, tongues all round that lick back along `wind`.
  function ball(p0, r, k = 1, wind = null) {
    const n = kit.low ? 9 : 16; style(HEAT.red, HEAT.orange, .5 * k, .8).board('glow', p0, r * 6);
    for (let i = 0; i < n; i++) { const a = kit.age * (2.6 + noise(i)) + noise(i * 2.3), u = a % 1, t = noise(i + floor(a) * 5.1) * TAU; side.copy(kit.right).multiplyScalar(sin(t)).addScaledVector(kit.up, cos(t)); p.copy(p0).addScaledVector(side, r * (.25 + .55 * u)); tongue(i + floor(a), p, r * 1.35, u, k, wind); }
    style(HEAT.orange, HEAT.yellow, k, .6).board('puff', p0, r * 2.7, r * 2.7, kit.age * 3); style(HEAT.yellow, HEAT.white, k, .6).board('dot', p0, r * 2.1);
  }
  const embers = (at, n, force, up, r = .1) => { for (let i = 0; i < n; i++) { const h = Math.random() * TAU, v = force * (.3 + Math.random()); kit.fly({ at: p.set(at.x + sin(h) * r, at.y, at.z + cos(h) * r), v: side.set(sin(h) * v, up * (.3 + Math.random()), cos(h) * v), life: .5 + Math.random() * .7, size: .035 + Math.random() * .045, edge: HEAT.orange, core: HEAT.white, add: .8, g: 2.4, drag: 1.4, swirl: Math.random() * 4 - 2, long: i % 3 ? 0 : .04 }); } };
  const smoke = (at, n, r, up = 1.4) => { for (let i = 0; i < n; i++) { const h = i * 2.4; kit.fly({ cell: 'puff', at: p.set(at.x + sin(h) * r * .5, at.y + .3, at.z + cos(h) * r * .5), v: side.set(sin(h) * r * .5, up * (.7 + noise(i) * .6), cos(h) * r * .5), wait: .14 + noise(i) * .12, life: .9 + noise(i + 2) * .5, size: r * .5, to: r * 1.25, drag: 1.6, edge: HEAT.dark, core: HEAT.smoke, add: 0, alpha: .32, cut: .75, spin: .5 }); } };
  return { tongue, burn, ball, embers, smoke };
}
