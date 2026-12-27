// CLOUD HOP: how it looks.
import { hoops, numbers, moods } from './bits.js';
import { HOP, PICK, AIR, SEE, seat } from './rules/cloud.js';
import { createHeaven, flock, puff, coins } from './heaven.js';
import { THREE } from '../games/stage.js';
export const packs = [], tune = 'cloud', demo = 2;
const V = new THREE.Vector3();
export function create(St, env) {
  const heaven = createHeaven(St); const white = flock(St, puff(St), 9), grey = flock(St, puff(St, true), 4), pile = [1, 2, 3, 4, 5].map(k => flock(St, coins(St, k), 9)), coin = flock(St, coins(St, 1), 24), pick = hoops(St, 4, 1.02, 1.3), clock = numbers(St, 1), mood = moods(), fly = []; let tick = 0;
  return {
    box: { x: 4.5, back: -4.6, front: 4.7, high: 3.3 }, tilt: 0.84, above: 1.8,
    pick(x, y, s, cam) { if (s.f) return null; let best = null, d = 0.42; for (let k = 0; k < 9; k++) { V.set(HOP[k][0], 0.3, HOP[k][1]).project(cam); const e = Math.hypot((V.x - x) * Math.min(1, cam.aspect), (V.y - y) * Math.min(1, 1 / cam.aspect)); if (e < d) { d = e; best = k; } } return best; },
    draw(s, t, dt, act) {
      const u = t - s.w, bob = k => Math.sin(t * 0.045 + k * 1.9) * 0.07; for (const m of [white, grey, coin, ...pile]) m.clear(); const bad = new Set(); if (s.f === 2) s.to.forEach((k, i) => { if (s.no[i]) bad.add(k); });
      const down = k => (bad.has(k) ? -0.012 * Math.max(0, u - 9) ** 2 : 0), grow = k => (s.f === 0 ? Math.min(1, 0.4 + u / 14) : 1);
      for (let k = 0; k < 9; k++) { const [x, z] = HOP[k], late = s.f === 0 && u > PICK - 20 ? Math.sin(t * 2 + k) * 0.03 : 0, y = bob(k) + down(k); (bad.has(k) ? grey : white).add(x + late, y - 0.1, z, 0, bad.has(k) || s.k === 0 ? 1 : Math.max(0.9, grow(k))); if (s.g[k]) pile[s.g[k] - 1].add(x, y + 0.02, z, 0, 1.15 * grow(k)); }
      act.forEach((a, i) => {
        const k = s.f ? s.to[i] : s.at[i], base = s.f === 2 ? bob(k) + down(k) : 0; if (s.f === 1) { const v = Math.min(1, u / AIR); a.y = Math.sin(v * Math.PI) * 1.9; a.lift = v < 0.5 ? 3 : -3; } else a.y = s.f === 2 && s.no[i] ? base + Math.abs(Math.sin(Math.min(u, 9) / 9 * Math.PI)) * 0.4 : bob(k); if (s.f === 2 && s.no[i]) { a.s = 1.6 * Math.max(0.2, 1 - Math.max(0, u - 26) / 12); if (u > 9) { a.lift = -2; a.ring = false; } }
        if (s.f === 0 && u < 12 && s.k) { a.s = 1.6; }
      });
      const c = s.to[env.mine], show = s.f === 0 && c >= 0; for (let i = 0; i < 4; i++) { const k = s.to[i], on = i === env.mine ? show : s.f === 1; if (on && k >= 0) { const [x, z] = seat(s, i, k), [X, Z] = i === env.mine && !s.f ? HOP[k] : [x, z]; pick.at(i, X, 0.12 + bob(k), Z, s.f ? 0.6 : 1 + Math.sin(t * 0.25) * 0.05); } else pick.at(i, 0, -50, 0, 0); }
      const n = s.f === 0 ? Math.ceil((PICK - u) / 27) : 0; clock.say(0, n > 0 && n < 4 ? String(n) : '', 0, 0.6, -5.4, 1.6, n === 1 ? '#ff6a4a' : '#ffe48a'); if (n !== tick) { tick = n; if (n > 0 && n < 4 && s.t > 3) env.sound.tick(); }
      for (let j = fly.length - 1; j >= 0; j--) { const f = fly[j]; f.t += dt; if (f.t > 0.75) { fly.splice(j, 1); continue; } const a = act[f.i], v = Math.max(0, f.t - f.d) / 0.55, r = 0.7 * (1 - v); coin.add(a.x + Math.cos(f.a + v * 5) * r, 0.3 + v * 3, a.z + Math.sin(f.a + v * 5) * r, f.t * 12, 1.2); }
      mood.draw(act, dt); for (const m of [white, grey, coin, ...pile]) m.done();
    },
    on(k, i, x, z) {
      const S = env.sound; if (k === 'pick') { if (i === env.mine) { S.tone(700, { to: 1050, len: 0.09, vol: 0.16, type: 'sine' }); } env.wobble(i, -0.35); } else if (k === 'hop') { S.boing(); S.whoosh(); }
      else if (k.startsWith('coin')) { const v = 'abcde'.indexOf(k[4]) + 1; env.word(i, '+' + v); (v > 3 || i === env.mine ? S.gold : S.pop)(i); if (v > 3) env.voice(i, 'wee'); for (let j = 0; j < v; j++) fly.push({ i, t: 0, d: j * 0.05, a: j * 1.3 }); env.puff(x, 1.2, z, '#ffd45e', 6 + v * 2); mood.set(i, v > 2 ? 'cheer' : 'laugh', 1.1, 'happy'); }
      else if (k === 'sink') { S.bonk(); S.tone(520, { to: 130, t: 0.25, len: 0.7, vol: 0.16 }); env.puff(x, 1.4, z, '#ffffff', 8); env.voice(i, 'aah'); env.wobble(i, -0.9); mood.set(i, 'sad', 1.2, 'sad'); if (i === env.mine) env.shake(); }
    },
    stop() { heaven.stop(); for (const m of [white, grey, coin, ...pile]) m.stop(); pick.stop(); clock.stop(); },
  };
}
