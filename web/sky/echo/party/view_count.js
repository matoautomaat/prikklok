// HOW MANY?: how it looks.
import { numbers, moods } from './bits.js';
import { where, SHOW } from './rules/count.js';
export const packs = ['party_count'], tune = 'count', demo = 1;
const KIND = ['chicken', 'cat', 'panda'];
export function create(St, env) {
  St.put('pt_teahouse', [[0, 0, 0]], { lo: env.low }); const run = KIND.map((k, i) => ['a', 'b'].map(b => St.crowd(`pt_${k}_${b}`, i ? 13 : 20, true, { cast: !env.low }))), sign = numbers(St, 5), mood = moods(); let told = 0, twice = 1, foot = 0; const peck = [0, 0, 0, 0];
  return {
    box: { get x() { return innerWidth < innerHeight ? 4.95 : 6.3; }, back: -1.6, front: 2.3, high: 4.0 }, tilt: 0.3, tall: 0.34, // on a phone held upright the two houses stay outside the picture, and it is not seen from above
    above: 2.75,
    draw(s, t, dt, act) {
      twice = s.k > 1 ? 2 : 1; const u = t - s.w; for (const k of run) for (const m of k) m.clear();
      for (const q of s.d) { const [x, v, look] = where(q, t); if (v <= 0 || v >= 1) continue; const b = Math.floor(t / 4 + q[1]) % 2; run[q[0]][b].add(x, Math.abs(Math.sin(t * 0.4 + q[1])) * 0.12, 0.15 + q[3], look > 0 ? 0 : Math.PI, q[4]); if (q[4] === 3) { const st = Math.floor((t * 0.4 + q[1]) / Math.PI); if (st !== foot) { foot = st; env.sound.boom(); env.kick(0.55); env.puff(x, 0.1, 0.5, '#fff0d0', 6, 0.8); } } }
      let n = 0; if (s.f) { n = Math.min(s.c, Math.max(0, Math.floor(u / 6))); const gap = Math.min(1.25, 9.4 / s.c); for (let k = 0; k < n; k++) { const e = Math.min(1, (u - 6 - k * 6) / 5), end = Math.max(0, 1 - Math.max(0, u - SHOW + 10) / 8); run[0][Math.floor(t / 6 + k) % 2].add((k - (s.c - 1) / 2) * gap, 0.33 + Math.sin(e * Math.PI) * 0.7, 1.95, -Math.PI / 2, 1.05 * end * Math.min(1, 0.4 + e)); } if (n > told && s.t > 9) env.sound.pop(n); }
      told = n; const all = s.f && n >= s.c; act.forEach((a, i) => { a.s = 1.3; a.yaw = 0; a.ring = true; const down = s.p[i].h / 26; a.hit = 0; if (down > 0) { a.pitch = -1.25 * Math.sin(Math.min(1, (1 - down) * 3) * Math.PI / 2) * Math.min(1, down * 3); a.face = 'dizzy'; a.y = 0.1; } else if (s.p[i].c > 0) a.y = Math.sin(s.p[i].c / 6 * Math.PI) * 0.22; const e = Math.abs(s.m[i] - s.c); if (s.f && all && e > 1) { peck[i] = Math.min(1, peck[i] + dt * 6); run[0][Math.floor(t / 5) % 2].add(a.x, 1.62 * a.s + (1 - peck[i]) * 3 + Math.abs(Math.sin(t * 0.5)) * 0.08, a.z, Math.sin(t * 0.15) * 0.8 - 1.5, 0.8); a.face = 'dizzy'; } else peck[i] = 0; sign.say(i, s.f && u > 4 ? String(s.m[i]) : i === env.mine && s.m[i] ? String(s.m[i]) : '', a.x, a.y + 2.62 + peck[i] * 0.95, a.z, s.f ? 1.25 : 0.95, all ? (e ? e < 2 ? '#ffe48a' : '#ff9a86' : '#8dff8a') : '#fff'); }); sign.say(4, s.f && n ? String(n) : '', 0, all ? 2.0 + Math.sin(Math.min(1, (u - s.c * 6 - 6) / 8) * Math.PI) * 0.3 : 1.9, 2.2, all ? 1.9 : 1.4, '#ffd23a'); mood.draw(act, dt); for (const k of run) for (const m of k) m.done();
    },
    on(k, i) {
      const S = env.sound; if (k === 'over') { env.voice(i, 'aah'); S.bonk(); env.puff(env.act[i].x, 1.2, 0, '#ffe08a', 9); env.wobble(i, -0.9); if (i === env.mine) { env.kick(0.9); navigator.vibrate?.(25); } } else if (k === 'one') { env.wobble(i, -0.4); if (i === env.mine) S.tone(620, { to: 940, len: 0.08, vol: 0.18, type: 'sine' }); } else if (k === 'line') { S.count(1); } else if (k === 'right') { env.word(i, '+' + 3 * twice); if (i === env.mine) S.gold(); env.voice(i, 'wee'); env.puff(env.act[i].x, 2.6, -0.6, '#ffd45e', 22); if (i === env.mine) env.kick(0.6); mood.set(i, 'cheer', 1.5, 'happy'); } else if (k === 'near') { env.word(i, '+' + twice); mood.set(i, 'laugh', 1.3); } else if (k === 'wrong') { mood.set(i, 'sad', 1.4, 'sad'); if (i === env.mine) S.boing(); }
    },
    stop() { sign.stop(); },
  };
}
