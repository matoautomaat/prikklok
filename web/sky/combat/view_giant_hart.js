// Bellhart in the real-time fight: its own clips on the clock of the rules (0..1 the sign, 1 the blow), its bells, and the leaves it ends in.
// The bows, cracks, dust and light round a blow are those of the other giants (view_giant_four.js: giant). Rules: rt_bellhart.js.
import { giant } from './view_giant_four.js';
import { TOLL } from './rt_bellhart.js';
import { HART, lands, strike } from './view_autumn.js'; // AUTUMN
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2, GOLD = 0xffc24a, PALE = 0xfff1c0, LEAF = [0xe2742c, 0xf2a93b, 0xc24a26, 0xf7d27a];
const FLIP = new Set(['yaw', 'lean', 'ny', 'nr', 'hy', 'hr', 'twist', 'taily']), other = keys => keys.map(([t, p, e]) => [t, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, FLIP.has(k) ? -v : v])), e]);
const clip = (dur, keys, blend = .16) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
// head low, one side of the antlers high: that is where you go
const SWEEP = [[.22, { np: -10, z: -.04, y: .02 }, 'io'], [.62, { np: 34, hp: 14, ny: 26, hr: 44, nr: 10, lean: 6, yaw: 9, y: -.06, pitch: 7, z: -.05, tail: 26 }, 'io'], [.88, { ny: 30, hr: 46 }], [1, { ny: -26, hy: -14, hr: 24, yaw: -12, np: 36, fwd: .06, z: .04 }, 'in'], [1.2, { ny: -38, yaw: -15, hr: 14 }, 'out'], [1.55, { ny: -30, np: 28 }]];
const CLIPS = {
  antlers: clip(2.1, SWEEP), antlers2: clip(2.1, other(SWEEP)),
  // one hoof scrapes, the crown comes down until it points at you, and then nothing moves any more: a third of a second
  gore: clip(2.3, [[.14, { np: -14, hp: -8, y: .02 }, 'out'], [.34, { np: 30, hp: 30, fry: .14, frz: .1, frp: 40, y: -.04, pitch: 4, tail: 30 }, 'io'], [.44, { fry: 0, frz: -.14 }, 'in'], [.54, { fry: .12, frz: .06 }], [.66, { fry: 0, frz: -.12, z: -.12, y: -.11, pitch: 11, np: 40, hp: 34, ear: -34 }, 'in'], [.98, { z: -.13 }], [1, { frz: 0, z: 0, y: -.02, pitch: 3 }, 'in'], [1.9, { np: 36, hp: 28 }]]),
  // the forefoot goes up, high, and stays there
  stomp: clip(1.95, [[.3, { np: 8, fry: .12, frp: 24, lean: -3 }, 'io'], [.62, { pitch: -19, fry: .46, frz: .17, frp: 64, np: 4, hp: 14, y: .05, lean: -5, tail: -12, ear: 20 }, 'io'], [.88, { fry: .49, pitch: -21 }], [1, { pitch: 8, fry: 0, frz: .12, frp: 0, np: 16, y: -.08, lean: 0, sq: -.05 }, 'in'], [1.2, { y: -.05, sq: 0 }, 'out']]),
  ...HART, // AUTUMN
  nip: clip(1.6, [[.5, { np: 18, hp: 22, z: -.06, y: -.03, ear: -20 }, 'io'], [.85, { np: 22 }], [1, { np: 6, hp: -8, fwd: .06, y: 0 }, 'in'], [1.2, { np: -2 }, 'out']], .12),
};
const base = giant('bellhart', { room: 3.6, h: 7.4, tall: 8, tint: [GOLD, PALE, 0xcdbb95], heart: ['neck', 0, .02, .16], size: 1.35, voice: 1.12, down: 2.2, steps: true, map: () => CLIPS });
const say = { antlers: ['swish', .8], gore: ['scrape', .8], stomp: ['hoof', .4], peal: ['snort', .5], knell: ['scrape', .9], nip: ['snort', .35] };
export default { bellhart: { ...base,
  build(A) { base.build.call(this, A); this.clips = CLIPS; this.end = { dur: 3.9, blend: .3, hold: true, mood: 'closed', keys: [[.35, { np: -14, hp: -8, y: .02, hr: 6 }, 'out'], [1.0, { np: 10, hr: -3, pitch: 5, y: -.08, fz: .08 }, 'io'], [2.2, { y: -.24, pitch: 10, np: 46, hp: 24, hr: 0, fz: .12, hz: .05, tail: -14 }, 'io'], [3.9, { y: -.27, np: 50, hp: 26 }]] }; },
  cover: .13, ahead: .08, // a narrow head: it only goes thin when it is really before you, the crown is what you read
  pick: c => (c.id === 'antlers' && c.raise < 0 ? 'antlers2' : c.id),
  see(K, B, e, s, dt, wind) {
    base.see(K, B, e, s, dt, wind); const { ink, p, q } = K, b = B.bells, c = e.cue; if (!b) return;
    if (c && s.voiced !== c) { s.voiced = c; const v = say[c.id]; if (v) K.sound.play(v[0], v[1]); if (!c.light) { b.ring('l', .5); b.ring('r', .5); } }
    for (const k of ['l', 'r']) if (!(e.mute?.[k] > 0) && !b.has(k)) b.whole(k); // it grew back, or the fight began anew
    // the free side of a sweep: a pale curve on the ground, from the first moment on
    if (c?.id === 'antlers' && wind < 1) { const m = c.marks[0], g = m.gap; if (g) { const n = 7, a = min(1, wind * 4), pts = [[0, 0]]; for (let i = 0; i <= n; i++) { const y = g.yaw - g.angle / 2 + g.angle * i / n; pts.push([sin(y) * m.range * .92, cos(y) * m.range * .92]); } K.flat(m, 0, pts, 0xbff5d6, .06 * a, .34 * a); b.at(p, c.raise > 0 ? 'l' : 'r'); K.orb(p, .7 + .3 * sin(K.age * 14), 0xbff5d6, .5 * a); } }
    // a ring on its way: it fills from the edge inward and goes off when it is full; a thread of light says which bell it is
    for (const t of e.tolls || []) { const u = K.clamp(t.t / t.at), n = K.low ? 20 : 30, y = K.ground(t.x, t.z, t.y) + .1; q.set(t.x, y, t.z); ink.loop(q, .06, t.range, .16 + .12 * u, GOLD, .55 + .45 * u); ink.loop(q, .06, t.range * (1 - u) + .1, .5, PALE, .5 + .4 * u); for (let i = 0; i < n; i += 2) { const a = i * TAU / n + K.age * .6; p.set(t.x + sin(a) * t.range, y + .1 + .5 * u, t.z + cos(a) * t.range); K.orb(p, .13 + .1 * u, GOLD, .7, 0, 6); } b.at(p, t.toll); q.y += .3; ink.stroke(p, q, .08 + .1 * u, GOLD, .25 + .35 * u, .3); K.orb(p, .5 + .7 * u, GOLD, .7 * u); if (u > .8 && !t.rung) { t.rung = true; b.ring(t.toll, 1.4); } }
    if (e.knee > 0) { K.bone(p, B, 'fl2'); if (p.y < e.y + 3) { const w = (K.age * 1.6) % 1; ink.loop(q.set(p.x, e.y, p.z), .1, .5 + 1.3 * w, .3 * (1 - w), PALE, .8 * (1 - w)); } }
  },
  lands(K, B, e, s, k) { if (!k.shape.toll && lands(K, B, e, s, k)) return; if (k.shape.toll) { k.id = 'toll'; k.toll = true; k.life = .8; k.move = 'blast'; K.sound.play('toll', 1, 0, k.shape.toll === 'l' ? 1 : .8); K.quake(.5); B.bells?.ring(k.shape.toll, 1); return; } base.lands(K, B, e, s, k); if (e.cue?.id === 'stomp') { K.sound.play('hoof', 1, 0, .9); B.bells?.ring('l', 1.2); } },
  strike(K, B, e, s, k, u) { if (strike(K, k, u)) return; if (!k.toll) return base.strike(K, B, e, s, k, u); const { ink, q } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y); for (let i = 0; i < 3; i++) { const v = K.clamp(u * 1.4 - i * .16); q.set(m.x, y, m.z); if (v > 0) ink.loop(q, .15 + i * .7 + u, TOLL.range * (.3 + .75 * v), .5 * a, i % 2 ? PALE : GOLD, a * (1 - i * .22)); } q.set(m.x, y + .6, m.z); K.orb(q, TOLL.range * .6 * (1 + u), PALE, .5 * a * a); },
  cue(K, B, e, s, ev) {
    base.cue(K, B, e, s, ev); const b = B.bells, { p } = K;
    if (ev.type === 'bell') { b?.at(p, ev.side); K.ink.burst(p, GOLD, 16, 2, 6); b?.loose(ev.side, e.y, () => K.sound.play('toll', .35, 0, 1.6)); K.sound.play('clank', 1); K.quake(.4); }
    if (ev.type === 'knee') { K.sound.play('land', .7, .2, 1.1); K.dust(e, 10, 1.4, 3); }
    if (ev.type === 'regrow') { b?.whole(ev.side); K.sound.play('open', .5, 0, 1.2); }
  },
  // the crown sinks, the bell that still hangs sounds once, and what lay there is leaves
  last(K, B, e, s, dt) {
    const { ink, p, q } = K, t = s.end, on = (x, f) => { if (t >= x && s.beat < x) f(); }, b = B.bells, side = b?.has('l') ? 'l' : 'r';
    on(.02, () => { K.sound.play('cry', .7, 0, .9); K.dust(e, 8, 2, 3); }); on(2.1, () => { K.sound.play('land', .6, 0, .9); K.quake(.4); K.dust(e, 14, 2.4, 4); }); on(2.55, () => { K.sound.play('toll', 1, 0, .9); b?.ring(side, 1.2); });
    if (t > 2.55 && t < 3.6) { const u = (t - 2.55) / 1.05; b?.at(p, side); q.set(e.x, e.y, e.z); ink.loop(q, .2, 2 + 15 * u, 1 - u, PALE, .8 * (1 - u)); K.orb(p, 1 + 3 * u, GOLD, .7 * (1 - u)); }
    if (t > 2.7) { const k = K.clamp((t - 2.7) / 1.1); B.fade(1 - k); s.fly = (s.fly || 0) + dt * (K.low ? 26 : 44) * (k < 1 ? 1 : 0); while (s.fly > 1) { s.fly--; const a = random() * TAU, r = random() * 1.5; K.bone(p, B, ['hips', 'spine', 'chest', 'neck', 'head'][random() * 5 | 0]); p.x += sin(a) * r; p.z += cos(a) * r; p.y += random() - .3; K.feather(p, 3.2, LEAF[random() * 4 | 0], 2.6, .36, 1.5); } }
    s.beat = t;
  },
} };
