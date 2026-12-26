// Pearl Croaker in the real-time fight: its clips on the clock of the rules (0..1 the sign, 1 the blow), its throat, its beads and its tongue.
// Bows, cracks, dust and light are those of the other giants (view_giant_four.js: giant). Rules: rt_croaker.js.
import { giant } from './view_giant_four.js';
import * as W from './view_waters.js'; // WATERS: the blows of its three acts
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2, DEEP = 0x3f9fb8, PALE = 0xf3fbff, PEARL = 0xfff1f6, ROSE = 0xe0707f, DROP = [0x8fd9ea, 0xe6fbff, 0xbfe6d8];
const clip = (dur, keys, blend = .14) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
const CLIPS = {
  // twice up, each time higher, and then its head snaps down over its throat
  beads: clip(1.7, [[.1, { y: -.05, sq: -.05, np: 5 }, 'io'], [.3, { y: .02, sq: .05, np: -9, pitch: -5 }, 'out'], [.48, { y: -.04, sq: -.04, np: 2, pitch: 0 }, 'io'], [.82, { y: .05, sq: .08, np: -15, hp: -8, pitch: -9 }, 'out'], [.94, { y: .055 }], [1, { y: -.02, np: 5, hp: 4, pitch: 3, open: 1.2, sq: -.03, fwd: .03 }, 'in'], [1.3, { open: .9 }]]),
  // it leans back, its eyes on you, and its mouth is there
  tongue: clip(1.6, [[.3, { z: -.07, np: -6, y: -.03 }, 'io'], [.66, { z: -.1, pitch: -5, np: -12, hp: -5, sq: -.04 }, 'io'], [.9, { z: -.1 }], [1, { z: .05, pitch: 4, np: 5, hp: 0, open: 1.5, fwd: .05, sq: .03 }, 'in'], [1.18, { open: 1.2 }]]),
  // low, lower, and off
  pondfall: clip(1.9, [[.2, { y: -.08, sq: -.08, np: 4 }, 'io'], [.42, { y: -.13, sq: -.13, np: 8, pitch: 4 }, 'io'], [.56, { y: .04, sq: .13, np: -8, pitch: -14, fly: .06, fry: .06, hfy: .02 }, 'out'], [.8, { sq: .05, pitch: 0 }], [1, { y: -.11, sq: -.16, pitch: 4, np: 6, fly: 0, fry: 0, hfy: 0 }, 'in'], [1.25, { y: -.04, sq: .02 }, 'out'], [1.45, { y: -.08, sq: -.05 }]]),
  thump: clip(1.4, [[.45, { y: .05, sq: .08, pitch: -7 }, 'io'], [.85, { y: .06 }], [1, { y: -.1, sq: -.12, pitch: 2 }, 'in'], [1.15, { y: -.03, sq: 0 }, 'out']], .1),
};
const base = giant('croaker', { room: 3.9, h: 3.6, tall: 4, tint: [DEEP, PALE, 0x9fc4c0], heart: ['head', 0, -.24, .26], size: 1.05, low: .7, voice: 1.35, down: 1.9, steps: true, map: () => CLIPS });
const wave = w => (w < .46 ? .62 * sin(PI * min(1, w / .44)) : max(0, min(1, (w - .46) / .4))) || 0; // how full the throat is: twice, the second time to the end
export default { croaker: { ...base,
  build(A) { base.build.call(this, A); this.clips = { ...CLIPS, ...W.CLIPS.croaker }; this.end = { dur: 3.4, blend: .3, hold: true, mood: 'closed', keys: [[.3, { np: -12, y: .03, sq: .05 }, 'out'], [.9, { y: -.06, np: 4, sq: -.05, hr: 5 }, 'io'], [1.9, { y: -.15, np: 12, hp: 12, hr: 0, sq: -.08 }, 'io'], [3.4, { y: -.18, np: 14, hp: 14 }]] }; },
  cover: .2, ahead: .15,
  see(K, B, e, s, dt, wind) {
    base.see(K, B, e, s, dt, wind); W.see(K, B, e, s, wind); const { ink, p, q, r } = K, b = B.throat, c = e.cue, m = e.spit;
    if (b) { b.set(c?.id === 'beads' && wind < 1 ? wave(wind) * (e.gulps ? .72 : 1) : m ? .35 + .2 * m.left : 0); b.slack(e.weak > 0 ? 1 : 0); b.update(dt);
      if (c?.id === 'beads' && wind < 1) { b.at(p); const k = b.full; K.orb(p, 1 + 1.3 * k, PALE, .32 * k); if (!s.swell || s.swell.c !== c) s.swell = { c, n: 0 }; if (s.swell.n < 1 && wind > .06 || s.swell.n < 2 && wind > .48) { s.swell.n++; K.sound.play('gulp', .5 + .25 * s.swell.n, 0, s.swell.n > 1 ? 1.25 : 1); } } }
    // the beads: slow, bright, each with a tail, and under it the ring that closes when it comes down
    for (const d of e.beads || []) {
      if (!d.lips) { K.bone(p, B, 'jaw', 0, .25, 1.75); d.lips = [p.x, p.y, p.z]; } // for the picture only: it leaves from its lips, wherever the rules put its middle
      const u = K.clamp(d.t / d.at), y1 = K.ground(d.x, d.z, d.y) + .2, [x0, y0, z0] = d.lips, at = (o, v) => o.set(x0 + (d.x - x0) * v, y0 + (y1 - y0) * v + 1.7 * sin(PI * v), z0 + (d.z - z0) * v);
      at(p, u); at(q, max(0, u - .16)); ink.stroke(p, q, .42, DEEP, .5, .05); K.orb(p, .78, DEEP, .6); K.orb(p, .46, PEARL, 1, .85); r.set(p.x - .1, p.y + .16, p.z); K.orb(r, .15, 0xffffff, 1);
      q.set(d.x, y1 - .1, d.z); ink.loop(q, .06, d.range, .14, PALE, .45 + .4 * u); ink.loop(q, .06, d.range * (1 - u) + .05, .2, PEARL, .35 + .5 * u);
    }
  },
  lands(K, B, e, s, k) {
    if (!k.shape.bead && W.lands(K, e, s, k)) return;
    if (k.shape.bead) { k.id = 'bead'; k.bead = true; k.move = 'blast'; k.life = .6; K.sound.play('plop', .8, 0, .9 + .12 * (k.shape.bead - 1)); K.quake(.25); q3(K, k.shape); return; }
    if (e.cue?.id === 'beads') { k.gone = true; k.life = .05; return; }
    base.lands(K, B, e, s, k); if (e.cue?.id === 'pondfall') { K.sound.play('plop', 1, 0, .6); q3(K, k.shape, 9); } if (e.cue?.id === 'tongue') { k.life = .34; K.sound.play('swish', .5, 0, 1.5); }
  },
  strike(K, B, e, s, k, u) {
    if (k.gone || W.strike(K, k, u)) return; const { ink, p, q, r } = K, m = k.shape;
    if (k.id === 'tongue') { K.bone(p, B, 'jaw', 0, 0, 1.1); const f = u < .4 ? u / .4 : 1 - (u - .4) / .6; q.set(m.x + sin(m.yaw) * m.range, e.y + .9, m.z + cos(m.yaw) * m.range); r.lerpVectors(p, q, f); ink.stroke(p, r, .34, ROSE, 1, 1); ink.stroke(p, r, .12, 0xffc4c4, .9, 1); K.orb(r, .42, ROSE, 1, .8); return; }
    if (k.bead) { const a = 1 - u, y = K.ground(m.x, m.z, m.y); q.set(m.x, y, m.z); ink.loop(q, .1, m.range * (.3 + .75 * u), .5 * a, PALE, a); ink.loop(q, .3 + u, m.range * (.2 + .5 * u), .3 * a, DEEP, .8 * a); for (let i = 0; i < (K.low ? 6 : 9); i++) { const t = i * TAU / 9 + k.seed, d = m.range * (.3 + .6 * u), h = 1.6 * sin(min(1, u * 1.2) * PI); r.set(m.x + sin(t) * d, y + .1 + h, m.z + cos(t) * d); K.orb(r, .14 * a + .03, i % 2 ? PALE : DROP[0], a, 0, 6); } q.y = y + .3; K.orb(q, m.range * (.5 + .5 * u), PALE, .5 * a * a); return; }
    base.strike(K, B, e, s, k, u);
  },
  cue(K, B, e, s, ev) {
    if (ev.type === 'impact' && ev.shape?.bead) return; base.cue(K, B, e, s, ev); const b = B.throat, { p } = K;
    if (ev.type === 'spit') { b?.kick(); b?.at(p); p.y += .5; K.ink.burst(p, PALE, 7, .7, 3); K.sound.play('spit', .6, 0, .95 + .1 * ev.n); }
    if (ev.type === 'gulp') { b?.kick(); b?.at(p); K.ink.burst(p, PEARL, 16, 1.4, 5); K.sound.play('gulp', 1, 0, .7); }
  },
  // it sinks into its water, rings go out, and one wet pearl stays shining for a moment
  last(K, B, e, s, dt) {
    const { ink, p, q } = K, t = s.end, on = (x, f) => { if (t >= x && s.beat < x) f(); }; B.throat?.set(0); B.throat?.slack(t < 1.2 ? 1 : 0); B.throat?.update(dt);
    on(.02, () => { K.sound.play('cry', .55, 0, 1.3); }); on(1.7, () => { K.sound.play('plop', 1, 0, .55); q3(K, e, 10); }); on(2.3, () => K.sound.play('open', .6, 0, 1.3));
    if (t > 1.7) { const y = K.ground(e.x, e.z, e.y) + .1; for (let i = 0; i < 3; i++) { const u = (t - 1.7 - i * .35) / 1.5; if (u > 0 && u < 1) { q.set(e.x, y, e.z); ink.loop(q, .05, .6 + 6 * u, .22 * (1 - u), PALE, .8 * (1 - u)); } } const k = K.clamp((t - 1.9) / 1); B.fade(1 - k); p.set(e.x + sin(e.yaw) * 1.2, y + .45 + .1 * sin(t * 3), e.z + cos(e.yaw) * 1.2); K.orb(p, .85 * k, PALE, .35 * k); K.orb(p, .3 * k, PEARL, k, .85 * k); }
    s.beat = t;
  },
} };
function q3(K, at, n = 5) { K.dust(at, n, 1, 2.6, 0xcfeef2, 1); for (let i = 0; i < n; i++) { K.v.set(at.x, K.ground(at.x, at.z, at.y) + .3, at.z); K.feather(K.v, 4, DROP[random() * 3 | 0], .9, .16, 1.6); } }
