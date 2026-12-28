// Skerrok in the real-time fight: its own clips on the clock of the rules (0..1 the sign, 1 the blow), the tail that goes round, the sea it calls, and the
// rock it becomes again at the end. The cracks, dust and light round a blow are those of the other giants (view_giant_four.js: giant). Rules: rt_skerrok.js.
import { giant } from './view_giant_four.js';
import * as W from './view_waters.js'; // WATERS: the blows of its three acts
import { HUMP, HUMPS, INNER, TIDE } from './rt_skerrok.js';
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2, SEA = 0x3f9fb4, FOAM = 0xf2fffb, AMBER = 0xffa63a, SAND = 0xd8c79c, DRY = 0xffe9a8, WET = [SEA, 0x9fe3e2, FOAM];
const clip = (dur, keys, blend = .18) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
const CLIPS = {
  // the head goes back and up, the mouth as wide as a door, and shut
  maw: clip(2, [[.4, { np: -12, hp: -14, open: .7, z: -.05, tail: 6 }, 'io'], [.82, { np: -15, hp: -20, open: 1.6, z: -.08, y: .03, ear: 26 }, 'out'], [.92, { z: -.085 }], [1, { np: 10, hp: 8, open: 0, z: .05, y: -.05, fwd: .05 }, 'in'], [1.16, { np: 13, fwd: .05 }, 'out'], [1.5, { np: 10 }]]),
  // the whole front comes up, and then it lets itself fall
  flop: clip(2, [[.35, { y: -.06, np: 8 }, 'io'], [.72, { y: .1, pitch: -16, fy: .13, fp: 20, np: -8, hp: 6, open: .5, tail: -8 }, 'out'], [.9, { y: .11, pitch: -17 }], [1, { y: -.17, pitch: 3, fy: 0, fp: 0, np: 12, open: 0, sq: -.07 }, 'in'], [1.18, { y: -.14, sq: -.02 }, 'out'], [1.6, { y: -.12, np: 8 }]]),
  // it folds itself up, tail pulled in, looks at you over its shoulder, and then goes round
  lash: clip(2.5, [[.4, { spin: -14, bend: 0, twist: -8, taily: 34, hy: 22, y: -.05 }, 'io'], [.84, { spin: -34, taily: 46, hy: 34, ny: 14, y: -.08, lean: -5, glow: .8 }, 'io'], [.94, { spin: -36 }], [1, { spin: 30, taily: -10, hy: -14, ny: -8, lean: 6 }, 'in'], [1.2, { spin: 158, taily: -52, hy: -26, y: -.06 }, 'out'], [1.5, { spin: 172, taily: -30 }, 'out']], .14),
  // chin on the sand, the hind legs set, and then nothing moves any more
  slide: clip(2.4, [[.36, { y: -.05, z: -.08, np: 4, open: .4 }, 'io'], [.62, { y: -.16, z: -.13, np: 13, hp: -4, open: 0, hz: -.05, tail: -8, ear: -24 }, 'in'], [.97, { z: -.14 }], [1, { z: .02, y: -.17, np: 9, hp: -8, open: .9, fx: .06, fz: -.12, hz: -.12 }, 'in'], [2, { np: 9, open: .7 }]]),
  nip: clip(1.6, [[.5, { np: -6, hp: -8, open: .8, z: -.04 }, 'io'], [.86, { open: .9 }], [1, { np: 8, hp: 4, open: 0, fwd: .04 }, 'in'], [1.2, { np: 7 }, 'out']], .12),
  // it coughs a stone out
  lob: clip(1.7, [[.6, { np: 10, hp: 10, y: -.05, glow: .9 }, 'io'], [.9, { np: 6 }], [1, { np: -18, hp: -14, open: 1.3, y: .02 }, 'in'], [1.25, { np: -14, open: .6 }, 'out']]),
};
const base = giant('skerrok', { room: 5, h: 6.2, tall: 7, tint: WET, heart: ['x_sac', 0, -.03, .02], size: 1.5, voice: .62, down: 2.4, steps: true, map: () => CLIPS });
const say = { maw: ['jaw', .5, .7], flop: ['bellow', .5, 1.2], lash: ['scrape', .8, .7], slide: ['bellow', .6, 1], nip: ['snort', .5, .6], lob: ['snort', .6, .5] };
const ringOf = (K, m, R, wide, col, a) => { K.q.set(m.x, K.ground(m.x, m.z, m.y) + .12, m.z); K.ink.loop(K.q, .06, R, wide, col, a); };
export default { skerrok: { ...base,
  build(A) { base.build.call(this, A); this.clips = { ...CLIPS, ...W.CLIPS.skerrok }; this.end = { dur: 4.2, blend: .3, hold: true, mood: 'closed', keys: [[.5, { np: -18, hp: -18, open: 1.3, y: .03, glow: 1.2 }, 'out'], [1.2, { np: -14, hy: 8, open: .9 }], [2.3, { y: -.16, np: 14, hp: 4, hy: 0, open: .2, glow: .3, tail: -6 }, 'io'], [4.2, { y: -.18, np: 17, open: 0, glow: 0, taily: 12, fx: .03, hx: .03 }, 'io']] }; },
  cover: .2, ahead: .1,
  see(K, B, e, s, dt, wind) {
    base.see(K, B, e, s, dt, wind); W.see(K, B, e, s, wind); const { ink, p, q, r } = K, c = e.cue, t = K.age;
    if (c && s.voiced !== c) { s.voiced = c; const v = say[c.id]; if (v) K.sound.play(v[0], v[1], 0, v[2]); }
    // the tail: a broad band all round, and the place at its chest where it never comes
    if (c?.id === 'lash' && wind < 1) { const m = c.marks[0], a = min(1, wind * 4), n = K.low ? 14 : 22, pts = []; for (let i = 0; i < n; i++) pts.push([sin(i * TAU / n) * INNER * .94, cos(i * TAU / n) * INNER * .94]); K.flat(m, 0, pts, 0xbff5d6, .05 * a, .32 * a); ringOf(K, m, m.range, .2 + .2 * wind, SAND, .4 * a + .5 * wind); for (let i = 0; i < 6; i++) { const y = i * TAU / 6 + t * 1.6, R = INNER + (m.range - INNER) * (.25 + .5 * ((i * .37) % 1)); q.set(m.x + sin(y) * R, m.y + .15, m.z + cos(y) * R); r.set(m.x + sin(y - .45) * R, m.y + .15, m.z + cos(y - .45) * R); ink.stroke(r, q, .3, SAND, .55 * a, .05); } }
    if (e.choked > 0 && e.bared > .3) { K.bone(p, B, 'x_sac'); const w = (t * 1.4) % 1; K.orb(p, .5 + .9 * w, AMBER, .6 * (1 - w)); }
    // ---- the sea it calls. First it draws back: lines of water run away over the sand, and the three dry places light up. Then the front itself.
    const T = e.tide; if (T) { const m = T.shape, home = e.home, u = min(1, T.t / T.sign), dir = T.back ? -1 : 1, W = TIDE.far * .86, late = T.gone ? .5 : min(1, T.t * 2);
      for (const [x, z] of HUMPS) { const y = K.ground(home.x + x, home.z + z, home.y + 1.5) + .1, a = late * (.65 + .35 * sin(t * 5)); q.set(home.x + x, y - HUMP.h * .4, home.z + z); ink.loop(q, .1, HUMP.r * .56, .22, DRY, a); q.y = y; K.orb(q, .5, DRY, .35 * a); for (let i = 0; i < 3; i++) { const f = (t * .7 + i / 3) % 1; q.y = y + .3 + f * 1.8; ink.loop(q, .1, .9 * (1 - f) + .2, .09, DRY, .8 * a * (1 - f)); } }
      if (!T.gone) { for (let i = 0; i < 7; i++) { const f = (t * .45 + i / 7) % 1, z = home.z + dir * TIDE.far * (.8 - 1.5 * f), w = W * (.5 + .5 * ((i * .31) % 1)), x = home.x + (((i * .53) % 1) - .5) * 14; q.set(x - w * .5, home.y + .12, z); r.set(x + w * .5, home.y + .12, z + 1.5); ink.stroke(q, r, .32, i % 2 ? FOAM : SEA, .5 * sin(PI * f) * late, .15); } K.bone(p, B, 'x_sac'); K.orb(p, 1 + 1.3 * u, AMBER, .3 + .5 * u); }
      else { const z = m.z + dir * T.front, n = K.low ? 11 : 18, h = .85 + .25 * sin(t * 9); for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n, bow = x => z - dir * 2.6 * x * x + .35 * sin(x * 9 + t * 7); for (const [y, back, w, col, k] of [[.45, 1.2, 1.5, SEA, .55], [h, 0, .7, WET[1], .8], [h + .32, -.25, .34, FOAM, .95]]) { q.set(home.x + a * W, home.y + y, bow(a) - dir * back); r.set(home.x + b * W, home.y + y, bow(b) - dir * back); ink.stroke(q, r, w, col, k, 1); } if (i % 2) { q.set(home.x + a * W, home.y + h + .5 + .4 * sin(t * 13 + i * 2), bow(a) + dir * .4); K.orb(q, .5, FOAM, .7, 0, 7); } }
        for (let j = 1; j < 5; j++) { const zz = z - dir * j * 2.4, a = .34 - j * .06; q.set(home.x - W * .9, home.y + .2, zz); r.set(home.x + W * .9, home.y + .2, zz + .8 * sin(t * 2 + j)); ink.stroke(q, r, 1.3, j % 2 ? SEA : WET[1], a, 1); } } }
    if (s.wash > 0) { s.wash -= dt; const a = min(1, s.wash) * .4; for (let j = 0; j < 6; j++) { const z = e.home.z + (j - 2.5) * 5 + 2 * s.wash; q.set(e.home.x - 15, e.home.y + .12, z); r.set(e.home.x + 15, e.home.y + .12, z + 1.5 * sin(j * 2)); ink.stroke(q, r, .7, j % 2 ? FOAM : SEA, a, .2); } }
  },
  lands(K, B, e, s, k) {
    if (W.lands(K, e, s, k)) return;
    const id = e.cue?.id; if (k.shape.move === 'tide') { k.life = .5; k.sea = true; K.sound.play('splash', 1); K.quake(.6); return; } base.lands(K, B, e, s, k);
    if (id === 'maw' || id === 'nip') K.sound.play('jaw', id === 'maw' ? 1 : .6, 0, id === 'maw' ? 1 : 1.3);
    if (id === 'flop') { K.sound.play('splash', .7, .05, .8); K.quake(1); for (let i = 0; i < 12; i++) { K.p.set(e.x, e.y + .6, e.z); K.feather(K.p, 7, i % 2 ? FOAM : SAND, 1.6, .3, 1.6); } }
    if (id === 'lash') { k.ring = true; K.sound.play('swish', 1, 0, .75); K.sound.play('scrape', .6, .1, .8); }
    if (id === 'slide' && !s.sled) { s.sled = 1; K.sound.play('scrape', .9, 0, .6); setTimeout(() => { s.sled = 0; }, 900); }
  },
  strike(K, B, e, s, k, u) {
    if (W.strike(K, k, u)) return;
    if (k.sea) { const m = K.fight?.player || e, a = 1 - u; for (let i = 0; i < 7; i++) { const y = i * .9; K.q.set(m.x + sin(y) * (.4 + u * 2), m.y + .3 + sin(min(1, u * 1.2) * PI) * 1.8, m.z + cos(y) * (.4 + u * 2)); K.orb(K.q, .3, i % 2 ? FOAM : SEA, .8 * a, 0, 7); } return; }
    if (!k.ring) return base.strike(K, B, e, s, k, u);
    const { ink, q, r } = K, m = k.shape, a = 1 - u, sweep = min(1, u * 1.7) * TAU, n = K.low ? 16 : 26, back = B.root.rotation.y + PI; // the tail goes round once: a broad arc of sand behind it
    for (let i = 0; i < n; i++) { const f = i / n, g = (i + 1) / n; if (f * TAU > sweep) break; const x = back + f * TAU, y = back + g * TAU, k2 = max(0, 1 - (sweep / TAU - f) * 2.2) * a; for (const [R, w, col] of [[INNER + 1.2, 1.4, SAND], [m.range * .78, 2.4, SAND], [m.range * .95, .5, FOAM]]) { q.set(m.x + sin(x) * R, m.y + .35, m.z + cos(x) * R); r.set(m.x + sin(y) * R, m.y + .35, m.z + cos(y) * R); ink.stroke(q, r, w, col, k2 * .6, 1); } }
  },
  cue(K, B, e, s, ev) {
    base.cue(K, B, e, s, ev);
    if (ev.type === 'tide') { s.roar = ev.time + .8; s.clip = null; K.sound.play('bellow', 1, 0, .8); K.sound.play('surf', .55, .2, .7); K.quake(.5); }
    if (ev.type === 'surge') { K.sound.play('surf', 1, 0, ev.back ? 1.15 : 1); K.quake(.6); if (ev.back) s.roar = max(s.roar || 0, 1.5); }
    if (ev.type === 'ebb') { s.wash = 2.4; s.roar = 0; K.sound.play('snort', .8, .1, .5); }
    if (ev.type === 'choke') { s.roar = 0; K.bone(K.p, B, 'x_sac'); K.ink.burst(K.p, AMBER, 20, 2.2, 6); for (let i = 0; i < 12; i++) K.feather(K.p, 5, i % 2 ? AMBER : DRY, 1.8, .3); K.sound.play('jaw', .9, 0, .6); K.sound.play('land', 1, .25); K.quake(.8); }
  },
  // it lets itself down where it always lay, the light in its throat goes out, and moss is moss again
  last(K, B, e, s, dt) {
    const { ink, p, q } = K, t = s.end, on = (x, f) => { if (t >= x && s.beat < x) f(); };
    on(.02, () => K.sound.play('bellow', .9, 0, .7)); on(2.2, () => { K.sound.play('land', 1, 0, .8); K.quake(.7); K.dust(e, 16, 3, 5, SAND); }); on(2.7, () => K.sound.play('surf', .8, 0, .8));
    if (t > 2.6 && t < 4.2) { const u = (t - 2.6) / 1.6; q.set(e.x, e.y + .1, e.z); ink.loop(q, .15, 2 + 18 * u, 1.4 * (1 - u) + .2, FOAM, .8 * (1 - u)); ink.loop(q, .12, 1 + 15 * u, 2 * (1 - u), SEA, .5 * (1 - u)); }
    if (t > 2.9) { const k = K.clamp((t - 2.9) / 1.1); B.fade(1 - k); s.fly = (s.fly || 0) + dt * (K.low ? 20 : 34) * (k < 1 ? 1 : 0); while (s.fly > 1) { s.fly--; const a = random() * TAU, r = random() * 2.4; K.bone(p, B, ['hips', 'spine', 'chest', 'neck', 'tail2'][random() * 5 | 0]); p.x += sin(a) * r; p.z += cos(a) * r; K.feather(p, 2.4, WET[random() * 3 | 0], 2.4, .3, 1.4); } }
    s.beat = t;
  },
} };
