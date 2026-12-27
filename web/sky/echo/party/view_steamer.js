// DUMPLING RAIN: how it looks. The simple example of a picture: three functions, nothing kept that the rules already know.
import { HZ } from './rules/kit.js';
import { SLOW, WORTH, GIANT } from './rules/steamer.js';
import { moods } from './bits.js';
export const packs = ['party_steamer'], tune = 'steamer';
export function create(St, env) {
  St.put('pt_steamer', [[0, 0, 0]], { lo: env.low }); const N = 16, fly = St.crowd('pt_dumpling', N, true), gold = St.crowd('pt_dumpling_gold', 2, true), mark = St.crowd('pt_mark', N, true), hats = St.crowd('pt_headbasket', 4, true), pile = St.crowd('pt_dumpling', 24, true), bun = St.crowd('pt_bun', 2, env.low, { cast: !env.low }), mood = moods(); let lie = null;
  return {
    box: { x: 7, back: -6, front: 6.7, high: 2.4 }, tilt: 0.8, // what always has to be in the picture (metres), and how steeply the camera looks down
    draw(s, t, dt, act) { // s: the state, t: the step we are at with its fraction, act[i]: where player i stands; change y, anim, face, s, tilt, yaw if you like
      fly.clear(); gold.clear(); mark.clear(); hats.clear(); pile.clear(); bun.clear();
      for (const q of s.d) { if (q[3] === 2) { const u = Math.min(1, Math.max(0, 1 - (q[2] - t) / SLOW)); mark.add(q[0], 0.04, q[1], t * 0.03, GIANT * (0.35 + 0.65 * u) * (1 + Math.sin(t * (0.3 + u * 0.6)) * 0.05)); bun.add(q[0], 18 * (1 - u * u), q[1], Math.sin(t * 0.1) * 0.3, 3.1); continue; } const k = (q[2] - t) / HZ, out = q[6], long = out ? 0.95 : 1.8, u = Math.min(1, Math.max(0, 1 - k / long)), x = out ? q[4] + (q[0] - q[4]) * u : q[0], z = out ? q[5] + (q[1] - q[5]) * u : q[1], y = out ? 0.9 + 4.4 * u * (1 - u) * 1.6 - 0.6 * u : 0.35 + 15 * (1 - u); (q[3] ? gold : fly).add(x, y, z, t * 0.08 + q[0], q[3] ? 1.25 : 1, t * 0.05); mark.add(q[0], 0.03, q[1], 0, (0.4 + 0.75 * u) * (q[3] ? 1.25 : 0.95)); }
      if (s.g >= 0) { const a = act[s.g]; bun.add(a.x, a.y + 1.62 * a.s + 0.25 + Math.abs(Math.sin(t * 0.35)) * 0.12, a.z, a.yaw, 1.9, Math.sin(t * 0.3) * 0.08); a.face = 'effort'; } else if (lie && s.t >= lie[2]) bun.add(lie[0], 0, lie[1], 0.4, 3.1);
      act.forEach((a, i) => { if (s.f[i] > 0) { env.wobble(i, -1); a.face = 'dizzy'; a.anim = null; } const n = s.pts[i], top = a.y + 1.62 * a.s; hats.add(a.x, top, a.z, a.yaw, 1.2); for (let k = 0; k < Math.min(6, Math.ceil(n / 2)); k++) pile.add(a.x + Math.cos(k * 2.1 + a.yaw) * 0.3 * (k < 5), top + 0.28 + (k > 2) * 0.22, a.z + Math.sin(k * 2.1 + a.yaw) * 0.3 * (k < 5), k, 0.6); });
      mood.draw(act, dt); for (const m of [fly, gold, mark, hats, pile, bun]) m.done();
    },
    on(k, i, x, z) { // something happened just now
      if (k === 'giant') { env.sound.tone(1200, { to: 240, len: 2.6, vol: 0.16, type: 'sine' }); env.text(x, 1.2, z, '!'); lie = null; } else if (k === 'huge' || k === 'thud') { env.sound.boom(); env.sound.boing(); env.kick(1.3); for (let q = 0; q < 6; q++) env.puff(x + Math.cos(q) * 2, 0.3, z + Math.sin(q) * 2, '#fff6dc', 5, 1.2); if (i >= 0) { env.sound.gold(); env.word(i, '+' + WORTH); env.voice(i, 'wee'); mood.set(i, 'cheer', 1.4, 'happy'); } else lie = [x, z, 0]; } else if (k === 'flat') { env.sound.splat(); env.voice(i, 'aah'); if (i === env.mine) navigator.vibrate?.(30); }
      else if (k === 'catch') { env.sound.pop(i); env.puff(x, 2.8, z, '#fff6dc', 5); env.word(i, '+1'); } else if (k === 'gold') { env.sound.gold(); env.puff(x, 2.8, z, '#ffd45e', 16); env.word(i, '+5'); env.voice(i, 'wee'); } else if (k === 'splat') { env.sound.splat(); env.puff(x, 0.2, z, '#fff6dc', 5); }
    },
  };
}
