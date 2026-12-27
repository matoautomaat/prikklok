// TILE STEP: how it looks.
import { createHeaven, without } from './heaven.js';
import { THREE } from '../games/stage.js';
import { turned, place, moods, numbers } from './bits.js';
import { centre, LOOK, RUN, GONE } from './rules/tiles.js';
export const packs = ['party_tiles'], tune = 'tiles', demo = 1;
export function create(St, env) {
  const heaven = createHeaven(St, false); without(St.put('pt_table', [[0, 0, 0]], { lo: env.low }), (x, y, z) => y < -4 && Math.hypot(x, z) > 8.4); /* its own clouds: heaven.js has softer ones */ const tile = turned(St, 'pt_tile', 17), suit = ['dragon', 'lotus', 'bamboo', 'moon'].map(k => turned(St, 'pt_suit_' + k, 17)), mood = moods(), clock = numbers(St, 1), M = new THREE.Matrix4(); let tick = 0; const fell = [0, 0, 0, 0];
  return {
    box: { x: 5.5, back: -5.6, front: 5.5, high: 5.1 }, tilt: 0.82, above: 1.85,
    draw(s, t, dt, act) {
      const u = t - s.w, all = [tile, ...suit]; for (const m of all) m.clear(); const T = s.f === 2 ? u : 0;
      for (let k = 0; k < 16; k++) { const [x, z] = centre(k), ok = s.g[k] === s.c; let rx = 0, y = -0.17, rz = 0, lift = 0, size = 1; if (s.f === 0) { const v = Math.min(1, Math.max(0, (u - 2 - (k % 4) * 2) / 9)); rx = s.k || u > 2 ? Math.PI * (1 - v) : Math.PI; lift = Math.sin(v * Math.PI); if (s.k && u < 10) { size = Math.min(1, 0.3 + u / 10); } } else if (s.f === 1) { const v = Math.min(1, Math.max(0, u / 9)); rx = Math.PI * v; lift = Math.sin(v * Math.PI); } else if (ok) { const v = Math.min(1, T / 9); rx = Math.PI * (1 - v); } else { rx = Math.PI + T * T * 0.0016 * (k % 2 ? 1 : -1); rz = T * T * 0.001; y -= T * T * 0.014; if (y < -14) continue; } place(M, x, y, z, rx, 0, rz, size * (1 - lift * 0.25)); tile.add(M); if (Math.cos(rx) > -0.2) suit[s.g[k]].add(M); }
      if (s.f) { const e = Math.min(1, u / 6), big = s.f === 2 ? Math.max(0, 1 - Math.max(0, u - 34) / 10) : 1; place(M, 0, 2.75 + Math.sin(t * 0.12) * 0.08, -5.1, Math.PI / 2 - 0.45, 0, Math.sin(t * 0.1) * 0.05, (1.05 + Math.sin(e * Math.PI) * 0.4) * Math.max(0.01, big)); tile.add(M); suit[s.c].add(M); }
      const n = s.f === 1 ? Math.ceil((RUN[s.k] - u) / 24) : 0; clock.say(0, n > 0 && n < 4 ? String(n) : '', 2.6, 2.6, -5, 1.5, n === 1 ? '#ff6a4a' : '#ffe48a'); if (n !== tick) { tick = n; if (n > 0 && n < 4) env.sound.tick(); }
      act.forEach((a, i) => { a.s = 1.45; const q = s.p[i]; if (q.d > 0) { const v = 1 - q.d / 8; a.y = Math.sin(v * Math.PI) * 1.1; a.lift = v < 0.5 ? 2 : -2; } if (s.o[i]) { a.y = -T * T * 0.014 + 0.2; a.lift = -4; a.ring = false; a.roll = T * 0.05; if (a.y < -14) a.on = false; } else if (s.f === 0 && fell[i] && u < 14) { a.y = 5 * (1 - u / 14) ** 2; a.lift = -2; } if (s.o[i]) fell[i] = 1; else if (s.f === 0 && u > 14) fell[i] = 0; });
      mood.draw(act, dt); for (const m of all) m.done();
    },
    on(k, i, x, z) {
      const S = env.sound; if (k === 'call') { S.tone(520, { len: 0.12, vol: 0.2 }); S.tone(780, { t: 0.1, len: 0.25, vol: 0.2 }); S.hiss({ f: 900, to: 2400, len: 0.2, vol: 0.12 }); } else if (k === 'leap') { S.boing(); env.puff(x, 0.2, z, '#fff6dc', 5, 0.7); } else if (k === 'first') { env.word(i, '+1'); if (i === env.mine) S.pop(3); }
      else if (k === 'drop') { S.boom(); env.shake(); } else if (k === 'stay') { env.word(i, '+2'); if (i === env.mine) S.gold(); mood.set(i, 'cheer', 1.1, 'happy'); } else if (k === 'fall') { env.voice(i, 'aah'); S.tone(700, { to: 120, len: 0.8, vol: 0.14 }); env.puff(x, 0.3, z, '#ffffff', 8); } else if (k === 'back') { S.pop(i); env.wobble(i, -0.7); }
    },
    stop() { heaven.stop(); clock.stop(); },
  };
}

