// Empress Ithrassa in the real-time fight: her clips on the clock of the rules (0..1 the sign, 1 the blow), the ridge in the floor where she runs under it, the
// tail that closes round you, the legs that come down in rows, the venom. Rules: rt_empress.js. Her loose rings: echo/beasts/empress_links.js.
import { giant } from './view_giant_four.js';
import { BURROW, CLASP, COIL } from './rt_empress.js';
export { createSmall } from '../echo/beasts/empress_links.js';
const { sin, cos, min, max, PI, random, hypot, atan2, floor } = Math, TAU = PI * 2, VENOM = 0x86d13c, LIGHT = 0xe2ff8a, VIOLET = 0x9a4fe0, STONE = 0xb7aec2, PLATE = 0x2f2c3e, BONE = 0xe6dcc6;
const clip = (dur, keys, blend = .18) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
const CLIPS = {
  // she leans back, her breast fills, and then she throws her head forward
  venom: clip(1.9, [[.4, { bend: -14, np: -10, as: 26, w: 12, glow: .5 }, 'io'], [.86, { bend: -24, np: -20, hp: -8, as: 34, w: 20, z: -.05, glow: 1.1 }, 'io'], [1, { bend: 20, np: 16, hp: 8, as: 10, w: 4, z: .03, glow: 1.4 }, 'in'], [1.3, { bend: 16, np: 12, glow: .3 }, 'out']]),
  // one blade far back, the other before her; the second blow comes the other way in the same clip
  shears: clip(2.6, [[.4, { twist: -26, w: 26, wt: -30, bend: -8 }, 'io'], [.86, { twist: -38, w: 34, wt: -44, lean: 6, glow: .6 }, 'io'], [1, { twist: 24, w: -4, wt: 58, bend: 18, lean: -5 }, 'in'], [1.25, { twist: 34, w: 8, wt: 30, bend: 8 }, 'out'], [1.78, { twist: 38, w: 32, wt: -36, bend: -6, glow: .6 }, 'io'], [1.95, { twist: -30, w: -4, wt: 58, bend: 18 }, 'in'], [2.2, { twist: -24, wt: 30 }, 'out']]),
  // she draws herself up and comes down along her whole length
  legs: clip(2.6, [[.45, { y: .05, bend: -14, np: -8, w: 18, as: 20 }, 'io'], [.86, { y: .1, bend: -22, np: -12, w: 30, as: 36, glow: .6 }, 'out'], [1, { y: -.05, bend: 22, np: 10, w: -8, as: 4, sq: -.04 }, 'in'], [1.5, { y: -.03, bend: 18, hr: 4 }], [2, { bend: 14, hr: -4 }]]),
  // head first into the floor (the sinking itself: see)
  burrow: clip(1.8, [[.05, { bend: -16, w: 24, as: 30, np: -10 }, 'out'], [.13, { bend: 60, np: 20, w: -22, wt: 30, as: -10 }, 'in'], [.9, { bend: 50, w: -22 }], [.98, { bend: -10, w: 10, as: 30 }], [1, { bend: -26, np: -18, w: 44, wt: -20, as: 60, glow: 1.3 }, 'in'], [1.2, { bend: -18, w: 36, as: 44 }, 'out']]),
  // her hands draw a circle and close it
  coil: clip(2.4, [[.3, { as: 50, w: 20, bend: -8, np: 6 }, 'io'], [.7, { as: 62, w: 26, twist: 10, hr: 8 }], [1, { as: 34, ae: 30, w: 14, twist: -8, bend: 8, glow: .8 }, 'io'], [2, { as: -6, ae: 60, ap: 50, w: -4, twist: 0, bend: 16, np: 10 }, 'io']]),
  clasp: clip(1.9, [[.4, { ap: -20, as: 30, bend: -10, twist: -8 }, 'io'], [.86, { ap: -30, as: 46, bend: -20, w: 16, z: -.05, glow: .6 }, 'io'], [1, { ap: 84, as: 4, ae: 6, bend: 30, z: .06, np: -10 }, 'in'], [1.4, { ap: 78, as: -6, ae: 30, bend: 24 }]]),
  brood: clip(2, [[.4, { np: -10, as: 30, w: 14, bend: -8 }, 'io'], [.7, { np: -14, hr: 7, as: 42 }], [1, { np: -12, hr: -7, as: 50, w: 28, glow: 1.2 }, 'io'], [1.4, { np: 6, as: 14, bend: 8 }]]),
  // everything of her stands up at once
  hundred: clip(1.7, [[.2, { bend: 14, np: 14, w: -18, as: -8, y: -.05 }, 'io'], [.6, { bend: -12, np: -10, w: 30, as: 40, y: .06, glow: .8 }, 'io'], [.93, { bend: -26, np: -20, w: 46, wt: -24, as: 66, y: .12, glow: 1.6 }, 'out'], [1, { bend: 26, np: 14, w: -20, wt: 40, as: 10, y: -.06 }, 'in'], [1.3, { bend: 22, y: -.04 }]]),
};
const HELD = { dur: 1.2, loop: [.2, 1.2], blend: .12, mood: 'keen', keys: [[.2, { ap: 80, as: -8, ae: 36, bend: 24, np: 4 }, 'out'], [.7, { ap: 84, as: -12, ae: 44, bend: 27, hr: 5 }, 'io'], [1.2, { ap: 80, as: -8, ae: 36, bend: 24, hr: 0 }, 'io']] };
const base = giant('empress', { room: 5.4, h: 7, tall: 7.6, tint: [VENOM, LIGHT, STONE], heart: ['chest', 0, -.02, .04], size: 1.4, voice: 1.18, down: 2.6, steps: false, map: () => CLIPS });
const say = { venom: ['hiss', .8, .8], shears: ['blade', .4, .7], legs: ['patter', .7, .8], burrow: ['cry', .6, 1.2], coil: ['patter', .9, .7], clasp: ['hiss', .5, 1.1], brood: ['call', .8, 1.35], hundred: ['roar', 1, 1.1] };
const ease = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const setOf = c => c && c.marks?.length > 1 || ['burrow', 'clasp'].includes(c?.id);
// Rings never stand in the lens: what comes near it gets small.
const clear = (K, x, y, z) => ease((hypot(K.eye.x - x, K.eye.y - y - .5, K.eye.z - z) - 1.5) / 1.3);

export default { empress: { ...base,
  build(A) { base.build.call(this, A); this.clips = { ...CLIPS, held: HELD }; this.end = { dur: 4.4, blend: .3, hold: true, mood: 'closed', keys: [[.5, { bend: -30, np: -20, hp: -14, w: 40, as: 50, glow: 1.2 }, 'out'], [1.3, { bend: -10, hr: 12, w: 20, twist: 12 }], [2.6, { bend: 46, np: 24, hp: 14, hr: 4, w: -20, wt: 20, as: 4, y: -.1, glow: .2 }, 'io'], [4.4, { bend: 52, np: 28, w: -24, y: -.13, glow: 0 }, 'io']] }; },
  cover: .26, ahead: .2,
  see(K, B, e, s, dt, wind) {
    const { ink, p, q, r } = K, c = e.cue, t = K.age, L = B.links, run = c?.id === 'burrow' && c.t < c.duration, under = run && c.t >= BURROW.sink; L?.begin();
    if (!under) base.see(K, B, e, s, dt, wind);
    if (c && s.voiced !== c) { s.voiced = c; const v = say[c.id]; if (v) K.sound.play(v[0], v[1], 0, v[2]); }
    // ---- under the floor: she goes down, a ridge of stones and backs runs where she runs, and she stands there again
    const want = run ? ease(c.t / BURROW.sink) : 0; s.deep = want > (s.deep || 0) ? want : max(want, (s.deep || 0) - dt * 5.5); if (s.deep > .001) { B.root.position.y -= s.deep * 8.4; if (s.deep > .93) B.fade(0); s.sunk = true; } else if (s.sunk) { s.sunk = false; B.fade(1); }
    if (run) {
      const gy = K.ground(e.x, e.z, e.y); if (!under) { if ((s.dig = (s.dig || 0) - dt) < 0) { s.dig = .09; K.dust(q.set(e.x, gy, e.z), 4, 1.6, 2.4, STONE); } K.q.set(e.x, gy, e.z); ink.loop(K.q, .08, 2.3 * ease(c.t / BURROW.sink), .3, VIOLET, .7); }
      const P = s.path ||= []; if (!P.length || hypot(P[0].x - e.x, P[0].z - e.z) > .5) { P.unshift({ x: e.x, z: e.z, t }); if (P.length > 18) P.pop(); }
      if (under) { P.forEach((n, i) => { if (i % 2 && K.low) return; const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], yaw = a === b ? e.yaw : atan2(a.x - b.x, a.z - b.z), out = sin(min(1, (t - n.t) * 5) * PI / 2) * (1 - i / P.length), y = K.ground(n.x, n.z, e.y), k = clear(K, n.x, y, n.z);
          if (L && k > .05 && out > .02) L.put(n.x, y - 1.55 + 1.1 * out, n.z, yaw, 1.7 * k, t * 2.4 - i * .2, .12 * sin(i * 2 + t * 9));
          if (i % 2 === 0) { q.set(n.x + sin(i * 5) * .9, y + .06, n.z + cos(i * 5) * .9); r.set(n.x - sin(i * 5) * .9, y + .06, n.z - cos(i * 5) * .9); ink.stroke(q, r, .5, STONE, .75 * out, .3); } });
        if ((s.dig = (s.dig || 0) - dt) < 0) { s.dig = .11; K.dust(q.set(e.x, gy, e.z), 4, .9, 1.7, STONE); K.quake(.1); } if ((s.feet = (s.feet || 0) - dt) < 0) { s.feet = .5; K.sound.play('patter', .7, 0, .7); K.sound.play('scrape', .4, 0, .6); } }
    } else if (s.path) s.path = null;
    // ---- the ring of her tail
    if (c?.id === 'coil' && L && c.marks[0]?.gap) {
      const m = c.marks[0], w = COIL.way, end = COIL.first + (COIL.n - 1) * COIL.every, u = ease(c.t / (COIL.first * .7)), gone = ease((c.t - end - .15) / .35), R = max(1.25, COIL.from + COIL.thick / 2 - COIL.step * max(0, min(COIL.n - 1, (c.t - COIL.first) / COIL.every + .5)));
      const size = 1.35, half = m.gap ? Math.asin(min(.98, (w / 2 + .55) / R)) : 0, step = 1.12 * size / R, n = floor((TAU - half * 2) / step); if (gone < 1) for (let i = 0; i <= n; i++) { const a = m.gap.yaw + half + (TAU - half * 2) * i / n, x = m.x + sin(a) * R, z = m.z + cos(a) * R, y = K.ground(x, z, m.y), k = clear(K, x, y, z), wave = sin(i * .7 - t * 7), up = min(u, ease(c.t * 2.2 - i / n)) * (1 - gone); if (up > .02 && k > .05) L.put(x, y - 1.7 * (1 - up) + .08 * wave, z, a + PI / 2, size * k * (i === n ? .7 : 1), t * 2 - i * .13, .1 * wave); }
      if ((s.feet = (s.feet || 0) - dt) < 0 && !gone) { s.feet = .45; K.sound.play('patter', .75, 0, .9); }
      if (m.gap && !gone) for (let i = 0; i < 3; i++) { const f = (t * 1.5 + i / 3) % 1, l = R - 1.4 + f * 4.4, a = m.gap.yaw; p.set(m.x + sin(a) * (l + .5), 0, m.z + cos(a) * (l + .5)); p.y = K.ground(p.x, p.z, m.y) + .12; for (const d of [-1, 1]) { q.set(m.x + sin(a) * l + cos(a) * d * .6, p.y, m.z + cos(a) * l - sin(a) * d * .6); ink.stroke(q, p, .2, 0xb8ffd9, sin(f * PI) * u, 1); } }
    }
    // ---- held: her hands round somebody, tighter and tighter, until he is out
    const hold = e.holds; if (hold && !c && this.clips.held) { if (s.clip !== s.grip || !s.clip) { B.stop(); B.start((this.heldAt ||= K.compile(HELD)), 'g-held'); s.clip = s.grip = this.heldAt; } const me = hold.who || K.fight?.player; if (me) { const u = hold.t / CLASP.hold, a = .6 + .4 * sin(t * (9 + 14 * u)); p.set(me.x, me.y + .3, me.z); for (let i = 0; i < 3; i++) { p.y = me.y + .35 + i * .45; ink.loop(p, 0, .95 - .3 * u, .13, i % 2 ? VIOLET : LIGHT, a, t * (i % 2 ? 3 : -3) + i, 4.7, .06); } } }
    else if (s.grip) { if (s.clip === s.grip) { B.stop(); s.clip = null; } s.grip = null; }
    L?.end();
  },
  lands(K, B, e, s, k) {
    const m = k.shape, id = e.cue?.id; if (!setOf(e.cue) && id !== 'brood') return base.lands(K, B, e, s, k); k.set = id; k.lite = false; k.life = .5;
    const first = s.landed !== e.cue || (s.when || 0) < K.age - .05; s.landed = e.cue; s.when = K.age;
    if (id === 'venom') { k.life = .6; if (first) { K.sound.play('spit', 1, 0, .8); K.sound.play('hiss', .7, .05, 1.2); K.quake(.3); } }
    else if (id === 'shears') { k.life = .42; k.side = (s.cut = -(s.cut || 1)); K.sound.play('blade', 1); K.sound.play('swish', .5, 0, 1.2); K.quake(.4); }
    else if (id === 'legs') { k.life = .55; if (first) { K.sound.play('hoof', .8, 0, 1.3); K.sound.play('crack', .4); K.quake(.4); } }
    else if (id === 'burrow') { k.life = .9; K.sound.play('land', 1, 0, .8); K.sound.play('roar', .8, .05, 1.2); K.quake(1); K.dust(m, 16, 2.4, 6, STONE); for (let i = 0; i < 12; i++) { K.p.set(m.x, m.y + .5, m.z); K.feather(K.p, 8, i % 2 ? STONE : PLATE, 1.7, .4, 1.8); } }
    else if (id === 'coil') { k.life = .25; K.quake(.22); K.sound.play('crack', .4, 0, .8); }
    else if (id === 'clasp') { k.life = .35; K.sound.play('swish', .9, 0, .9); K.quake(.3); }
  },
  strike(K, B, e, s, k, u) {
    if (!k.set) return base.strike(K, B, e, s, k, u); const { ink, p, q, r } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y);
    if (k.set === 'venom') { // a wet line that runs out, drops above it
      const f = min(1, u * 3), n = K.low ? 5 : 8; p.set(m.x + sin(m.yaw) * 1.4, y + .14, m.z + cos(m.yaw) * 1.4); q.set(m.x + sin(m.yaw) * m.range * f, y + .14, m.z + cos(m.yaw) * m.range * f); ink.stroke(p, q, m.width * .95, VENOM, .55 * a, 1); ink.stroke(p, q, m.width * .4, LIGHT, .85 * a, .8);
      for (let i = 0; i < n; i++) { const l = m.range * f * (i + .5) / n; r.set(m.x + sin(m.yaw) * l + sin(i * 9) * .3, y + .3 + 1.2 * sin(PI * min(1, u * 1.4)) * ((i * .37) % 1 + .3), m.z + cos(m.yaw) * l + cos(i * 9) * .3); if (r.distanceTo(K.eye) > 2.5) K.orb(r, .24 * a + .05, i % 2 ? VENOM : LIGHT, .9 * a, 0, 7); }
    } else if (k.set === 'shears') { // the edge of the blade, once over its half of her front
      const n = K.low ? 10 : 16, f = min(1, u * 2.4), from = m.yaw - k.side * m.angle / 2; for (let i = 0; i < n; i++) { const g = i / n, h = (i + 1) / n; if (g > f) break; const A = from + k.side * m.angle * g, C = from + k.side * m.angle * h, b = max(0, 1 - (f - g) * 1.3) * a; for (const [R, w, col, l] of [[.62, 2.2, VIOLET, .45], [.86, .8, 0xdcd4ff, .8], [.97, .22, 0xffffff, 1]]) { p.set(m.x + sin(A) * m.range * R, y + 1.1, m.z + cos(A) * m.range * R); q.set(m.x + sin(C) * m.range * R, y + 1.1, m.z + cos(C) * m.range * R); ink.stroke(p, q, w, col, b * l, 1); } }
    } else if (k.set === 'legs') { // a row of legs: down out of the air, a crack where each stands
      const n = max(1, floor(m.range / 1.15)), drop = 1 - ease(u * 6), up = ease((u - .55) / .45); for (let i = 0; i < n; i++) { const l = (i + .5) * m.range / n, x = m.x + sin(m.yaw) * l, z = m.z + cos(m.yaw) * l, h = y + 3.4 * drop + 2.4 * up; q.set(x, h, z); r.set(x + (e.x - x) * .12, h + 1.7, z + (e.z - z) * .12); if (q.distanceTo(K.eye) < 2.2) continue; ink.stroke(r, q, .34, PLATE, .95 * (1 - up), .15); ink.stroke(r, q, .1, BONE, .9 * (1 - up), .2); if (!up && u > .1) { q.y = y; ink.loop(q, .07, .2 + u * 1.3, .16, STONE, a); } }
    } else if (k.set === 'burrow') { p.set(m.x, y, m.z); ink.loop(p, .12, m.range * (.4 + .8 * u), .9 * a, STONE, a); ink.loop(p, .2, m.range * (.2 + .7 * u), .5 * a, VIOLET, .8 * a); for (let i = 0; i < 9; i++) { const g = i * .7 + k.seed, d = m.range * (.3 + u); q.set(m.x + sin(g) * d, y + 3.6 * sin(PI * min(1, u * 1.2)) * (.5 + (i * .37) % .5), m.z + cos(g) * d); if (q.distanceTo(K.eye) < 2) continue; r.copy(q); r.y += .5; ink.stroke(q, r, .5 * a + .1, i % 2 ? STONE : PLATE, a, .6); } }
    else if (k.set === 'clasp') { for (const d of [-1, 1]) { const f = min(1, u * 3), w = m.width * .5 * (1 - .5 * u) * d; p.set(m.x + sin(m.yaw) * 1.5 + cos(m.yaw) * w, y + 1.2, m.z + cos(m.yaw) * 1.5 - sin(m.yaw) * w); q.set(m.x + sin(m.yaw) * m.range * f + cos(m.yaw) * w, y + 1, m.z + cos(m.yaw) * m.range * f - sin(m.yaw) * w); ink.stroke(p, q, .5, VIOLET, .7 * a, .4); ink.stroke(p, q, .14, 0xffffff, .8 * a, .4); } }
  },
  cue(K, B, e, s, ev) {
    base.cue(K, B, e, s, ev); const { p } = K;
    if (ev.type === 'under') { K.sound.play('land', .8, 0, .7); K.dust(e, 14, 2, 4, STONE); K.quake(.6); }
    if (ev.type === 'rise') { K.sound.play('scrape', .9, 0, .5); K.quake(.4); }
    if (ev.type === 'caught') { K.sound.play('jaw', .8, 0, 1.2); K.sound.play('hiss', .6, .1, 1.3); K.quake(.4); }
    if (ev.type === 'squeeze') { K.sound.play('crack', .6, 0, .9); K.quake(.25); }
    if (ev.type === 'loose') { const me = ev.who || K.fight?.player; if (ev.how === 'dodge') { s.jolt = 1; K.sound.play('cry', .8, 0, 1.25); K.sound.play('open', .5); if (me) { p.set(me.x, me.y + 1, me.z); K.ink.burst(p, LIGHT, 18, 1.6, 5); } } else { K.sound.play('swish', .8); K.quake(.6); } }
    if (ev.type === 'brood') { K.sound.play('patter', .9, 0, 1.4); K.dust(e, 8, 3, 2, STONE); }
  },
  // she lets go of her own height, plate by plate; what stays is one more empty shell, and then not even that
  last(K, B, e, s, dt) {
    const { ink, p, q } = K, t = s.end, on = (x, f) => { if (t >= x && s.beat < x) f(); }; B.links?.begin(); B.links?.end();
    on(.02, () => { K.sound.play('roar', 1, 0, 1.25); K.sound.play('hiss', .8, .5, .7); }); on(1.2, () => K.sound.play('patter', .8, 0, .6)); on(2.5, () => { K.sound.play('land', .9, 0, .9); K.quake(.7); K.dust(e, 16, 3, 5, STONE); }); on(3, () => K.sound.play('home', .6));
    if (t > 2.5 && t < 4) { const u = (t - 2.5) / 1.5; q.set(e.x, e.y + .1, e.z); ink.loop(q, .12, 2 + 9 * u, 1.2 * (1 - u) + .1, VIOLET, .7 * (1 - u)); }
    if (t > 2.9) { const k = K.clamp((t - 2.9) / 1.3); B.fade(1 - k); s.fly = (s.fly || 0) + dt * (K.low ? 20 : 34) * (k < 1 ? 1 : 0); while (s.fly > 1) { s.fly--; const a = random() * TAU, R = random() * 1.8; K.bone(p, B, ['hips', 'spine', 'chest', 'b2', 'b5', 'b7'][random() * 6 | 0]); p.x += sin(a) * R; p.z += cos(a) * R; K.feather(p, 2.2, [PLATE, VIOLET, BONE][random() * 3 | 0], 2.4, .32, 1.3); } }
    s.beat = t;
  },
} };
