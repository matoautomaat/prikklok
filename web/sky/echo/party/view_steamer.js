// DUMPLING RAIN: how it looks. The simple example of a picture: three functions, nothing kept that the rules already know.
import { HZ } from './rules/kit.js';
export const packs = ['party_steamer'], tune = 'steamer';
export function create(St, env) {
  St.put('pt_steamer', [[0, 0, 0]], { lo: env.low }); const N = 16, fly = St.crowd('pt_dumpling', N, true), gold = St.crowd('pt_dumpling_gold', 2, true), mark = St.crowd('pt_mark', N, true), hats = St.crowd('pt_headbasket', 4, true), pile = St.crowd('pt_dumpling', 24, true);
  return {
    box: { x: 7, back: -6, front: 6.7, high: 2.4 }, tilt: 0.8, // what always has to be in the picture (metres), and how steeply the camera looks down
    draw(s, t, dt, act) { // s: the state, t: the step we are at with its fraction, act[i]: where player i stands; change y, anim, face, s, tilt, yaw if you like
      fly.clear(); gold.clear(); mark.clear(); hats.clear(); pile.clear();
      for (const q of s.d) { const k = (q[2] - t) / HZ, out = q[6], long = out ? 0.95 : 1.8, u = Math.min(1, Math.max(0, 1 - k / long)), x = out ? q[4] + (q[0] - q[4]) * u : q[0], z = out ? q[5] + (q[1] - q[5]) * u : q[1], y = out ? 0.9 + 4.4 * u * (1 - u) * 1.6 - 0.6 * u : 0.35 + 15 * (1 - u); (q[3] ? gold : fly).add(x, y, z, t * 0.08 + q[0], q[3] ? 1.25 : 1, t * 0.05); mark.add(q[0], 0.03, q[1], 0, (0.4 + 0.75 * u) * (q[3] ? 1.25 : 0.95)); }
      act.forEach((a, i) => { const n = s.pts[i], top = a.y + 1.62 * a.s; hats.add(a.x, top, a.z, a.yaw, 1.2); for (let k = 0; k < Math.min(6, Math.ceil(n / 2)); k++) pile.add(a.x + Math.cos(k * 2.1 + a.yaw) * 0.3 * (k < 5), top + 0.28 + (k > 2) * 0.22, a.z + Math.sin(k * 2.1 + a.yaw) * 0.3 * (k < 5), k, 0.6); });
      for (const m of [fly, gold, mark, hats, pile]) m.done();
    },
    on(k, i, x, z) { // something happened just now
      if (k === 'catch') { env.sound.pop(i); env.puff(x, 2.8, z, '#fff6dc', 5); env.word(i, '+1'); } else if (k === 'gold') { env.sound.gold(); env.puff(x, 2.8, z, '#ffd45e', 16); env.word(i, '+5'); env.voice(i, 'wee'); } else if (k === 'splat') { env.sound.splat(); env.puff(x, 0.2, z, '#fff6dc', 5); }
    },
  };
}
