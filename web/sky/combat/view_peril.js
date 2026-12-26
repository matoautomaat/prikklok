// What stays dangerous in a fight with a giant, as you see it: fire that goes on burning, charged floor, the ring of fire along the edge, the cloud that wanders,
// and the two kinds of great blow. The floor itself is drawn by view_ground.js and view_marks.js (exactly as large as it hurts); here is only what stands on it
// and what gathers before it. Everything goes into the one batch of ink: no object is made, no program compiled. The rules (rt_peril.js) are only read.
import { offGap } from './rt_space.js';
const { sin, cos, PI, min, max, floor, random } = Math, TAU = PI * 2;
const HOT = { fire: [0xff5a14, 0xffc24a, 0xfff3c4], lightning: [0x2f7dff, 0x8fdcff, 0xf2fbff] }, of = s => HOT[s.element] || HOT.fire;

export function createPerils(K) {
  const { ink, p, q, r, u, v, clamp, smooth } = K, flash = [];
  // One tongue of fire on the floor: a pointed leaf that sways and licks up. n: its own number.
  function tongue(x, y, z, high, wide, col, n, a) {
    const t = K.age * 5 + n * 2.4, h = high * (.62 + .38 * sin(t * 1.7 + n)), ax = K.view[0], lean = .22 * sin(t);
    p.set(x, y, z); q.copy(p).addScaledVector(ax, wide * .5); q.y += h * .34; r.copy(p).addScaledVector(ax, -wide * .5); r.y += h * .34; u.copy(p).addScaledVector(ax, lean * h); u.y += h;
    ink.quad(p, q, u, r, col[0], a * .75, 0); q.lerpVectors(p, q, .55); r.lerpVectors(p, r, .55); u.lerpVectors(p, u, .66); ink.quad(p, q, u, r, col[1], a, .1 * a);
  }
  const spark = (x, y, z, l, n, col, a) => { p.set(x, y, z); q.set(x + sin(n * 7.1 + floor(K.age * 9) * 2.3) * l, y + l * (.3 + .5 * ((n * .37) % 1)), z + cos(n * 5.3 + floor(K.age * 9) * 1.9) * l); ink.bolt(p, q, K.age + n, col[0], a, .35); };
  // The floor that burns or crackles. k: how much of it is there (it dies down in its last second)
  function lying(s) {
    const col = of(s), lit = s.started, k = lit ? min(1, (s.at + s.life - s.t) * 1.4) * min(1, (s.t - s.at) * 5 + .3) : 0; if (k <= 0) return;
    const y = K.ground(s.x, s.z, s.y) + .05, fire = s.element === 'fire';
    if (s.id === 'cloud') return cloud(s, col, 1);
    if (s.kind === 'ring') { // a wall of fire along the edge: only where the lens can see its inside, tall at the back
      const n = K.low ? 30 : 46, h = 1.5; for (let i = 0; i < n; i++) { const a = i * TAU / n, R = s.inner + .35 + (i % 3) * .5, x = s.x + sin(a) * R, z = s.z + cos(a) * R; p.set(x, y, z); if (p.distanceTo(K.eye) < 3.4) continue; tongue(x, K.ground(x, z, s.y), z, h * (1 + .35 * sin(i * 2.7)), 1.5, col, i, .85 * k); } return;
    }
    if (s.kind === 'lane') { const n = max(4, min(K.low ? 9 : 15, floor(s.range * 1.1))); for (let i = 0; i < n; i++) { const l = (i + .5) / n * s.range, w = s.width * .3 * sin(i * 2.3), x = s.x + sin(s.yaw) * l + cos(s.yaw) * w, z = s.z + cos(s.yaw) * l - sin(s.yaw) * w; fire ? tongue(x, y, z, 1, .85, col, i, .85 * k) : spark(x, y, z, .9, i, col, .8 * k); } return; }
    const n = K.low ? 5 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, R = s.range * .82 * Math.sqrt((i + .5) / n), x = s.x + sin(a) * R, z = s.z + cos(a) * R; fire ? tongue(x, y, z, .95, .8, col, i, .85 * k) : spark(x, y, z, .95, i, col, .85 * k); }
  }
  // A small black storm above its own round of floor.
  function cloud(s, col, k) {
    const y = K.ground(s.x, s.z, s.y), n = K.low ? 6 : 9, ready = s.started ? 1 : s.t / s.at; for (let i = 0; i < n; i++) { const a = i * 2.4 + K.age * .8, R = s.range * .62 * ((i * .37) % 1); p.set(s.x + sin(a) * R, y + 4.3 + .3 * sin(i * 3 + K.age * 2), s.z + cos(a) * R); K.orb(p, 1 + .35 * (i % 3), i % 3 ? 0x232a44 : 0x46537f, .62 * k * ready, 0, 9); }
    if (!s.started) return; for (let i = 0; i < (K.low ? 2 : 3); i++) { const b = floor(K.age * 7 + i * .33) * 2.4 + i, R = s.range * .8 * ((b * .41) % 1); p.set(s.x + sin(b) * R * .4, y + 4, s.z + cos(b) * R * .4); q.set(s.x + sin(b) * R, y + .1, s.z + cos(b) * R); ink.bolt(p, q, K.age + i, col[0], .95 * k, .8); }
    K.orb(p.set(s.x, y + 4, s.z), 1.1, col[1], .3 * k * (sin(K.age * 23) > .4 ? 1 : .35));
  }
  // It gathers itself: light runs in from everywhere, and what stays free is left out by the floor.
  function gather(e, c, B) {
    const z = clamp(c.t / c.duration), col = of(c), n = K.low ? 12 : 22; if (!B?.body) return; K.bone(v, B, 'chest', 0, .02, 1); const X = v.x, Y = v.y, Z = v.z, k = smooth(z * 1.6);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + K.age * .7, l = 1 - (K.age * (.7 + z) + i * .618) % 1, R = 1 + 9 * l; p.set(X + sin(a) * R, Y + (1.6 * ((i * .37) % 1) - 1.4) * 2 * l, Z + cos(a) * R); q.set(X + sin(a + .09) * (R - 1.1), Y + (1.6 * ((i * .37) % 1) - 1.4) * 2 * (l - .1), Z + cos(a + .09) * (R - 1.1)); ink.stroke(p, q, .16 * k, i % 3 ? col[0] : col[2], .85 * k * min(1, (1 - l) * 4), .2); }
    p.set(X, Y, Z); const beat = 1 + .1 * sin(K.age * (9 + 14 * z)); K.orb(p, (.6 + 2.2 * z) * beat, col[0], .5 * k, 0, 12); K.orb(p, (.3 + 1.1 * z) * beat, col[2], .8 * k, .1, 12);
    ink.loop(q.set(e.x, K.ground(e.x, e.z, e.y), e.z), .14, 2.5 + 12 * (1 - (K.age * .9) % 1), .3, col[1], .5 * k * ((K.age * .9) % 1));
  }
  // The arms of the star: a line of light along each side of what is dangerous, and lightning over its floor.
  function star(e, s) {
    const g = s.gap, col = of(s), step = TAU / g.n, half = (step - g.angle) / 2, y = K.ground(e.x, e.z, e.y) + .35, far = 15; for (let i = 0; i < g.n; i++) { const mid = g.yaw + step * (i + .5);
      for (const w of [-half * .82, 0, half * .82]) { if (K.low && !w) continue; p.set(e.x + sin(mid + w) * 1.6, y, e.z + cos(mid + w) * 1.6); q.set(e.x + sin(mid + w) * far, y, e.z + cos(mid + w) * far); ink.bolt(p, q, K.age + i + w, col[0], .9, w ? .9 : 1.6); if (w) ink.stroke(p, q, .16, col[2], .55, .5); } }
  }
  // The great burst: a wall of it runs outwards over everything that was not free.
  function burst(o, dt) {
    o.t += dt; const s = o.s, f = o.t / o.life, a = 1 - f, R = 2 + 20 * (1 - (1 - f) * (1 - f)), col = of(s), n = K.low ? 26 : 44, y = K.ground(s.x, s.z, s.y);
    for (let i = 0; i < n; i++) { const b = i * TAU / n; if (s.gap && Math.abs(offGap(s.gap, b)) <= s.gap.angle / 2) continue; for (const d of K.low ? [0] : [0, 3]) { const l = R - d; if (l < 1.5) continue; const x = s.x + sin(b) * l, z = s.z + cos(b) * l; p.set(x, y, z); if (p.distanceTo(K.eye) < 3) continue; tongue(x, y, z, (3.4 - d * .5) * a + .3, 2.6, col, i, a); } }
  }
  return {
    frame(F, dt, beast) {
      for (const s of F.warnings) if (s.lies) { if (s.id === 'cloud' && !s.started) cloud(s, of(s), 1); else lying(s); }
      for (const e of F.enemies) { const c = e.cue; if (!(e.hp > 0) || !c || c.move !== 'burst' && c.move !== 'star') continue; if (c.t < c.duration) gather(e, c, beast(e)); else if (c.move === 'star') star(e, c.marks[0]); }
      for (let i = flash.length - 1; i >= 0; i--) { burst(flash[i], dt); if (flash[i].t >= flash[i].life) flash.splice(i, 1); }
    },
    cue(ev, B) { // the sound and the weight of it
      const s = ev.shape;
      if (ev.type === 'warn' && (s?.move === 'burst' || s?.move === 'star')) { K.sound.play('roar', .9, 0, .9); K.sound.play('charge', .8, .4); }
      if (ev.type === 'impact' && s?.move === 'burst') { flash.push({ s: { ...s }, t: 0, life: .75 }); K.quake(1); K.sound.play('land', 1); K.sound.play('thunder', .9, 0, .8); }
      if (ev.type === 'impact' && s?.move === 'star') { K.quake(.6); K.sound.play('thunder', .9); }
      if (ev.type === 'lies' && s) K.sound.play(s.element === 'fire' ? 'crackle' : 'charge', .4);
      if (ev.type === 'act' && ev.arena) { K.quake(.8); K.sound.play('thunder', .7, .5, .7); }
      void B; void random;
    },
    clear() { flash.length = 0; },
  };
}
