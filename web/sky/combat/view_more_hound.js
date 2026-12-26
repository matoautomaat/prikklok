// 57 Hound of the Deep in the picture: your short dance and the stamp, the dark, the black five-sided sign of the five elements that runs out from your heel, the floor
// that breaks, the hound (hound_body.js), its beam and the line that burns on. When and where: rt_does_hound.js; the lens: spell_scene.js; the sound: sound_more_hound.js.
import { clamp, smooth, mix, noise, cell, blob } from './spell_kit.js';
import { POSE, BONES } from './spell_pose.js';
import { createAir, warned } from './spell_sky.js';
import { createHound, createNight, TIMES as N } from './hound_body.js';
const { sin, cos, atan2, PI, min, max, exp, hypot } = Math, TAU = PI * 2, K = 1 / 60;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (n, a, b) => smooth((n - a) / (b - a)), bump = (n, a, b) => sin(clamp((n - a) / (b - a)) * PI);
const LAVA = 0xff5a12, HOT = 0xffe9a8, BLACK = 0x0a0508, SMOKE = 0x140d12;

// ------------------------------------------------------------ the dance: a turn on one foot, arms up like a flame, the heel, the hand on the floor
//            blade        right arm      chest          weight          left arm
const HOME = [0, .5,  .3, -.5, .25,  -.19, .14, .02,  .012, .06, 0,  .4, -.4, .26];
POSE[57] = (row, a, t) => {
  const n = t / K;
  set(row, [-1.2, -.6, -.75, -.55, .55, -.5, .2, .06, 0, .16, -.04, -.5, -.5, .5], span(n, 0, 9)); // winds up, arms across
  set(row, [-1.7, .1, -1.5, .1, 1, .3, -.1, 0, .03, -.02, 0, 1.5, .1, 1], span(n, 9, 17)); // wide open in the turn
  set(row, [-.5, 1.35, -.35, 1.35, 1, 0, -.24, 0, .05, -.04, -.02, .35, 1.4, 1], span(n, 20, 33)); // both arms sweep up, you stand tall
  set(row, [-1.3, -.2, -1.05, -.2, .85, 0, .3, -.04, 0, .14, .05, 1.05, -.2, .85], span(n, 38, 43)); // the heel comes down, the arms with it
  set(row, [-1.9, .1, -1.5, .12, .9, .3, .86, 0, 0, .36, .1, .12, -1.2, 1], span(n, 47, 58)); // the flat of your hand on the floor
  if (n > 58 && n < 80) row[7] += .012 * sin(n * 1.7);
  set(row, [-.6, .3, -.75, .25, .8, -.3, .06, 0, .02, .05, 0, .15, .35, 1], span(n, 74, 90)); // up again, your open hand sends it on
  set(row, HOME, span(n, 94, 108));
};
BONES[57] = (B, a, t, w, q) => {
  const n = t / K, round = w > .5 ? smooth((n - 7) / 23) * TAU : 0, knee = w * (bump(n, 6, 32) * .55 + span(n, 24, 35) * (1 - span(n, 38, 42))), low = w * span(n, 46, 58) * (1 - span(n, 74, 90));
  if (round && round < TAU) q.turn(B.hips, q.Y, round);
  if (knee > .01) { q.turn(B.thigh_l, q.X, -1.15 * knee); q.turn(B.shin_l, q.X, 1.35 * knee); q.turn(B.foot_l, q.X, .45 * knee); } // the other leg drawn up, then it strikes
  if (low > .01) { B.hips.position.y -= .13 * low; q.turn(B.thigh_l, q.X, -.75 * low); q.turn(B.shin_l, q.X, .72 * low); q.turn(B.thigh_r, q.X, .3 * low); q.turn(B.shin_r, q.X, 1.25 * low); q.turn(B.foot_r, q.X, .5 * low); q.turn(B.head, q.X, -.5 * low); }
};

// ------------------------------------------------------------ the marks: the sign, its five characters (drawn, so every phone has them), a stone
const five = r => Array.from({ length: 5 }, (_, i) => [sin(i / 5 * TAU) * r, -cos(i / 5 * TAU) * r]);
cell('hound-sign', 192, 192, (g, w) => { // middle grey = black on the floor, white = the glow
  const shape = r => { g.beginPath(); five(r).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](w / 2 + x, w / 2 + y)); g.closePath(); }, line = (r, l, a = 1) => { shape(r); g.lineWidth = l; g.strokeStyle = `rgba(255,255,255,${a})`; g.stroke(); };
  g.lineJoin = 'miter'; g.fillStyle = 'rgb(118,118,118)'; shape(w * .492); g.fill(); line(w * .47, 3.4); line(w * .425, 1.3); line(w * .235, 2); g.lineCap = 'butt'; g.lineWidth = 1.6; g.strokeStyle = '#fff';
  five(1).forEach(([x, y], i, l) => { g.beginPath(); g.moveTo(w / 2 + x * w * .235, w / 2 + y * w * .235); g.lineTo(w / 2 + x * w * .27, w / 2 + y * w * .27); g.stroke(); const [u, v] = l[(i + 1) % 5]; for (let k = 1; k < 8; k++) { const q = k / 8, X = mix(x, u, q), Y = mix(y, v, q); g.beginPath(); g.moveTo(w / 2 + X * w * .425, w / 2 + Y * w * .425); g.lineTo(w / 2 + X * w * (k % 2 ? .404 : .39), w / 2 + Y * w * (k % 2 ? .404 : .39)); g.stroke(); } });
  five(w * .335).forEach(([x, y]) => { g.beginPath(); g.arc(w / 2 + x, w / 2 + y, w * .073, 0, TAU); g.fillStyle = 'rgb(118,118,118)'; g.fill(); g.stroke(); });
});
const SIGNS = [[ // wood, fire, earth, metal, water: strokes on a sheet of ten
  'M1 3.6H9M5 .8V9.4M4.8 3.8Q3.6 6.6 1 8.2M5.2 3.8Q6.4 6.6 9 8.2'], ['M2.4 3Q2.6 4.6 1.8 5.8M7.8 2.8Q7.2 4.6 6.2 5.4M5 .8Q5.2 6.4 1.4 9.2M5 4.6Q6 7.8 8.8 9.2'], ['M2 4H8M5 1V9M1 9H9'], ['M5 .6Q3.6 3 .8 4.6M5 .6Q6.4 3 9.2 4.6M3 4.4H7M2 6.4H8M5 4.4V9.2M3 7.2L3.6 8.6M7 7.2L6.4 8.6M1 9.3H9'], ['M5 .8V9Q4.6 9.4 3.6 8.8M1.2 3.4H3.8Q3.2 6.4 1 8M8.6 2.2Q7.2 4 5.4 4.6M5.2 4.2Q6.6 7 9.2 8.2']].map(l => l[0]);
SIGNS.forEach((d, i) => cell('hound-' + i, 40, 40, (g, w) => { g.scale(w / 10, w / 10); g.lineWidth = .95; if (typeof Path2D !== 'undefined') g.stroke(new Path2D(d)); }));
cell('hound-stone', 32, 32, (g, w) => { g.fillStyle = 'rgb(125,125,125)'; g.beginPath(); [[4, 13], [11, 3], [22, 4], [29, 14], [25, 27], [12, 29]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); g.lineWidth = 2; g.beginPath(); g.moveTo(9, 24); g.lineTo(15, 16); g.lineTo(24, 18); g.stroke(); });
cell('hound-lava', 64, 256, (g, w, h) => { for (let i = 0; i < 46; i++) { const y = i / 46 * h, r = w * (.2 + .13 * noise(i)); for (const o of [-h, 0, h]) blob(g, w / 2 + (noise(i + 9) - .5) * w * .3, y + o, r, .5, .1); } for (let i = 0; i < 9; i++) { g.lineWidth = 1 + 2 * noise(i + 4); g.strokeStyle = 'rgba(255,255,255,.5)'; const x = w * (.3 + .4 * noise(i + 70)), y = noise(i + 31) * h, l = h * .22; for (const o of [-h, 0, h]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + 4 * (noise(i) - .5), y + o + l); g.stroke(); } } }); // the skin of the beam: its top fits on its bottom

// One hound with all that belongs to it, from its beginning to the last ember. kit: spell_kit.js; a friend's is the same without the lens and the dark (echo/mates_hound.js has its own ink).
export default { ids: [57], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), from = V(), to = V(), air = createAir(kit), seams = Array.from({ length: 11 }, () => Array.from({ length: 5 }, V)), trail = []; let body = null, night = null, s = null, scar = [];
  const spark = (p, v, size = .2, life = .7, more = {}) => kit.fly({ cell: 'dot', at: p, v, life, size, to: .03, edge: LAVA, core: HOT, add: .75, g: 7, long: .05, ...more });
  const shake = k => { if (!kit.reduced) kit.cam?.kick?.(k); };
  const dust = (n, r, v, big, dark = 0x4a3a36) => { for (let i = 0; i < n; i++) { const w = i / n * TAU + noise(i), g = s.big; kit.fly({ cell: 'puff', at: a.set(s.x + sin(w) * r, s.y + .25, s.z + cos(w) * r), v: b.set(sin(w) * v, .7 + noise(i + 3), cos(w) * v), life: .7 + .4 * noise(i), size: .6 * g, to: big * g, edge: dark, core: 0xa8806a, add: .08, alpha: .55, drag: 3 }); } };
  const stones = (n, r, up) => { for (let i = 0; i < n; i++) { const w = i * 2.399 + s.n, q = r * (.5 + .6 * noise(i + s.n)); kit.fly({ cell: 'hound-stone', at: a.set(s.x + sin(w) * q, s.y + .1, s.z + cos(w) * q), v: b.set(sin(w) * 2.2, up * (.6 + .6 * noise(i * 3 + 1)), cos(w) * 2.2), life: .8 + .3 * noise(i), size: (.16 + .26 * noise(i + 5)) * s.big, to: .1, edge: 0x1c1416, core: 0xff7a24, add: 0, g: 11, spin: 9 * (noise(i) - .5), floor: s.y + .06 }); } };

  // Where the beam touches the floor when it looks this way: as far as whoever stands there, else a good way off.
  function reach(yaw) { let far = 0, all = 0; for (const q of s.marks) { const o = atan2(sin(q.yaw - yaw), cos(q.yaw - yaw)), k = exp(-o * o * 9) + 1e-4; far += q.far * k; all += k; } return all ? far / all : 6; }
  function sign(n) {
    const g = s.big, open = span(n, N.stamp || 42, 62), shut = span(n, N.sink + 14, N.gone + 6), r = 2.65 * g * (.12 + .88 * open) * (1 - shut); if (open <= 0 || shut >= 1) return; const p = s.heel, x = mix(p.x, s.x, open), z = mix(p.z, s.z, open), y = s.y, spin = s.yaw + s.age * .22 + (1 - open) * 2.4 + shut * 2;
    const hot = .75 + .25 * sin(s.age * 5) + .5 * bump(n, N.crack - 4, N.crack + 16);
    kit.style(LAVA, HOT, .5 * open * (1 - shut) * hot, .8).flat('glow', x, y, z, r * 1.65, 0, .04); kit.style(BLACK, LAVA, .97, 0).flat('hound-sign', x, y, z, r, spin, .06); kit.style(0x000000, HOT, .5 * hot, 1, .62).flat('hound-sign', x, y, z, r, spin, .075);
    for (let i = 0; i < 5; i++) { // the characters light up, one after the other
      const on = span(n, 50 + i * 5, 56 + i * 5) * (1 - shut); if (on <= 0) continue; const w = spin - i / 5 * TAU + PI, q = r * .68; /* the picture lies with its top away from z */ a.set(x + sin(w) * q, 0, z + cos(w) * q);
      kit.style(LAVA, HOT, on, .8).flat('hound-' + i, a.x, y, a.z, r * .105 * (1 + .5 * bump(n, 50 + i * 5, 62 + i * 5)), w + PI, .09); kit.style(LAVA, HOT, .55 * on * (1 + bump(n, 50 + i * 5, 64 + i * 5)), .9).flat('glow', a.x, y, a.z, r * .26, 0, .08);
      if (!kit.low || i % 2 === 0) { a.y = kit.ground(a.x, a.z, y); kit.style(LAVA, HOT, .5 * on * (1 - span(n, 100, 130)), .9).stand('streak', a, r * .13, (1.4 + sin(s.age * 6 + i) * .25) * g); }
    }
  }
  function cracks(n) { // the floor breaks: lines that run out from the middle, with light under them
    const on = span(n, N.crack - 6, N.crack + 12), cool = 1 - span(n, N.gone - 6, N.gone + 40); if (on <= 0 || cool <= 0) return; const m = kit.low ? 7 : 11;
    for (let i = 0; i < m; i++) {
      const w = i / m * TAU + noise(i + s.seed) * .5, l = (2.4 + 2.1 * noise(i * 5 + s.seed)) * s.big * on; for (let j = 0; j < 5; j++) { const q = .5 * s.big + l * j / 4, o = w + (noise(i * 9 + j + s.seed) - .5) * .5 * j / 4, x = s.x + sin(o) * q, z = s.z + cos(o) * q; seams[i][j].set(x, kit.ground(x, z, s.y) + .09, z); }
      for (let j = 1; j < 5; j++) { const p = seams[i][j - 1], q = seams[i][j], k = cool * (1 - j * .14), wide = .3 * s.big * (1 - j / 6); a.set(q.z - p.z, 0, p.x - q.x).normalize().multiplyScalar(wide / 2); kit.style(LAVA, HOT, k, .75); kit.quad('line', b.copy(p).sub(a), c.copy(p).add(a), d.copy(q).add(a), to.copy(q).sub(a)); }
    }
  }
  function hole(n, dt) { // the lava it stands in
    const on = span(n, N.crack + 4, N.crack + 22) * (1 - span(n, N.sink + 18, N.gone + 4)); if (on <= 0) return; const g = s.big, r = 1.75 * g * on, y = s.y;
    kit.style(0xd8300a, HOT, on, .35).flat('glow', s.x, y, s.z, r * 1.5, 0, .1); kit.style(LAVA, HOT, .9 * on, .55).flat('ring', s.x, y, s.z, r * 1.12, s.age * .7, .12);
    if (n > N.up - 12) { const m = kit.low ? 6 : 10, k = on * (.55 + .6 * bump(n, N.up - 8, N.up + 26) + .2 * span(n, N.beam - 6, N.beam)); for (let i = 0; i < m; i++) { const w = i / m * TAU + s.age * .3, q = r * 1.02, f = (s.age * 1.9 + noise(i)) % 1; a.set(s.x + sin(w) * q, y + .05, s.z + cos(w) * q); kit.style(LAVA, HOT, .85 * k * (1 - f * f), .7, .5 * f).stand('flame' + ['', 2, 3][i % 3], a, .75 * g, (.6 + 1.1 * f * k + .5 * noise(i)) * g, sin(w) * .2); } }
    if (dt && noise(s.age * 31) > (kit.low ? .72 : .5)) { const w = noise(s.age * 17) * TAU; spark(a.set(s.x + sin(w) * r, y + .1, s.z + cos(w) * r), b.set(sin(w), 2.5 + 2.4 * noise(s.age * 7), cos(w)), .18 * g, .8); }
  }
  function mane(n, dt) { // black smoke behind its head, and what drips from its jaws
    if (!dt || n < N.up || n > N.sink + 22 || !body.ready) return; s.puff = (s.puff || 0) - dt; if (s.puff > 0) return; s.puff = kit.low ? .075 : .045; const g = s.big; body.eye(c); const x = sin(s.yaw), z = cos(s.yaw), o = noise(s.age * 91) - .5;
    a.set(c.x - x * 1.15 * g + z * o * 1.5 * g, c.y + .1 * g - .7 * g * noise(s.age * 53), c.z - z * 1.15 * g - x * o * 1.5 * g); kit.fly({ cell: 'puff', at: a, v: b.set(-x * 1.3 + z * o, 1.1, -z * 1.3 - x * o), life: 1, size: .7 * g, to: 1.9 * g, edge: SMOKE, core: 0x4a2a2a, add: 0, alpha: .4, drag: 1.2, spin: o, cut: .35 });
    if (noise(s.age * 13) > .5) spark(body.mouth(a), b.set(x * .6, -.4, z * .6), .13 * g, .6);
  }
  function breath(n, dt) { // light runs together in its throat
    const k = span(n, N.breath, N.beam - 4) * (1 - span(n, N.beam - 2, N.beam + 3)); if (k <= 0) return; const g = s.big; body.mouth(from); if (!body.ready) from.set(s.x, s.y + 2.2 * g, s.z);
    kit.style(LAVA, HOT, .85 * k, .85).board('glow', from, (1 + 2.1 * k) * g); kit.style(0xffb347, 0xffffff, k, .8).board('star', from, (.5 + 1.1 * k + .15 * sin(n * 2.1)) * g, undefined, n * .05); kit.style(LAVA, HOT, .8 * (1 - (n * .06) % 1) * k, .8).board('ring', from, (2.6 * (1 - (n * .06) % 1) + .3) * g);
    for (let i = 0; i < (kit.low ? 6 : 11); i++) { const u = (n * .045 + noise(i)) % 1, w = i * 2.4, r = 2.4 * g * (1 - u * u); a.set(from.x + sin(w) * r, from.y + cos(w * 1.7) * r * .7, from.z + cos(w) * r); b.copy(from).lerp(a, max(0, 1 - .3 / max(.3, 1 - u))); c.copy(a).lerp(from, .28); kit.style(LAVA, HOT, k * u, .85).beam('streak', c, a, .16 * g * u + .03, .02); }
    kit.light(0xff7a2a, .8 * k, from);
  }
  function beam(n, dt) {
    const u = clamp((n - N.beam) / (N.over - N.beam)), k = span(n, N.beam - 1, N.beam + 3) * (1 - span(n, N.over - 1, N.over + 7)); if (k <= 0 || !s.sweep && !s.seen) return; const g = s.big, yaw = s.lo + s.sweep * u, far = reach(yaw);
    body.mouth(from); if (!body.ready) from.set(s.x, s.y + 2.2 * g, s.z); to.set(s.x + sin(yaw) * far, 0, s.z + cos(yaw) * far); const floor = kit.ground(to.x, to.z, s.y); to.y = floor + (s.boss ? 1.5 : .12); if (s.boss) to.lerp(from, .12);
    const f = 1 + .1 * sin(n * 2.9) + .06 * sin(n * 5.3), w = 1.05 * g * f * k, run = (s.age * 3.4) % 1; d.copy(to);
    kit.style(0xe03208, LAVA, .6 * k, .8).beam('line', from, to, w * 2.3, w * 3); 
    kit.style(LAVA, HOT, k, .55); const l = from.distanceTo(to), m = max(2, Math.ceil(l / 2.4)); for (let i = 0; i < m; i++) { a.copy(from).lerp(to, i / m); b.copy(from).lerp(to, (i + 1) / m); const o = (1 - run + i * .5) % 1; if (o < .5) kit.beam('hound-lava', a, b, w * 1.7, w * 1.8, o + .5, o); else kit.beam('hound-lava', a, b, w * 1.7, w * 1.8, o, o - .5); }
    kit.style(0xffc25a, 0xffffff, k, .75).beam('line', from, to, w * 1.05, w * 1.25); kit.style(0xffffff, 0xffffff, k, .6).beam('line', from, to, w * .62, w * .75);
    kit.style(LAVA, HOT, k, .85).board('glow', from, 3 * g * f); kit.style(0xffd27a, 0xffffff, k, .7).board('star', from, 2 * g * f, undefined, n * .3);
    kit.style(LAVA, HOT, k, .85).board('glow', to, 3.6 * g * f); kit.style(0xffd27a, 0xffffff, k, .7).board('star', to, 2.6 * g * f, undefined, -n * .23); a.set(to.x, floor, to.z); kit.style(LAVA, HOT, .9 * k, .8).flat('glow', to.x, floor, to.z, 2 * g);
    for (let i = 0; i < (kit.low ? 2 : 4); i++) { const h = noise(n * 3 + i), q = i * 2.4 + n; a.set(to.x + sin(q) * .5, floor, to.z + cos(q) * .5); kit.style(LAVA, HOT, .8 * k, .7, .3 * h).stand('flame' + (i % 2 ? 2 : 3), a, .9 * g, (1 + h) * g); }
    if (dt) { for (let i = 0; i < (kit.low ? 1 : 3); i++) { const q = noise(n * 7 + i) * TAU; spark(a.set(to.x, floor + .2, to.z), b.set(sin(q) * 4, 3 + 3 * noise(n + i), cos(q) * 4), .24 * g, .7); } if (Math.floor(n) % 5 === 0) kit.fly({ cell: 'puff', at: a.set(to.x, floor + .5, to.z), v: b.set(0, 1.4, 0), life: 1, size: .8 * g, to: 2.1 * g, edge: SMOKE, core: 0x7a4630, add: .05, alpha: .32, cut: .3 }); }
    kit.light(0xff8a3a, 1.1 * k, from); s.dip = clamp(atan2(from.y - to.y, max(1, far - 1.2)) - .18, -.2, .5);
    const last = scar.at(-1); if (!last || hypot(last.x - to.x, last.z - to.z) > .28 || !scar.length) scar.push({ x: to.x, y: floor, z: to.z, t: 0 });
  }
  function burning(dt) { // the line it drew burns on
    for (let i = 0; i < scar.length; i++) {
      const q = scar[i]; q.t += dt; const k = 1 - smooth((q.t - 1.1) / 1); if (k <= 0) continue; const p = scar[i + 1];
      if (p) { a.set(p.z - q.z, 0, q.x - p.x).normalize(); for (const [w, e, h, f] of [[1, 0x1a0a08, 0x3a1408, .75], [.5, LAVA, HOT, 1]]) { kit.style(e, h, f * k, w < 1 ? .6 : 0); const o = w * .5 * s0; kit.quad('line', b.set(q.x - a.x * o, q.y + .07 + (1 - w) * .03, q.z - a.z * o), c.set(q.x + a.x * o, q.y + .07 + (1 - w) * .03, q.z + a.z * o), d.set(p.x + a.x * o, p.y + .07 + (1 - w) * .03, p.z + a.z * o), to.set(p.x - a.x * o, p.y + .07 + (1 - w) * .03, p.z - a.z * o)); } }
      if (i % (kit.low ? 3 : 2) === 0) { const f = (q.t * 2.1 + noise(i)) % 1; a.set(q.x, q.y + .04, q.z); kit.style(LAVA, HOT, .9 * k * (1 - f * f), .7, .45 * f).stand('flame' + ['', 2, 3][i % 3], a, .6 * s0, (.5 + .75 * f) * s0 * (.5 + .5 * k), .15 * sin(i)); }
    }
    if (scar.length && scar.every(q => q.t > 2.1)) scar = [];
  }
  let s0 = 1;
  function dance(n) { // embers that go round with your hands, and the ring of the heel
    if (n < 42) { const y = kit.ground(kit.p.x, kit.p.z, kit.p.y), k = bump(n, 4, 46), w = smooth((n - 7) / 23) * TAU; for (const h of ['l', 'r']) { kit.palm(a, h); kit.style(LAVA, HOT, .9 * k, .8).board('glow', a, .55); trail.push({ p: a.clone(), h, n }); } kit.style(LAVA, HOT, .7 * k, .7).hoop('wave', kit.p.x, y, kit.p.z, .55, .95 + .2 * k, { times: 3, from: w, arc: 4.6 }); }
    while (trail.length && n - trail[0].n > 11 || trail.length > 60) trail.shift();
    for (const h of ['l', 'r']) { const l = trail.filter(q => q.h === h); if (l.length > 2) kit.style(LAVA, HOT, .8, .75).ribbon('line', l.map(q => q.p), l.length, u => .02 + .16 * u, u => u); }
    const t = (n - 42) / 20; if (t > 0 && t < 1) { const p = s.heel, r = 3.4 * (1 - (1 - t) ** 3); kit.style(LAVA, HOT, 1 - t, .7).hoop('wave', p.x, p.y, p.z, r * .72, r, { times: 5, h1: .3 * (1 - t) }); }
  }
  // Things that happen once, on their own tick, also when a slow phone skips some.
  const ONCE = [[42, () => { shake(10); for (let i = 0; i < 9; i++) { const w = i / 9 * TAU; spark(a.set(s.heel.x, s.heel.y + .1, s.heel.z), b.set(sin(w) * 3, 1.6 + noise(i), cos(w) * 3), .16, .5); } }], [N.crack, () => { stones(kit.low ? 7 : 12, 1.5 * s.big, 4.6); shake(8); }], [80, () => stones(kit.low ? 4 : 8, 1.4 * s.big, 5.5)],
    [N.paw, () => land(1)], [N.second, () => land(-1)], [N.up - 6, () => {
      dust(kit.low ? 8 : 14, 1.6 * s.big, 6.5, 2.4); stones(kit.low ? 8 : 14, 1.3 * s.big, 8.5); shake(22);
      for (let i = 0; i < (kit.low ? 18 : 34); i++) { const w = i * 2.399, q = (.7 + .8 * noise(i)) * s.big; spark(a.set(s.x + sin(w) * q, s.y + .2, s.z + cos(w) * q), b.set(sin(w) * (1.5 + 3 * noise(i + 2)), 6 + 6.5 * noise(i + 7), cos(w) * (1.5 + 3 * noise(i + 2))), (.24 + .3 * noise(i + 1)) * s.big, 1.1, { g: 12, floor: s.y + .1 }); }
      for (let i = 0; i < 7; i++) { const w = i / 7 * TAU; kit.fly({ cell: 'flame' + ['', 2, 3][i % 3], at: a.set(s.x + sin(w) * s.big, s.y + 1.2, s.z + cos(w) * s.big), v: b.set(sin(w) * 1.5, 3.4, cos(w) * 1.5), life: .5, size: 1.3 * s.big, to: 2.6 * s.big, edge: LAVA, core: HOT, add: .7, cut: .6, turn: 0 }); } }],
    [N.up + 8, () => { shake(14); s.roar = 0; }], [N.beam, () => shake(16)], [N.sink + 20, () => { for (let i = 0; i < (kit.low ? 12 : 22); i++) { const w = i * 2.399, q = 2.4 * s.big * Math.sqrt(noise(i)); spark(a.set(s.x + sin(w) * q, s.y + .1, s.z + cos(w) * q), b.set(0, 1 + 1.6 * noise(i + 1), 0), .13, 1.5, { g: -.5, long: 0, wait: noise(i + 5) * .4, to: 0 }); } dust(kit.low ? 6 : 10, 1.4 * s.big, 2.6, 1.7); }]];
  function land(side) { // a paw comes down
    const g = s.big, x = s.x + (cos(s.yaw) * 1.4 * side + sin(s.yaw) * 1.4) * g, z = s.z + (-sin(s.yaw) * 1.4 * side + cos(s.yaw) * 1.4) * g; shake(15); s.hits.push({ x, z, t: 0 });
    for (let i = 0; i < (kit.low ? 6 : 10); i++) { const w = i / 10 * TAU * (kit.low ? 1.6 : 1); kit.fly({ cell: 'puff', at: a.set(x + sin(w) * .4, s.y + .2, z + cos(w) * .4), v: b.set(sin(w) * 4.2, .8, cos(w) * 4.2), life: .6, size: .4 * g, to: 1.5 * g, edge: 0x4a3a36, core: 0xb08a74, add: .08, alpha: .55, drag: 3.2 }); spark(a, b.set(sin(w) * 3.4, 3 + 2 * noise(i), cos(w) * 3.4), .17 * g, .6); }
  }
  const stop = () => { s = null; scar = []; trail.length = 0; body?.hide(); night?.set(0); };
  return {
    event(ev, F) {
      if (ev.skill !== 57) return; const p = F.player;
      if (ev.stage === 'start') { const h = F.hero.hound, big = ev.big ? 1.5 : 1; s0 = big; scar = []; trail.length = 0; body ||= createHound(kit.scene); night ||= createNight(kit.scene); s = { n: 8, was: 8, age: 0, seed: F.frame % 89, x: ev.at.x, y: kit.ground(ev.at.x, ev.at.z, ev.at.y), z: ev.at.z, yaw: ev.yaw, aim: 0, front: h?.front ?? ev.yaw, big, boss: !!ev.big, heel: { x: p.x + sin(ev.yaw) * .25, y: kit.ground(p.x, p.z, p.y), z: p.z + cos(ev.yaw) * .25 }, marks: [], hits: [], lo: ev.yaw, sweep: 0, seen: false, dip: 0, look: 0 }; }
      if (!s) return;
      if (ev.stage === 'peak') { s.lo = ev.yaw; s.sweep = ev.sweep; s.seen = true; s.n = max(s.n, N.beam - 1); s.marks = ev.targets.map(id => kit.byId(id)).filter(Boolean).map(e => ({ yaw: atan2(e.x - s.x, e.z - s.z), far: hypot(e.x - s.x, e.z - s.z) })); }
      if (ev.stage === 'land') { const e = kit.byId(ev.targets[0]); if (e) { s.lit ||= new Map(); s.lit.set(e, 1); kit.chest(a, e); for (let i = 0; i < (kit.low ? 5 : 9); i++) { const w = i * 2.4; spark(a, b.set(sin(w) * 3.6, 2 + 2.4 * noise(i), cos(w) * 3.6), .24, .6); } kit.fly({ cell: 'star', at: a, life: .2, size: 1.4, to: 2.6, edge: LAVA, core: 0xffffff, add: .75 }); shake(9); } }
    },
    step(F, dt, H) {
      if (!body && F.stats.skills?.includes(57)) { body = createHound(kit.scene); night = createNight(kit.scene); } // fetched and made ready while you still walk
      if (!s) { if (scar.length) burning(dt); return; }
      const act = H.action?.skill === 57 ? H.action : null, true_ = act ? act.t / K : F.hero.hound ? F.hero.hound.n : null; // the rules lead, this clock makes it smooth between two steps
      s.age += dt; s.n += dt * 60; if (true_ !== null) { const o = true_ - s.n; if (Math.abs(o) > 6) s.n = true_; else s.n += o * .25; } const n = s.n; for (const [t, f] of ONCE) if (s.was < t && n >= t) f(); s.was = n;
      const dark = span(n, 34, 58) * (1 - span(n, N.sink + 6, N.gone + 6)) * (warned(F) ? .55 : 1); night?.set(dark); air(dark, 0x7a1a08, 0x14040a, s.x, s.y, s.z, 3.4 * s.big, .8); if (n > 40 && n < N.gone + 10) (kit.look || kit.w?.look)?.press?.(s.x, s.y, s.z, 2.7 * s.big * span(n, 40, 60)); /* the grass lies down round the sign */
      if (n < 64) dance(n); sign(n); cracks(n); hole(n, dt); burning(dt);
      if (n < N.beam && F.hero.hound) s.yaw += clamp(atan2(sin(F.hero.hound.yaw - s.yaw), cos(F.hero.hound.yaw - s.yaw)), -dt * 3, dt * 3);
      const u = clamp((n - N.beam) / (N.over - N.beam)), aim = s.seen ? s.lo + s.sweep * u - s.yaw : 0, wanted = atan2(sin(aim), cos(aim)) * (n < N.over + 6 ? 1 : 0); s.aim += (wanted - s.aim) * (1 - exp(-dt * (n > N.beam - 6 ? 26 : 5))); const e = kit.camera.position, back = atan2(e.x - s.x, e.z - s.z) - s.yaw; s.look = clamp(atan2(sin(back), cos(back)), -2, 2);
      body.pose(n, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, big: s.big, aim: s.aim, look: s.look, dip: s.dip, time: s.age });
      for (const q of s.hits) { q.t += dt; const v = q.t / .45; if (v < 1) { const r = 2.9 * s.big * (1 - (1 - v) ** 3); kit.style(LAVA, HOT, 1 - v, .6).hoop('wave', q.x, s.y, q.z, r * .7, r, { times: 5, h1: .35 * (1 - v) }); kit.flat('glow', q.x, s.y, q.z, 1.8 * s.big); } }
      if (n > N.up && n < N.breath + 4) { const k = bump(n, N.up + 2, N.breath); body.mouth(from); for (let i = 0; i < 3; i++) { const v = (n * .05 + i / 3) % 1; if (kit.reduced && i) break; a.set(from.x + sin(s.yaw) * v * 1.6 * s.big, from.y, from.z + cos(s.yaw) * v * 1.6 * s.big); kit.style(0xffb070, HOT, .42 * k * (1 - v), .7).board('ring', a, (.6 + 3.6 * v) * s.big); } kit.light(0xff6a20, .7 * k, from); } // the roar, as rings in the air
      mane(n, dt); breath(n, dt); beam(n, dt); if (n > N.crack && n < N.sink) kit.light(0xff5a18, .4, a.set(s.x, s.y + .4, s.z));
      if (s.lit) for (const [e, k] of s.lit) { if (e.hp > 0 && k > 0) { kit.tint(e, 0xff6a1c, .42 * min(1, k * 1.6)); s.lit.set(e, k - dt / 1.6); if (dt && noise(n * 3 + e.x) > .6) { kit.chest(a, e); kit.fly({ cell: 'flame2', at: a, v: b.set(0, 1.4, 0), life: .45, size: .5, to: .8, edge: LAVA, core: HOT, add: .7, cut: .6, turn: 0 }); } } else s.lit.delete(e); }
      if (n > N.gone + 46) { s = null; body.hide(); night.set(0); }
    },
    clear() { stop(); }, dispose() { stop(); body?.dispose(); night?.dispose(); body = night = null; },
  };
} };
