// 61 SUMMON ENLIGHTENMENT, the long film: he joins his palms and it gets quiet; a golden figure sits behind him in a violet night and opens its arms, pair by pair, into a wheel; its face, near;
// one breath without a sound; one heavy palm, then a hundred; every arm open, gold over everything; from the air a round crater, and it is still. How a film is made: finale.js.
// The scene itself is the one of the fight (view_more_palms.js) on the long clock (LONG in palms_when.js); here are only the lens, the body and the sound of it.
import palms, { handsAt, CALM, PRESS } from './view_more_palms.js';
import { LONG as B, span } from './palms_when.js';
import sound from './sound_more_palms.js';
import { BONES } from './spell_pose.js';
import { RATE } from './sound_wave.js';
const OVER = B.end + .2, END = B.end - .3, { max, floor, round } = Math, make = sound.make[61];
const at = (d, r) => { const n = floor((d.length - 1) / r), out = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * r, j = floor(x), u = x - j; out[i] = d[j] * (1 - u) + d[j + 1] * u; } return out; }; // the same sound, lower or higher
const sounds = {}; for (const [, name, , r] of sound.finale) sounds[name + round(r * 100)] = () => at(make[name](), r);
export default {
  id: 61, long: OVER, late: B.first - .42, sounds, rate: RATE,
  // x to the side, y up, z ahead: the figure sits 15 m behind him, looks over him and is 21 m high
  shots: [
    { from: 0, to: 1.6, on: 'me', ease: 'line', keys: [[0, [1.1, 1.35, 2.3], [0, 1.25, 0]], [1.6, [.7, 1.3, 1.9], [0, 1.28, 0]]] }, // his hands
    { from: 1.6, to: 3.35, on: 'me', hide: 'foe', keys: [[1.6, [1.4, .6, 7.5], [0, 2.2, 0]], [3.35, [.9, .55, 9.5], [0, 8, 0]]] }, // low, he small; the cloud opens
    { from: 3.35, to: 5.6, on: 'me', ease: 'out', hide: 'foe', keys: [[3.35, [1.5, 4.5, 12], [0, 9.6, -8]], [5.6, [-1.5, 9.5, 15], [0, 10, -8]]] }, // the wheel, pair by pair
    { from: 5.6, to: B.hush - .05, on: 'me', ease: 'line', hide: 'foe', keys: [[5.6, [3.2, 13.6, 2.4], [0, 14.5, -13]], [B.hush - .05, [1.7, 13.9, .2], [0, 14.9, -13]]] }, // the face
    { from: B.hush - .05, to: B.rain[0] - .15, on: 'foe', ease: 'line', keys: [[B.hush - .05, [4.4, 3.8, -13], [0, 7.2, 1.2], 53], [B.rain[0] - .15, [4.2, 3.6, -13.3], [0, 6.9, 1], 53]] }, // nothing moves; then the one palm
    { from: B.rain[0] - .15, to: B.all - .3, on: 'foe', keys: [[B.rain[0] - .15, [4.6, 7.5, -13.5], [0, 6.8, 2], 53], [B.all - .3, [5.8, 9.5, -14], [0, 6.8, 2], 53]] }, // the storm
    { from: B.all - .3, to: B.all + .85, on: 'me', ease: 'out', hide: 'foe', keys: [[B.all - .3, [2, 10.5, 15], [0, 9.4, -8]], [B.all + .85, [0, 11, 17], [0, 9.4, -8]]] }, // every arm open
    { from: B.all + .85, to: OVER, on: 'foe', ease: 'out', keys: [[B.all + .85, [1.5, 17, -5], [0, 0, 0]], [OVER, [.5, 21, -4], [0, 0, 0]]] }, // from the air
  ],
  pose(row, t, set) { set(row, CALM, span(t, 0, .5)); row[7] += .012 * Math.sin(t * 1.7); set(row, PRESS, span(t, B.first - .26, B.first + .02)); set(row, CALM, span(t, B.all - .2, B.all + .3)); },
  make(S) {
    const P = palms.make(S.kit), k = max(1, S.foe.k), F = { t: 0, stats: { skills: [61] }, hero: {}, player: S.me.p, enemies: [S.foe.e] }, E = S.w.camera.position, hands = (Q, a, t, w, q) => handsAt(Q, S.t, w, q, B, END); BONES.finale = hands;
    P.finale({ me: S.me.p, foe: S.foe.p, yaw: S.me.yaw, reach: 5 * k, big: true, top: S.foe.tall * .72, list: [S.foe.e] }); P.seek(S.t);
    return {
      step(t, dt) {
        if (!P.on) return; P.on.t = t - dt; P.on.near = t >= 5.6 && t < B.hush - .05 ? 4 : t >= 1.6 && t < 5.6 || t >= B.all - .3 && t < B.all + .85 ? Math.hypot(E.x - S.me.p.x, E.y - S.me.p.y, E.z - S.me.p.z) + 1.6 : 0; /* where the giant is not in the picture only he stands before the figure */ /* the clock of the film, also when it runs slow */ P.step(F, dt, F.hero); if (P.on) S.dark(.72 * P.on.s.sky * (1 - .55 * P.on.s.all));
        for (const [when, name, loud, r] of sound.finale) if (S.at(when)) S.play(name + round(r * 100), loud);
        if (S.at(B.first)) { S.shake(.5); S.flash(.35, 0xffe9b0); } if (S.at(B.all)) S.flash(.4, 0xffe9b0); if (t > B.rain[0] && t < B.rain[1]) S.shake(.05);
        if (t > B.first && t < B.all) S.foe.mood('hit'); else if (t >= B.all) S.foe.mood('daze'); S.foe.push(.8 * S.span(B.first, B.first + .2));
      },
      dispose() { if (BONES.finale === hands) delete BONES.finale; P.dispose(); },
    };
  },
};
