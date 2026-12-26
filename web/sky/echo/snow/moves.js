// WOLKENTUIN, the snow quest: how Eira sings a palace out of the ground. Every gesture is a function of t, and t = 0 is the beat on which the hand is at its furthest.
// Eyes, breath, hand, ice: she looks .4 s before, the body goes ahead of the hand, sleeve and hair come after. score(T) says which gesture is whose turn;
// the springs of folk.js run late by a known time, so hands and body are asked that much ahead (AHEAD, BODY) and arrive on the beat.
import { MOVES, LONG, G } from '../folk_moves.js';
import { LINES, MOUTH } from './cues.js';
const { sin, cos, min, max, abs, PI } = Math;
const smooth = k => (k = min(1, max(0, k))) * k * (3 - 2 * k);
export const keys = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * smooth((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; };
const at = (t, ...p) => [0, 1, 2].map(i => keys(t, ...p.map(q => [q[0], q[1][i]]))); // a hand along marks: [second, [x, y, z]]
export const AHEAD = .16, BODY = .46, QUICK = 2.6;
const mix_ = (a, b, k) => a + (b - a) * k;
const both = (g, h, [x, y, z], grip, bend) => { h(g, 0, x, y, z, grip, bend); h(g, 1, x, y, z, grip, bend); };
const REST = [-.16, .93, .17], LOW = [-.20, .84, .24], SKY = [-.27, 1.56, .22];

export const SNOW = {
  // she hums on her knees, her hands in her lap
  listen(P, g, t, { hand }) { hand(g, 0, -.03, .90, .25, 'fold'); hand(g, 1, .0, .88, .27, 'fold'); g[G.lean] = .08 + .02 * sin(t * .8); g[G.hp] = .02; g[G.hr] = .07 * sin(t * .55); g[G.roll] = .03 * sin(t * .55); P.face = t % 5 > 3.4 ? 'shut' : 'open'; /* alone in the snow: calm, her smile comes later */ },
  // the open palm goes down and lies on the snow
  kneel_palm(P, g, t, { hand }) { const k = keys(t, [-1.5, 0], [-.9, -.12], [0, 1]), [x, y, z] = at(t, [-1.5, [-.03, .90, .25]], [-.8, [-.10, 1.06, .34]], [0, [-.10, .74, .50]]); hand(g, 0, x, y, z, t < -.75 ? 'palm' : 'table', .1); hand(g, 1, -.02, 1.02, .14, 'fold'); g[G.lean] = .10 + .62 * k; g[G.hp] = .10 + .16 * k; g[G.hr] = .10 * k; P.face = t > .3 && t < 1.4 ? 'shut' : 'open'; },
  // both hands rise as if they lift a cloth out of water; again and softer on every half line
  lift_cloth(P, g, t, { hand }) { const u = t < 1.5 ? t : (t + 1.5) % 3 - 1.5, s = t < 1.5 ? 1 : .72, y = keys(u, [-.95, 0], [0, 1], [.5, .94], [1.5, 0]) * s; both(g, hand, [-.20 - .10 * y, .80 + .62 * y, .34 + .10 * y], y > .45 * s && u < .3 ? 'palm' : 'tray', .2); g[G.lean] = .16 - .22 * y; g[G.hp] = .08 - .20 * y; g[G.up] = .015 * y; P.face = 'happy'; },
  // one great sweep of the arm from the sea to the land; size .55: the smaller one, downward
  sweep_sea(P, g, t, { hand, size = 1 }) { const big = size > .8, [x, y, z] = big ? at(t, [-1.2, [-.42, .86, -.10]], [-.6, [-.56, 1.12, .06]], [0, [.16, 1.52, .44]], [1.2, [.20, 1.42, .40]], [2.2, REST]) : at(t, [-.7, [-.28, 1.45, .24]], [0, [-.30, .72, .40]], [1.2, [-.32, .78, .36]], [2.2, REST]); hand(g, 0, x, y, z, big ? 'wave' : 'table', .08); const [a, b, c] = big ? at(t, [-1.2, REST], [0, [-.34, 1.02, .02]], [1.6, REST]) : at(t, [-.7, [-.28, 1.42, .24]], [0, [-.30, .74, .38]], [1.6, REST]); hand(g, 1, a, b, c, big ? 'open' : 'table'); const k = keys(t, [-1.2, -1], [0, 1], [2, 0]); g[G.twist] = big ? .52 * k : 0; g[G.lean] = big ? .10 - .10 * k : .14 * max(0, k); g[G.fz] = .03 * k; P.face = 'open'; },
  // the left hand calls a tower out of the ground
  call_left(P, g, t, { hand }) { const [x, y, z] = at(t, [-.8, LOW], [-.4, [-.14, 1.02, .36]], [0, [-.36, 1.50, .52]], [1.4, [-.34, 1.44, .50]]); hand(g, 1, x, y, z, 'wave', .05); hand(g, 0, ...REST, 'open'); const k = keys(t, [-.8, 0], [0, 1]); g[G.roll] = .10 * k; g[G.twist] = .22 * k; g[G.hr] = -.05 * k; P.face = 'happy'; },
  // and the right one the other; the left stays where it is
  call_right(P, g, t, { hand }) { const [x, y, z] = at(t, [-.8, LOW], [-.4, [-.14, 1.02, .36]], [0, [-.36, 1.52, .52]], [1.4, [-.34, 1.46, .50]]); hand(g, 0, x, y, z, 'wave', .05); hand(g, 1, -.52, 1.20, .14, 'open', .2); const k = keys(t, [-.8, 0], [0, 1]); g[G.roll] = .10 * (1 - 2 * k); g[G.twist] = .22 * (1 - 1.8 * k); P.face = 'happy'; },
  // eight columns, one on each beat: the open hands flick up in turn, as on the strings of a harp
  count(P, g, t, { hand }) { const n = max(0, min(7, Math.floor(t / .75 + .5))), u = t - n * .75, f = keys(u, [-.3, 0], [0, 1], [.34, 0]), h = i => (n % 2 === i ? f : 0), up = .02 * n; for (const i of [0, 1]) hand(g, i, -.36 - .05 * h(i), 1.16 + up + .24 * h(i), .34 + .06 * h(i), h(i) > .5 ? 'wave' : 'tray', .1 + .35 * (1 - h(i))); g[G.roll] = (n % 2 ? .05 : -.05) * f; g[G.hp] = -.03 - .012 * n; g[G.up] = .012 * f; P.face = 'happy'; },
  // nothing moves, nothing sounds: only a breath
  inhale(P, g, t, { hand }) { const k = keys(t, [-1.1, 0], [0, 1]); both(g, hand, [-.24 + .06 * k, 1.05 - .28 * k, .28], 'tray', .35); g[G.lean] = -.05 * k; g[G.up] = .02 * k; g[G.hp] = -.10 * k; P.face = 'shut'; },
  // from her knees to over her head in .3 s: it is heavy, and it comes
  heave(P, g, t, { hand }) { const k = keys(t, [-.62, 0], [-.30, 0], [0, 1], [.55, .9], [.86, .2]); both(g, hand, [-.18 - .10 * k, .62 + .98 * k, .36 - .16 * k], k > .5 ? 'up' : 'fist', k > .5 ? .25 : 1.2); g[G.up] = keys(t, [-.62, 0], [-.30, -.20], [0, .02], [.86, -.05]); g[G.lean] = keys(t, [-.62, .1], [-.30, .58], [0, -.16], [.86, .12]); g[G.hp] = keys(t, [-.62, 0], [-.30, .2], [0, -.32], [.86, 0]); P.face = k > .5 ? 'talk' : 'open'; },
  // come in!
  wave_in(P, g, t, { hand }) { const [x, y, z] = at(t, [-.9, REST], [0, [-.50, 1.46, .26]], [.7, [-.16, 1.20, .30]], [1.25, [-.44, 1.38, .28]], [2, REST]); hand(g, 0, x, y, z, t < .3 ? 'wave' : 'palm', .15); hand(g, 1, ...REST, 'open'); g[G.roll] = -.05; P.face = 'happy'; },
  // a line through the air, and lattice climbs along it
  draw_line(P, g, t, { hand }) { const [x, y, z] = at(t, [-.9, [.20, 1.02, .34]], [0, [-.58, 1.50, .24]], [1, [-.54, 1.46, .20]], [1.8, REST]); hand(g, 0, x, y, z, 'point', .1); hand(g, 1, ...REST, 'open'); g[G.twist] = keys(t, [-.9, .25], [0, -.30], [1.8, 0]); P.face = 'happy'; },
  // she cups her hands, breathes into them, and lets the lanterns go
  breathe(P, g, t, { hand }) { const [x, y, z] = at(t, [-1.2, REST], [-.55, [-.045, 1.20, .20]], [0, [-.16, 1.36, .46]], [1, [-.26, 1.44, .40]], [1.6, REST]); both(g, hand, [x, y, z], t < -.15 ? 'cup' : 'tray', .3); g[G.lean] = keys(t, [-1.2, 0], [-.5, .08], [0, .14], [1.2, -.04]); g[G.hp] = keys(t, [-1.2, 0], [-.5, .18], [0, -.10], [1.2, -.2]); P.face = t > -.45 && t < .35 ? 'wow' : 'happy'; },
  // both palms open and up; a small push lifts the next storey (size: how much further it goes)
  rise_open(P, g, t, { hand, size = 1 }) { const k = keys(t, [-.8, 0], [0, 1], [.8, .72], [1.7, .5]), r = .5 + .5 * size; both(g, hand, [-.30 - .14 * k * r, 1.02 + .40 * k * r, .30 + .04 * k], 'tray', .12); g[G.hp] = -.12 - .10 * k; g[G.up] = .015 * k; g[G.lean] = -.05 * k; P.face = 'happy'; },
  // he holds it out to her; she takes it
  take_feather(P, g, t, { hand }) { const [x, y, z] = at(t, [-1.1, REST], [0, [-.18, .78, .44]]); hand(g, 0, x, y, z, 'give', .5); hand(g, 1, ...REST, 'open'); const k = keys(t, [-1.1, 0], [0, 1]); g[G.lean] = .34 * k; g[G.hp] = .16 * k; g[G.twist] = -.14 * k; P.face = 'open'; },
  // and lays it on her heart. She stands still for what comes now
  feather_heart(P, g, t, { hand }) { const [x, y, z] = at(t, [-.6, [-.18, .78, .44]], [0, [.075, 1.13, .125]]); hand(g, 0, x, y, z, 'fold', .35); const [a, b, c] = at(t, [.3, REST], [1.3, [.055, 1.09, .145]]); hand(g, 1, a, b, c, 'fold', .3); const k = keys(t, [-.6, 0], [.4, 1]); g[G.lean] = .30 * (1 - k); g[G.hp] = keys(t, [-.6, .16], [.6, .20], [1.8, .18], [3.4, -.06]); g[G.hr] = .10 * k; g[G.roll] = .03 * sin(max(0, t) * 1.1); P.face = t > .5 && t < 2.6 ? 'shut' : t > 3.2 ? 'happy' : 'open'; },
  // both hands forward and open: to us
  give_forward(P, g, t, { hand }) { const [x, y, z] = at(t, [-.8, [.055, 1.10, .14]], [0, [-.26, 1.22, .54]], [2, [-.36, 1.16, .46]], [4, [-.40, 1.08, .36]]); both(g, hand, [x, y, z], 'give', .12); g[G.lean] = keys(t, [-.8, 0], [0, .07], [2, 0]); g[G.hp] = -.05; g[G.up] = .012 * keys(t, [-.8, 0], [0, 1]); P.face = 'happy'; },
  // one fingertip up; she looks at the drop
  look_up(P, g, t, { hand }) { const [x, y, z] = at(t, [-.75, [-.36, 1.08, .36]], [0, [-.14, 1.68, .22]], [1.1, [-.16, 1.62, .22]], [2, REST]); hand(g, 0, x, y, z, 'up', .1); hand(g, 1, -.30, 1.0, .22, 'open'); g[G.hp] = keys(t, [-.75, 0], [0, -.42], [1.6, -.38], [2.6, -.05]); g[G.lean] = -.10 * keys(t, [-.75, 0], [0, 1], [2.2, 0]); P.face = t > .1 ? 'wow' : 'open'; },
  // a low and playful sweep: there, slide!
  wave_down(P, g, t, { hand }) { const [x, y, z] = at(t, [-.8, [-.05, 1.34, .30]], [0, [-.52, .74, .34]], [.9, [-.50, .84, .30]], [2, REST]); hand(g, 1, x, y, z, 'open', .1); hand(g, 0, ...REST, 'open'); const k = keys(t, [-.8, 0], [0, 1], [1.8, 0]); g[G.twist] = .34 * k; g[G.lean] = .16 * k; g[G.roll] = .06 * k; g[G.hp] = .08 * k; P.face = 'happy'; },
  // between two gestures she only sings
  sing(P, g, t, { hand }) { const w = .03 * sin(t * 1.4); hand(g, 0, -.20, 1.04 + w, .28, 'palm'); hand(g, 1, -.20, 1.04 - w, .28, 'palm'); g[G.hp] = -.06; g[G.roll] = .03 * sin(t * 1.05); P.face = 'happy'; },
  hello(P, g, t, { hand }) { hand(g, 0, -.33 + .09 * sin(t * 8), 1.54, .12, 'wave'); hand(g, 1, ...REST, 'open'); g[G.lean] = .14; g[G.hp] = .16; P.face = 'happy'; },
  // ---- on the sea
  // she stands, her hands folded under the wool, and listens
  fold(P, g, t, { hand }) { const up = keys(t, [5.2, 0], [6.8, 1]); hand(g, 0, .02, .98, .20, 'fold'); hand(g, 1, .045, .95, .22, 'fold'); g[G.lean] = .04 - .05 * up; g[G.hp] = .10 - .26 * up + .012 * sin(t * .8); g[G.roll] = .025 * sin(t * .5); P.face = up > .5 ? 'happy' : 'open'; },
  walk_on(P, g, t, { hand }) { hand(g, 0, .02, 1.02, .20, 'fold'); hand(g, 1, -.20, .86, .14, 'open'); g[G.lean] = .07; g[G.hp] = .06 + .03 * sin(t * .6); P.face = 'happy'; },
  // both hands come together before her breast and open: something small begins to shine
  cup_light(P, g, t, { hand }) { const c = keys(t, [-1.2, 0], [0, 1]), o = keys(t, [.6, 0], [3.4, 1]); both(g, hand, [mix_(-.16, -.045 - .035 * o, c), mix_(.94, 1.06 - .02 * o, c), mix_(.18, .31 + .02 * o, c)], c > .6 ? 'cup' : 'fold', .42); g[G.lean] = .03; g[G.hp] = .20 - .03 * o + .01 * sin(t * .9); P.face = 'happy'; },
  // on her knees she holds it out to him
  show_him(P, g, t, { hand }) { const c = keys(t, [-1.3, 0], [0, 1]), y = 1.14 - .10 * c + .012 * sin(t * 1.2); both(g, hand, [-.05, y, .30 + .17 * c], 'cup', .35); g[G.lean] = .05 + .12 * c; g[G.hp] = -.06 * c; P.face = 'happy'; },
  // the flat hand comes down on the shore
  touch(P, g, t, { hand }) { const k = keys(t, [-.9, 0], [0, 1]), [x, y, z] = at(t, [-.9, [-.10, 1.06, .34]], [0, [-.05, 1.05, .85]]); hand(g, 0, x, y, z, 'table', .08); hand(g, 1, -.04, 1.0, .15, 'fold'); g[G.lean] = .10 + 1.02 * k; g[G.hp] = .10 - .10 * k; P.face = 'open'; },
  // the wind comes up from below: she only lifts her face
  gust(P, g, t, { hand }) { both(g, hand, [-.10, .92, .30], 'tray', .2); g[G.lean] = -.02; g[G.hp] = -.05; P.face = 'open'; },
  // her two hands open slowly to the sides, low: so go the wings
  unfold(P, g, t, { hand }) { const k = keys(t, [-1.2, 0], [0, 1]); both(g, hand, [-.14 - .42 * k, .92 + .20 * k, .30 - .10 * k], 'table', .1); g[G.hp] = -.04; P.face = 'happy'; },
  // light steps: her hands balance a little beside her
  over_water(P, g, t, { hand }) { const w = .035 * sin(t * PI * 2.2); hand(g, 0, -.38, 1.02 + w, .12, 'open', .15); hand(g, 1, -.38, 1.02 - w, .12, 'open', .15); g[G.lean] = .08; g[G.hp] = -.03; P.face = 'happy'; },
  // one hand draws a round in the air, and the wave goes the same way
  draw_ring(P, g, t, { hand }) { const a = PI * (1.05 - 2 * smooth((t + 1.25) / 2.1)), r = .30 * smooth((t + 1.6) / .5); hand(g, 0, -(.12 + r * cos(a)) , 1.36 + r * sin(a), .34, 'wave', .08); hand(g, 1, ...REST, 'open'); g[G.twist] = -.18 * cos(a); g[G.hp] = -.12; P.face = 'open'; },
  // both hands on her heart
  heart(P, g, t, { hand }) { const c = keys(t, [-.6, 0], [0, 1]); hand(g, 0, mix_(-.16, -.035, c), mix_(.98, 1.14, c), mix_(.24, .245, c), 'fold', .35); hand(g, 1, mix_(-.16, -.05, c), mix_(.94, 1.07, c), mix_(.24, .265, c), 'fold', .3); g[G.hp] = .10 * c - .10 * keys(t, [1, 0], [1.8, 1]); g[G.roll] = .02 * sin(t); P.face = t > .1 && t < 1.2 ? 'shut' : 'happy'; },
  // one turn; her hands go out a little, no more
  one_turn(P, g, t, { hand }) { const k = keys(t, [-.7, 0], [0, 1], [1.0, .8], [1.6, .1]); both(g, hand, [-.18 - .30 * k, .98 + .16 * k, .22 - .06 * k], 'open', .12); g[G.up] = .012 * k; g[G.hp] = -.05; P.face = 'shut'; },
  // her eyes were shut, and open
  wake(P, g, t, { hand }) { both(g, hand, [-.17, .96, .22], 'open', .1); g[G.hp] = .05 - .07 * keys(t, [-.2, 0], [.5, 1]); P.face = t < 0 ? 'shut' : 'happy'; },
  // still, one hand on her heart: she is home
  home(P, g, t, { hand }) { hand(g, 0, -.03, 1.13, .16, 'fold', .3); hand(g, 1, -.17, .92, .18, 'open'); g[G.hp] = -.10 + .008 * sin(t * .9); g[G.roll] = .035; P.face = 'happy'; },
  stand(P, g, t, { hand }) { both(g, hand, [-.18, .92, .18], 'open', .1); g[G.hp] = -.08; P.face = 'happy'; },
};
// [from second, gesture, its beat, size]
export const SCORE = [[-9, 'fold', -9], [8.9, 'fold', 9], [19.9, 'walk_on', 20], [33.3, 'cup_light', 35], [40.9, 'show_him', 43], [46.3, 'touch', 47.35], [49.2, 'gust', 49.5], [50.4, 'unfold', 52], [54.8, 'over_water', 55], [57.8, 'draw_ring', 59.2], [60.1, 'heart', 60.9], [62.2, 'one_turn', 63], [64.3, 'wake', 65], [65.5, 'rise_open', 66.6], [71.8, 'stand', 72], [74, 'count', 74.75], [77.2, 'heave', 78], [78.9, 'rise_open', 79.5, 1.35], [81, 'stand', 82], [88.4, 'home', 89]];
export const BEATS = [35, 43, 47.35, 52, 60.9, 63, 66.6, 78, 79.5]; // here a gesture is at its furthest: within .1 s
export const turnOf = T => { let q = SCORE[0]; for (const s of SCORE) if (s[0] <= T) q = s; return q; };
export const kneels = T => keys(T, [41.4, 0], [42.9, 1], [50.4, 1], [52.4, 0]);
// how far her mouth is open: from the sung syllables, or, as long as they are not there, softly while a line runs
export function mouth(T) { if (MOUTH.length) return keys(T, ...MOUTH); const l = LINES.find(q => T >= q[0] && T < q[1] - .35); return l ? .5 + .35 * sin((T - l[0]) / (l[1] - l[0]) * l[2].length * 2 * PI) : 0; }
const wild = { g: new Float64Array(39) };
export function score(P, g, T, tool) { // hands ahead by one spring, the body by its own slower one and .15 s more
  const of = (o, t) => { const [, name, beat, size] = turnOf(t); SNOW[name](P, o, t - beat, { ...tool, size }); return o; }, b = wild.g; b.set(g); of(b, T + BODY); of(g, T + AHEAD);
  for (let i = 0; i < G.R; i++) g[i] = b[i]; const k = kneels(T + .2); g[G.up] -= .60 * k; g[G.fz] -= .02 * k; if (k > .02) g[G.free] = 0;
  const [, name, beat] = turnOf(T); SNOW[name](P, b, T - beat, { ...tool, size: 1 }); const m = mouth(T); if (m > .42 && P.face !== 'wow') P.face = 'talk'; P.quick = QUICK;
}
export function teach() { // to the moves of Eira, as echo/tales/looks.js does
  const own = {}; for (const k in SNOW) own[k] = (P, g, t, tool) => SNOW[k](P, g, t - 1.2, tool); Object.assign(MOVES.eira ||= { ...MOVES.any }, own, { snowfilm(P, g, t, tool) { score(P, g, P.film ?? 0, tool); } }); for (const k in SNOW) LONG[k] ||= 3;
}
