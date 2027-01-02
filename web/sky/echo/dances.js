// WOLKENTUIN: the dances. Only numbers, no picture and no sound, so a test can read along (dance.js makes them move and sound).
// Every dance is made for this game: its steps, its beat and its tune. Nothing in it comes from a dance, a song or a game that exists.
// THE SAME BEAT: a dance has no beginning. Where it is follows from the shared clock (same_clock.js) alone, so whoever joins, at whatever moment, is in step with everybody
// who does the same dance, and nobody has to tell anybody more than its name.
//   DANCES.sunny = { name, icon, bpm, beats, key, face(b), pose(b, P), lead, bass, drum }      beatOf(d, ms) -> 0..beats
//   pose fills P, in metres, for one standard body that looks along +z; plus x is its left:
//     hips x y z (from standing), tip turn lean (hips, radians), chest [tip, turn, lean], head [..], L R (wrists), l r (ankles: x y z, tip of the foot), spin (the whole body)
//     own 1: also shoulders sh (left up, right up, left forward, right forward), wrists wl wr (bend, to the side, turned), grip (fingers, left and right) and the yaw of a foot (its fifth number)
//   song: a recording (dance_song.js), gaze(b): where the eyes go. A dance with `whole` never jumps, so it is not smoothed and its feet stay where they stand
//   group(list, eye): who is what in the pose they make together, pose gets it as its third (dance_fan.js)
//   lead, bass: one sign for each eighth, a step of the five notes (music.js), - holds, . rests; drum: loudness 1-9 for each eighth
import { kite, faceOf, gazeOf } from './dance_kite.js'; // Kite Weather: a longer one with a recorded song
import { LADLE } from './hotpot/dance.js'; // HOTPOT: the dance before the door of The Dancing Ladle; you join it there, it is not in the list
import * as big from './dance_fan.js'; // Big Fan: the same, and who dance it together end in one pose
const { sin, cos, abs, PI, min, max, floor } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const FOOT = [0.11, 0.085, 0.0, 0, 0];
export const fresh = () => ({ x: 0, y: 0, z: 0, tip: 0, turn: 0, lean: 0, chest: [0, 0, 0], head: [0, 0, 0], L: [0.24, 0.8, 0.06], R: [-0.24, 0.8, 0.06], l: [...FOOT], r: [-FOOT[0], FOOT[1], FOOT[2], 0, 0], own: 0, sh: [0, 0, 0, 0], wl: [0, 0, 0], wr: [0, 0, 0], grip: [0, 0], spin: 0 });
export function clear(P) { const o = fresh(); for (const k in o) if (Array.isArray(o[k])) for (let i = 0; i < o[k].length; i++) P[k][i] = o[k][i]; else P[k] = o[k]; return P; }
// from place to place: on beat n you ARE in place n, and you go there quickly just before it
const to = (out, b, list, quick = 0.5) => { const n = list.length, i = floor(b), u = b - i, a = list[((i % n) + n) % n], c = list[(((i + 1) % n) + n) % n], k = soft((u - 1 + quick) / quick); for (let j = 0; j < a.length; j++) out[j] = a[j] + (c[j] - a[j]) * k; return out; };
const put = (o, ...v) => { for (let i = 0; i < v.length; i++) o[i] = v[i]; }, flip = ([x, ...r]) => [-x, ...r], S = [0, 0, 0], step = (o, x, z, up, tip = 0) => { o[0] = x; o[1] = FOOT[1] + up; o[2] = z; o[3] = tip; };

const SUN = [-0.40, 1.60, 0.14], WAIST = [0.25, 1.00, 0.12], CROSS = [0.06, 1.12, 0.33], WIDE = [0.56, 1.20, 0.10], IN = [0.09, 1.16, 0.28];
function sunny(b, P) { // two eights: draw the sun left and right, roll it up, throw it into the sky, and once round
  const hop = abs(sin(PI * b)); P.y = -0.07 + 0.075 * hop; P.chest[0] = 0.05 - 0.05 * hop; P.head[0] = -0.05 + 0.07 * (1 - hop);
  if (b < 8) {
    to(P.R, b, [SUN, flip(CROSS), flip(WAIST), flip(WAIST), SUN, flip(IN), flip(WIDE), flip(IN)]); to(P.L, b, [WAIST, WAIST, flip(SUN), CROSS, WAIST, IN, WIDE, IN]);
    P.x = to(S, b, [[-0.12], [-0.05], [0.12], [0.05], [-0.12], [0], [0], [0]])[0]; P.lean = P.x * 0.9; P.chest[2] = -P.x * 1.5; P.chest[1] = P.x * 1.8; P.head[2] = -P.x * 1.2;
    const u = abs(sin(PI * b)), o = 0.17 * abs(sin(PI * b / 2)); if (b % 4 < 2) step(P.l, 0.11 + o, 0, 0.07 * u, 0.2 * u); else step(P.r, -0.11 - o, 0, 0.07 * u, 0.2 * u);
  } else if (b < 12) {
    const a = TAU * b, h = b % 2; for (const [H, s, q] of [[P.L, 1, 0], [P.R, -1, PI]]) put(H, s * 0.05, 1.12 + 0.085 * cos(a + q), 0.29 + 0.085 * sin(a + q)); P.lean = 0.10 * sin(PI * b); P.x = 0.05 * sin(PI * b); P.chest[2] = -0.12 * sin(PI * b); P.head[2] = 0.12 * sin(PI * b); P.chest[0] = 0.12;
    const f = soft(1 - abs(h - (h < 1 ? 0.5 : 1.5)) * 2); if (h < 1) step(P.l, 0.13, 0.24 * f, 0.03 * f, -0.5 * f); else step(P.r, -0.13, 0.24 * f, 0.03 * f, -0.5 * f);
  } else if (b < 14) { const u = abs(sin(PI * b)); P.y = -0.08 + 0.24 * u; P.l[1] += 0.15 * u; P.r[1] += 0.15 * u; P.l[3] = P.r[3] = 0.5 * u; const o = 0.6 + 0.4 * u; put(P.L, 0.30 * o + 0.1, 1.25 + 0.42 * o, 0.10); put(P.R, -0.30 * o - 0.1, 1.25 + 0.42 * o, 0.10); P.head[0] = -0.16 * u; P.chest[0] = -0.08 * u; }
  else { const u = soft((b - 14) / 1.5), w = sin(PI * u); P.spin = -TAU * u; put(P.L, 0.12 + 0.44 * w, 1.14 + 0.14 * w, 0.27 - 0.17 * w); put(P.R, -0.12 - 0.44 * w, 1.14 + 0.14 * w, 0.27 - 0.17 * w); const c = clamp(1 - abs(b - 15.6) * 5); P.L[0] -= 0.09 * c; P.R[0] += 0.09 * c; step(P.r, -0.11, 0, 0.07 * w, 0.3 * w); }
}
function shore(b, P) { // long and low from one side to the other, the arms are the water behind you
  const a = PI * b / 4, s = sin(a), v = cos(a), d = v > 0 ? 1 : -1; P.x = 0.27 * s; P.y = -0.10 + 0.05 * s * s; P.lean = -0.13 * v; P.turn = 0.30 * v; P.chest[1] = 0.28 * v; P.chest[2] = -0.16 * s; P.head[1] = -0.3 * v; P.head[2] = 0.10 * s;
  const foot = (o, x, q) => step(o, x + 0.27 * s * q, 0.04 * v * d, 0.02 * abs(v)); foot(P.l, 0.15, 1 + 0.25 * v); foot(P.r, -0.15, 1 - 0.25 * v);
  const w = i => sin(PI * b / 2 - i); put(P.L, 0.46 + 0.1 * s, 1.14 + 0.20 * w(0), 0.16 + 0.08 * v); put(P.R, -0.46 + 0.1 * s, 1.14 + 0.20 * w(PI * 0.8), 0.16 - 0.08 * v);
}
function pals(b, P) { // two pats on the knees for your animal, then you both hop
  const q = b % 4; if (q < 2) { const p = abs(cos(PI * b)); P.y = -0.26 + 0.05 * abs(sin(PI * b)); P.tip = 0.30; P.z = -0.10; P.chest[0] = 0.34; P.head[0] = -0.42; put(P.L, 0.17, 0.70 + 0.13 * (1 - p), 0.30); put(P.R, -0.17, 0.70 + 0.13 * (1 - p), 0.30); P.l[0] = 0.17; P.r[0] = -0.17; P.head[2] = 0.14 * sin(PI * b / 2); }
  else { const u = abs(sin(PI * b)), s = q < 3 ? 1 : -1; P.y = -0.12 + 0.30 * u; P.l[1] += 0.19 * u; P.r[1] += 0.19 * u; P.l[3] = P.r[3] = 0.55 * u; put(P.L, 0.15, 1.17 + 0.07 * u, 0.31); put(P.R, -0.15, 1.17 + 0.07 * u, 0.31); P.turn = 0.35 * s * u; P.lean = 0.10 * s * u; P.head[2] = -0.16 * s * u; }
}
function bell(b, P) { // skipping on the spot, a little bell high in one hand
  const h = b % 2 < 1, u = abs(sin(PI * b)), s = to(S, b / 4, [[1], [-1]], 0.15)[0]; P.y = -0.05 + 0.13 * u; const A = h ? P.l : P.r, B = h ? P.r : P.l; step(A, h ? 0.10 : -0.10, 0.15 * u, 0.30 * u, 0.35 * u); B[1] += 0.07 * u; B[3] = 0.4 * u;
  const k = (1 + s) / 2; for (const [H, d, q] of [[P.R, -1, k], [P.L, 1, 1 - k]]) put(H, d * (0.42 + (0.26 + 0.09 * sin(TAU * b) - 0.42) * q), 0.94 + 0.05 * u + (0.68 - 0.05 * u) * q, 0.02 + 0.1 * q); P.lean = s * 0.07; P.chest[2] = s * 0.08; P.head[2] = -s * 0.12; P.head[0] = -0.10; P.turn = 0.22 * sin(PI * b); P.spin = TAU * soft((b - 6) / 1.8);
}
function wink(b, P) { // the hands make a lantern, you look past it left and right, and it goes up
  const q = b % 8, u = abs(sin(PI * b)); P.y = -0.05 + 0.03 * u; if (q < 6) { const x = to(S, q / 2, [[0.17], [-0.17], [0.17]], 0.4)[0], n = q > 5 ? soft(q - 5) : 0; put(P.L, x + 0.09, 1.33 + 0.02 * u + 0.18 * n, 0.27); put(P.R, x - 0.09, 1.33 + 0.02 * u + 0.18 * n, 0.27); P.x = -x * 0.55; P.lean = x * 0.7; P.chest[2] = x * 0.5; P.head[2] = x * 0.9; P.head[1] = x * 0.8; step(x > 0 ? P.r : P.l, x > 0 ? -0.22 : 0.22, 0.05, 0.03 * u, 0.3); }
  else { const k = soft(q - 6), o = soft((q - 7) * 1.4); put(P.L, 0.08 + 0.36 * o, 1.51 + 0.12 * k - 0.28 * o, 0.25 - 0.1 * o); put(P.R, -0.08 - 0.36 * o, 1.51 + 0.12 * k - 0.28 * o, 0.25 - 0.1 * o); P.head[0] = -0.22 * k * (1 - o); P.y += 0.05 * k * (1 - o); }
}
function moon(b, P) { // slow: the weight from foot to foot, one arm opens like a door, the hands come home
  const a = PI * b / 4, s = sin(a), o = 0.5 - 0.5 * cos(PI * b / 4), left = floor(b / 8) % 2 === 0; P.x = 0.10 * s; P.y = -0.03 - 0.02 * abs(s); P.lean = 0.06 * s; P.chest[2] = -0.10 * s; P.chest[1] = (left ? 1 : -1) * 0.35 * o; P.head[2] = 0.13 * s; P.head[1] = (left ? 1 : -1) * 0.3 * o;
  const A = left ? P.L : P.R, B = left ? P.R : P.L, d = left ? 1 : -1; put(A, d * (0.06 + 0.46 * o), 1.12 + 0.16 * o, 0.25 - 0.06 * o); put(B, -d * 0.03, 1.13, 0.22); P.l[1] += 0.035 * max(0, -s); P.r[1] += 0.035 * max(0, s); P.l[3] = 0.3 * max(0, -s); P.r[3] = 0.3 * max(0, s);
}

export const DANCES = {
  sunny: { name: ['Sunny Hop', '阳光蹦跳'], icon: 'noon', bpm: 126, beats: 16, key: 62, face: b => (b >= 12 && b < 14 ? 'wow' : 'happy'), pose: sunny, voice: 'pp', vol: 0.34,
    lead: '7.79a.9.7.56.7..a.ac9.a.7979c.a.', bass: '0..00.0.3..33.3.1..11.1.2..22.4.', drum: { d_ta: '7...6...7...6.3.7...6...7.5.7...', d_wd: '..6...6...6...6...6...6...6...66', d_sh: '.5.5.5.5.5.5.5.5.5.5.5.5.5.5.5.5' }, chord: '..5...5...7...7...6...6...7...7.' },
  shore: { name: ['Shore Slide', '海岸滑步'], icon: 'glide', bpm: 100, beats: 16, key: 57, face: () => 'smile', pose: shore, voice: 'fl', vol: 0.24,
    lead: '7---9---8-7-6---5---7---8-------', bass: '0---0.2-1---1.3-3---3.2-0---0.2-', drum: { d_fr: '6..3..4.6..3..4.6..3..4.6..3..4.', d_sh: '3.4.3.4.3.4.3.4.3.4.3.4.3.4.3.4.' }, chord: '..5.....' },
  pals: { name: ['Paw Hop', '伙伴跳跳'], icon: 'paw', bpm: 112, beats: 8, key: 55, face: b => (b % 4 > 2 ? 'happy' : 'smile'), pose: pals, voice: 'gz', vol: 0.36, hop: b => b % 4 >= 2, lead: 'a.a.c-9.a.a.9-7.', bass: '0.0.2.2.1.1.3.3.', drum: { d_fr: '6.6.8...6.6.8.4.', d_tap: '....6.6.....6.66' }, chord: '....7.......7...' },
  bell: { name: ['Bell Skip', '铃儿跳'], icon: 'bell', bpm: 132, beats: 8, key: 60, face: () => 'happy', pose: bell, voice: 'gz', vol: 0.30, lead: '5.7.8.7.a.8.7...', bass: '0.2.0.2.1.3.1.3.', drum: { d_fr: '6...5...6...5...', d_sh: '..4...4...4...4.' }, bell: 'a.a.a.a.c.c.c.c.', chord: '' },
  wink: { name: ['Lantern Wink', '灯笼眨眼'], icon: 'lantern', bpm: 104, beats: 8, key: 62, face: b => (b % 2 > 1.1 && b % 2 < 1.6 && b < 6 ? 'shut' : 'smile'), pose: wink, voice: 'pp', vol: 0.32, lead: '9..97.7.9..97.5.', bass: '0...3...1...2.4.', drum: { d_wd: '..5...5...5...55', d_fr: '6...4...6...4...' }, chord: '..5...7...6...7.' },
  moon: { name: ['Moon Sway', '月光慢舞'], icon: 'night', bpm: 66, beats: 16, key: 57, face: b => (b % 8 > 5 ? 'shut' : 'smile'), pose: moon, voice: 'fl', vol: 0.22, lead: '7-----8-9---7---6-----7-5-------', bass: '0-------3-------1-------0-------', drum: {}, bell: '....a.......c.......b.......a...', chord: '..5...6...7...6...5...6...5...4.' },
  // its song is a recording; the notes here only sound when that cannot be fetched
  kite: { name: ['Kite Weather', '风筝天'], icon: 'kite', bpm: 118, beats: 32, key: 65, whole: true, song: 'kite', face: faceOf, gaze: gazeOf, pose: kite, voice: 'pp', vol: 0.32,
    lead: '7.6.5.677.6.4.569.7.6.7.8.7.6.5.7.8.9.7.8.a.9...c.b.a.9.c.a.8.7.', bass: '0..0.2..3..3.2..1..1.3..2..2.4..0.0.0.0.2.2.2...1.1.1..12.2.2.4.', drum: { d_ta: '7...5...7...5.3.7...5...7...5.3.', d_wd: '..6...6...6...6.', d_sh: '4.5.4.5.4.5.4.5.' }, chord: '..5...5...6...6...7...7...4...4.' },
  fan: { name: ['Big Fan', '大开扇'], icon: 'fan', bpm: 130, beats: 32, key: 57, whole: true, song: 'fan', group: big.places, face: big.faceOf, gaze: big.gazeOf, pose: big.fan, voice: 'gz', vol: 0.34,
    lead: '5...5.7.5.558...5.7.8.7.5.7755..8.a.9-8.7.8.5---8.a.c-a.9.8.7.5.', bass: '0.....0.0..00...0.....0.0..00...0..0..0.3..3..3.1..1..1.0..0..0.', drum: { d_ta: '9.7.7.779.7.7.779...7...9...7.77', d_wd: '..5...5...5...55', d_fr: '..6...6...6...6.' }, chord: '' },
  ladle: LADLE,
};
export const NAMES = Object.keys(DANCES).filter(k => !DANCES[k].only), SIX = NAMES.filter(k => !DANCES[k].song), WORD = 'dance.';
export const danceOf = w => { const k = typeof w === 'string' && w.startsWith(WORD) ? w.slice(WORD.length) : ''; return Object.hasOwn(DANCES, k) ? k : ''; }; // what a friend's page says he does: one of ours, or nothing
export const tempo = { bpm: 0 }; // where a DJ plays, every dance goes on his beat (beach/dj.js), but not one with a song of its own; 0: on its own
export const beatOf = (d, ms) => { const b = ms / 60000 * (!d.song && tempo.bpm || d.bpm) % d.beats; return b < 0 ? b + d.beats : b; };
// between two parts of a dance the hands are somewhere else: the body goes there in a twentieth of a second instead of at once. The dance is asked that much earlier, so it stays on the beat
export const LAG = 0.045; export function follow(P, to, dt) { const k = 1 - Math.exp(-dt / LAG); for (const n in P) if (n === 'spin') P.spin = to.spin; else if (Array.isArray(P[n])) for (let i = 0; i < P[n].length; i++) P[n][i] += (to[n][i] - P[n][i]) * k; else P[n] += (to[n] - P[n]) * k; return P; }
const P0 = fresh(); export const poseOf = (k, b, P = P0, G = undefined) => { DANCES[k].pose(b, clear(P), G); return P; };
