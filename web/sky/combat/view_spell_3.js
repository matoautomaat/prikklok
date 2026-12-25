// The last six: 23 Hemels schild · 43 Maanader · 29 Krachtveld · 44 Stiltevijver · 45 Mistvos · 46 Hartlied.
// Pictures: view_spell_3_still (44, 23), _flow (43, 29), _friends (45, 46). Here: how your body moves with them.
import { drain, gust } from './view_spell_3_flow.js';
import { still, ward } from './view_spell_3_still.js';
import { fox, heart } from './view_spell_3_friends.js';
import { POSE, BONES, LASTING } from './spell_pose.js';
import { smooth, mix, clamp } from './spell_kit.js';
const { sin, exp } = Math, T = 1 / 60;
const PARTS = { 23: ward, 43: drain, 29: gust, 44: still, 45: fox, 46: heart };

export default { ids: [23, 43, 29, 44, 45, 46], make(kit) {
  const it = {}; for (const id in PARTS) it[id] = PARTS[id](kit); const all = Object.values(it);
  return { event(ev) { it[ev.skill]?.event(ev); }, step(F, dt) { for (const p of all) p.step(dt); }, clear() { for (const p of all) p.clear(); }, dispose() { for (const p of all) p.dispose?.(); } };
} };

// ------------------------------------------------------------ the body. Numbers: see spell_pose.js.
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); };
//            blade       right arm        chest          weight           left arm
const REST = [0, .5,     .3, -.5, .25,   -.19, .14, .02,  .012, .06, 0,   .4, -.4, .26];
const palmUp = (B, k, q, up = 1) => { q.turn(B.hand_l, q.V.copy(B.hand_l.position).normalize(), -2.5 * k * up); };

// 23: both feet together, the free hand rises from the hip along the body to before the face.
POSE[23] = (row, a, t) => { const u = smooth(t / (6 * T)); set(row, [-.3, 1.25, -.5, -.35, .2, .1, mix(.3, -.08, u), 0, 0, mix(.2, .02, u), 0, mix(.2, -.5, u), mix(-1.1, .12, u), .1], smooth(t / (2 * T))); };
LASTING.push((F, row) => { if (F.hero.ward && !F.hero.action) { row[12] = mix(row[12], -.5, .8); row[13] = mix(row[13], -.02, .8); row[14] = mix(row[14], .16, .8); row[7] += .05; } });

// 43: the open hand asks; with every beat the elbow comes back and the chest goes with it.
POSE[43] = (row, a, t) => {
  const d = t - a.contact, beat = d > 0 && a.pulses ? exp(-(d % (15 * T)) * 6) * smooth((d % (15 * T)) / .05) : 0;
  set(row, [-1.5, -.45, -1.2, -.7, .5, -.5, .24, .05, -.01, .2, .08, .16, -.02, .98], smooth(t / (5 * T)));
  row[14] -= .42 * beat; row[13] += .16 * beat; row[6] += .28 * beat; row[7] -= .2 * beat; row[11] -= .07 * beat; row[12] += .02 * sin(t * 5);
};
BONES[43] = (B, a, t, w, q) => { palmUp(B, w * smooth(t / .1), q); const d = t - a.contact, beat = d > 0 ? exp(-(d % .25) * 7) : 0; if (B.fingers_l) q.turn(B.fingers_l, q.X, -.25 * w - .55 * beat * w); };

// 29: both hands go round each other and gather the air; then everything open.
POSE[29] = (row, a, t) => {
  const c = a.contact, k = smooth(t / .1), go = t * 15, s = sin(go), q = Math.cos(go);
  set(row, [1.1, .3, .35 + .38 * s, -.18 + .34 * q, .42, .1 * s, .34, 0, .01 * s, .24, -.04, -.35 - .38 * s, -.18 - .34 * q, .42], k);
  set(row, [-1.9, .3, -1.35, .05, 1, 0, -.2, 0, 0, .2, .12, 1.35, .05, 1], smooth((t - c + 2 * T) / (3 * T)));
  set(row, REST, smooth((t - c - 5 * T) / (5 * T)));
};

// 44: a flat hand comes down as if there was water, and stays.
POSE[44] = (row, a, t) => {
  set(row, [-1.6, -.2, -1.2, -.6, .5, -.3, -.02, 0, 0, .02, 0, .2, .5, .9], smooth(t / (3 * T)));
  set(row, [-1.6, -.35, -1.25, -.62, .55, -.42, .3, .02, 0, .22, .06, .16, -.42, .96], smooth((t - 2.5 * T) / (5.5 * T)));
};
BONES[44] = (B, a, t, w, q) => { if (B.fingers_l) q.align(B.hand_l, B.fingers_l.position, q.V.set(-.05, .12, 1), w); };

// 45: you point at the ground beside you, bent over it; then your hand lifts it up.
POSE[45] = (row, a, t) => {
  set(row, [-1.7, -.2, -1.35, -.6, .5, .5, .5, .08, .03, .34, .02, .85, -.86, .95], smooth(t / (6 * T)));
  set(row, [-1.6, .1, -1.2, -.45, .5, .42, .02, .02, .01, .1, 0, .95, .3, .92], smooth((t - 10 * T) / (13 * T)));
};
BONES[45] = (B, a, t, w, q) => palmUp(B, w * smooth((t - 9 * T) / (6 * T)), q);

// 46: the fist with the weapon lies on your heart, the other hand is open to the animal.
POSE[46] = (row, a, t) => {
  const c = clamp(a.charge || 0), beat = Math.max(0, sin(t * (5 + 5 * c))) ** 3;
  set(row, [.5, 1.28, .72, -.2, .06, -.28, .12 - .1 * c, .04 * sin(t * 2.4), 0, .05, .04 + .05 * c, .12, .02 + .08 * c, .8 + .18 * c], smooth(t / (9 * T)));
  row[7] -= .05 * beat; row[8] += .03 * sin(t * 1.9);
};
BONES[46] = (B, a, t, w, q) => palmUp(B, w * smooth(t / .15), q);
