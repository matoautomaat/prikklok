// DUCK!: how it looks. The mine runs by, the carts stand still in the picture; whoever is late hears a bell.
import { moods, numbers } from './bits.js';
import { far, what, wild, time, FAR } from './rules/duck.js';
export const packs = ['party_duck'], tune = 'duck', demo = 6;
const CX = -1.6;
export function create(St, env) {
  St.put('pt_mine', [[0, 0, 0]], { lo: env.low }); const rock = St.crowd('pt_rock', 5, env.low), ties = St.crowd('pt_ties', 30, true), beam = St.crowd('pt_beam', 4, env.low), line = St.crowd('pt_line', 3, true), coin = St.crowd('pt_goldcoin', 16, false), cart = [0, 1, 2, 3].map(i => St.crowd('pt_cart_' + i, 1, env.low)), mood = moods(), sign = numbers(St, 1), low = [0, 0, 0, 0], bang = [0, 0, 0, 0], got = []; let run = 0, was = -1, hot = 0;
  return {
    box: { get x() { return innerWidth < innerHeight ? 3.75 : 6.2; }, back: -4.0, front: 3.6, high: 3.0 }, tilt: 0.52, tall: 0.72, above: 1.85,
    pick: (x, y, s) => time(s), // a tap says when it was
    draw(s, t, dt, act) {
      const now = wild(s); if (t < was - 30) run = 0; was = t; hot += ((now ? 1 : 0) - hot) * (1 - Math.exp(-dt * 3)); run += dt * (5.2 + hot * 2.8); for (const m of [rock, ties, beam, line, coin, ...cart]) m.clear();
      for (let k = 0; k < 5; k++) rock.add(-15.5 + k * 7 - run % 7, 0, 0); for (let k = 0; k < 28; k++) ties.add(-12 + k - run % 1, 0, 0);
      for (const o of s.o) { const d = far(o, t), x = CX + d + 0.25; if (x > 13 || x < -9) continue; if (o[0]) { line.add(x, 0, 0); act.forEach((a, i) => { if (what(o, i) !== 2) coin.add(x, 2.05 + Math.sin(t * 0.12 + i) * 0.04, a.z, Math.sin(t * 0.1 + i) * 0.5, 1.15); }); } else { const wait = o[3] && Math.abs(d - 2.5) < 0.01; beam.add(x + (wait ? Math.sin(t * 1.4) * 0.06 : 0), wait ? Math.abs(Math.sin(t * 0.35)) * 0.08 : 0, 0); } }
      act.forEach((a, i) => {
        const q = s.p[i], on = q.d > 0; low[i] += ((on ? 1 : 0) - low[i]) * (1 - Math.exp(-dt * 26)); bang[i] = Math.max(0, bang[i] - dt); const jolt = Math.abs(Math.sin(run * 1.7 + i * 1.3)) * 0.05 * (1 + hot); cart[i].add(a.x, jolt, a.z, 0, 1, 0, bang[i] ? Math.sin(t) * 0.04 : 0);
        a.s = 1.22; a.ring = false; a.vx = a.vz = 0; a.y = 0.34 + jolt - low[i] * 0.98; a.pitch = low[i] * 0.18; if (on) a.face = 'squeeze'; if (q.h > 0) { const v = q.h / 22; a.pitch = -0.75 * v; a.roll = Math.sin(t * 0.9) * 0.28 * v; a.face = 'dizzy'; a.anim = 'sad'; a.y -= 0.1; } a.hit = 0;
        if (now && !on && !q.h && Math.floor(t / 20 + i) % 3 === 0) a.anim = 'cheer';
      });
      for (let j = got.length - 1; j >= 0; j--) { const f = got[j]; if ((f.t += dt) > 0.5) { got.splice(j, 1); continue; } const a = act[f.i]; coin.add(a.x + 0.3, 2.1 + f.t * 3.2, a.z, f.t * 18, 1.15 * (1 - f.t)); }
      sign.say(0, now ? '×2' : '', 3.2, 1.55, -4.1, 1.4 + Math.sin(t * 0.3) * 0.15, '#ffd23a'); mood.draw(act, dt); for (const m of [rock, ties, beam, line, coin, ...cart]) m.done();
    },
    on(k, i, x, z) {
      const S = env.sound, me = i === env.mine; if (k === 'down') { if (me) S.whoosh(); env.wobble(i, -0.5); } else if (k === 'coin') { got.push({ i, t: 0 }); env.word(i, '●'); if (me) S.pop(4); }
      else if (k === 'one' || k === 'two' || k === 'three') { const n = ['one', 'two', 'three'].indexOf(k) + 1; env.word(i, '+' + n * (hot > 0.5 ? 2 : 1)); if (me) (n > 2 ? S.gold : S.pop)(n); if (n > 2) { env.voice(i, 'wee'); env.puff(x, 2.3, z, '#ffd45e', 12); mood.set(i, 'cheer', 0.7, 'happy'); } else if (n > 1) mood.set(i, null, 0.5, 'happy'); }
      else if (k === 'bong') { bang[i] = 0.5; S.tone(392, { to: 370, len: 1.1, vol: me ? 0.34 : 0.12 }); S.tone(988, { to: 940, len: 0.7, vol: me ? 0.14 : 0.04 }); S.bonk(); env.wobble(i, -1); env.puff(x + 0.3, 2.2, z, '#ffd45e', 14, 1.2); env.voice(i, 'aah'); if (me) env.kick(1); }
    },
    stop() { sign.stop(); },
  };
}
