// Donderwiek: a black bird of ten metres with a storm in its chest. Wings round it like a mantle; every great blow opens them first.
// Clips: 0 .. 1 is the warning (on the clock of the rules), 1 is the blow, what follows is how the weight comes to rest.
const FLY = { wf: -1, wt: 26, pitch: 40, np: -14, hp: -24, hfy: .28, hz: -.4, hfp: 40, tail: 16 };
const TALONS = { wf: -1.1, wt: 0, pitch: -18, np: 14, hp: -4, hfy: .1, hz: .3, hfp: -52, tail: -6 };
const REST = { up: 0, y: 0, fwd: 0, pitch: 0, wf: 0, w: 0, wt: 0, np: 0, hp: 0, hr: 0, lean: 0, twist: 0, yaw: 0, hfy: 0, hz: 0, hfp: 0, tail: 0, open: 0, jaw: 0, sq: 0, glow: 0 };
const clip = (dur, ...keys) => ({ dur, at: 1, blend: .16, mood: 'keen', keys: [...keys, [dur, REST, 'io']] });
// POSE: a blow from the ground is taken up at once, is at its largest a little past half and then stands still until it comes.
const still = (dur, ...keys) => { const wait = Object.fromEntries(keys.flatMap(k => Object.keys(k[1])).map(n => [n, 0])), top = Object.assign(wait, ...keys.filter(k => k[0] < .95).map(k => k[1])), soft = Object.fromEntries(Object.entries(top).map(([k, v]) => [k, v * .8])); return clip(dur, [.2, soft, 'out'], [.54, top, 'out'], [.88, top], ...keys.filter(k => k[0] >= .95)); };
const air = (up, dur) => clip(dur, [.2, { y: -.1, wf: -.7, w: 34, pitch: 8, np: 8 }, 'io'], [.34, { ...FLY, y: 0, up: up * .25, w: -24, pitch: 6 }, 'in'], [.5, { ...FLY, up: up * .8, w: 38 }, 'out'], [.62, { ...FLY, up, w: 6 }, 'io'], [.74, { ...FLY, up: up * .97, wf: -.6, w: 24, pitch: 64 }, 'io'], [.93, { ...TALONS, up: up * .22, w: 44, open: 1.1 }, 'in'],
  [1, { up: 0, y: -.12, pitch: 8, w: 16, hfy: 0, hz: 0, hfp: 0, np: 6, hp: 0, open: 1.2, sq: -.02, tail: 10 }, 'in'], [1.1, { y: -.2, pitch: 14, w: -10 }, 'out'], [1.35, { y: -.15, w: -14, open: .4, sq: 0 }, 'io']);
const talon = s => { const a = s > 0 ? 'hl' : 'hr', o = {}; const f = (y, z, p) => ({ [a + 'y']: y, [a + 'z']: z, [a + 'p']: p });
  return still(1.75, [.3, { y: -.03, lean: s * -9, twist: s * 14, wf: -.75, w: 20, np: 6, ...f(.1, -.04, 20) }, 'io'], [.8, { y: .02, lean: s * -13, twist: s * 24, wf: -1, w: 30, np: 12, hp: -6, open: .5, ...f(.27, .12, -46) }, 'out'], [1, { y: -.05, lean: s * 6, twist: s * -22, w: 6, pitch: 14, np: 16, hp: -8, open: 1, ...f(.03, .3, 14) }, 'in'], [1.16, { y: -.07, ...f(0, .24, 0), twist: s * -16 }, 'out'], [1.75, { ...f(0, 0, 0) }, 'io']); };

export default {
  tall: 10.4, room: 4, heart: ['chest', 0, -.15, 1.6], endTime: 3.7,
  clips: {
    over: air(.6, 2), // PERIL: over you, and down behind you
    wheel: { ...still(3, [.4, { y: -.1, pitch: 12, np: 20, hp: -10, wf: .2, w: -18, glow: 1 }, 'io'], [.85, { y: .05, pitch: -26, np: -16, hp: -4, wf: -1.25, w: 30, wt: 6, open: 1, glow: 2 }, 'out'], [1, { y: -.04, pitch: -12, w: -4, wt: 0, wf: -1.3, open: 1.7, jaw: 14, glow: 2.4 }, 'in'], [1.4, { w: 10, pitch: -15 }], [2, { w: -2, pitch: -12 }], [2.6, { w: 10, pitch: -15 }]) },
    pounce: air(.32, 1.8), 'swoop': air(.45, 1.9), 'plunge': air(.68, 2.1),
    claw: talon(-1), back: talon(1),
    spit: still(1.7, [.45, { y: -.03, pitch: -8, np: -8, hp: -10, wf: -.35, open: .2, glow: .4 }, 'io'], [.86, { np: -16, hp: -16, open: .55, glow: 1 }, 'out'], [1, { fwd: .04, pitch: 12, np: 16, hp: -6, open: 1.4, jaw: 12, wf: -.7, w: 12, glow: 1.4 }, 'in'], [1.2, { np: 10, open: .7 }]),
    lob: still(1.7, [.5, { np: -18, hp: -18, wf: -.5, w: 10, open: .8, glow: .7 }, 'io'], [1, { np: -22, hp: -20, wf: -.8, w: 26, open: 1.4, jaw: 10, glow: 1.2 }, 'out'], [1.2, { hr: 5 }], [1.32, { hr: -4 }]),
    line: still(1.7, [.5, { y: -.05, pitch: 6, np: 10, hp: -14, wf: -.4, glow: .6 }, 'io'], [.9, { np: 14, hp: -22, open: .4, wf: -.6, w: 10, glow: 1.2 }], [1, { np: 4, hp: -14, open: 1.4, jaw: 10, pitch: 2, w: 20, glow: 1.5 }, 'out'], [1.25, { open: .5 }]),
    thump: still(1.8, [.4, { y: -.06, wf: -.8, w: 24 }, 'io'], [.82, { y: .03, wf: -1.1, w: 46, pitch: -10, hp: 10 }, 'out'], [1, { y: -.13, w: -24, wt: 10, pitch: 10, open: 1, glow: 1 }, 'in'], [1.2, { y: -.15, w: -18 }, 'out']),
    gale: clip(2.1, [.3, { y: -.04, wf: -1, w: 10 }, 'io'], [.55, { w: 40, wt: -14, pitch: -14, np: 2 }, 'out'], [.7, { w: -4, wt: 10, pitch: -2 }, 'in'], [.92, { w: 48, wt: -18, pitch: -18, hp: 8 }, 'out'], [1, { w: 10, wt: 14, pitch: 6, open: 1.1 }, 'in'], [1.1, { w: -24, wt: 26, pitch: 14, fwd: .03 }, 'out'], [1.35, { w: 34, wt: -10, pitch: -6 }, 'io'], [1.52, { w: -18, wt: 20, pitch: 10 }, 'in']),
    hail: still(2.1, [.35, { y: -.06, np: 10, wf: -.6, w: 6 }, 'io'], [.7, { y: .02, wf: -1.15, w: 42, pitch: -16, np: -10, hp: -6, glow: .8 }, 'out'], [1, { w: -6, wt: 16, open: 1.3, pitch: 2 }, 'in'], [1.3, { w: 14, wt: 0 }]),
    flash: still(1.9, [.4, { y: -.1, pitch: 16, np: 12, hp: -26, wf: -.5, w: 14, tail: 20, glow: .5 }, 'io'], [.9, { y: -.13, pitch: 20, np: 12, hp: -30, wf: -.8, w: 24, open: .35, glow: 1.3 }], [1, { y: -.02, fwd: .05, pitch: 4, np: 4, hp: -16, open: 1.5, jaw: 14, w: 40, glow: 2 }, 'out'], [1.3, { open: .8, w: 20 }]),
    thunder: still(2.2, [.35, { y: -.08, wf: -.4, w: -8, np: 14 }, 'io'], [.75, { y: .03, pitch: -20, np: -6, hp: 26, wf: -1.15, w: 26, wt: -8, glow: 1.3 }, 'out'], [.93, { w: 34, pitch: -23, glow: 1.8 }], [1, { y: -.05, fwd: .06, pitch: -8, w: 4, wt: 18, hp: 6, open: 1.6, jaw: 16, glow: 2.4 }, 'in'], [1.45, { fwd: .03, glow: 1.6, w: 10 }]),
    storm: still(2.1, [.4, { y: -.07, np: 14, wf: -.2 }, 'io'], [.85, { y: .03, pitch: -18, np: -20, hp: -14, wf: -1.15, w: 34, open: 1.2, glow: 1.3 }, 'out'], [1, { y: -.08, w: -12, wt: 14, pitch: 4, np: -2, open: 1.7, jaw: 14, glow: 2 }, 'in'], [1.1, { hr: 4 }], [1.22, { hr: -4 }], [1.34, { hr: 3 }], [1.46, { hr: 0, w: 14 }]),
    final: clip(2.4, [.25, { y: -.12, w: -10, wf: -.3 }, 'io'], [.55, { up: .2, y: 0, wf: -1.2, w: 48, pitch: -16, hfy: .06, glow: 1.2 }, 'out'], [.88, { up: .5, w: 54, pitch: -24, np: -6, hp: 14, hfy: .1, hfp: 20, glow: 2 }, 'io'], [1, { up: 0, y: -.18, w: -26, wt: 8, pitch: 18, np: 4, hfy: 0, hfp: 0, open: 1.5, jaw: 14, glow: 2.4 }, 'in'], [1.15, { y: -.22 }, 'out'], [1.7, { y: -.18, w: -20, glow: .6 }]),
  },
  // the storm lies bare: it sits, wings spread out on the ground, breast up and open, its head aside
  bare: { dur: 2.6, blend: .22, mood: 'worried', hold: true, keys: [[.32, { y: -.22, pitch: -15, np: 6, hp: 14, hr: 16, wf: -1.05, w: -20, wt: -6, open: .8, glow: 1 }, 'out'], [.9, { y: -.2, pitch: -18, hr: 10, open: .35, w: -17 }], [1.5, { y: -.225, pitch: -14, hr: 18, open: .8, w: -21 }], [2.1, { y: -.2, pitch: -18, hr: 9, open: .35, w: -17 }], [2.6, { y: -.225, pitch: -14, hr: 16, open: .7, w: -21 }]] },
  daze: { dur: 2.2, blend: .12, mood: 'worried', hold: true, keys: [[.14, { fwd: -.05, pitch: -24, w: 30, wf: -.9, hr: 26, np: -12, open: 1.2 }, 'snap'], [.5, { fwd: -.08, y: -.23, pitch: -10, lean: 9, w: -20, wf: -1.05, hr: -18, np: 14, glow: 1.2 }, 'in'], [.95, { lean: -7, hr: 18, pitch: -14 }], [1.4, { lean: 5, hr: -14 }], [1.8, { lean: -3, hr: 10 }], [2.2, { lean: 0, hr: 4 }]] },
  shut: { dur: .7, blend: .2, mood: 'keen', keys: [[.2, { y: .01, wf: .2, pitch: 6, w: 4 }, 'out'], [.7, { y: 0, wf: 0, pitch: 0, w: 0 }]] },
  roar: { dur: 1.8, blend: .14, mood: 'keen', keys: [[.22, { y: -.09, np: 14, wf: .1 }, 'out'], [.5, { y: .03, pitch: -18, np: -10, hp: 0, open: 1.7, jaw: 16, wf: -1.2, w: 36, glow: 2 }, 'out'], [.62, { hr: 4 }], [.72, { hr: -4 }], [.82, { hr: 4 }], [.92, { hr: -3 }], [1.05, { hr: 2, w: 28 }], [1.25, { hr: 0, open: 1.4, w: 30, wf: -1.1 }], [1.8, REST, 'io']] },
  // it rears, the storm tears loose from its breast, and then all that weight comes down, wings out
  end: { dur: 4.2, blend: .14, mood: 'worried', hold: true, keys: [[.3, { fwd: -.05, y: .02, pitch: -26, np: -22, hp: -16, wf: -1.2, w: 40, open: 1.7, jaw: 16, glow: 2.4 }, 'out'], [.5, { hr: 6 }], [.7, { hr: -6 }], [.9, { hr: 5 }], [1.2, { pitch: -29, np: -26, w: 50, hr: 0, glow: 2.2, up: .05 }], [1.55, { up: 0, y: -.12, pitch: 0, np: 4, w: 14, glow: .6, open: .8 }, 'in'], [1.85, { y: -.31, pitch: 22, np: 30, hp: 0, w: -26, wt: 10, wf: -.85, open: 0, jaw: 0, glow: 0 }, 'in'], [2.05, { y: -.27, w: -20 }, 'out'], [2.35, { y: -.31, w: -26 }, 'in'], [3.2, { np: 34, lid: .7, hr: 5 }], [4.2, { np: 34, lid: .6, hr: 5, glow: -.1 }]] },

  see(K, B, e, s, dt, wind) {
    const { ink, p, q, r } = K, c = e.cue, id = c?.id, t = K.age, k3 = e.phase === 3 ? 1 : e.phase === 2 ? .45 : 0;
    // ---- where it comes down: the shadow of a bird, always there, also in broad light
    if (c?.move === 'dive' && c.marks[0] && !c.marks[0].started) { const m = c.marks[0], u = c.t / c.duration, g = .55 + .45 * u, R = m.range * g * 1.05, W = R * (2.5 - .8 * u); K.flat(m, e.yaw, [[0, R * 1.05], [R * .5, R * .5], [W, R * .3], [W * .92, -R * .1], [R * .6, -R * .3], [R * .35, -R * 1.1], [-R * .35, -R * 1.1], [-R * .6, -R * .3], [-W * .92, -R * .1], [-W, R * .3], [-R * .5, R * .5]], 0x0b1020, .34 + .34 * u, .3 + .34 * u); }
    // ---- the storm in its chest: a slit of light while it is shut, wide open when it lies bare
    const o = s.open, busy = c && wind < 1 ? wind : 0, live = Math.max(o, busy * .55, k3 * .35, s.roar > 0 ? .8 : 0); K.bone(p, B, 'chest', 0, -.15, 1.75);
    if (live > .03) { heart(K, p, live, t, o > .4, s.jolt); if (o > .4) { const w = (t * 1.6) % 1; ringTo(K, p, 2.7 - 1.6 * w, .16 * w, 0xfff0a0, w * o); } }
    // now and then a spark runs from the breast along a wing: more of them as it loses patience
    const rate = .5 + k3 * 5 + o * 4 + busy * 3; if ((s.spark = (s.spark || 0) - dt) < 0) { s.spark = .12 + Math.random() / rate; s.arc = { left: .13, side: Math.random() < .5 ? 'wl' : 'wr', n: 2 + (Math.random() * 3 | 0) }; }
    if (s.arc?.left > 0 && live > .08) { s.arc.left -= dt; K.bone(q, B, s.arc.side + s.arc.n); ink.bolt(p, q, t, 0x6fc8ff, .9, .5 + live * .5); }
    // ---- what it gathers before a blow
    if (busy && ['spit', 'line', 'flash', 'lob'].includes(id)) { K.bone(q, B, 'head', 0, -.1, 1.25); const z = K.smooth(wind), R = (id === 'flash' ? .95 : .5) * z; K.orb(q, R * 1.9, 0x3aa0ff, .5 * z); K.orb(q, R, 0xeaffff, .95 * z, .5 * z); for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * 5, l = (1 - (t * 1.7 + i * .2) % 1) * 2.6; r.set(q.x + Math.sin(a) * l, q.y + Math.cos(a * 1.7) * l * .6, q.z + Math.cos(a) * l); ink.stroke(r, u(q, r, .35), .1 * z, 0xbfe9ff, .8 * z, .1); } }
    if (busy && id === 'thunder') { for (let i = 0; i < 3; i++) { K.bone(q, B, (i % 2 ? 'wl' : 'wr') + (2 + (i + (t * 8 | 0)) % 3)); ink.bolt(q, p, t + i, 0x4fb4ff, busy, .9 * busy); } }
    if (busy && (id === 'gale' || id === 'swoop')) wind_(K, p, e, busy, t);
    if (busy && id === 'final') { ink.loop(e, .12, 1.2 + 3.4 * (1 - busy), .5, 0x6fc8ff, busy, t * 3, 5); ink.loop(e, .5, .9 + 2.4 * (1 - busy), .3, 0xf6e68d, busy, -t * 4, 4.4); for (const b of ['wl4', 'wr4']) { K.bone(q, B, b); ink.bolt(p, q, t, 0x4fb4ff, busy, busy * 1.3); } }
    // ---- what falls out of the sky: blades of black feather, each on its own mark
    if (c && (id === 'hail')) for (const m of c.marks) { const a = (c.t - (m.at - .42)) / .42; if (a > 0 && a < 1.02) blade(K, m, 13 * (1 - a) * (1 - a * .3), m.range); }
    if (c && (id === 'storm' || id === 'lob')) for (const m of c.marks) if (!m.started) { const a = K.clamp(c.t / m.at); q.set(m.x, K.ground(m.x, m.z, m.y) + .1, m.z); for (let i = 0; i < 3; i++) { r.set(q.x + Math.sin(t * 9 + i * 2.1) * m.range * .7, q.y + .5 + a, q.z + Math.cos(t * 8 + i * 2.1) * m.range * .7); if (a > .45) ink.bolt(q, r, t + i, 0x6fc8ff, a, .3); } }
    // ---- its weather: from the second part the wind goes round the nest, in the last one lightning comes with it
    s.storm += (k3 - s.storm) * Math.min(1, dt * .8);
    if (s.storm > .05) { const n = K.low ? 8 : 18, h = e.home || e; for (let i = 0; i < n; i++) { const a = i * 2.4 + t * (.5 + (i % 5) * .08), R = 13 + (i * 1.7) % 4.5, y = e.y + 1 + (i * 2.3) % 11; q.set(h.x + Math.sin(a) * R, y, h.z + Math.cos(a) * R); if (q.distanceTo(K.eye) < 7) continue; r.set(h.x + Math.sin(a - .2) * R, y - .35, h.z + Math.cos(a - .2) * R); ink.stroke(q, r, .13, i % 3 ? 0xa9bfe8 : 0x56659c, .5 * s.storm, .1); }
      if (e.phase === 3 && (s.far = (s.far ?? 1) - dt) < 0) { s.far = 1.3 + Math.random() * 1.6; const a = Math.random() * 6.28; s.strikes.push({ id: 'far', t: 0, life: .32, seed: Math.random() * 9, shape: { x: h.x + Math.sin(a) * 19, y: e.y, z: h.z + Math.cos(a) * 19, range: 1 } }); K.sound.play('thunder', .22, .25, .8); } }
    // ---- sounds that belong to the body
    if (c && s.said !== c) { s.said = c; K.sound.play(c.light ? 'call' : 'cry', c.light ? .4 : .62, 0, c.light ? .95 + Math.random() * .12 : 1); if (c.move === 'dive' || id === 'gale' || id === 'final') K.sound.play('wing', .6, c.duration * .3); if (id === 'thunder' || id === 'storm' || id === 'final') K.sound.play('charge', .5); }
    if (o > .4 && (s.hum = (s.hum || 0) - dt) < 0) { s.hum = .5; K.sound.play('crackle', .3 * o); }
  },
  // the blow itself reaches the ground
  lands(K, B, e, s, k) {
    const m = k.shape, id = k.id;
    if (m.move === 'dive') { K.dust(m, id === 'pounce' ? 9 : 14, m.range * .8, id === 'pounce' ? 3 : 5); K.quake(id === 'pounce' ? .35 : .8); K.sound.play('land', id === 'pounce' ? .55 : .95); for (let i = 0; i < 6; i++) K.feather(m, 5, i % 2 ? 0x20263c : 0x4a5890, 2.6, .55); k.life = .6; if (id === 'plunge') K.sound.play('thunder', .7); }
    else if (id === 'claw' || id === 'back') { K.dust(m, 5, 1, 2.4); K.quake(.25); K.sound.play('land', .4, 0, 1.3); k.life = .34; }
    else if (id === 'thump') { K.dust(m, 12, m.range * .7, 3.5); K.quake(.45); K.sound.play('land', .7); K.sound.play('wing', .5); }
    else if (id === 'gale') { k.life = .8; K.sound.play('wing', .9); K.quake(.15); }
    else if (id === 'final') { k.life = 1.3; K.dust(m, 16, 2.4, 7); K.quake(1); K.sound.play('land', 1); K.sound.play('thunder', .9); for (let i = 0; i < 14; i++) K.feather(m, 9, i % 2 ? 0x20263c : 0x4a5890, 3, .6); }
    else if (id === 'thunder') { k.life = .75; K.quake(.7); K.sound.play('thunder', .95); }
    else if (id === 'storm' || id === 'lob' || id === 'flash') { k.life = .42; K.quake(id === 'storm' ? .4 : .2); K.sound.play('thunder', id === 'lob' ? .4 : .65, 0, id === 'lob' ? 1.35 : 1.1); }
    else if (id === 'hail') { k.life = 1; K.dust(m, 4, .7, 1.6); K.quake(.2); K.sound.play('land', .4, 0, 1.6); }
    else if (id === 'line' || id === 'spit') { k.life = .36; K.sound.play('thunder', .32, 0, 1.6); }
  },
  strike(K, B, e, s, k, u) {
    const { ink, p, q, r } = K, m = k.shape, a = 1 - u, t = K.age + k.seed, id = k.id, gy = K.ground(m.x, m.z, m.y) + .1;
    if (id === 'far' || id === 'storm' || id === 'lob' || id === 'plunge') { q.set(m.x, gy, m.z); p.set(m.x + Math.sin(k.seed * 7) * 3, gy + 19, m.z + Math.cos(k.seed * 5) * 3); if (u < .75) ink.bolt(p, q, t, 0x3aa0ff, a, id === 'lob' ? 1.5 : 2.7); K.orb(q, m.range * (.8 + u), 0xbfe9ff, .75 * a * a); if (id !== 'far') { ink.loop(m, .12, m.range * (.4 + .8 * u), .4 * a + .05, 0xeaffff, a); for (let i = 0; i < 5; i++) { const y = i * 1.257 + k.seed, R = m.range * (.6 + u * .9); r.set(m.x + Math.sin(y) * R, gy, m.z + Math.cos(y) * R); ink.bolt(q, r, t + i, 0x4fb4ff, a * a, .5); } } }
    if (m.move === 'dive') { ink.loop(m, .15, m.range * (.5 + 1.1 * u), .55 * a + .05, 0xe6dcc4, .8 * a); crack(K, m, m.range * Math.min(1, .5 + u * 3) * 1.1, a, k.seed, id === 'plunge' ? 0x6fc8ff : 0x2a2622); }
    if (id === 'claw' || id === 'back') { const w = id === 'claw' ? 1 : -1; for (let i = -1; i < 2; i++) for (let j = 0; j < 7; j++) { const f = x => m.yaw + w * m.angle * .42 * (x * 2 - 1), x0 = j / 7, x1 = (j + 1) / 7, h = x => gy + 2.6 * (1 - x) * (1 - x) + .1; if (x1 > u * 3 + .3) continue; const R = m.range * (.72 + i * .13); q.set(m.x + Math.sin(f(x0)) * R, h(x0), m.z + Math.cos(f(x0)) * R); r.set(m.x + Math.sin(f(x1)) * R, h(x1), m.z + Math.cos(f(x1)) * R); ink.stroke(q, r, .34 * a * (.3 + x0), i ? 0xcfe0ff : 0xffffff, a, 1.15); } }
    if (id === 'thump') { ink.loop(m, .3, m.range * (.35 + .7 * u), .9 * a, 0xb9cdf6, .7 * a); ink.loop(m, .15, m.range * (.3 + .7 * u), .35 * a, 0xffffff, a); }
    if (id === 'gale') { const n = K.low ? 9 : 20; for (let i = 0; i < n; i++) { const f = ((i * .618) % 1) + u * 1.1 - .25, y = m.yaw + m.angle * (((i * .37) % 1) - .5) * .95; if (f < 0 || f > 1) continue; const R = m.range * f, R2 = Math.max(.3, R - 2.2), h = gy + .5 + (i % 4) * .55; q.set(m.x + Math.sin(y) * R, h, m.z + Math.cos(y) * R); r.set(m.x + Math.sin(y) * R2, h + .3, m.z + Math.cos(y) * R2); ink.stroke(q, r, .3 * (1 - f * .5), i % 3 ? 0xd9fff4 : 0x6f86c9, .8 * a, .05); if (i % 6 === 0 && u < .3) K.feather(q, 3, 0x2a3350, 1.6, .4, .4); } }
    if (id === 'thunder' || id === 'flash' || id === 'line') { const big = id === 'thunder' ? 3.6 : id === 'flash' ? 2 : 1.1; K.bone(p, B, id === 'thunder' ? 'chest' : 'head', 0, 0, 1.1); q.set(m.x + Math.sin(m.yaw) * 2.2, gy + .5, m.z + Math.cos(m.yaw) * 2.2); r.set(m.x + Math.sin(m.yaw) * m.range, gy + .4, m.z + Math.cos(m.yaw) * m.range); ink.stroke(p, q, big * .5 * a, 0x3aa0ff, .5 * a, 1.2); ink.stroke(q, r, big * .55 * a, 0x3aa0ff, .5 * a, .8); ink.stroke(p, q, big * .22 * a, 0xffffff, a, 1.1); ink.stroke(q, r, big * .24 * a, 0xffffff, a, .7); ink.bolt(p, q, t, 0x4fb4ff, a, big * .6); ink.bolt(q, r, t + 2, 0x4fb4ff, a, big * .6); K.orb(p, big * .8 * a, 0xdff6ff, .9 * a); K.orb(r, big * .9 * a, 0x9fdcff, .8 * a);
      if (id === 'thunder') for (let i = 1; i < 6; i++) { const x = i / 6, z = i % 2 ? 1 : -1; q.set(m.x + Math.sin(m.yaw) * m.range * x, gy, m.z + Math.cos(m.yaw) * m.range * x); r.set(q.x + Math.cos(m.yaw) * z * 1.7, gy + .1, q.z - Math.sin(m.yaw) * z * 1.7); ink.bolt(q, r, t + i, 0x6fc8ff, a, .7); } }
    if (id === 'spit') { const f = Math.min(1, u * 2.4); K.bone(p, B, 'head', 0, 0, 1.2); r.set(m.x + Math.sin(m.yaw) * m.range, gy + .6, m.z + Math.cos(m.yaw) * m.range); q.lerpVectors(p, r, f); K.orb(q, .95, 0x3aa0ff, .7 * a); K.orb(q, .5, 0xffffff, a, .5 * a); p.lerpVectors(p, q, .6); ink.bolt(p, q, t, 0x4fb4ff, a, .8); }
    if (id === 'hail') { if (u < .9) blade(K, m, 0, m.range, Math.min(1, a * 3)); if (u < .4) ink.loop(m, .12, m.range * (.4 + 1.6 * u), .3, 0xdfe8ff, 1 - u * 2.5); }
    if (id === 'final') { const R = m.range; const w = Math.min(12, 1 + 8.5 * k.t); if (w < 12) { const n = K.low ? 8 : 14; for (let i = 0; i < n; i++) { const y = i * 6.283 / n, y2 = y + 6.283 / n; q.set(m.x + Math.sin(y) * w, gy, m.z + Math.cos(y) * w); r.set(m.x + Math.sin(y2) * w, gy + .2, m.z + Math.cos(y2) * w); ink.bolt(q, r, t + i, 0x4fb4ff, 1 - u * .5, .75); } } ink.loop(m, .2, 3 * (1 - a * a) + 1, 1.2 * a, 0xeaffff, a); crack(K, m, 3.4, a, k.seed, 0x6fc8ff); }
  },
  cue(K, B, e, s, ev) {
    const { p } = K;
    if (ev.type === 'phase') { K.sound.play('roar', 1); K.sound.play('thunder', .8, .35); K.quake(.6); K.bone(p, B, 'chest', 0, 0, 1); for (let i = 0; i < 16; i++) K.feather(p, 8, i % 2 ? 0x20263c : 0x4a5890, 3, .6); s.strikes.push({ id: 'final', t: .2, life: .9, seed: 3, shape: { x: e.x, y: e.y, z: e.z, range: 6 } }); for (let i = 0; i < 3; i++) s.strikes.push({ id: 'far', t: -.12 * i, life: .4, seed: i + 1, shape: { x: e.x + Math.sin(i * 2.1) * 6, y: e.y, z: e.z + Math.cos(i * 2.1) * 6, range: 1 } }); }
    if (ev.type === 'weak') { K.sound.play('open', .7); K.sound.play('call', .45, .1, .8); }
    if (ev.type === 'weakhit') { K.bone(p, B, 'chest', 0, .15, 1.1); K.ink.burst(p, 0xfff0a0, ev.first ? 16 : 8, 1.7, 5); for (let i = 0; i < (ev.first ? 9 : 4); i++) K.feather(p, 5, i % 2 ? 0x20263c : 0x6c7fc4, 2.6, .5); K.sound.play('crack', ev.first ? .8 : .5, 0, .95 + Math.random() * .1); if (ev.first) K.quake(.3); }
    if (ev.type === 'shut') K.sound.play('wing', .4);
  },
  last(K, B, e, s, dt) {
    const { ink, p, q, r } = K, t = s.end, at = (x, f) => { if (t >= x && s.beat < x) f(); };
    K.bone(p, B, 'chest', 0, -.1, 1.6);
    at(.02, () => { K.sound.play('roar', 1, 0, .86); K.sound.play('charge', .7); K.quake(.5); for (let i = 0; i < 14; i++) K.feather(p, 8, i % 2 ? 0x20263c : 0x4a5890, 3.4, .6); });
    at(.45, () => { K.sound.play('thunder', 1); K.quake(1); }); at(1.05, () => { K.sound.play('thunder', .7, 0, .8); for (let i = 0; i < 12; i++) K.feather(p, 9, i % 3 ? 0x20263c : 0x6c7fc4, 4, .6, 2); });
    at(1.84, () => { K.sound.play('land', 1, 0, .8); K.quake(1); K.dust(e, 20, 3.2, 6.5, 0xd9ccb4, .9); for (let i = 0; i < 10; i++) K.feather(e, 8, 0x2a3350, 3.6, .55); }); at(2.35, () => { K.sound.play('land', .4, 0, 1.1); K.quake(.25); K.dust(e, 8, 3, 2.5); }); at(2.5, () => K.sound.play('home', .5));
    s.beat = t;
    const pull = K.smooth(t / .4) * (1 - K.smooth((t - 1.25) / .35));
    if (pull > .01) { heart(K, p, 1.25 * pull, K.age * 1.6, true, 1); // the storm goes home, straight up
      q.set(p.x, p.y + 26, p.z); const w = pull * (1.5 + .3 * Math.sin(t * 40)); ink.stroke(p, q, w * 2.2, 0x3aa0ff, .3 * pull, 1.9); ink.stroke(p, q, w, 0x9fdcff, .55 * pull, 1.5); ink.stroke(p, q, w * .4, 0xffffff, .95 * pull, 1.2); for (let i = 0; i < 3; i++) ink.bolt(p, q, K.age + i * 3, 0x4fb4ff, pull, 2.4);
      for (let i = 0; i < 26; i++) { const f = ((t * .9 + i / 26) % 1), R = (1 - f) * 5 * pull + .5, a = i * 2.4 + t * 7; q.set(p.x + Math.sin(a) * R, p.y - 3 + f * 20, p.z + Math.cos(a) * R); r.set(p.x + Math.sin(a - .4) * R, q.y - 1.1, p.z + Math.cos(a - .4) * R); ink.stroke(q, r, .2, i % 3 ? 0xbfe9ff : 0xfff0a0, .85 * pull, .05); } }
    const sky = K.clamp((t - 1.2) / 1.5); if (sky > 0 && sky < 1) { q.set(e.x, e.y + 21, e.z); ink.loop(q, 0, 2 + 26 * sky, 3.4 * (1 - sky) + .2, 0xcfeeff, .7 * (1 - sky)); }
    if (t > 1.84 && t < 2.6) { const u = (t - 1.84) / .76; ink.loop(e, .15, 2 + 9 * u, 1.1 * (1 - u) + .05, 0xe6dcc4, .8 * (1 - u)); }
    if (t > 2.1) { const a = Math.min(1, (t - 2.1) * 2) * Math.min(1, Math.max(0, 4.4 - t)); for (let i = 0; i < (K.low ? 8 : 16); i++) { const f = (t * .35 + i * .137) % 1, w = i * 2.4; q.set(e.x + Math.sin(w) * (2 + i * .28), e.y + .3 + f * 5, e.z + Math.cos(w) * (2 + i * .28)); K.orb(q, .13 * (1 - f) + .03, i % 2 ? 0xfff0a0 : 0xbfe9ff, a * Math.sin(f * 3.14), 0, 6); } }
  },
};
let T_; const u = (a, b, k) => (T_ ||= a.clone()).lerpVectors(b, a, k);
// A storm of the size of a door: a white heart, blue round it, arms that turn.
export function heart(K, p, k, t, open, jolt, deep = 0x2f8dff, light = 0x8fdcff) {
  const { ink, q, r } = K, R = (open ? .95 : .5) * (.35 + .65 * k) * (1 + .3 * jolt + .06 * Math.sin(t * 17));
  K.orb(p, R * 2.5, deep, .5 * k); K.orb(p, R * 1.25, light, .85 * k, .15 * k); K.orb(p, R * .62, 0xffffff, .98 * Math.min(1, k * 1.4), .7 * k);
  if (!open && k < .4) return;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const a = i * 1.571 + j * .42 - t * 5, b = a + .42, r0 = R * (.7 + j * .26), r1 = R * (.7 + (j + 1) * .26); side(K, q, p, Math.cos(a) * r0, Math.sin(a) * r0 * .85); side(K, r, p, Math.cos(b) * r1, Math.sin(b) * r1 * .85); ink.stroke(q, r, .2 * R * (1 - j / 5), j % 2 ? 0xfff0a0 : light, .9 * k * (1 - j / 6), .8); }
}
function side(K, o, p, x, y) { const c = K.view; o.copy(p).addScaledVector(c[0], x).addScaledVector(c[1], y); }
export function ringTo(K, p, R, w, col, a) { const { ink, q, r } = K; for (let i = 0; i < 20; i++) { const x = i * .3142, y = x + .3142; side(K, q, p, Math.cos(x) * R, Math.sin(x) * R); side(K, r, p, Math.cos(y) * R, Math.sin(y) * R); ink.stroke(q, r, w + .03, col, a, 1); } }
function wind_(K, p, e, k, t) { const { ink, q, r } = K; for (let i = 0; i < 10; i++) { const a = i * .63 + t * 4, R = 2.4 + (i % 3) * .9, y = e.y + 1 + (i * 1.3) % 6; q.set(e.x + Math.sin(a) * R, y, e.z + Math.cos(a) * R); r.set(e.x + Math.sin(a - .5) * R, y - .2, e.z + Math.cos(a - .5) * R); ink.stroke(q, r, .14, 0xd9fff4, .75 * k, .05); } }
// A flight feather as long as a door, hard as iron. h: metres above where it will stand.
function blade(K, m, h, R, a = 1) { const { ink, p, q, r, u, v } = K, g = K.ground(m.x, m.z, m.y) + h, l = 2.5, s = m.x * 3 + m.z; p.set(m.x, g - .1, m.z); q.set(m.x + Math.sin(s) * .5, g + l, m.z + Math.cos(s) * .5); r.lerpVectors(p, q, .55); side(K, u, r, .36, 0); side(K, v, r, -.36, 0); ink.quad(p, p, u, v, 0x1a2036, a, a); ink.quad(u, v, q, q, 0x39466f, a, a); ink.stroke(p, q, .07, 0xdfe8ff, a); if (h > .5) { r.copy(q).y += Math.min(5, h * .5); ink.stroke(q, r, .3, 0xbfd2ff, .5, .02); } }
export function crack(K, m, R, a, seed, col) { const { ink, q, r } = K; for (let i = 0; i < 9; i++) { const y = i * .698 + seed, b = y + Math.sin(i * 7 + seed) * .35; q.set(m.x + Math.sin(y) * R * .25, 0, m.z + Math.cos(y) * R * .25); r.set(m.x + Math.sin(b) * R * .65, 0, m.z + Math.cos(b) * R * .65); q.y = K.ground(q.x, q.z, m.y) + .08; r.y = K.ground(r.x, r.z, m.y) + .08; ink.stroke(q, r, .2, col, a * .9, .7); q.set(m.x + Math.sin(y - .1) * R, r.y, m.z + Math.cos(y - .1) * R); ink.stroke(r, q, .14, col, a * .9, .05); } }
// the way of a paw through the air: from high to across, claws side by side
export function bow(K, m, u, a, deep, light, w = 1, n = 3) { const { ink, q, r } = K, gy = K.ground(m.x, m.z, m.y) + .1; for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const f = x => m.yaw + w * m.angle * .46 * (x * 2 - 1), x0 = j / 8, x1 = (j + 1) / 8, h = x => gy + 2.2 * (1 - x) * (1 - x) + .15; if (x1 > u * 3 + .3) continue; const R = m.range * (.95 - i * .13); q.set(m.x + Math.sin(f(x0)) * R, h(x0), m.z + Math.cos(f(x0)) * R); r.set(m.x + Math.sin(f(x1)) * R, h(x1), m.z + Math.cos(f(x1)) * R); ink.stroke(q, r, .5 * a * (.3 + x0), i % 2 ? light : deep, a * .9, 1.15); ink.stroke(q, r, .16 * a * (.3 + x0), 0xffffff, a, 1.15); } }
