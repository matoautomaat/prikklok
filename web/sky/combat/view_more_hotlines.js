// 60 Hot Lines in the picture. You stand still; the lines do the travelling. Ticks: 0 the point of the blade sinks to the ground, it glows from dark to white · 14 one pull along the ground,
// a burning seam runs away from you · 52 eight curved strokes, drawn by hand in molten light, one after another, each from another side; they hang as glowing wire · 116 silence ·
// the blade goes home, standing · 128 its click: they tighten to white · then snap one after another, every 3 ticks, the last one (149) heavy · cracks cool white, red, black.
// When and where: rt_does_hotlines.js; the lens: FILM in spell_scene.js; dusk: eclipse() in look.js with an orange glow round the horizon (dome); sound: sound_more_hotlines.js.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, BONES } from './spell_pose.js';
import { createBurst } from './spell_burst.js';
import { warned } from './spell_sky.js';
import { beats } from './rt_does_hotlines.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max, exp, hypot, floor, sqrt } = Math, TAU = PI * 2, K = 1 / 60, R = SPELLS[60], { over: OVER, clench: CLENCH, peak: PEAK } = beats(R);
const DARK = 0x1c0703, RED = 0xb01c04, EDGE = 0xf0480a, HOT = 0xffa030, WHITE = 0xfff4d8, SOOT = 0x0c0605;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (n, a, b) => smooth((n - a) / (b - a));
export const snapAt = i => (CLENCH + i * R.snap) * K; // seconds from the first tick
const blend = (a, b, k) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round(mix(a >> s & 255, b >> s & 255, clamp(k))) << s; return o; };

// ------------------------------------------------------------ the body: upright, a painter, not a runner
//            blade       right arm      chest          weight         left arm
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26];
const LOW = [-1.9, -.95, -1.35, -.85, .95, -.62, .3, .06, .03, .2, -.05, .5, -.3, .55], PULLED = [.9, -.75, .75, -.62, 1, .5, .26, -.04, -.03, .16, .1, .9, -.5, .5];
const WAIT = [-1.2, -.3, -1, -.45, .9, -.25, -.02, .02, .01, .05, 0, .5, -.4, .6], OPEN = [2.4, -.25, 1.1, -.3, .72, .34, .04, 0, 0, .07, 0, .95, -.72, .4], SHUT = [2.6, -.45, 1.18, -.52, .34, .4, .1, 0, 0, .09, 0, .88, -.72, .33];
POSE[60] = (row, a, t) => {
  const n = t / K; set(row, LOW, span(n, 0, 13)); set(row, PULLED, span(n, 17, 38)); // the point on the ground, and one long pull past your feet
  if (n >= R.draw - 6 && n < OVER + 4) { const q = max(0, n - R.draw + 4), i = min(R.strokes - 1, floor(q / R.each)), u = smooth((q - i * R.each) / 6), s = i % 2 ? 1 : -1, up = .25 + .75 * noise(i * 3 + 1);
    set(row, [mix(1.25, -1.35, u) * s, mix(.1, up, u), mix(.85, -.95, u) * s, mix(-.25, up * .7, u), .96, mix(.32, -.36, u) * s, -.04, .03 * s, 0, .07, .03, .5, -.15, .75], span(n, R.draw - 6, R.draw)); }
  set(row, WAIT, span(n, OVER - 2, OVER + 5)); set(row, OPEN, span(n, OVER + 4, OVER + 11)); set(row, SHUT, span(n, OVER + 11, CLENCH)); // the point finds the sheath, and home it goes: click
  if (n > CLENCH && n < PEAK) row[7] += .012 * sin(n * 2.1); row[7] -= .16 * span(n, PEAK - 1, PEAK + 3) * (1 - span(n, PEAK + 8, PEAK + 24)); /* the last one is felt in the back */ set(row, HOME, span(n, R.busy - 20, R.busy));
};
BONES[60] = (B, a, t, w, q) => { // eyes on the seam; and at the click the head goes down
  const n = t / K, look = w * span(n, 6, 14) * (1 - span(n, 34, 46)), nod = w * span(n, OVER + 8, CLENCH) * (1 - span(n, PEAK + 10, PEAK + 28)); q.turn(B.head, q.X, .24 * look + .2 * nod);
};

const PTS = 30;
export default { ids: [60], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), grip = V(), tip = V(), show = createBurst(kit);
  const free = [], line = () => free.pop() || { hold: [], base: Array.from({ length: PTS }, V), at: Array.from({ length: PTS }, V) }, pen = Array.from({ length: PTS + 1 }, V), haze = Array.from({ length: PTS }, V), seam = Array.from({ length: 26 }, V);
  let lines = [], cracks = [], on = null, dusk = 0;
  const shake = k => { if (!kit.reduced) kit.cam?.kick?.(13 + k); };
  const ember = (p, up = 1) => kit.fly({ cell: 'dot', at: p, v: c.set((noise(kit.age * 91) - .5) * .5, .35 + noise(kit.age * 57) * .7 * up, (noise(kit.age * 73) - .5) * .5), life: 1.1, size: .055, to: .015, edge: EDGE, core: HOT, add: .85, g: -.35 });
  const spark = (p, x, y, z, size = .07, life = .45) => kit.fly({ cell: 'dot', at: p, v: c.set(x, y, z), life, size, to: .02, edge: EDGE, core: WHITE, add: .85, g: 9, long: .045 });
  const crack = (x, y, z, r, life = 1.5) => { if (cracks.length > 9) cracks.shift(); cracks.push({ x, y, z, r, life, t: 0, turn: noise(x * 3 + z) * TAU }); };

  // Dusk: dark violet above, a glow just over the land. A ring round the lens, so it has no edge whichever way the lens turns.
  const ringed = (r, y0, y1, f0, f1) => { const e = kit.camera.position, m = 12; for (let i = 0; i < m; i++) { const u = i / m * TAU, v = (i + 1) / m * TAU; kit.quad('line', a.set(e.x + sin(u) * r, y0, e.z + cos(u) * r), b.set(e.x + sin(v) * r, y0, e.z + cos(v) * r), c.set(e.x + sin(v) * r, y1, e.z + cos(v) * r), d.set(e.x + sin(u) * r, y1, e.z + cos(u) * r), .4, .6, f0, f1, .49, .51); } };
  function dome(k, y) { kit.style(0x120818, 0x120818, .8 * k, 0); ringed(27, y + 1, y + 11, 0, .8); ringed(27, y + 11, y + 70, .8, 1); kit.style(0xff5a10, 0xff5a10, .3 * k, .9); ringed(26, y - 3, y + 1.5, 0, 1); ringed(26, y + 1.5, y + 9, 1, 0); }

  // ---- one stroke: a bent line through everybody it is for, in the order in which they stand along it
  function begin(ev, F) {
    const i = ev.n - 1, w = i * 2.39996 + ev.yaw + .7, X = sin(w), Z = cos(w), l = line(); l.i = i; l.t = 0; l.gone = -1; l.hold.length = 0; l.seed = i * 7.3 + 1; l.X = X; l.Z = Z; l.side = i % 2 ? 1 : -1;
    for (const id of ev.targets) { const e = kit.byId(id); if (e) l.hold.push({ id, e, x: e.x, y: 0, z: e.z, size: 1 }); }
    if (!l.hold.length) { free.push(l); return; }
    const far = o => o.x * X + o.z * Z; l.hold.sort((p, q) => far(p) - far(q)); lines.push(l); shape(l); // where it begins: a splash of light
    for (let j = 0; j < (kit.low ? 3 : 6); j++) spark(l.at[0], (noise(j + l.seed) - .5) * 4, 1 + noise(j * 3 + l.seed) * 2, (noise(j * 5 + l.seed) - .5) * 4);
  }
  // Its points, worked out anew every picture: it goes along when a giant moves. Between the bodies a soft bend, at both ends a curl of the wrist.
  function knot(l, j, out) {
    const n = l.hold.length, first = l.hold[0], last = l.hold[n - 1], s = l.side; let h = l.hold[clamp(j - 2, 0, n - 1)];
    const off = (noise(l.seed + h.id.length + j) - .5) * h.wide * .5; out.set(h.x - l.Z * off, h.y + (noise(l.seed * 3 + j) - .5) * h.high * .5, h.z + l.X * off);
    if (j < 2) { h = first; const k = 2 - j, r = h.wide * .6; out.set(h.x - l.X * (r + 1.25 * k) - l.Z * s * (.62 * k * k), h.y + (l.i % 4 - 1) * .42 * k + .1 * k, h.z - l.Z * (r + 1.25 * k) + l.X * s * (.62 * k * k)); }
    if (j > n + 1) { h = last; const k = j - n - 1, r = h.wide * .6; out.set(h.x + l.X * (r + 1.15 * k) - l.Z * s * .75 * k * k, h.y + ((l.i + 2) % 4 - 1) * .4 * k + .12 * k * k, h.z + l.Z * (r + 1.15 * k) + l.X * s * .75 * k * k); }
    return out;
  }
  const k0 = V(), k1 = V(), k2 = V(), k3 = V();
  function shape(l) {
    for (const h of l.hold) { const e = h.e; if (e.hp > 0 || !h.y) { kit.chest(a, e); h.x = a.x; h.y = a.y; h.z = a.z; h.wide = min(4, kit.broad(e) * 2); h.high = min(3, kit.tall(e)); } }
    const m = l.hold.length + 4, low = kit.p.y + .14;
    for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1) * (m - 1), j = min(m - 2, floor(u)), f = u - j; knot(l, max(0, j - 1), k0); knot(l, j, k1); knot(l, j + 1, k2); knot(l, min(m - 1, j + 2), k3);
      const f2 = f * f, f3 = f2 * f, o = l.at[i]; for (const q of ['x', 'y', 'z']) o[q] = .5 * (2 * k1[q] + (k2[q] - k0[q]) * f + (2 * k0[q] - 5 * k1[q] + 4 * k2[q] - k3[q]) * f2 + (3 * k1[q] - k0[q] - 3 * k2[q] + k3[q]) * f3); if (o.y < low) o.y = low; }
  }
  const body = u => .3 + .7 * sqrt(sin(PI * clamp(u * .94 + .03))); // thick in the middle, thin where the hand lifts
  function wire(l, dt, F) {
    l.t += dt; shape(l); const now = on ? on.n : PEAK, at = CLENCH + l.i * R.snap, snap = on ? now >= at : l.gone >= 0, tight = on ? span(now, CLENCH - 2, CLENCH + 4) : 1, heavy = l.i === R.strokes - 1;
    if (snap && l.gone < 0) { l.gone = 0; broke(l, heavy); } if (l.gone >= 0) l.gone += dt;
    const long = heavy ? .34 : .22; if (l.gone > long) return false;
    const big = 1 + .28 * max(0, l.hold[0].wide - 1.4), seen = clamp(l.t / .12), end = seen * (PTS - 1), m = min(PTS, floor(end) + 1), cool = clamp((l.t - .12) / .55), white = max(1 - cool, tight), hum = (.012 + .03 * tight) * (l.gone < 0 ? 1 : 0);
    if (tight > 0) for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1); a.copy(l.at[0]).lerp(l.at[PTS - 1], u); l.at[i].lerp(a, .16 * tight); l.at[i].y += hum * sin(kit.age * 95 + i * 1.9 + l.i); }
    if (l.gone < 0) {
      let n = m; for (let i = 0; i < m; i++) pen[i].copy(l.at[i]); if (m < PTS) { pen[m].copy(l.at[m - 1]).lerp(l.at[m], end - floor(end)); n = m + 1; } if (n < 2) return true;
      const w = mix(1.5, .68, cool) * (1 - .3 * tight) * big, glow = blend(HOT, WHITE, white), rim = blend(EDGE, HOT, tight * .8);
      if (!kit.low || cool >= 1) if (tight < .5 && l.i % 2 === 0) { for (let i = 0; i < n; i++) haze[i].copy(pen[i]).setY(pen[i].y + .2 + .07 * sin(kit.age * 7 + i * .8 + l.i)); kit.style(EDGE, HOT, .1, .8).ribbon('line', haze, n, () => .7); } // hot air above it
      kit.style(SOOT, DARK, .8, 0).ribbon('line', pen, n, u => .34 * w * body(u)); // dark edges
      kit.style(rim, glow, 1, .72).ribbon('line', pen, n, u => .2 * w * body(u) * (1 + .22 * sin(u * 31 + l.seed + kit.age * 5))); kit.style(glow, blend(HOT, WHITE, .5 + white), 1, .7).ribbon('line', pen, n, u => .075 * w * body(u));
      if (seen < 1) { kit.style(HOT, WHITE, 1, .9).board('dot', pen[n - 1], .62); for (let j = 0; j < (kit.low ? 1 : 2); j++) spark(pen[n - 1], (noise(kit.age * 71 + j) - .5) * 3, noise(kit.age * 37 + j) * 2, (noise(kit.age * 53 + j) - .5) * 3); }
      else if (tight < .1 && noise(kit.age * 13 + l.i * 5) > (kit.low ? .965 : .93)) { const p = l.at[floor(noise(kit.age * 29 + l.i) * PTS)]; if (noise(kit.age * 41) > .45) ember(p); else kit.fly({ cell: 'dot', at: p, v: c.set(0, -.2, 0), life: .7, size: .1, to: .04, edge: EDGE, core: WHITE, add: .8, g: 7, floor: kit.p.y + .04, long: .03 }); } // a drop falls from it
      return true;
    }
    // snapped: from the middle both halves whip outward, up and away, and burn out
    const o = l.gone / long, out = 1 - (1 - o) * (1 - o), k = 1 - o * o, w = (heavy ? 2.3 : 1.45) * big;
    for (const s of [-1, 1]) { const half = PTS / 2; for (let i = 0; i < half; i++) { const q = s < 0 ? half - 1 - i : half + i, u = i / (half - 1), g = l.at[q]; pen[i].set(g.x + s * l.X * out * (2.6 - 1.7 * u) - l.Z * s * sin(u * 5 + o * 5) * out * .5, g.y + out * (1.2 - u) * .8 + sin(u * 7 + o * 9) * .22 * out, g.z + s * l.Z * out * (2.6 - 1.7 * u) + l.X * s * sin(u * 5 + o * 5) * out * .5); }
      kit.style(blend(HOT, EDGE, o * 1.4), blend(WHITE, HOT, o), k, .85, .5 * o).ribbon('line', pen, half, u => .22 * w * (1.1 - u * .8) * min(1, u * 5)); kit.style(HOT, WHITE, k, .9, .3 * o).ribbon('line', pen, half, u => .08 * w * (1 - u * .8) * min(1, u * 5)); }
    return true;
  }
  function broke(l, heavy) {
    const n = l.hold.length; shake(heavy ? 9 : 1.2 + .25 * l.i);
    l.hold.forEach((h, j) => { if (j > 3 && !heavy) return; a.set(h.x, h.y, h.z); kit.tint(h.e, HOT, .5); kit.fly({ cell: 'star', at: a, life: heavy ? .26 : .14, size: (heavy ? 1.6 : .8) * (1 + .2 * h.wide), to: (heavy ? 2.4 : 1.2) * (1 + .2 * h.wide), edge: EDGE, core: WHITE, add: .75 });
      for (let i = 0; i < (heavy ? 7 : 3) - (kit.low ? (heavy ? 3 : 1) : 0); i++) { const q = i * 2.399 + l.i, v = heavy ? 4.2 : 3; spark(a, sin(q) * v, 1.6 + 3 * noise(i + l.i), cos(q) * v, .1, .5); }
      if (heavy || l.i % 3 === 0) crack(h.x, kit.ground(h.x, h.z, h.e.y || 0), h.z, (heavy ? 1.25 : .7) * (1 + h.wide * .4)); });
    if (heavy && n) { const list = on?.hit?.length ? on.hit : l.hold.map(h => h.id); let k = 0; for (const id of list) { const e = kit.byId(id); if (!e) continue; show.mark(60, e, 1); if (k++ < 3) show.open(60, { x: e.x, y: e.y || 0, z: e.z }, 1 + min(2, kit.broad(e)), { h: 2.6, mark: null, bits: 5, life: .8, flash: .16 }); if (!l.hold.some(h => h.id === id)) crack(e.x, kit.ground(e.x, e.z, e.y || 0), e.z, 1.3 * (1 + kit.broad(e) * .5)); } }
  }
  // ---- the ground: cracks that are white, then red, then black, and gone
  function floors(dt, calm) {
    for (let i = cracks.length; i--;) { const q = cracks[i]; q.t += dt; const u = q.t / q.life; if (u >= 1.25) { cracks.splice(i, 1); continue; } const r = q.r * (1 - exp(-q.t * 22)), end = clamp((1.25 - u) / .3);
      kit.style(SOOT, SOOT, .75 * end * calm, 0).flat('t_crack', q.x, q.y, q.z, r * 1.07, q.turn, .055); const heat = clamp(1 - u); if (heat > 0) { const rim = blend(DARK, EDGE, heat * 1.7), core = heat > .55 ? blend(HOT, WHITE, (heat - .55) / .45) : blend(RED, HOT, heat / .55); kit.style(rim, core, min(1, heat * 2) * calm, .72).flat('t_crack', q.x, q.y, q.z, r, q.turn, .07); kit.style(EDGE, HOT, .38 * heat * heat * calm, .9).flat('glow', q.x, q.y, q.z, r * 1.15, 0, .06); } }
  }
  function burn(n, calm) { // the seam that runs away from the point of the blade
    const p = kit.p, run = span(n, 17, 46), k = calm * (1 - span(n, PEAK + 6, PEAK + 50)); if (run <= 0 || k <= .01) return; const X = sin(on.yaw), Z = cos(on.yaw), far = on.reach * .92, heat = clamp(1 - (n - 46) / 130), m = max(2, Math.ceil(run * 25) + 1); let e = 0;
    for (let i = 0; i < m; i++) { const u = min(run, i / 25), f = .55 + u * far, s = (sin(u * 9 + on.seed) * .34 + sin(u * 23) * .09) * (.25 + u), x = p.x + X * f - Z * s, z = p.z + Z * f + X * s; if (!kit.solid(x, z, p.y)) break; seam[i].set(x, kit.ground(x, z, p.y) + .07, z); e = i + 1; } if (e < 2) return;
    kit.style(SOOT, DARK, .8 * k, 0).ribbon('line', seam, e, u => .62 * (1.05 - u * .6)); kit.style(blend(RED, EDGE, heat), blend(HOT, WHITE, heat), k, .75).ribbon('line', seam, e, u => .36 * (1.05 - u * .6) * (.85 + .15 * sin(u * 40 - kit.age * 9)));
    if (run < 1) { kit.style(EDGE, WHITE, 1, .9).board('dot', seam[e - 1], .8); spark(seam[e - 1], (noise(kit.age * 9) - .5) * 3, 2 + noise(kit.age * 5) * 2, (noise(kit.age * 7) - .5) * 3, .09); }
    const tongues = kit.low ? 7 : 12, fire = k * clamp(1.25 - (n - 40) / 90); if (fire > .05) for (let i = 0; i < tongues; i++) { const q = floor((i + .5) / tongues * 25); if (q >= e) break; const h = (.34 + .3 * noise(i * 3)) * fire * (.8 + .3 * sin(kit.age * 13 + i * 2)); kit.style(EDGE, HOT, .85, .7, .25 + .2 * noise(i + floor(kit.age * 9))).stand(i % 2 ? 'flame' : 'flame2', seam[q], h * .7, h * 1.5, sin(kit.age * 5 + i) * .08); }
  }
  function blade(n) { // dark, red, orange, white; at the end it cools again
    const heat = span(n, 2, 24) * (1 - span(n, OVER + 8, CLENCH)); if (heat < .02) return; const has = kit.blade(grip, tip); if (!has) { kit.palm(grip, 'r'); tip.copy(grip); }
    if (has) { kit.style(blend(DARK, EDGE, heat * 1.5), blend(RED, WHITE, heat), min(1, heat * 1.6), .7).beam('line', grip, tip, .1 + .1 * heat, .13 + .12 * heat); if (n < 48 && noise(kit.age * 31) > .5) ember(d.copy(grip).lerp(tip, noise(kit.age * 17))); }
    kit.style(EDGE, HOT, .7 * heat, .85).board('glow', tip, .55 + .35 * heat); kit.light(EDGE, .75 * heat, tip, .1); if (n > 15 && n < 40) spark(tip, (noise(kit.age * 3) - .5) * 4, 1.5 + noise(kit.age * 8) * 2.5, (noise(kit.age * 6) - .5) * 4, .08);
  }
  function click(n) { const k = span(n, CLENCH - 2, CLENCH + 1) * (1 - span(n, PEAK, PEAK + 12)); if (k < .02) return; kit.palm(a, 'l'); kit.style(EDGE, WHITE, k, .85).board('glow', a, .5 * k + .1); kit.light(HOT, .8 * k, a, .15 * k); }
  return {
    event(ev, F) {
      if (ev.skill !== 60) return; const s = ev.stage;
      if (s === 'start') { for (const l of lines) free.push(l); lines = []; on = { n: R.wind, yaw: ev.yaw, reach: ev.reach || R.reach[0], hit: null, seed: noise(ev.at.x + ev.at.z) * 6, act: F.hero.action }; }
      if (s === 'pulse') begin(ev, F); if (s === 'peak' && on) on.hit = ev.targets;
      if (s === 'break') { on = null; for (const l of lines) free.push(l); lines = []; }
    },
    step(F, dt, H) {
      const act = H.action?.skill === 60 ? H.action : null; kit.as(60); if (on) { if (act) on.n = act.t / K; else on.n += dt / K; if (on.n > R.busy + 30) on = null; }
      const n = act ? act.t / K : on ? on.n : 0, want = on ? span(n, 10, 46) * (1 - span(n, PEAK + 4, PEAK + 40)) : 0, calm = warned(F) ? .3 : 1; dusk += (want - dusk) * min(1, dt * 14); if (!on && dusk < .01) dusk = 0;
      if (dusk > .01) { const p = kit.p; kit.look?.eclipse?.(.95 * dusk, 0); if (!kit.reduced) dome(dusk, p.y);
        if (on) kit.style(EDGE, HOT, .3 * dusk * calm, .85).flat('glow', p.x + sin(on.yaw) * 2, p.y, p.z + cos(on.yaw) * 2, on.reach * .8, 0, .06); /* the glow from below */ }
      if (act) { blade(n); click(n); } if (on) burn(n, calm); floors(dt, calm); for (let i = lines.length; i--;) if (!wire(lines[i], dt, F)) free.push(lines.splice(i, 1)[0]);
      if (on && n > R.draw && n < CLENCH && !kit.reduced && noise(kit.age * 19) > (kit.low ? .72 : .5)) { const w = noise(kit.age * 3.7) * TAU, r = 1.5 + noise(kit.age * 5.1) * 4; ember(a.set(kit.p.x + sin(w) * r, kit.p.y + .1, kit.p.z + cos(w) * r), 1.6); }
      kit.as(60); show.step(dt);
    },
    get on() { return on; }, get lines() { return lines; },
    clear() { for (const l of lines) free.push(l); lines = []; cracks = []; on = null; dusk = 0; show.clear(); }, dispose() {},
  };
} };
