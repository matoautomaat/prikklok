// THE HERD: what you see and hear when the other ranks of the Horned Kingdom strike (rules: rt_ranks.js, their bodies: echo/beasts/_herd.js). Put into OWN of view_own.js, whose words these are:
// clip, beats [time, sound, what flies up, which one of that sound], see (every picture of the wind-up). No clock of its own.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { compile } from '../echo/beasts/_move.js';
import { BLOWS } from '../echo/beasts/_herd.js';
const { sin, cos, PI, max } = Math, V = () => new T.Vector3(), a = V(), b = V(), DUST = 0xe9c69a, SPARK = 0xffb45a, MOON = 0xfff1c8;
const ahead = (e, r, yaw = e.yaw, up = .12) => a.set(e.x + sin(yaw) * r, (e.y || 0) + up, e.z + cos(yaw) * r);
export const HERD = {
  pike: { // the point gives one glint down its line, then it is out
    clip: () => compile(BLOWS.pike),
    beats: o => [[.14, 'heft', null, 0], [o.lock, 'heft', null, 2], [1, 'scythe', ({ e, k, n }) => { for (const r of [2.5, 4.5, 6.3]) k.kick(k.ground(ahead(e, r)), e.yaw, 3 * n, 2.4, DUST, .6); }], [1.5, 'clonk', null, 1]],
    see({ B, e, q, t, ink }) { const s = (t - q.lock) * q.duration; if (s < 0 || t >= 1) return; const u = Math.min(1, s / .18); a.set(e.x + sin(q.yaw) * B.r * 1.5, (e.y || 0) + B.h * .5, e.z + cos(q.yaw) * B.r * 1.5); b.set(a.x + sin(q.yaw) * 5.6 * u, a.y - B.h * .2 * u, a.z + cos(q.yaw) * 5.6 * u); ink.stroke(a, b, .04, MOON, .8 * max(0, 1 - s * 2.2), .4); },
  },
  maul: { // it pulls at the iron
    clip: () => compile(BLOWS.maul),
    beats: () => [[.12, 'heft', null, 0], [.46, 'heft', null, 1], [1, 'chop', ({ e, k, n }) => { for (let i = 0; i < 7; i++) k.kick(k.ground(ahead(e, 1.7, e.yaw + i * .9)), e.yaw + i * .9, 5 * n, 2.8, i % 2 ? DUST : SPARK, 1.1); }], [1.04, 'gallop', null, 1],
      ...[1.55, 1.83].map((t, i) => [t, 'tug', ({ e, k, n }) => k.kick(k.ground(ahead(e, 1.5)), e.yaw + PI, 5 * n, 1.2, DUST), i % 2])],
    see({ B, e, q, t, n, ink }) { if (t < .5 || t >= 1 || Math.random() > .4 * n) return; a.set(e.x - sin(e.yaw) * B.r * .8, (e.y || 0) + B.h * 1.25, e.z - cos(e.yaw) * B.r * .8); ink.speck(a, b.set(0, -.8, 0), SPARK, .4, .06, 2); }, // glowing crumbs fall from the hammer
  },
  moonfall: { // along the ground where the blade will go a thin pale bow
    clip: () => compile(BLOWS.moonfall),
    beats: o => [[.16, 'heft', null, 0], [o.lock, 'heft', null, 2], [.98, 'scythe', ({ e, k, n }) => { for (let i = -3; i <= 3; i++) k.kick(k.ground(ahead(e, 3.6, e.yaw + i * .6)), e.yaw + i * .6 + 1.3, 3 * n, 2, DUST, .6); }], [1.2, 'clonk', null, 2]],
    see({ e, q, t, ink }) { if (t < q.lock || t >= 1) return; const u = (t - q.lock) / (1 - q.lock); ahead(e, 3.4, q.yaw - 1.9 + 3.8 * u); ink.speck(a, b.set(0, .6, 0), MOON, .35, .06, 3); },
  },
};
