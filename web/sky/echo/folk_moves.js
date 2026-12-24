// WOLKENTUIN: how the figures of the new lands move and in which colours they come (folk.js leads them). A move is a function of its own time:
// it says where hands, head and body want to be; folk.js lets them go there with weight. All places are written for one standard body
// (metres; shoulders at 1.16, mouth at 1.26, hands to the middle = plus), everybody makes his own size of it.
const { sin, cos, min, max, abs, PI } = Math;
export const G = { sit: 0, up: 1, side: 2, fz: 3, lean: 4, twist: 5, roll: 6, hy: 7, hp: 8, hr: 9, eyes: 10, swing: 11, squash: 12, jaw: 13, spin: 14, free: 15, big: 16, kL: 17, kR: 18, R: 19, L: 28, fR: 37, fL: 38 }, NG = 39;
export const FIRM = [22, 60, 34, 34, 30, 30, 30, 42, 42, 36, 90, 40, 70, 160, 60, 40, 60, 90, 90, ...Array(18).fill(64), 80, 80]; // how strong the spring of each is
// how a hand holds: where the fingers point, where the palm looks, how far they are bent (for the right hand; the left one mirrors it)
export const GRIPS = {
  hang: [0.06, -0.98, 0.18, 0.98, 0.08, 0.1, 0.35], lap: [0.42, -0.12, 0.9, 0, -1, -0.1, 0.25], fold: [0.93, 0.20, 0.25, 0.05, -0.25, -0.97, 0.3], table: [0.5, -0.08, 0.86, 0.12, -0.99, 0, 0.28], palm: [0.55, 0.05, 0.83, -0.08, 1, -0.1, 0.4], wave: [0.1, 0.99, 0.06, 0.05, -0.06, 1, 0.06], open: [0.3, 0.35, 0.88, 0.75, 0.55, -0.4, 0.3], tray: [-0.35, 0.05, 0.93, 0, 1, 0, 0.12], give: [0.2, -0.05, 0.97, 0.3, 0.94, 0.1, 0.25], chin: [0.45, 0.80, -0.38, -0.2, -0.35, -0.92, 0.9], hip: [0.75, -0.6, 0.25, 0.4, 0.2, -0.88, 0.6], clap: [0.35, 0.6, 0.72, 0.92, -0.2, -0.3, 0.1],
  cup: [0.32, 0.72, 0.60, 0.88, -0.22, -0.25, 0.35], up: [-0.12, 0.97, 0.1, 0.35, 0.05, 0.9, 0.12], pole: [0.12, 0.02, 0.99, 0.99, 0, -0.1, 1.45], down: [0.95, -0.08, 0.28, 0.08, 0, 1, 1.45], fist: [0.2, 0.2, 0.95, 0.9, -0.3, -0.2, 1.4], temple: [0.80, 0.55, -0.1, 0.1, -0.25, -0.95, 0.05], point: [0.05, 0.08, 0.99, 0.9, -0.3, 0, 0.15], shy: [0.6, 0.72, -0.2, 0.15, -0.2, -0.96, 0.35], limp: [0.05, -0.75, 0.62, 0.1, -0.62, -0.75, 0.55], claw: [0.05, 0.55, 0.82, 0.1, -0.80, 0.55, 0.75], carry: [0.10, 0.45, 0.89, 0.98, -0.1, -0.1, 1.45], spread: [-0.55, 0.45, 0.68, 0.55, 0.35, 0.75, 0.12], mouth: [0.7, 0.45, -0.52, -0.36, -0.46, -0.81, 1.1],
};
// so long a move takes that is played once, in seconds
export const LONG = { wave: 2.4, bow: 2.3, call: 2.6, scared: 1.7, laugh: 2.4, point: 2, salute: 2.1, stumble: 2.3, cheer: 2.2, clap: 2, wake: 2.6, strike: 1.45, fall: 1.7, boo: 1.35, spin: 1.3, hide: 1.6, peek: 2.2, throw: 2.4, touched: 3, serve: 2, eat: 2.4, reach: 2.2, turnaway: 2.4, weep: 3, freeze: 2, sink: 1.8, stand: 2, lean: 3, talk: 2.4, sit: 3, bored: 4, guard: 2 };
const smooth = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); }, K = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * smooth((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; }; // from one mark to the next
const both = (g, h, x, y, z, grip, bend) => { h(g, 0, x, y, z, grip, bend); h(g, 1, x, y, z, grip, bend); };

// ================================================================== everybody
const any = {
  base(P, g, l, { hand }) { both(g, hand, -0.225, 0.80, 0.03, 'hang'); g[G.side] = sin(l * 0.55) * 0.014; g[G.roll] = sin(l * 0.55) * 0.03; g[G.hy] = sin(l * 0.37) * 0.16 + sin(l * 0.23 + 1) * 0.12; g[G.hr] = sin(l * 0.41) * 0.03; g[G.hp] = sin(l * 0.8) * 0.02; },
  wave(P, g, t, { hand }) { hand(g, 0, -0.33 + sin(t * 9) * 0.085, 1.50, 0.12, 'wave'); g[G.R + 3] += sin(t * 9 - 0.6) * 0.35; g[G.roll] = -0.07; g[G.hr] = 0.12; g[G.up] = abs(sin(t * 4.5)) * 0.012; P.quick = 2; P.face = 'happy'; },
  bow(P, g, t, { hand }) { const k = K(t, [0, 0], [0.7, 1], [1.4, 1], [2.1, 0]); both(g, hand, 0.0, 1.02 - k * 0.02, 0.20, 'fold'); g[G.lean] = k * 0.95; g[G.hp] = k * 0.30; g[G.hy] = 0; g[G.fz] = -k * 0.05; P.face = k > 0.5 ? 'shut' : 'happy'; },
  call(P, g, t, { hand }) { const k = max(0, sin(t * 5)); both(g, hand, -0.085, 1.235, 0.155, 'cup'); g[G.lean] = 0.05 + k * 0.10; g[G.hp] = -0.12 - k * 0.08; g[G.up] = k * 0.012; P.face = k > 0.25 ? 'talk' : 'wow'; },
  scared(P, g, t, { hand }) { const s = sin(t * 34) * 0.008 * max(0.25, 1 - t * 0.5); both(g, hand, -0.125 + s, 1.24 + s, 0.155, 'shy'); g[G.lean] = -0.16; g[G.up] = -0.045 + K(t, [0, 0.10], [0.16, 0.10], [0.4, 0]); g[G.hp] = 0.05; g[G.hy] = s * 4; g[G.side] = s; g[G.fz] = -0.05; g[G.squash] = 0.2; P.quick = 2.6; P.face = 'wow'; },
  sit(P, g, t, { hand }) { g[G.sit] = 1; both(g, hand, -0.10, 0.955, 0.30, 'lap'); g[G.lean] = 0.04; },
  talk(P, g, t, { hand }) { const a = sin(t * 2.3), b = sin(t * 1.7 + 1.2); hand(g, 0, -0.16 - a * 0.05, 1.04 + a * 0.06, 0.25 + b * 0.03, 'open'); hand(g, 1, -0.17 + b * 0.04, 1.0 + b * 0.05, 0.22, 'palm'); g[G.hp] = sin(t * 4.1) * 0.05; g[G.hr] = sin(t * 1.3) * 0.08; g[G.lean] = 0.05; if (!P.says) P.face = sin(t * 17 + sin(t * 6) * 2) > -0.1 ? 'talk' : 'open'; },
  laugh(P, g, t, { hand }) { const b = abs(sin(t * 9.5)); g[G.up] = b * 0.016; g[G.lean] = -0.14 + b * 0.04; g[G.hp] = -0.24 + b * 0.08; g[G.squash] = b * 0.25; hand(g, 0, 0.0, 1.0, 0.18, 'fold'); hand(g, 1, 0.02, 0.96, 0.18, 'fold'); P.face = 'happy'; P.quick = 1.4; },
  point(P, g, t, { hand }) { const k = K(t, [0, 0.4], [0.35, 1]); hand(g, 0, -0.14, 1.16 + k * 0.05, 0.20 + k * 0.24, 'point'); g[G.twist] = 0.16; g[G.lean] = 0.07; g[G.fz] = 0.03; P.quick = 1.6; },
  cheer(P, g, t, { hand }) { const j = abs(sin(t * 5.2)); both(g, hand, -0.27 - sin(t * 10) * 0.03, 1.50 + j * 0.06, 0.08, 'up'); g[G.up] = j * 0.075 - 0.02; g[G.squash] = (1 - j) * 0.3; g[G.hp] = -0.16; P.quick = 2; P.face = 'happy'; },
  clap(P, g, t, { hand }) { const c = max(0, cos(t * 11)); both(g, hand, -0.015 - c * 0.11, 1.12, 0.27, 'clap'); g[G.up] = abs(sin(t * 5.5)) * 0.01; g[G.hr] = sin(t * 2) * 0.06; P.quick = 3; P.face = 'happy'; },
  eat(P, g, t, { hand }) { const k = K(t % 2.4, [0, 0], [0.5, 1], [1.1, 1], [1.6, 0]); hand(g, 0, -0.12 + k * 0.08, 1.02 + k * 0.17, 0.25 - k * 0.07, 'mouth'); hand(g, 1, -0.12, 0.98, 0.2, 'open'); g[G.hp] = k * 0.10; P.face = k > 0.8 ? 'talk' : 'happy'; },
  ride(P, g, t, { hand }) { g[G.sit] = 1; const u = sin(t * 0.9 + P.slot) > 0.1; if (u) both(g, hand, -0.26 - sin(t * 7) * 0.02, 1.50, 0.10, 'up'); else both(g, hand, -0.13, 1.03, 0.34, 'pole'); g[G.lean] = u ? -0.08 : 0.06; g[G.roll] = sin(t * 1.6 + P.slot) * 0.07; g[G.hp] = -0.08; P.face = u ? 'happy' : sin(t * 0.7 + P.slot * 2) > 0.5 ? 'wow' : 'happy'; },
  serve(P, g, t, { hand }) { const k = K(t, [0, 0], [0.5, 1], [1.4, 1], [1.9, 0]); both(g, hand, -0.10, 1.0 + k * 0.05, 0.22 + k * 0.16, 'give'); g[G.lean] = k * 0.22; g[G.hp] = k * 0.08; P.face = 'happy'; },
  stand(P, g) { g[G.side] = g[G.roll] = g[G.hy] = g[G.hr] = 0; },
};
const quiet = g => { g[G.side] = g[G.roll] = g[G.hr] = g[G.hy] = g[G.hp] = 0; };

// ================================================================== the princess: straight, light, and quickly bored
const princess = {
  base(P, g, l, o) { any.base(P, g, l, o); o.hand(g, 0, 0.005, 0.965, 0.165, 'fold'); o.hand(g, 1, 0.02, 0.945, 0.175, 'fold'); g[G.swing] = 0.15; g[G.hp] = -0.03 + sin(l * 0.8) * 0.02; },
  bored(P, g, t, { hand }) { const s = K(t % 6, [0, 0], [0.9, 1], [1.4, 1], [2.6, 0]); hand(g, 0, 0.0, 1.145 + s * 0.012, 0.150, 'chin'); hand(g, 1, 0.05, 1.0, 0.18, 'fold'); g[G.hr] = -0.20; g[G.hp] = 0.10 - s * 0.10; g[G.up] = s * 0.014 - 0.008; g[G.lean] = 0.10 - s * 0.06; g[G.hy] = 0.15 + sin(t * 0.5) * 0.25; g[G.roll] = -0.07; P.face = t % 6 > 1.2 && t % 6 < 2.6 ? 'shut' : 'half'; },
  lean(P, g, t, { hand }) { both(g, hand, -0.16, 0.93, 0.36, 'table'); g[G.lean] = 0.62; g[G.hp] = -0.30 + sin(t * 0.9) * 0.05; g[G.hy] = sin(t * 0.6) * 0.30; g[G.fz] = 0.04; g[G.free] = 1; },
  touched(P, g, t, { hand }) { hand(g, 0, 0.045, 1.115, 0.125, 'fold'); hand(g, 1, 0.045, 1.090, 0.140, 'fold'); g[G.hr] = 0.17 + sin(t * 1.4) * 0.03; g[G.roll] = sin(t * 1.4) * 0.05; g[G.up] = K(t, [0, 0], [0.5, 0.012], [1, 0]); g[G.hp] = 0.06; P.face = t % 3.4 < 0.8 ? 'sad' : 'happy'; },
  throw(P, g, t, { hand }) { const a = K(t, [0, 0], [0.6, 1], [0.85, 1], [1.05, 0]), b = K(t, [0.8, 0], [1.05, 1], [1.7, 0.8], [2.4, 0]); hand(g, 0, 0.10 - a * 0.10 + b * -0.12, 1.05 + a * 0.18 - b * 0.05, 0.14 - a * 0.10 + b * 0.38, 'give'); hand(g, 1, -0.12 - a * 0.10, 1.05 + a * 0.18 - b * 0.02, 0.12 - a * 0.08 + b * 0.36, 'give'); g[G.twist] = a * 0.5 - b * 0.15; g[G.lean] = -a * 0.12 + b * 0.55; g[G.hp] = b * 0.12; g[G.hy] = -a * 0.2; P.quick = 2.4; P.face = b > 0.3 ? 'happy' : 'open'; },
  call(P, g, t, o) { any.call(P, g, t, o); g[G.lean] += 0.18; g[G.hp] -= 0.10; },
  wave(P, g, t, o) { any.wave(P, g, t, o); o.hand(g, 1, 0.02, 0.96, 0.17, 'fold'); },
  bow(P, g, t, { hand }) { const k = K(t, [0, 0], [0.7, 1], [1.4, 1], [2.1, 0]); both(g, hand, -0.30, 0.86, 0.06, 'open'); g[G.up] = -k * 0.15; g[G.lean] = k * 0.22; g[G.hp] = k * 0.22; g[G.hr] = k * 0.06; P.face = k > 0.6 ? 'shut' : 'happy'; }, // she drops into her skirts
  sit(P, g, t, { hand }) { g[G.sit] = 1; hand(g, 0, 0.0, 0.94, 0.26, 'fold'); hand(g, 1, 0.02, 0.92, 0.27, 'fold'); g[G.hp] = -0.02; },
};
// ================================================================== the round knight: proud, and always a little out of balance
const spear = (g, hand, x = -0.30, y = 1.0, z = 0.17) => hand(g, 0, x, y, z, 'pole');
const knight = {
  base(P, g, l, o) { any.base(P, g, l, o); spear(g, o.hand); o.hand(g, 1, -0.24, 0.84, 0.05, 'hang'); g[G.swing] = 0.35; g[G.lean] = -0.06; g[G.up] = -0.01; g[G.roll] *= 1.6; },
  guard(P, g, t, { hand }) { quiet(g); spear(g, hand, -0.31, 1.03, 0.14); hand(g, 1, -0.17, 0.86, 0.09, 'hip'); g[G.lean] = -0.10; g[G.hp] = -0.05; g[G.hy] = sin(t * 0.4) * 0.35; },
  salute(P, g, t, { hand }) { const k = K(t, [0, 0], [0.32, 1], [1.5, 1], [1.9, 0]); quiet(g); spear(g, hand, -0.31, 1.03, 0.14); hand(g, 1, -0.20 + k * 0.09, 0.84 + k * 0.57, 0.05 + k * 0.07, k > 0.3 ? 'temple' : 'hang'); g[G.lean] = -0.13; g[G.up] = K(t, [0, 0], [0.18, -0.025], [0.36, 0.014], [0.6, 0]); g[G.kL] = K(t, [0, 0], [0.16, 0.5], [0.30, 0]); P.quick = 2.4; P.face = 'happy'; },
  point(P, g, t, { hand }) { const k = K(t, [0, 0.4], [0.35, 1]); hand(g, 1, -0.14, 1.16 + k * 0.03, 0.20 + k * 0.22, 'point'); g[G.twist] = -0.18; P.quick = 1.6; },
  wave(P, g, t, { hand }) { hand(g, 1, -0.33 + sin(t * 8) * 0.08, 1.46, 0.10, 'wave'); g[G.roll] = 0.09 + sin(t * 8) * 0.02; g[G.up] = abs(sin(t * 4)) * 0.018; P.quick = 1.8; P.face = 'happy'; },
  stumble(P, g, t, { hand }) { // his foot hooks behind something; he rows with his arm, stands, and acts as if nothing happened
    const a = K(t, [0, 0], [0.16, 1], [0.5, -0.45], [0.8, 0.30], [1.1, 0]), p = K(t, [1.3, 0], [1.6, 1], [2.1, 1], [2.3, 0]); g[G.fz] = a * 0.16; g[G.lean] = a * 0.62 - p * 0.14; g[G.roll] = sin(t * 11) * 0.16 * max(0, 1 - t * 0.9); g[G.up] = -abs(a) * 0.05; g[G.hp] = a * 0.35 - p * 0.10; hand(g, 1, -0.34, 1.12 + sin(t * 15) * 0.24 * max(0, 1 - t * 0.85), 0.10 + cos(t * 15) * 0.18 * max(0, 1 - t * 0.85), 'open'); if (p > 0.3) hand(g, 1, 0.02, 1.08, 0.24, 'fist'); spear(g, hand, -0.34, 1.0 + a * 0.10, 0.2); g[G.kR] = K(t, [0, 0], [0.12, 0.7], [0.3, 0]); P.quick = 2.6; P.face = t < 1.0 ? 'wow' : p > 0.3 ? 'shut' : 'open'; },
  cheer(P, g, t, { hand }) { const j = abs(sin(t * 4.6)); spear(g, hand, -0.30, 1.34 + j * 0.06, 0.16); hand(g, 1, -0.28, 1.44 + j * 0.05, 0.08, 'fist'); g[G.up] = j * 0.07 - 0.025; g[G.squash] = (1 - j) * 0.3; g[G.hp] = -0.14; P.quick = 2; P.face = 'happy'; },
  bow(P, g, t, o) { const k = K(t, [0, 0], [0.7, 1], [1.4, 1], [2.1, 0]); spear(g, o.hand); o.hand(g, 1, 0.04, 1.04, 0.24, 'fold'); g[G.lean] = k * 0.75; g[G.hp] = k * 0.25; P.face = k > 0.5 ? 'shut' : 'happy'; },
  talk(P, g, t, o) { any.talk(P, g, t, o); spear(g, o.hand); }, laugh(P, g, t, o) { any.laugh(P, g, t, o); spear(g, o.hand); g[G.lean] = -0.20; }, call(P, g, t, o) { any.call(P, g, t, o); spear(g, o.hand); }, serve(P, g, t, o) { any.serve(P, g, t, o); spear(g, o.hand); },
  scared(P, g, t, o) { any.scared(P, g, t, o); spear(g, o.hand, -0.16, 1.02, 0.28); }, clap(P, g, t, o) { any.clap(P, g, t, o); spear(g, o.hand); }, sit(P, g, t, o) { any.sit(P, g, t, o); spear(g, o.hand, -0.30, 1.0, 0.24); },
};
// ================================================================== the empty suit: stiff, heavy, it creaks from joint to joint
const steps = (t, n = 6) => (Math.floor(t * n) + smooth((t * n) % 1 * 2.4)) / n; // it moves in jerks
const rest = (g, hand) => { hand(g, 0, 0.055, 1.13, 0.235, 'down'); hand(g, 1, 0.055, 1.05, 0.235, 'down'); };
const armour = {
  base(P, g, l, { hand }) { quiet(g); hand(g, 0, -0.27, 0.98, 0.20, 'carry'); hand(g, 1, -0.25, 0.84, 0.05, 'fist'); g[G.swing] = 0.7; g[G.hy] = steps(sin(l * 0.4) * 0.5 + 0.5, 3) * 0.6 - 0.3; g[G.lean] = 0.04; g[G.jaw] = max(0, sin(l * 1.1)) * 0.08; P.flick = 0.9 + sin(l * 2.3) * 0.12; },
  guard(P, g, t, { hand }) { quiet(g); rest(g, hand); g[G.hp] = 0.04; g[G.hy] = steps(sin(t * 0.35) * 0.5 + 0.5, 3) * 0.7 - 0.35; },
  stand(P, g, t, { hand }) { quiet(g); rest(g, hand); g[G.hp] = 0.10; P.flick = 0; },
  dead(P, g, t, { hand }) { quiet(g); rest(g, hand); g[G.hp] = 0.46; g[G.hr] = 0.14; g[G.lean] = 0.16; g[G.up] = -0.02; g[G.jaw] = 0.30; P.flick = 0; },
  wake(P, g, t, { hand }) { // a shiver runs up, two lights go on, the head comes up with a jerk, the shoulders fall in place
    const s = t < 1.3 ? sin(t * 47) * 0.012 * K(t, [0.1, 0], [0.4, 1], [1.2, 1.2], [1.4, 0]) : 0, h = K(t, [0.9, 1], [1.05, 0.45], [1.25, 0.45], [1.4, -0.25], [1.7, 0]), b = K(t, [1.5, 1], [1.8, 0]); quiet(g); rest(g, hand); g[G.hp] = 0.46 * h; g[G.hr] = 0.14 * h + s * 3; g[G.lean] = 0.16 * b + s * 2; g[G.roll] = s * 2; g[G.up] = -0.02 * b + K(t, [1.5, 0], [1.7, 0.03], [1.9, 0]); g[G.jaw] = K(t, [0, 0.3], [1.3, 0.3], [1.42, 0], [1.6, 0.8], [1.75, 0], [2.0, 0.6], [2.2, 0]); g[G.hy] = K(t, [1.9, 0], [2.1, 0.5], [2.4, 0.5], [2.6, 0]); P.quick = 2.5; P.flick = t < 0.55 ? 0 : t < 0.7 ? 0.6 : t < 0.82 ? 0.15 : K(t, [0.82, 0.3], [1.5, 1.35], [2.2, 1]); },
  strike(P, g, t, { hand }) { const a = K(t, [0, 0], [0.55, 1], [0.70, 1], [0.86, 0]), b = K(t, [0.70, 0], [0.86, 1], [1.15, 1], [1.45, 0]); hand(g, 0, -0.16 - a * 0.02 + b * 0.14, 1.08 + a * 0.40 - b * 0.14, 0.24 - a * 0.10 + b * 0.24, b > 0.4 ? 'point' : 'carry', 1.45); hand(g, 1, -0.26, 1.04 + a * 0.05, 0.20 + a * 0.12 - b * 0.15, 'fist'); g[G.twist] = -a * 0.42 + b * 0.38; g[G.lean] = -a * 0.12 + b * 0.42; g[G.up] = a * 0.015 - b * 0.07; g[G.fz] = -a * 0.05 + b * 0.12; g[G.jaw] = a * 0.8; P.quick = 3.2; P.flick = 1 + a * 0.4; },
  fall(P, g, t, { hand }) { const k = K(t, [0, 0], [0.25, 0.15], [0.7, 1]), q = K(t, [0.62, 0], [0.74, 1], [0.95, 0.2], [1.2, 0]); g[G.up] = -k * 0.52 + q * 0.03; g[G.lean] = k * 0.75; g[G.hp] = k * 0.7; g[G.hr] = k * 0.4 + q * 0.2; g[G.roll] = k * 0.12; g[G.jaw] = 0.9 * k; both(g, hand, -0.22, 0.80 + q * 0.05, 0.22, 'limp'); P.quick = 2.2; P.flick = K(t, [0, 1.4], [0.5, 1], [1.1, 0]); if (t > 0.6) P.held[0] = false; },
  salute(P, g, t, o) { armour.guard(P, g, t, o); g[G.hp] = K(t, [0, 0], [0.4, 0.35], [1.2, 0.35], [1.7, 0]); }, wave(P, g, t, o) { any.wave(P, g, t, o); o.hand(g, 0, -0.27, 0.98, 0.20, 'carry'); o.hand(g, 1, -0.32 + steps(sin(t * 6) * 0.5 + 0.5, 3) * 0.12, 1.46, 0.10, 'wave'); },
};
// ================================================================== ghosts
const lantern = {
  base(P, g, l, { hand }) { hand(g, 0, -0.38 - sin(l * 1.7) * 0.03, 1.10 + sin(l * 1.9) * 0.05, 0.12, 'limp'); hand(g, 1, -0.38 - sin(l * 1.7 + 1) * 0.03, 1.10 + sin(l * 1.9 + 1) * 0.05, 0.12, 'limp'); g[G.roll] = sin(l * 1.1) * 0.10; g[G.hy] = sin(l * 0.5) * 0.3; g[G.squash] = sin(l * 1.9) * 0.18; P.flick = 0.92 + sin(l * 7.3) * 0.05 + sin(l * 11.7) * 0.04; },
  boo(P, g, t, { hand }) { const k = K(t, [0, 0], [0.22, -0.7], [0.36, 1.15], [0.5, 1], [1.05, 1], [1.35, 0]), a = max(0, k); g[G.big] = 1 + (k < 0 ? k * 0.18 : k * 0.30); g[G.squash] = k < 0 ? 0.9 : -0.5 * a; both(g, hand, -0.36 - a * 0.03 + sin(t * 26) * 0.012 * a, 1.16 + a * 0.30, 0.16 + a * 0.10, a > 0.2 ? 'claw' : 'limp'); g[G.fz] = a * 0.12; P.quick = 4; P.face = a > 0.2 ? 'talk' : 'shut'; P.flick = 0.85 + a * 0.6; },
  hide(P, g, t, { hand }) { const k = K(t, [0, 0], [0.4, 1]); both(g, hand, -0.09 * k - 0.3 * (1 - k), 1.27, 0.27, 'shy'); g[G.squash] = k * 0.9; g[G.up] = -k * 0.14; g[G.big] = 1 - k * 0.12; P.face = 'shut'; P.flick = 1 - k * 0.5; },
  spin(P, g, t) { g[G.spin] = 0; const k = smooth(t / 1.1); g[G.up] = sin(k * PI) * 0.16; g[G.squash] = -sin(k * PI) * 0.5; g[G.spin] = t < 1.25 ? k * PI * 2 : 0; P.face = 'happy'; if (t > 1.1 && P.c[G.spin] > 3) { P.c[G.spin] -= PI * 2; g[G.spin] = 0; } },
  laugh(P, g, t, { hand }) { const b = abs(sin(t * 9)); g[G.squash] = b * 0.7; g[G.up] = b * 0.05; g[G.roll] = sin(t * 4.5) * 0.18; both(g, hand, -0.30, 1.06, 0.24, 'fold'); P.quick = 1.8; P.face = 'happy'; P.flick = 0.9 + b * 0.25; },
  peek(P, g, t, { hand }) { const k = K(t, [0, 0], [0.5, 1], [1.6, 1], [2.1, 0]); g[G.roll] = k * 0.55; g[G.side] = k * 0.16; g[G.hr] = -k * 0.15; hand(g, 0, -0.20, 1.18, 0.24, 'table'); hand(g, 1, -0.34, 1.14, 0.2, 'table'); P.face = t % 1.1 < 0.12 ? 'shut' : 'open'; },
  wave(P, g, t, o) { any.wave(P, g, t, o); o.hand(g, 0, -0.42 + sin(t * 9) * 0.07, 1.46, 0.14, 'wave'); }, float() {}, reach(P, g, t, { hand }) { both(g, hand, -0.20, 1.20, 0.42, 'open'); g[G.lean] = 0.22; }, bow(P, g, t, { hand }) { const k = K(t, [0, 0], [0.7, 1], [1.4, 1], [2.1, 0]); both(g, hand, -0.26, 1.04, 0.24, 'fold'); g[G.lean] = k * 0.7; P.face = k > 0.5 ? 'shut' : 'happy'; }, call(P, g, t, o) { any.call(P, g, t, o); both(g, o.hand, -0.17, 1.24, 0.30, 'cup'); }, scared(P, g, t, o) { any.scared(P, g, t, o); both(g, o.hand, -0.18, 1.26, 0.30, 'shy'); P.face = 'talk'; },
};
const imp = { ...lantern,
  base(P, g, l, o) { lantern.base(P, g, l, o); both(g, o.hand, -0.33 - sin(l * 3.1) * 0.03, 1.06 + sin(l * 2.7) * 0.07, 0.14, 'open'); g[G.hr] = sin(l * 1.3) * 0.16; g[G.up] = sin(l * 2.6) * 0.03; P.flick = 1; },
  laugh(P, g, t, o) { lantern.laugh(P, g, t, o); g[G.lean] = -0.25; }, reach: lantern.reach };
const lady = {
  base(P, g, l, { hand }) { hand(g, 0, 0.0, 1.0 + sin(l * 1.1) * 0.012, 0.17, 'limp'); hand(g, 1, 0.02, 0.98 + sin(l * 1.1 + 0.5) * 0.012, 0.18, 'limp'); g[G.hr] = 0.10 + sin(l * 0.5) * 0.08; g[G.hp] = 0.08; g[G.hy] = sin(l * 0.33) * 0.35; g[G.roll] = sin(l * 0.7) * 0.05; P.flick = 0.9 + sin(l * 1.3) * 0.1; },
  reach(P, g, t, { hand }) { const k = K(t, [0, 0], [0.9, 1]); hand(g, 0, -0.10, 1.05 + k * 0.10, 0.22 + k * 0.20, 'open'); hand(g, 1, -0.14, 1.0 + k * 0.04, 0.18 + k * 0.16, 'open'); g[G.lean] = k * 0.28; g[G.hp] = -k * 0.10; g[G.hr] = 0.18; },
  turnaway(P, g, t, { hand }) { const k = K(t, [0, 0], [1, 1]); g[G.twist] = k * 0.8; g[G.hy] = k * 1.1; g[G.hp] = k * 0.22; hand(g, 0, 0.0, 1.17, 0.15, 'shy'); hand(g, 1, 0.0, 1.0, 0.17, 'limp'); P.face = 'shut'; },
  boo(P, g, t, { hand }) { const k = K(t, [0, 0], [0.30, -0.6], [0.48, 1.1], [0.62, 1], [1.05, 1], [1.35, 0]), a = max(0, k); g[G.big] = 1 + a * 0.16; g[G.up] = k * 0.16; both(g, hand, -0.34 - a * 0.05, 1.02 + a * 0.46, 0.18 + a * 0.10, a > 0.2 ? 'claw' : 'limp'); g[G.lean] = k < 0 ? -0.2 : a * 0.22; g[G.hp] = k < 0 ? 0.4 : -0.16; P.quick = 3.4; P.face = a > 0.2 ? 'talk' : 'shut'; P.flick = 0.8 + a * 0.7; },
  weep(P, g, t, { hand }) { const s = sin(t * 7) * 0.012; both(g, hand, 0.0, 1.235 + s, 0.150, 'shy'); g[G.hp] = 0.34; g[G.lean] = 0.18; g[G.up] = s; g[G.hy] = 0; P.face = 'shut'; }, float() {}, call(P, g, t, o) { any.call(P, g, t, o); }, laugh(P, g, t, { hand }) { const b = abs(sin(t * 7)); hand(g, 0, 0.02, 1.20, 0.17, 'shy'); g[G.up] = b * 0.02; g[G.hr] = 0.16; P.face = 'happy'; },
};
const butler = {
  base(P, g, l, { hand }) { any.base(P, g, l, { hand }); hand(g, 1, -0.24, 1.08 + sin(l * 1.4) * 0.012, 0.22, 'tray'); hand(g, 0, 0.06, 0.95, -0.10, 'hip'); g[G.lean] = 0.03; g[G.hp] = -0.06; g[G.hr] = 0.03; },
  bow(P, g, t, { hand }) { const k = K(t, [0, 0], [0.8, 1], [1.5, 1], [2.2, 0]); hand(g, 1, -0.28, 1.10 + k * 0.10, 0.20, 'tray'); hand(g, 0, 0.05, 1.04, 0.19, 'fold'); g[G.lean] = k * 0.85; g[G.hp] = k * 0.2; g[G.free] = k; P.face = k > 0.5 ? 'shut' : 'open'; },
  serve(P, g, t, { hand }) { const k = K(t, [0, 0], [0.6, 1], [1.4, 1], [1.95, 0]); hand(g, 1, -0.16, 1.04, 0.22 + k * 0.18, 'tray'); hand(g, 0, -0.14, 1.0 + k * 0.08, 0.20 + k * 0.12, 'give'); g[G.lean] = k * 0.28; g[G.free] = k; P.face = 'happy'; },
  point(P, g, t, o) { any.point(P, g, t, o); o.hand(g, 1, -0.24, 1.10, 0.20, 'tray'); }, wave(P, g, t, o) { any.wave(P, g, t, o); o.hand(g, 1, -0.24, 1.10, 0.20, 'tray'); g[G.up] = 0; }, talk(P, g, t, o) { any.talk(P, g, t, o); o.hand(g, 1, -0.24, 1.10, 0.20, 'tray'); }, laugh(P, g, t, o) { any.laugh(P, g, t, o); o.hand(g, 1, -0.24, 1.10, 0.20, 'tray'); g[G.lean] = -0.08; P.face = 'happy'; },
  scared(P, g, t, o) { any.scared(P, g, t, o); const s = sin(t * 40) * 0.014; o.hand(g, 1, -0.24, 1.12 + s, 0.20, 'tray'); o.hand(g, 0, -0.08, 1.27, 0.14, 'shy'); }, call(P, g, t, o) { any.call(P, g, t, o); o.hand(g, 1, -0.24, 1.10, 0.20, 'tray'); }, float() {}, sit(P, g, t, o) { any.sit(P, g, t, o); o.hand(g, 1, -0.24, 1.10, 0.20, 'tray'); }, cheer(P, g, t, o) { any.cheer(P, g, t, o); o.hand(g, 1, -0.24, 1.30, 0.16, 'tray'); }, clap(P, g, t, o) { butler.serve(P, g, t, o); },
};
const follower = {
  base(P, g, l, { hand }) { quiet(g); both(g, hand, -0.19, 0.79, 0.06 + sin(l * 0.7) * 0.02, 'hang'); g[G.fR] = g[G.fL] = 0.25; g[G.hr] = 0.22; g[G.hp] = 0.12; g[G.roll] = sin(l * 1.2) * 0.04; g[G.lean] = 0.08; P.flick = 0.9; },
  freeze(P, g, t, { hand }) { quiet(g); both(g, hand, -0.19, 0.80, 0.05, 'hang'); g[G.hr] = K(t, [0, 0.22], [2.5, 0.42]); g[G.hp] = 0.02; g[G.lean] = 0; },
  reach(P, g, t, { hand }) { const k = K(t, [0, 0], [1.4, 1]); hand(g, 0, -0.10, 0.90 + k * 0.32, 0.12 + k * 0.32, 'claw', 0.2); hand(g, 1, -0.16, 0.80 + k * 0.10, 0.10 + k * 0.1, 'limp'); g[G.lean] = k * 0.28; g[G.hp] = -k * 0.12; g[G.hr] = 0.34; },
  sink(P, g, t, { hand }) { const k = K(t, [0, 0], [1.7, 1]); g[G.up] = -k * 1.05; g[G.squash] = k * 0.8; both(g, hand, -0.28, 0.80 + k * 0.35, 0.10, 'limp'); g[G.hp] = k * 0.4; }, float() {}, wave(P, g, t, { hand }) { hand(g, 0, -0.26 + sin(t * 3) * 0.05, 1.40, 0.10, 'wave', 0.2); g[G.hr] = 0.4; }, scared(P, g, t, { hand }) { both(g, hand, -0.02, 1.26, 0.16, 'shy', 0.3); g[G.lean] = -0.25; g[G.squash] = 0.4; P.quick = 2.4; }, boo(P, g, t, o) { lady.boo(P, g, t, o); },
};
// ================================================================== the fair
const keeper = {
  base(P, g, l, o) { any.base(P, g, l, o); o.hand(g, 1, -0.19, 0.93, 0.07, 'hip'); g[G.lean] = -0.03; },
  call(P, g, t, { hand }) { const k = max(0, sin(t * 4.6)); hand(g, 1, -0.10, 1.22, 0.165, 'cup'); hand(g, 0, -0.30 - sin(t * 4.6) * 0.06, 1.34 + k * 0.10, 0.22, 'spread'); g[G.lean] = -0.05 + k * 0.05; g[G.hp] = -0.12; g[G.up] = k * 0.012; g[G.roll] = 0.06; P.quick = 1.5; P.face = k > 0.2 ? 'talk' : 'happy'; },
};
const visitor = { ...any,
  base(P, g, l, o) { any.base(P, g, l, o); const b = P.variant % 4; if (b === 2) { g[G.up] = max(0, sin(l * 2.6)) * 0.014; g[G.hr] = sin(l * 1.1) * 0.12; } if (b === 3) { g[G.lean] = 0.10; o.hand(g, 0, 0.05, 0.92, -0.10, 'hip'); o.hand(g, 1, 0.05, 0.93, -0.10, 'hip'); g[G.swing] = 0; } if (b === 0) o.hand(g, 1, -0.10, 1.0, 0.14, 'fold'); } };
export const MOVES = { any, princess, knight, armour, lantern, imp, lady, butler, follower, keeper, visitor };

// ================================================================== faces: the pieces of a face that move (eyes, happy arches, smile, open mouth, brows; made by art/sky/folk_people.py)
// eyes open 0..1.2, arches 0 or 1, smile wide and high, mouth wide and open, brows up and down
export const MOODS = { open: [1, 0, 1, 1, 0.8, 0, 0], half: [0.62, 0, 0.9, 0.8, 0.8, 0, -0.2], shut: [0.05, 0, 0.95, 0.9, 0.8, 0, 0], happy: [1, 1, 1.18, 1.25, 0.9, 0, 0.6], laugh: [1, 1, 1, 1, 1.05, 0.9, 0.8], wow: [1.16, 0, 1, 1, 0.62, 0.95, 1.2], angry: [0.74, 0, 0.78, 0.45, 0.8, 0, -1.1], sad: [0.66, 0, 0.7, 0.35, 0.8, 0, 0.9], talk: [1, 0, 1, 1, 0.82, 0.8, 0.25] };
Object.assign(MOODS, { bored: MOODS.half, sleepy: MOODS.half, touched: MOODS.happy, joy: MOODS.laugh, scared: MOODS.wow, calling: MOODS.talk });
// the paper lantern and the small one have painted faces: which picture of the sheet for which mood
const four = { open: 0, half: 0, bored: 0, shut: 1, sleepy: 1, happy: 2, laugh: 2, touched: 2, wow: 3, scared: 3, calling: 3, talk: 3, angry: 0, sad: 1 };
export const FACES = { lantern: { cells: four, n: 2, w: 192 / 2048, h: 192 / 2048 }, imp: { cells: four, n: 2, w: 160 / 2048, h: 192 / 2048 } };
// ================================================================== colours. Eight for everybody: skin, hair, cloth, its trim, second cloth, shoes or leather, as painted, metal
const W = '#FFFFFF';
export const LOOKS = {
  princess: { face: 'princess', tall: 1.72, elbow: 0.30, lap: [-0.80, 0.16, -0.34, 0.72, 0.60, 0.68], sets: [['#F6CDB2', '#BE7E48', '#D9607C', '#FFF1DC', '#3F9C96', '#B8475E', W, '#E2A93F']] },
  knight: { face: 'knight', tall: 1.66, right: true, bow: 0.05, heavy: 0.85, elbow: 0.45, more: true, each: [{}, { tall: 1.84, heavy: 0.75, bow: 0.02, hair: '#DDD5CC' }, { tall: 1.74, heavy: 1, bow: 0, elbow: 0.28, hair: '#A8482A' }], sets: [['#F0BE9C', '#A8662E', '#E8EEF4', '#C8402E', '#3C4A72', '#6A4630', W, '#DCE4EE'], ['#E2A87E', '#3A2A2A', '#E8EEF4', '#2F7F78', '#4A3A5C', '#54382A', W, '#D6DEE8'], ['#F4C8A8', '#C8BCB0', '#E8EEF4', '#D9822E', '#35506A', '#5A3E30', W, '#E2E6EE'], ['#C98B62', '#5A2E22', '#E8EEF4', '#7A3F86', '#3A4A58', '#4E3428', W, '#D2DAE6']] },
  armour: { tall: 1.95, right: true, glow: 1, breath: 0.2, heavy: 0.9, sets: [[W, W, '#4E6488', '#2E2C4C', '#4FB4FF', '#2A2A40', W, '#6A80A8'], [W, W, '#5A4E70', '#3A2434', '#7AE0D8', '#2A2434', W, '#7A6C92']] },
  lantern: { face: 'lantern', tall: 1.3, floats: 0.42, bob: 1.7, glow: 1, wind: 1, soul: [['#FFB04A', 0.90], ['#FF8E6A', 0.90], ['#FFD884', 0.90]], sets: [['#FFE2B8', W, '#FFD29A', '#FFB648', '#FF9A5A', W, W, W], ['#FFD8C4', W, '#FFB8A0', '#FF9A6A', '#F2705A', W, W, W], ['#FFF0C8', W, '#FFEBB0', '#FFD25A', '#F2B04A', W, W, W]] },
  lady: { face: 'person', tall: 2.3, floats: 0.12, bob: 1.1, glow: 0.9, hairStiff: 0.1, soul: [['#A9C4FF', 0.74], ['#C9A9F2', 0.74]], sets: [['#EEF2FF', '#6E7CB8', '#C6D4F8', '#8FA8E8', '#DCE8FF', W, W, W], ['#F4ECFF', '#8A6AAE', '#DCC8F4', '#B08ADA', '#F0E0FF', W, W, W]] },
  imp: { face: 'imp', tall: 1.0, floats: 0.30, bob: 2.4, glow: 1, wind: 1, soul: [['#7CF0D0', 0.82], ['#FFB8D8', 0.82], ['#D8F07C', 0.82]], sets: [['#C8F6E4', W, '#9CEBD0', '#5CC8AE', '#D8FFF0', W, W, W], ['#FFE0EC', W, '#FFC0D8', '#E88AB0', '#FFF0F6', W, W, W], ['#EEF8C8', W, '#DCF098', '#A8C85A', '#F8FFE0', W, W, W]] },
  follower: { tall: 2.35, floats: 0.03, bob: 0.9, glow: 0.8, breath: 0.4, soul: [['#7A5CC8', 0.97]], sets: [['#6E6688', '#1C1830', '#262038', '#4A4262', '#1C1830', W, W, W]] },
  butler: { face: 'person', tall: 1.9, left: true, floats: 0.10, bob: 1.2, glow: 0.9, soul: [['#9CB8FF', 0.84]], sets: [['#DCE4FA', '#3C4A7C', '#6A7CB4', '#8FA2CC', '#C86A8A', '#9FB0E0', W, '#E8D8A0']] },
  keeper: { face: 'person', tall: 1.6, elbow: 0.30, more: true, each: [{}, { tall: 1.55, elbow: 0.20 }, { tall: 1.62, hair: '#DDD6CE' }], sets: [['#EDB890', '#4A2E22', '#E8804A', '#C8402E', '#4E9C8E', '#5A4636', W, W], ['#C98B62', '#2A2024', '#4E8EC0', '#E2A93F', '#D8605A', '#40405A', W, W], ['#F4C8A8', '#A8662E', '#8AB85A', '#FFF1DC', '#C8702E', '#6A4A3A', W, W], ['#DDA078', '#5A3A2E', '#A86AB0', '#F2D05A', '#3F7F86', '#3A3A4E', W, W]] },
  visitor: { face: 'person', tall: 1.7, elbow: 0.20, each: [{ tall: 1.62, lap: [-1.30, -0.1, -1.22, 1.12, 0.55, 1.05] }, { tall: 1.72 }, { tall: 1.15 }, { tall: 1.55 }],
    skin: [['#F2C4A0', ['#5A3222', '#2A2226', '#A8602E', '#3A2A4E', '#C89048', '#7A2E2A'], '#A84A3E'], ['#D9A078', ['#2A2226', '#5A3A28', '#8A5A2E', '#3A3440', '#2A2226', '#6A4630'], '#4A3A32'], ['#F4C8A8', ['#6A3E28', '#2E2428', '#C07A3A', '#4A2E22', '#2A2226', '#A8602E'], '#C8503E'], ['#E2B08A', ['#E8E4E0', '#C8C4C8', '#F2EEE6', '#D8D0CC', '#E8E4E0', '#B8B4BA'], '#5A4636']],
    sets: [['#E8806A', '#FFF1DC', '#4E8E9C'], ['#5FA8D8', '#F2C84E', '#D8685A'], ['#F2B84A', '#C84E3E', '#5A78B0'], ['#8ABF6A', '#FFF1DC', '#7A5A9C'], ['#B07ACC', '#F2D05A', '#3F7F86'], ['#4FB4A8', '#F28A6A', '#4A5A86']] },
};
