// What stays dangerous in a fight with a giant, as you see it: fire that goes on burning, charged floor, the ring of fire along the edge, the cloud that wanders,
// and the two kinds of great blow. The floor itself is drawn by view_ground.js and view_marks.js (exactly as large as it hurts); here is only what stands on it
// and what gathers before it. Fire and light come from the kit of the fight (view_look.js), lightning from the ink: no object is made, no program compiled.
// The rules (rt_peril.js) are only read.
import { offGap } from './rt_space.js';
import { great, yardOf } from './rt_peril.js';
import { root, sound, swinging } from './view_autumn.js'; // AUTUMN
import { threads } from './view_giant_uninvited.js'; // THE UNINVITED
import { floors, ours } from './view_mountain.js'; // MOUNTAIN
const { sin, cos, PI, min, max, floor, sqrt, abs } = Math, TAU = PI * 2;
const HOT = { fire: [0xff5a14, 0xffc24a, 0xfff3c4], lightning: [0x2f7dff, 0x8fdcff, 0xf2fbff], water: [0x2f9fe0, 0x8fe0ff, 0xf0fcff], /* MOUNTAIN */ poison: [0x7cc832, 0xc9f25a, 0xfcffd2], physical: [0xb5622c, 0xf2a93b, 0xffe9b8] }, of = s => HOT[s.element] || HOT.fire, FREE = 0xb8ffd9;
const warm = c => c.element === 'physical' ? 'fire' : c.element; // AUTUMN: the light of leaves
const NEAR = 3.2; // nothing burns closer to the lens than this

export function createPerils(K, look, others = false) { // others: a friend's fight. The same dangers, with a thin edge on the floor in place of the full marks, and the world stays as it is
  const { ink, p, q, u, v, clamp, smooth } = K, waves = [];
  // One tongue of fire on the floor: high metres, n its own number.
  function tongue(x, y, z, high, wide, n, a, el = 'fire') {
    if (el === 'physical') return root(K, x, y, z, high * .8, n, a); // AUTUMN: wood in place of fire
    const h = high * (.72 + .28 * sin(K.age * 7 + n * 2.4)); p.set(x, y + h * .46, z); if (p.distanceTo(K.eye) < NEAR) return;
    look.put('flame', p, { el, w: wide * .5, h: h * .5, u: .12 + .22 * ((n * .37) % 1), a, seed: n * 3.1, turn: .16 * sin(K.age * 4 + n) });
  }
  const spark = (x, y, z, l, n, col, a) => { const k = floor(K.age * 9); p.set(x, y, z); q.set(x + sin(n * 7.1 + k * 2.3) * l, y + l * (.3 + .5 * ((n * .37) % 1)), z + cos(n * 5.3 + k * 1.9) * l); ink.bolt(p, q, K.age + n, col[0], a, .5); };
  // The floor that burns or crackles: it dies down in its last second
  function lying(s) {
    if (s.id === 'cloud') return cloud(s); if (s.id === 'swing') return swinging(K, s); // AUTUMN
    if (threads(K, s)) return; // THE UNINVITED: a wall of thread
    if (floors(K, s)) return; // MOUNTAIN
    if (!s.started) return;
    const col = of(s), k = min(1, (s.at + s.life - s.t) * 1.4) * min(1, (s.t - s.at) * 5 + .3), y = K.ground(s.x, s.z, s.y) + .04, fire = s.element !== 'lightning', el = s.element; if (k <= 0) return; // venom stands like small flames, in its own colour
    if (s.kind === 'ring') { // a wall of fire along the edge, two rows deep
      const n = K.low ? 34 : 56, up = smooth((s.t - s.at) * 1.5); for (let i = 0; i < n; i++) { const a = i * TAU / n + .3 * (i % 2), R = s.inner + .5 + (i % 2) * 1.5, x = s.x + sin(a) * R, z = s.z + cos(a) * R; tongue(x, K.ground(x, z, s.y), z, (1.9 + .7 * sin(i * 2.7) + (i % 2) * .5) * up, 1.7, i, .92 * k, el); } return;
    }
    if (s.kind === 'lane') { const n = max(4, min(K.low ? 10 : 16, floor(s.range * 1.2))); for (let i = 0; i < n; i++) { const l = (i + .5) / n * s.range, w = s.width * .3 * sin(i * 2.3), x = s.x + sin(s.yaw) * l + cos(s.yaw) * w, z = s.z + cos(s.yaw) * l - sin(s.yaw) * w; fire ? tongue(x, y, z, 1.15, .8, i, .9 * k, el) : spark(x, y, z, .9, i, col, .8 * k); } return; }
    if (s.kind === 'cone') { const n = K.low ? 12 : 20; for (let i = 0; i < n; i++) { const a = s.yaw + s.angle * .9 * (((i * .618) % 1) - .5), R = 2 + (s.range - 2.6) * sqrt((i + .5) / n), x = s.x + sin(a) * R, z = s.z + cos(a) * R; fire ? tongue(x, y, z, 1.3, .9, i, .9 * k, el) : spark(x, y, z, 1.1, i, col, .9 * k); } return; } // WARLORD ASHYOKE: a slab of his yard
    const n = K.low ? 5 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, R = s.range * .8 * sqrt((i + .5) / n), x = s.x + sin(a) * R, z = s.z + cos(a) * R; fire ? tongue(x, y, z, 1.1, .8, i, .9 * k, el) : spark(x, y, z, 1.1, i, col, .9 * k); }
  }
  // A small black storm above its own round of floor.
  function cloud(s) {
    const y = K.ground(s.x, s.z, s.y), n = K.low ? 7 : 11, ready = s.started ? 1 : .3 + .7 * s.t / s.at, col = of(s); for (let i = 0; i < n; i++) { const a = i * 2.4 + K.age * .8, R = s.range * .75 * ((i * .37) % 1); p.set(s.x + sin(a) * R, y + 4.4 + .35 * sin(i * 3 + K.age * 2), s.z + cos(a) * R); if (p.distanceTo(K.eye) > 4) K.orb(p, 1.2 + .4 * (i % 3), i % 3 ? 0x161c33 : 0x39456f, .85 * ready, 0, 10); }
    if (!s.started) return; for (let i = 0; i < (K.low ? 2 : 3); i++) { const b = floor(K.age * 7 + i * .33) * 2.4 + i, R = s.range * .85 * ((b * .41) % 1); p.set(s.x + sin(b) * R * .4, y + 4, s.z + cos(b) * R * .4); q.set(s.x + sin(b) * R, y + .1, s.z + cos(b) * R); ink.bolt(p, q, K.age + i, col[0], .95, 1); }
    K.orb(p.set(s.x, y + 4.2, s.z), 1.3, col[1], sin(K.age * 23) > .4 ? .5 : .12);
  }
  // Before its breast, on the side of the lens: a light inside a body nobody sees.
  function breast(B, e) { K.bone(v, B, 'chest', 0, .02, 1); const x = K.eye.x - v.x, z = K.eye.z - v.z, l = sqrt(x * x + z * z) || 1; v.x += x / l * 2.2; v.z += z / l * 2.2; return v; }
  // It gathers itself: light runs in from everywhere and a ball of it grows, whiter and faster to the end.
  function gather(e, c, B) {
    if (!B?.body) return; const z = clamp(c.t / c.duration), col = of(c), n = K.low ? 12 : 22, k = smooth(z * 2); breast(B, e); const X = v.x, Y = v.y, Z = v.z;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + K.age * .7, f = (K.age * (.6 + z) + i * .618) % 1, l = 1 - f, R = .8 + 6.5 * l, h = Y + (((i * .37) % 1) - .35) * 5 * l; p.set(X + sin(a) * R, h, Z + cos(a) * R); if (p.distanceTo(K.eye) < NEAR + 1) continue; u.set(X - p.x, Y - h, Z - p.z); look.put('streak', p, { el: warm(c), w: .5 + .5 * z, h: .05, a: k * min(1, f * 3), along: u }); }
    p.set(X, Y, Z); const beat = 1 + .08 * sin(K.age * (9 + 14 * z)); K.orb(p, (.7 + 1.9 * z) * beat, col[0], .75 * k, 0, 16); K.orb(p, (.35 + 1.1 * z) * beat, col[1], .9 * k, .15 * k, 14); K.orb(p, (.15 + .6 * z) * beat, 0xffffff, k, .3 * k, 12);
    if (z > .8) look.put('star', p, { el: warm(c), w: 3.4 * (z - .8) * 5, h: 1.6 * (z - .8) * 5, turn: .3, a: 1 });
  }
  // Where it stays free: a pale green path with small arrows that run outwards along it. Never red, never bright: only "here".
  function free(e, g, a) {
    const at = u.set(e.x, K.ground(e.x, e.z, e.y), e.z); for (let i = 0; i < g.n; i++) { const mid = g.yaw + i * TAU / g.n, w = g.angle * .5 * .8;
      for (let j = 0; j < 3; j++) { const r = 3 + ((K.age * 1.6 + j * 2.4) % 7.2), s = min(.55, r * w * .55), k = a * min(1, (r - 3) * 1.5) * min(1, (10.2 - r) * 1.2); chevron(at, mid, r, s, k); } }
  }
  function chevron(at, yaw, r, s, a) { for (const side of [-1, 1]) { const f = (o, x, z) => { o.set(at.x + sin(yaw) * z + cos(yaw) * x, 0, at.z + cos(yaw) * z - sin(yaw) * x); o.y = K.ground(o.x, o.z, at.y) + .1; return o; }; ink.stroke(f(p, side * s, r - s * .6), f(q, 0, r + s * .3), .2, FREE, a, 1); } }
  // The arms of the star: lightning along each side of what is dangerous, and over its floor.
  function star(e, s) {
    const g = s.gap, col = of(s), step = TAU / g.n, half = (step - g.angle) / 2, y = K.ground(e.x, e.z, e.y) + .35, far = 14; for (let i = 0; i < g.n; i++) { const mid = g.yaw + step * (i + .5);
      for (const w of [-half * .86, 0, half * .86]) { if (K.low && !w) continue; p.set(e.x + sin(mid + w) * 1.6, y, e.z + cos(mid + w) * 1.6); q.set(e.x + sin(mid + w) * far, y, e.z + cos(mid + w) * far); ink.bolt(p, q, K.age + i + w, col[0], .95, w ? 1.2 : 1.8); if (w) ink.stroke(p, q, .2, col[2], .6, .6); }
      for (let j = 0; j < (K.low ? 3 : 6); j++) { const b = floor(K.age * 8) * 1.7 + j * 2.3 + i, a = mid + half * .8 * sin(b), r = 2.5 + 10 * ((b * .37) % 1); spark(e.x + sin(a) * r, y - .25, e.z + cos(a) * r, 1.5, j + i * 5, col, .9); } }
  }
  // The great burst: a wall of fire runs outwards over everything that was not free.
  function wave(o, dt) {
    o.t += dt; if (ours(o.id)) return; /* MOUNTAIN: drawn there */ if (o.id === 'knell') return sound(K, o, b => o.s.gap && abs(offGap(o.s.gap, b)) <= o.s.gap.angle / 2); // AUTUMN
    const s = o.s, f = o.t / o.life, a = 1 - f * f, from = s.inner || 1.5, R = from + ((s.range < 18 ? s.range : 18.5) - from) * (1 - (1 - f) * (1 - f)), n = K.low ? 34 : 56, y = K.ground(s.x, s.z, s.y);
    for (let i = 0; i < n; i++) { const b = i * TAU / n; if (s.gap && abs(offGap(s.gap, b)) <= s.gap.angle / 2) continue; for (const d of K.low ? [0] : [0, 2.6]) { const l = R - d; if (l < from) continue; const x = s.x + sin(b) * l, z = s.z + cos(b) * l; tongue(x, y, z, (3.6 - d * .5) * a + .4, .5 + l * .22, i, a, s.element); } }
  }
  function edge(s, col, a) {
    if (s.kind === 'cone') { const at = (o, w, r) => { o.set(s.x + sin(s.yaw + w) * r, 0, s.z + cos(s.yaw + w) * r); o.y = K.ground(o.x, o.z, s.y) + .08; return o; }; for (const w of [-1, 1]) ink.stroke(at(p, w * s.angle / 2, .4), at(q, w * s.angle / 2, s.range), .12, col, a); return; }
    if (s.kind !== 'lane') { ink.loop(q.set(s.x, K.ground(s.x, s.z, s.y) + .08, s.z), 0, s.kind === 'ring' ? s.inner : s.range, .14, col, a); return; }
    for (const w of [-1, 1]) { const x = s.x + cos(s.yaw) * w * s.width / 2, z = s.z - sin(s.yaw) * w * s.width / 2, X = x + sin(s.yaw) * s.range, Z = z + cos(s.yaw) * s.range; p.set(x, K.ground(x, z, s.y) + .08, z); q.set(X, K.ground(X, Z, s.y) + .08, Z); ink.stroke(p, q, .12, col, a); }
  }
  return {
    frame(F, dt, beast) {
      for (const s of F.warnings || []) if (s.lies) { if (others) edge(s, s.started ? of(s)[1] : 0xff6a3c, s.started ? .7 : .35 + .4 * s.progress); lying(s); }
      for (const e of F.enemies) {
        const c = e.cue; if (!(e.hp > 0) || !c || c.move !== 'burst' && c.move !== 'star') continue; const s = c.marks.find(m => c.t < m.at) || c.marks[0], g = s?.gap || (s?.wait ? null : c.gap); /* MOUNTAIN: what comes later may have no free way */ if (!s) continue; // AUTUMN: it may come twice
        if (g?.n && !others) free(c.ring && s.x !== undefined ? { x: s.x, y: s.y ?? e.y, z: s.z } : e, g, c.t < s.at ? .9 * smooth((c.t - (s.wait || 0)) * 3) : c.move === 'star' ? .9 : 0);
        if (c.t < c.duration) gather(e, c, beast(e)); else if (c.move === 'star' && g) star(e, s);
      }
      for (let i = waves.length - 1; i >= 0; i--) { wave(waves[i], dt); if (waves[i].t >= waves[i].life) waves.splice(i, 1); }
    },
    cue(ev, e) { // the sound and the weight of it, and the world that goes darker
      const s = ev.shape, on = s?.move === 'burst' || s?.move === 'star', from = p.set(e.x, (e.y || 0) + 3, e.z);
      if (ev.type === 'warn' && on) { look.dim(.55, from, (e.cue?.duration || 3) + (great(e.cue?.id)?.last || 0) + .4); K.sound.play('roar', .9, 0, .9); K.sound.play('charge', .8, .4); }
      if (ev.type === 'impact' && s?.move === 'burst') { waves.push({ s: { ...s }, t: 0, life: .8, id: e.cue?.id }); if (!others) look.lines(1, .3); K.quake(1); K.sound.play('land', 1); K.sound.play('thunder', .9, 0, .8); }
      if (ev.type === 'impact' && s?.move === 'star') { if (!others) look.lines(.7, .25); K.quake(.6); K.sound.play('thunder', .9); }
      if (ev.type === 'lies' && s) K.sound.play(s.element === 'fire' ? 'crackle' : s.element === 'poison' ? 'hiss' : 'charge', .4);
      if (ev.type === 'act') { const el = ev.element && HOT[ev.element] ? ev.element : HOT[e.element] ? e.element : 'fire', y = yardOf(e); look.dim(ev.arena ? .7 : .5, from, ev.arena ? 2.4 : 1.3); look.fog(from, 5, el, .8); if (ev.arena) { look.lines(.6, .4); K.quake(.8); K.sound.play('thunder', .7, .5, .7); look.ground('shock', q.set(y.x, e.home?.y ?? e.y, y.z), 6, el, .8); } }
    },
    clear() { waves.length = 0; },
  };
}
