// Maple Plough in the real-time fight: its clips on the clock of the rules (0..1 the sign, 1 the blow), its bristles, the furrow it draws and the leaves in its hide.
// Cracks, dust and light are those of the other giants (view_giant_four.js: giant). Rules: rt_plough.js.
import { giant } from './view_giant_four.js';
import { BOAR, acre, lands, strike } from './view_autumn.js'; // AUTUMN
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2, EARTH = 0x7a4a2c, RED = 0xc2502c, GOLD = 0xffc760, PALE = 0xffe9b8, LEAF = [0xe2742c, 0xf2a93b, 0xc24a26];
const clip = (dur, keys, blend = .14) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
const CLIPS = {
  // snout down, two scrapes with a front foot, everything pulled together; then it does not move any more, and then it is gone
  furrow: clip(2.4, [[.16, { np: 10, y: -.03 }, 'io'], [.26, { frz: -.1, fry: .03 }, 'out'], [.34, { frz: .06, fry: 0 }, 'in'], [.44, { frz: -.1, fry: .03 }, 'out'], [.54, { frz: 0, fry: 0, np: 15, hp: 5, z: -.07, y: -.05 }, 'in'], [.95, { z: -.09, np: 17, y: -.06, sq: -.03 }], [1, { z: .03, np: 14, hp: 2, y: -.03, pitch: 3, sq: .02 }, 'in'], [2, { np: 13 }]]),
  // the tusks nearly on the ground beside you, and up
  gash: clip(1.8, [[.4, { np: 18, hp: 10, hr: 14, y: -.04, lean: 4 }, 'io'], [.86, { np: 21, hp: 12, hr: 18, z: -.05 }, 'io'], [1, { np: -20, hp: -14, hr: -16, y: .03, z: .04, open: .8, lean: -5 }, 'in'], [1.2, { np: -16, hr: -20 }, 'out']]),
  // its whole front comes up, and down
  rootstomp: clip(1.9, [[.3, { y: -.04, np: 8 }, 'io'], [.72, { y: .07, pitch: -17, fy: .15, np: -8, hp: 4 }, 'out'], [.9, { y: .08, pitch: -18 }], [1, { y: -.1, pitch: 4, fy: 0, np: 12, sq: -.06 }, 'in'], [1.2, { y: -.05, sq: 0 }, 'out']]),
  ...BOAR, // AUTUMN
  nip: clip(1.4, [[.5, { np: 12, hr: 8, z: -.03 }, 'io'], [1, { np: -10, hr: -8, z: .03, open: .7 }, 'in'], [1.2, { np: -6 }, 'out']], .1),
};
const base = giant('plough', { room: 5.3, h: 4.3, tall: 4.6, tint: [RED, PALE, 0xa9805a], heart: ['spine', .2, -.02, .06], size: 1.25, voice: .82, down: 1.9, steps: true, map: () => CLIPS });
const fall = (K, x, y, z, n, wide = 1.6) => { for (let i = 0; i < n; i++) { K.v.set(x + (random() - .5) * wide, y + random() * .8, z + (random() - .5) * wide); K.feather(K.v, 3, LEAF[random() * 3 | 0], 1.6, .2, 1.8); } };
// the line it ran, for a while: turned earth on both sides
const scar = (K, a, b, wide, k) => { const { ink, q, r } = K, y = Math.atan2(b.x - a.x, b.z - a.z); for (const s of [-1, 1]) { q.set(a.x + cos(y) * s * wide, K.ground(a.x, a.z, a.y) + .09, a.z - sin(y) * s * wide); r.set(b.x + cos(y) * s * wide, K.ground(b.x, b.z, b.y) + .09, b.z - sin(y) * s * wide); ink.stroke(q, r, .42, EARTH, .7 * k, .7); } };
export default { plough: { ...base,
  build(A) { base.build.call(this, A); this.clips = CLIPS; this.end = { dur: 3.6, blend: .3, hold: true, mood: 'closed', keys: [[.4, { np: -20, hp: -10, open: 1.1, y: .02 }, 'out'], [1.1, { np: 6, hr: 8, open: .2, lean: 4 }, 'io'], [2.1, { y: -.13, np: 14, hp: 8, hr: 0, lean: 9 }, 'io'], [3.6, { y: -.16, np: 17, hp: 10, lean: 10 }]] }; },
  cover: .2, ahead: .1,
  see(K, B, e, s, dt, wind) {
    base.see(K, B, e, s, dt, wind); const { ink, q, r } = K, b = B.bristles, c = e.cue, run = c?.id === 'furrow'; if (c?.id === 'acre') acre(K, e, c, wind); /* AUTUMN */
    if (b) { b.rise(run || c?.id === 'acre' || c?.id === 'harvest' ? min(1, wind) : e.weak > 0 ? 0 : c && !c.light ? .5 * wind : e.phase === 3 ? .35 : 0); b.update(dt); }
    if (run && wind < 1) { // the line it will run: two grooves that grow out from under its tusks, and stand still when it has made up its mind
      const m = c.marks[0], u = min(1, wind / c.lock), far = m.range * u, set = u >= 1, y = m.yaw; for (const o of [-1, 1]) { const x = e.x + cos(y) * o * .75, z = e.z - sin(y) * o * .75; q.set(x + sin(y) * 1.6, K.ground(x, z, e.y) + .1, z + cos(y) * 1.6); r.set(x + sin(y) * far, K.ground(x + sin(y) * far, z + cos(y) * far, e.y) + .1, z + cos(y) * far); ink.stroke(q, r, set ? .34 : .2, set ? GOLD : EARTH, set ? .95 : .7, .6); }
      if (!s.scraped || s.scraped.c !== c) s.scraped = { c, n: 0 }; if (s.scraped.n < 1 && wind > .3 || s.scraped.n < 2 && wind > .5) { s.scraped.n++; K.sound.play('scrape', .7, 0, .9); K.dust(q.set(e.x + sin(y) * 1.2, e.y, e.z + cos(y) * 1.2), 6, .7, 2.4, 0xa9805a, 1); }
      if (set && s.heard !== c) { s.heard = c; b?.shake(); K.sound.play('snort', .8, 0, .7); }
    }
    if (run && wind >= 1) { s.line ||= { x: e.x, y: e.y, z: e.z, c }; if (s.line.c !== c) s.line = { x: e.x, y: e.y, z: e.z, c }; s.to = { x: e.x, y: e.y, z: e.z }; s.old = 1.6; if ((s.fly = (s.fly || 0) - dt) < 0) { s.fly = .06; fall(K, e.x - sin(e.yaw) * 1.5, e.y + .4, e.z - cos(e.yaw) * 1.5, 1); } }
    if (s.old > 0 && s.line && s.to) { s.old -= dt; scar(K, s.line, s.to, .75, min(1, s.old)); }
    if (e.stuck > 0) { const t = K.age; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t * 3; q.set(e.x + sin(e.yaw) * 2.4 + sin(a) * .8, e.y + 2.6 + .1 * sin(t * 6 + i), e.z + cos(e.yaw) * 2.4 + cos(a) * .8); K.orb(q, .17, i % 2 ? GOLD : PALE, .9, 0, 6); } }
  },
  strike(K, B, e, s, k, u) { if (!strike(K, k, u)) base.strike(K, B, e, s, k, u); },
  lands(K, B, e, s, k) {
    if (lands(K, B, e, s, k)) { const m = k.shape, n = K.low ? 5 : 9; for (let i = 0; i < n; i++) { const l = m.range * (i + .5) / n; if (m.width) fall(K, m.x + sin(m.yaw) * l, m.y + .5, m.z + cos(m.yaw) * l, 1, 1.4); } if (e.cue?.id === 'harvest') { B.bristles?.shake(); fall(K, e.x, e.y + 5, e.z, K.low ? 10 : 18, 9); } return; } // AUTUMN
    const id = e.cue?.id; base.lands(K, B, e, s, k);
    if (id === 'gash' || id === 'nip') K.sound.play('swish', id === 'gash' ? .9 : .5, 0, .9);
    if (id === 'rootstomp') { K.sound.play('land', .9, 0, .8); K.quake(.8); const n = K.low ? 8 : 14; for (let i = 0; i < n; i++) { const a = i * TAU / n; fall(K, e.x + sin(a) * k.shape.range * .7, e.y + 1.6, e.z + cos(a) * k.shape.range * .7, 1, .6); } }
  },
  cue(K, B, e, s, ev) {
    base.cue(K, B, e, s, ev);
    if (ev.type === 'hit' && ev.to === e && !(e.weak > 0) && (s.shed || 0) < K.age) { s.shed = K.age + .12; fall(K, ev.x, e.y + 1.8, ev.z, 3, 1.6); } // a blow on its thick hide only shakes leaves out of it
    if (ev.type === 'stuck') { const x = e.x + sin(e.yaw) * 2.6, z = e.z + cos(e.yaw) * 2.6; K.sound.play('land', 1, 0, .7); K.sound.play('jaw', .7, 0, .7); K.quake(1); K.dust(K.q.set(x, e.y, z), 14, 1.2, 4, 0xa9805a, 1); fall(K, x, e.y + 2.5, z, K.low ? 10 : 18, 4); B.bristles?.rise(0); }
    if (ev.type === 'phase') { B.bristles?.shake(); fall(K, e.x, e.y + 3, e.z, K.low ? 8 : 14, 3); }
  },
  // it lies down in its own leaves, and one tusk stays standing in the ground
  last(K, B, e, s, dt) {
    const { p } = K, t = s.end, on = (x, f) => { if (t >= x && s.beat < x) f(); }; B.bristles?.rise(0); B.bristles?.update(dt);
    on(.02, () => K.sound.play('cry', .55, 0, .75)); on(1.5, () => { K.sound.play('land', .9, 0, .7); K.quake(.6); fall(K, e.x, e.y + 2.4, e.z, K.low ? 14 : 24, 5); K.dust(K.q.set(e.x, e.y, e.z), 10, 1.4, 2.6, 0xa9805a, 1); }); on(2.3, () => K.sound.play('open', .6, 0, .9));
    if (t > 2) { const k = K.clamp((t - 2) / 1), y = K.ground(e.x, e.z, e.y), x = e.x + sin(e.yaw) * 2, z = e.z + cos(e.yaw) * 2; B.fade(1 - k); if ((s.drift = (s.drift || 0) - dt) < 0) { s.drift = .1; fall(K, e.x, y + .6, e.z, 1, 3.4); } for (let i = 0; i < 7; i++) { const u = i / 6; p.set(x + .55 * sin(u * 2.1), y + u * 1.15 * k, z + .25 * (1 - cos(u * 2))); K.orb(p, .2 * (1 - u * .72), i === 2 || i === 4 ? GOLD : 0xa8261f, k, .9); } K.orb(p.set(x + .3, y + .6, z), 1.1 * k, GOLD, .28 * k); }
    s.beat = t;
  },
} };
