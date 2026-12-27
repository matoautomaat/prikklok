// HOT LANTERN: how it looks. The lantern hangs over a head, its fuse gets shorter, it swells and ticks faster; boom, and somebody stands there with a black face.
import { BIG } from './rules/fizz.js';
import { left } from './rules/kit.js';
export const packs = ['party_fizz'], tune = 'fizz', demo = 5; const END = [0, 0.54, 0.65, 0.76, 0.87], SIDE = [0, 0.09, 0.1, 0, -0.09];
export function create(St, env) {
  St.put('pt_court', [[0, 0, 0]], { lo: env.low }); const lamp = St.crowd('pt_fizz', 1), fuse = [1, 2, 3, 4].map(n => St.crowd('pt_fuse_' + n, 1)), soot = St.crowd('pt_soot', 5, true), mark = env.THREE, zone = new mark.Mesh(new mark.RingGeometry(1.0, 1.35, 30).rotateX(-Math.PI / 2), new mark.MeshBasicMaterial({ color: '#ff4a22', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, fog: false })); zone.renderOrder = 4; St.root.add(zone);
  let x = 0, y = 9, z = 0, last = 99, smoke = 0; const black = [0, 0, 0, 0];
  return {
    box: { x: 7, back: -6, front: 6.6, high: 3.4 }, tilt: 0.82, above: 3.3,
    draw(s, t, dt, act) {
      lamp.clear(); for (const f of fuse) f.clear(); soot.clear(); const on = s.w >= 0, a = on ? act[s.w] : null, k = 1 - Math.exp(-dt * 16), u = on ? Math.max(0, (s.f - (t - Math.floor(t))) / s.l) : 1; zone.visible = on;
      if (on) { const X = a.x, Y = 1.62 * a.s + 0.72, Z = a.z; x += (X - x) * k; y += (Y - y) * k; z += (Z - z) * k; const hot = 1 - u, beat = Math.sin(t * (0.5 + hot * 1.6)) * (0.05 + hot * 0.14), size = (left(s) < BIG ? 1.95 : 1.35) + hot * 0.45 + beat, n = Math.max(1, Math.ceil(u * 4)); lamp.add(x, y, z, t * 0.05, size); fuse[n - 1].add(x, y, z, t * 0.05, size); zone.position.set(a.x, 0.07, a.z); zone.scale.setScalar(1 + beat); a.face = 'wow'; a.ring = true;
        if ((smoke -= dt) < 0) { smoke = 0.07; env.puff(x + SIDE[n] * size, y + END[n] * size, z, ['#ffd45e', '#ff7a2a', '#fff6dc'][Math.floor(t) % 3], 1, 0.6); } const tick = Math.ceil(s.f / (u < 0.35 ? 5 : u < 0.65 ? 10 : 16)); if (tick !== last) { last = tick; if (s.f > 0) env.sound.tone(900 + hot * 900, { len: 0.03, vol: 0.05, type: 'square' }); } } else { y = 9; }
      act.forEach((q, i) => { if (black[i] > 0) { black[i] -= dt; q.hit = 0; q.anim = black[i] > 0.9 ? 'sad' : null; q.face = 'dizzy'; const r = Math.min(1, black[i]) * 0.75; soot.add(q.x + Math.sin(t * 0.1) * 0.1, 1.62 * q.s + 0.1, q.z, t * 0.03, r * 0.8); soot.add(q.x, 0.3, q.z, 2, r); } else if (s.w < 0 && s.k && s.s !== i && s.q > 8) { q.anim = 'laugh'; q.face = 'happy'; } }); lamp.done(); for (const f of fuse) f.done(); soot.done();
    },
    on(k, i, X, Z) { if (k === 'yours') { env.sound.count(1); env.voice(i, 'oh'); } else if (k === 'pass') { env.sound.pop(2); env.puff(X, 2.6, Z, '#ffd45e', 8); env.voice(i, 'oh'); if (i === env.mine) navigator.vibrate?.(15); } else if (k === 'boom' || k === 'bang') { env.sound.boom(); env.shake(); if (k === 'bang') { env.kick(1.5); env.sound.boom(); for (let q = 0; q < 8; q++) env.puff(X + Math.cos(q * 0.8) * 1.6, 1.2, Z + Math.sin(q * 0.8) * 1.6, '#ff7a2a', 6, 1.3); } black[i] = 1.7; for (const c of ['#3a3340', '#ff7a2a', '#ffd45e']) env.puff(X, 2.4, Z, c, 14, 1.5); env.word(i, k === 'bang' ? '♥ −2' : '♥ −1'); setTimeout(() => { for (let j = 0; j < env.seats.length; j++) if (j !== i) setTimeout(() => env.voice(j, 'ha'), j * 90); }, 350); } },
    stop() { zone.geometry.dispose(); zone.material.dispose(); },
  };
}
