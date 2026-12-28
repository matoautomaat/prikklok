// LAST SEAT: how it looks. The snail train rolls in, the lamps run round over its doors, the shutters fly up; who is left waves goodbye in its smoke.
import { moods } from './bits.js';
import { DOORS, EDGE, COME, GO, TRAINS, doorX } from './rules/train.js';
export const packs = ['party_train'], tune = 'train', demo = 1;
const ease = v => 1 - (1 - v) ** 3;
export function create(St, env) {
  St.put('pt_station', [[0, 0, 0]], { lo: env.low }); const train = St.crowd('pt_train', 1, env.low), door = St.crowd('pt_door', DOORS, true), lamp = ['no', 'go', 'gold'].map(k => St.crowd('pt_dlamp_' + k, DOORS)), mood = moods(), up = Array(DOORS).fill(0), wind = [0, 0, 0, 0]; let blow = 0, light = -1, smoke = 0;
  return {
    box: { get x() { return innerWidth < innerHeight ? 5.7 : 6.6; }, back: -4.4, front: 3.5, high: 3.1 }, tilt: 0.66, tall: 0.86, above: 1.85,
    draw(s, t, dt, act) {
      for (const m of [train, door, ...lamp]) m.clear(); const u = t - s.w; let x = 0, fast = false; if (s.f === 0 && s.e) { fast = true; x = -34 + Math.max(0, u - 30) * 1.45; } else if (s.f === 0) x = -26 * (1 - ease(Math.min(1, u / (COME - 16)))); else if (s.f === 2) x = 30 * Math.max(0, (u - 7) / (GO - 7)) ** 2; if (fast) blow = Math.abs(x) < 9 ? 1 : 0; else blow *= Math.exp(-dt * 5);
      const jog = s.f === 1 ? 0 : Math.abs(Math.sin(t * 0.8)) * 0.05; if (x > -28 && x < 29) { train.add(x, jog, 0); const one = s.k === TRAINS - 1, run = s.f === 0 && !fast && u > 14 ? Math.floor(u / Math.max(2, 6 - u / 14)) % DOORS : -1; if (run !== light) { light = run; if (run >= 0 && s.t > 3) env.sound.tone(700 + run * 90, { len: 0.04, vol: 0.06, type: 'square' }); }
        for (let k = 0; k < DOORS; k++) { const open = s.f === 1 && s.g[k] > 0, X = doorX(k) + x; up[k] += ((open || s.f === 2 && s.g[k] > 1 ? 1 : 0) - up[k]) * (1 - Math.exp(-dt * (open ? 24 : 10))); const v = Math.max(0.06, 1 - up[k]); door.add(X, -0.38 + 2.65 * (1 - v) + jog, -3.06, 0, [1, v, 1]); lamp[s.f === 1 && s.g[k] === 1 || run === k ? (one ? 2 : 1) : 0].add(X, 2.92 + jog, -2.72, 0, s.f === 1 && s.g[k] === 1 ? 1.35 + Math.sin(t * 0.5) * 0.18 : run === k ? 1.2 : 0.85); }
        if ((smoke -= dt) < 0 && !env.calm) { smoke = s.f === 1 ? 0.3 : 0.09; env.puff(x + 8.35, 3.2, -4.2, '#ffffff', 2, 0.5); } }
      act.forEach((a, i) => { a.s = 1.5; if (s.i[i] >= 0) { a.x += x; a.z = -4.0; a.y = 0.02 + jog; a.s = 1.32; a.ring = false; a.on = x < 14; a.anim = s.f === 2 || s.t % 40 > 14 ? 'wave' : 'cheer'; a.face = 'happy'; a.yaw = 0; } else { if (blow) { wind[i] = 0.35; } if ((wind[i] -= dt) > 0 && s.f === 0) { a.pitch = 0.32; a.roll = Math.sin(t * 1.1 + i) * 0.1; a.face = 'squeeze'; } if (s.f === 2 && u > 6) { a.anim = u < 22 ? 'sad' : 'wave'; a.face = 'sad'; a.yaw = Math.PI * 0.85; } } });
      mood.draw(act, dt); for (const m of [train, door, ...lamp]) m.done();
    },
    on(k, i, x, z) {
      const S = env.sound, me = i === env.mine; if (k === 'come') { S.tone(660, { len: 0.18, vol: 0.12 }); S.tone(880, { t: 0.16, len: 0.3, vol: 0.12 }); } else if (k === 'honk') { S.tone(440, { len: 0.5, vol: 0.2, type: 'sawtooth' }); S.tone(554, { len: 0.5, vol: 0.14, type: 'sawtooth' }); S.hiss({ f: 300, to: 1500, len: 1.3, vol: 0.35 }); setTimeout(() => { env.kick(0.8); for (let j = 0; j < env.seats.length; j++) env.voice(j, 'oh'); for (let q = -5; q < 6; q += 2) env.puff(q, 0.3, -2, '#fff6dc', 5, 1.3); }, 700); }
      else if (k === 'open') { S.hiss({ f: 2600, to: 900, len: 0.25, vol: 0.25 }); S.tone(1040, { len: 0.35, vol: 0.2 }); S.tone(1310, { t: 0.09, len: 0.4, vol: 0.18 }); env.kick(0.35); }
      else if (k.startsWith('sit')) { const v = 'abcde'.indexOf(k[3]) + 1; env.word(i, '+' + v); env.wobble(i, -0.9); (me || v > 3 ? S.gold : S.pop)(i); env.voice(i, 'wee'); env.puff(x, 1.4, EDGE, '#ffd45e', 6 + v * 3); if (v > 3) env.kick(0.8); }
      else if (k === 'leave') { S.tone(392, { len: 0.35, vol: 0.2, type: 'sawtooth' }); for (let q = 0; q < 5; q++) S.hiss({ f: 900, to: 400, t: 0.25 + q * 0.2, len: 0.12, vol: 0.16 }); env.act.forEach((a, j) => { if (a.ring) setTimeout(() => env.voice(j, 'aah'), 250 + j * 60); }); } else if (k === 'back') { S.pop(i); env.wobble(i, -0.6); env.puff(x, 0.2, z, '#fff6dc', 5, 0.6); }
    },
    stop() {},
  };
}
