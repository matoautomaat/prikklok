// GOLDEN TOFU: how it looks. Your own wok is the big one in front, the others cook on the small ones behind.
import { THREE } from '../games/stage.js';
import { turned, place, hoops, moods, numbers } from './bits.js';
import { left } from './rules/kit.js';
import { GOLD, BURNT, FLY, REST, HOT } from './rules/wok.js';
export const packs = ['party_wok'], tune = 'wok', demo = 5;
const SMALL = [[-1.75, -0.1, -1.25], [1.75, -0.1, -1.25], [0, -0.1, -1.75]], H = Math.PI / 2, LIE = [[Math.PI, 0], [0, 0], [0, H], [0, -H], [H, 0], [-H, 0]], ROLL = [, [0, -1], [0, 1], [1, 0], [-1, 0]]; // how a side is laid on the cube; round which side it rolls
export function create(St, env) {
  St.put('pt_kitchen', [[0, 0, 0]], { lo: env.low }); const wok = turned(St, 'pt_wok', 4, env.low), cube = turned(St, 'pt_tofu', 4 + 24, false), side = [0, 1, 2].map(k => turned(St, 'pt_side_' + k, 24 + 72)), sign = numbers(St, 1), hoop = hoops(St, 4, 0.9, 1.02), mood = moods(), smoke = [0, 0, 0, 0], jump = [0, 0, 0, 0]; let now = false, flare = 0;
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), C = new THREE.Matrix4(), D = new THREE.Matrix4(), spot = [], cook = [];
  { let k = 0; for (let i = 0; i < 4; i++) if (i === env.mine) { spot[i] = [0, 0, 0, 1]; cook[i] = [1.72, -1.0, 0.05, 1.12, -0.5]; } else { const [x, y, z] = SMALL[k++]; spot[i] = [x, y, z, 0.55]; cook[i] = [x + (x ? Math.sign(x) * 0.12 : 0.62), -0.98, z - (x ? 0.62 : 0.25), 1.08, 0]; } }
  const near = i => { const [x, y, z, k] = spot[i]; return [x, y + 0.25 * k, z]; };
  return {
    box: { x: 2.5, back: -2.1, front: 1.0, high: 1.35 }, tilt: 0.66, above: 1.75,
    draw(s, t, dt, act) {
      for (const m of [wok, cube, ...side]) m.clear(); now = left(s) < HOT; if (now && !s.over && (flare -= dt) < 0) { flare = 0.09; const j = Math.floor(Math.random() * 4), [fx, fy, fz, fk] = spot[j], r = Math.random() * 6.28; env.puff(fx + Math.cos(r) * 0.8 * fk, fy - 0.05, fz + Math.sin(r) * 0.8 * fk, Math.random() < 0.5 ? '#ff7a2a' : '#ffc23a', 2, 0.45); }
      act.forEach((a, i) => {
        const [x, y, z, k] = spot[i], q = s.q[i], w = s.a[i], tx = a.x, tz = a.z, fire = Math.sin(t * 0.9 + i) * 0.006 * Math.min(1, q[0] / GOLD); place(A, x + tx * 0.13 * k, y, z + tz * 0.10 * k, tz * 0.16, 0, -tx * 0.16, k); wok.add(A); hoop.at(i, x, y - 0.02, z, k * 0.86);
        // the cube, in the measure of its pan
        const S = 1.3, u = w[0] ? Math.min(1, Math.max(0, (t - w[1]) / FLY)) : 1, up = w[0] ? Math.sin(u * Math.PI) * 0.62 : 0; let px = 0, py = -0.285 + 0.225 * S + up + fire, pz = 0, spin = 0, size = S; const [cx, cy, cz, cs] = cook[i];
        if (w[4]) { const v = Math.min(1, (t - w[4]) / REST), d = 1 - v; if (v < 0.75) { const e = v / 0.75; px = (cx - x) / k * e; pz = (cz - z) / k * e; py += (cy + 1.25 * cs - y) / k * e + Math.sin(e * Math.PI) * 0.8; spin = e * 7; size = S * (1 - e * 0.55); } else { py += d * 5; size = S; } }
        B.multiplyMatrices(A, place(C, px, py, pz, spin, -0.42, spin * 0.6, size)); if (u < 1) { const r = ROLL[w[0]]; B.multiply(place(C, 0, 0, 0, -r[0] * (1 - u) * H, 0, -r[1] * (1 - u) * H)); } cube.add(B);
        const fresh = w[4] && (t - w[4]) / REST >= 0.75; for (let j = 0; j < 6; j++) { const v = fresh ? 0 : q[j]; D.multiplyMatrices(B, place(C, 0, 0, 0, LIE[j][0], 0, LIE[j][1])); side[v >= BURNT ? 2 : v >= GOLD ? 1 : 0].add(D); }
        if (!w[0] && !w[4] && q[0] > GOLD + 22 && (smoke[i] -= dt) < 0) { const [a1, b1, c1] = near(i), bad = q[0] >= BURNT; smoke[i] = bad ? 0.12 : 0.3; env.puff(a1, b1, c1, bad ? '#3a3034' : '#cfc6c0', 2, 0.35); }
        // what you served stands on your head: a tower that sways
        jump[i] = Math.max(0, jump[i] - dt); const hop = Math.sin(jump[i] / 0.45 * Math.PI) * 0.35, done = Math.min(6, w[5] - (w[4] && (t - w[4]) / REST < 0.75 ? 1 : 0)), sway = Math.sin(t * 0.16 + i) * 0.05; for (let j = 0; j < done; j++) { place(D, cx + sway * j * j * 0.28, cy + hop + cs * 1.66 + 0.1 + j * 0.235, cz, 0, j * 0.5 + i, -sway * j * 0.6, 0.5); cube.add(D); for (const L of [1, 4, 5, 2, 3].slice(0, 3)) side[1].add(place(C, 0, 0, 0, LIE[L][0], 0, LIE[L][1]).premultiply(D)); }
        if (jump[i] > 0) { a.face = 'wow'; a.roll = Math.sin(jump[i] * 30) * 0.12; }
        Object.assign(a, { x: cx, y: cy + hop, z: cz, s: cs, yaw: cook[i][4], ring: false, vx: 0, vz: 0 });
      });
      sign.say(0, now ? '×2' : '', -0.95, 0.5, -1.9, 0.55 + Math.sin(t * 0.3) * 0.05, '#ffd23a'); mood.draw(act, dt); for (const m of [wok, cube, ...side]) m.done();
    },
    on(k, i) {
      if (k === 'fire') { S_(env); return; } const [x, y, z] = near(i), me = i === env.mine, S = env.sound; if (k === 'toss') { if (me) S.whoosh(); } else if (k === 'sizz') { S.hiss({ f: 5200, to: 2600, q: 0.7, len: 0.35, vol: me ? 0.12 : 0.03 }); if (me) env.puff(x, y, z, '#fff6dc', 3, 0.4); }
      else if (k === 'side') { if (me) S.pop(i + 2); env.puff(x, y + 0.1, z, '#ffc94e', me ? 7 : 3, 0.5); env.word(i, now ? '+2' : '+1'); } else if (k === 'burn') { if (me) S.tone(300, { to: 120, len: 0.3, vol: 0.2, type: 'sawtooth' }); env.puff(x, y + 0.1, z, '#2c2428', 6, 0.5); env.word(i, '-1'); mood.set(i, 'sad', 0.9, 'sad'); }
      else if (k === 'best') { S.gold(); env.voice(i, 'wee'); env.puff(x, y + 0.4, z, '#ffd45e', 18); env.word(i, now ? '+10' : '+5'); mood.set(i, 'cheer', 1.3, 'happy'); env.kick(me ? 0.9 : 0.35); } else if (k === 'dish') { S.pop(4); env.word(i, '+'); mood.set(i, 'laugh', 1); }
      else if (k === 'oil') { env.puff(x, y, z, '#ffb43c', 9, 0.7); if (me) { S.hiss({ f: 3000, to: 900, len: 0.3, vol: 0.25 }); env.shake(); } jump[i] = 0.45; env.voice(i, 'oh'); env.wobble(i, -0.8); }
    },
    stop() { hoop.stop(); sign.stop(); },
  };
}
const S_ = env => { env.sound.hiss({ f: 400, to: 2400, len: 0.8, vol: 0.35 }); env.sound.tone(180, { to: 520, len: 0.6, vol: 0.16, type: 'sawtooth' }); env.kick(0.9); env.act.forEach((a, i) => env.voice(i, 'oh')); };
