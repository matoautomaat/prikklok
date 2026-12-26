// Six spells: 1 Elektroschok, 15 Schimslag, 21 Windstoot, 38 Vuurbloem, 39 Zonnekroon, 37 Vorstenvonnis.
// The rules say when and where (SPELL events, F.fields); here is only what you see. Tools and marks: spell_kit.js.
import { cell, blob, clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, BONES, LASTING } from './spell_pose.js';
import storm from './view_spell_1_storm.js';
import fire from './view_spell_1_fire.js';
import step from './view_spell_1_step.js';
import verdict from './view_spell_judge.js';

const PARTS = [storm, fire, step, verdict];
export default { ids: [1, 15, 21, 38, 39, 37], make(kit) {
  const list = PARTS.map(p => p(kit)); // each: { ids, event, step, clear }
  return {
    event(ev, F) { for (const p of list) if (p.ids.includes(ev.skill)) p.event(ev, F); },
    step(F, dt, H) { for (const p of list) { kit.as(p.ids[0]); p.step(F, dt, H); } },
    clear() { for (const p of list) p.clear(); }, dispose() { for (const p of list) p.dispose?.(); },
  };
} };

// ------------------------------------------------------------ marks of these six
cell('star', 128, 128, (g, w) => { // light that breaks out of one point, never the same length twice
  blob(g, w / 2, w / 2, w * .3, .9); g.translate(w / 2, w / 2);
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + noise(i) * .34, r = w * (.2 + .29 * noise(i + 40) ** 1.4), t = w * (.012 + .02 * noise(i + 9)); g.save(); g.rotate(a); const q = g.createLinearGradient(0, 0, 0, -r); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-t, 0); g.lineTo(0, -r); g.lineTo(t, 0); g.fill(); g.restore(); }
});
cell('leafy', 32, 48, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(255,255,255,.45)'); q.addColorStop(.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,.55)'); g.fillStyle = q; g.beginPath(); g.moveTo(w / 2, 2); g.quadraticCurveTo(w * .98, h * .45, w / 2, h - 2); g.quadraticCurveTo(w * .02, h * .5, w / 2, 2); g.fill(); }); // a flake of gold
cell('grass', 32, 64, (g, w, h) => { g.globalAlpha = .62; g.beginPath(); g.moveTo(w * .42, h); g.quadraticCurveTo(w * .28, h * .5, w * .74, h * .04); g.quadraticCurveTo(w * .62, h * .5, w * .62, h); g.fill(); });
cell('scallop', 128, 96, (g, w, h) => { // one wave of the old tide pattern: arcs within arcs, left and right fit together
  for (let i = 0; i < 4; i++) { const r = w * (.5 - i * .115); g.globalAlpha = i ? .62 : 1; g.lineWidth = w * (i ? .024 : .042); g.beginPath(); g.ellipse(w / 2, h * .98, r - g.lineWidth / 2, r * 1.36, 0, Math.PI, 0); g.stroke(); }
});
cell('shaft', 96, 256, (g, w, h) => { // light that comes down: many thin rods in one
  const rows = g.createLinearGradient(0, 0, 0, h); rows.addColorStop(0, 'rgba(255,255,255,0)'); rows.addColorStop(.32, '#fff'); rows.addColorStop(1, '#fff');
  for (let x = 0; x < w; x++) { const u = Math.abs(x / w - .5) * 2, a = (1 - u) ** 1.5 * (.42 + .3 * noise(Math.floor(x / 4)) + .3 * noise(Math.floor(x / 11) + 7)) + Math.max(0, 1 - u * 4.5) * .7; g.globalAlpha = Math.min(1, a); g.fillStyle = rows; g.fillRect(x, 0, 1, h); }
});
cell('spray', 128, 96, (g, w, h) => { // what jumps up where something strikes
  for (let i = 0; i < 23; i++) { const u = i / 22 * 2 - 1, r = h * (.35 + .6 * noise(i + 3)) * (1 - .35 * u * u), t = w * (.012 + .02 * noise(i)); g.save(); g.translate(w / 2 + u * w * .2, h * .98); g.rotate(u * .95 + (noise(i + 60) - .5) * .2); const q = g.createLinearGradient(0, 0, 0, -r); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-t, 0); g.lineTo(0, -r); g.lineTo(t, 0); g.fill(); g.restore(); }
});

// ------------------------------------------------------------ the body. See spell_pose.js for the numbers.
const T = 1 / 60, set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); };
const pulse = (a, t, every) => { const d = t - a.contact; return d < 0 ? 0 : Math.exp(-(d % every) * 16); };
//                 blade       right arm      chest         weight          left arm
const FORWARD = [-2.3, -.42,  -1.25, -.72, .6,  -.5, .17, .06,  .01, .15, .08,  .5, .2, 1];
POSE[1] = (row, a, t) => {
  const up = smooth(t / (a.contact * .9)), p = pulse(a, t, 12 * T);
  set(row, [-1.2, -.3, -.9, -.6, .5, .28, .04, 0, -.02, .16, -.05, .5, -.3, .3], smooth(t / .05)); set(row, FORWARD, up);
  row[12] += .05 * Math.sin(t * 9.7); row[13] += .035 * Math.sin(t * 13.1) + .05 * p; row[14] -= .1 * p; row[6] += .05 * p; row[7] -= .05 * p;
};
// While the row goes on and your hands are free, the open hand points at them.
LASTING.push((F, row, t) => { const q = F?.hero?.storm; if (!q || F.hero.action) return; row[12] = mix(row[12], .3, .85); row[13] = mix(row[13], .16 + .04 * Math.sin(t * 13), .85); row[14] = mix(row[14], 1, .85); row[6] -= .12; });
const fingersUp = (B, w, tools, z = .3) => { if (B.fingers_l) tools.align(B.hand_l, B.fingers_l.position, tools.V.set(.05, 1, z), w); };
BONES[1] = (B, a, t, w, q) => fingersUp(B, w * smooth(t / .1), q);
POSE[15] = (row, a, t) => {
  if (t < 8 * T) return set(row, [-2.4, -.1, -1.5, -.7, .3, -.7, .66, .1, .02, .34, .1, -.3, -.5, .3], smooth(t / (3 * T)));
  set(row, [-.2, .55, -.35, -.2, .5, -.3, .22, .05, .02, .2, .02, .9, -.35, .5], 1); const k = smooth((t - 9 * T) / (6 * T)); set(row, [0, .5, .3, -.5, .3, -.2, .15, .02, .012, .08, 0, .4, -.4, .26], k);
};
// The dash itself is slower than it was drawn: the same pictures over more time.
const dash = t => t < 2 * T ? t : 2 * T + (t - 2 * T) * 9 / 16;
POSE[21] = (row, a, t) => {
  t = dash(t);
  set(row, [-2.8, .1, -2.2, -.55, .42, .35, .3, 0, -.01, .22, -.12, .2, -.5, .2], smooth(t / (2 * T)));
  set(row, [-2.9, .12, -2.5, -.35, .62, -.95, .72, .12, .02, .27, .22, -.55, -.35, .12], smooth((t - 1.5 * T) / (2.5 * T)));
  if (t > 11 * T) { set(row, [-1.1, .5, -.9, -.2, .55, -.35, -.22, -.05, -.02, .24, -.1, 1.1, -.1, .6], smooth((t - 11 * T) / (2.4 * T))); set(row, [-.6, .2, -.6, -.3, .4, .2, -.3, 0, -.01, .2, -.14, .7, .2, .8], smooth((t - 13 * T) / (2 * T))); set(row, [0, .55, .3, -.5, .25, -.2, .15, .02, .012, .07, 0, .4, -.4, .26], smooth((t - 20 * T) / (4 * T))); }
};
BONES[21] = (B, a, t, w, q) => { // one long stride: a leg far behind, a knee in front
  t = dash(t);
  const k = w * smooth((t - 1.5 * T) / (2 * T)) * (1 - smooth((t - 11 * T) / (4 * T))); if (k < .01) return;
  q.turn(B.thigh_l, q.X, -.85 * k); q.turn(B.shin_l, q.X, .7 * k); q.turn(B.thigh_r, q.X, .8 * k); q.turn(B.shin_r, q.X, .35 * k); q.turn(B.foot_r, q.X, .5 * k); q.turn(B.head, q.X, -.3 * k);
};
POSE[38] = (row, a, t) => {
  const c = clamp(a.charge || 0);
  if (a.thrown === undefined) { // it grows at the hip; the whole body draws back with it
    set(row, [-1, -.35, -.8, -.5, .5, .3 + .3 * c, .2, -.07, .02 + .03 * c, .12 + .08 * c, -.03 - .06 * c, 1.02 + .12 * c, -.42, .74], smooth(t / .16)); row[13] += .012 * c * Math.sin(t * 34); row[7] += .015 * Math.sin(t * 5); return;
  }
  const u = t - a.thrown * T; set(row, [-1, -.35, -.8, -.5, .5, .6, .2, -.07, .05, .2, -.09, 1.14, -.42, .74], 1);
  set(row, [-2.4, -.3, -1.5, -.6, .6, -.72, .34, .1, -.03, .15, .16, -.08, .1, 1], smooth(u / (4 * T)));
};
BONES[38] = (B, a, t, w, q) => fingersUp(B, w * smooth(t / .16), q, a.thrown === undefined ? 1.1 : .5);
POSE[39] = (row, a, t) => { set(row, [-1.7, -.5, -1.42, -.42, .97, 0, .12, 0, 0, .22, .03, 1.42, -.42, .97], smooth(t / (3.5 * T))); row[7] -= .2 * smooth((t - 3 * T) / (6 * T)); row[10] -= .1 * smooth((t - 3 * T) / (7 * T)); set(row, [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26], smooth((t - 12 * T) / (8 * T))); };
POSE[37] = (row, a, t) => {
  const c = a.contact || .8, k = smooth(t / (c * .7)), tremble = Math.sin(t * 41) * .012 * smooth((t - c * .5) / .3), down = smooth((t - c + 4 * T) / (5 * T)), home = smooth((t - c - 8 * T) / (9 * T)); // the arms come down with the swords
  set(row, [-.5, mix(-.7, 1.4, k), mix(-.95, -.8, k), mix(-.75, .92, k) + tremble, .95, 0, mix(.18, -.17, k), 0, 0, mix(.12, .02, k), 0, mix(.95, .8, k), mix(-.75, .92, k) - tremble, .97], smooth(t / .2));
  if (down > 0) set(row, [-.9, -.5, -1.05, -.5, .9, 0, .4, 0, 0, .24, .05, 1.05, -.5, .9], down); if (home > 0) set(row, [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26], home);
};
BONES[37] = (B, a, t, w, q) => { const c = a.contact || .8, k = w * smooth(t / (c * .7)) * (1 - smooth((t - c + 4 * T) / (5 * T))); q.turn(B.head, q.X, -.34 * k); q.turn(B.neck, q.X, -.16 * k); };
