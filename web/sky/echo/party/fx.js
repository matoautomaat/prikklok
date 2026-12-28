// PARTY PLAZA: every game sounds like what it is made of. The pictures ask for the same few words (gold, pop, bonk); here each game plays them on its own instrument, and says "just!" or "nearly!" by itself.
//   const F = createFx(sound, 'duck')   F.gold() F.pop(n) F.bonk() F.near() F.whose(mine)   F.hear(event, seat, mine, x, z, s, t): was that close for you?
// All of it is worked out on the spot out of sines, triangles and noise: no recordings. tests/sky/tools/party-sounds.cjs measures it.
import { boat } from './rules/wake.js';
import { CARD } from './rules/memory.js';
const hz = m => 440 * 2 ** ((m - 69) / 12);
// one note: [how many times the ground tone, how loud, how long]; soft: how it begins
const WOOD = { n: [[1, 0.24, 0.26], [3.93, 0.07, 0.07]] }, BELL = { n: [[1, 0.17, 0.75], [2.76, 0.06, 0.4], [5.4, 0.025, 0.2]] }, GLASS = { n: [[1, 0.16, 0.6], [2, 0.07, 0.45], [4.02, 0.02, 0.2]] }, PLUCK = { n: [[1, 0.2, 0.34], [2, 0.08, 0.2], [3, 0.03, 0.12]], type: 'triangle' },
  DROP = { n: [[1, 0.24, 0.17]], up: 1.7 }, PAN = { n: [[1, 0.17, 0.42], [1.51, 0.07, 0.3], [2.67, 0.05, 0.2]] }, TOOT = { n: [[1, 0.2, 0.26], [1.26, 0.14, 0.26], [2, 0.06, 0.2]], type: 'triangle', soft: 0.03 }, CLUCK = { n: [[1, 0.32, 0.13], [2.02, 0.12, 0.1]], type: 'triangle', up: 1.35 };
// play: the instrument   key: its ground tone   win: steps going up, how fast   low: where the knock falls from, and to   dust: the noise in the knock [high, low, length, loud]
export const FX = {
  steamer: { play: WOOD, key: 72, win: [0, 4, 7, 12], fast: 0.06, low: [190, 70], dust: [900, 300, 0.12, 0.2] }, // bamboo and dough
  pond: { play: DROP, key: 74, win: [0, 5, 9, 12], fast: 0.07, low: [260, 110], dust: [1600, 500, 0.12, 0.14] }, // drops and a taut skin
  fizz: { play: PLUCK, key: 69, win: [0, 3, 7, 12], fast: 0.05, low: [170, 60], dust: [3200, 700, 0.1, 0.26] }, // strings and sparks
  sleep: { play: GLASS, key: 77, win: [0, 4, 9, 12], fast: 0.1, low: [150, 60], dust: [600, 200, 0.14, 0.18] }, // a music box: do not wake it
  wok: { play: PAN, key: 71, win: [0, 4, 7, 11, 14], fast: 0.05, low: [330, 150], dust: [4200, 1800, 0.1, 0.2] }, // iron
  cloud: { play: GLASS, key: 79, win: [0, 2, 7, 12], fast: 0.08, low: [240, 100], dust: [800, 300, 0.22, 0.16] }, // air
  photo: { play: BELL, key: 76, win: [0, 7, 12], fast: 0.07, low: [280, 120], dust: [3800, 1500, 0.06, 0.24] }, // a small bell and a shutter
  count: { play: CLUCK, key: 74, win: [0, 0, 5, 9, 12], fast: 0.07, low: [240, 90], dust: [1500, 600, 0.1, 0.16] }, // hens
  tiles: { play: WOOD, key: 67, win: [0, 5, 7, 12], fast: 0.07, low: [140, 55], dust: [500, 160, 0.2, 0.28] }, // stone
  duck: { play: BELL, key: 72, win: [0, 5, 12], fast: 0.06, low: [220, 80], dust: [2600, 900, 0.07, 0.2] }, // hammers in the mine
  train: { play: TOOT, key: 71, win: [0, 4, 7, 12], fast: 0.08, low: [200, 80], dust: [1100, 400, 0.12, 0.2] }, // the whistle
  cups: { play: GLASS, key: 81, win: [0, 4, 7, 12, 16], fast: 0.045, low: [300, 130], dust: [5200, 2600, 0.05, 0.14] }, // china
  pearl: { play: DROP, key: 81, win: [0, 7, 12, 16], fast: 0.06, low: [230, 100], dust: [2200, 800, 0.1, 0.14] }, // pearls in water
  ride: { play: TOOT, key: 67, win: [0, 5, 9, 12], fast: 0.07, low: [130, 50], dust: [700, 220, 0.18, 0.24] }, // a horn and straw
  night: { play: BELL, key: 78, win: [0, 4, 9, 12], fast: 0.1, low: [200, 80], dust: [2800, 700, 0.16, 0.16] }, // small bells and fire
  bell: { play: PLUCK, key: 74, win: [0, 4, 7, 12], fast: 0.05, low: [210, 90], dust: [1300, 400, 0.1, 0.2] }, // a tight rope
  race: { play: WOOD, key: 76, win: [0, 7, 12, 19], fast: 0.05, low: [260, 95], dust: [1800, 600, 0.08, 0.2] }, // shells and wheels
  wake: { play: DROP, key: 77, win: [0, 5, 7, 12], fast: 0.07, low: [180, 75], dust: [1200, 380, 0.16, 0.2] }, // oars and water
  memory: { play: PLUCK, key: 79, win: [0, 4, 7, 12], fast: 0.06, low: [230, 100], dust: [1500, 500, 0.08, 0.16] }, // cards on a table
};
const far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// when it was close for you: you were just safe, or just too late
export const CLOSE = {
  steamer: (k, i, me, x, z, s) => k === 'splat' && far(s.p[me], x, z) < 1.9, // it falls right beside you
  pond: (k, i, me, x, z, s) => (k === 'bonk' || k === 'boing') && i === me && !s.p[me].w && Math.hypot(s.p[me].x, s.p[me].z) > s.R - 1, // bumped, on the very edge
  fizz: (k, i, me, x, z, s, was) => k === 'pass' && was.w === me && i !== me && s.f < 45, // given away in the last second and a half
  sleep: (k, i, me) => k === 'roar' && i !== me, cloud: (k, i, me, x, z, s) => k === 'sink' && i !== me && !s.no[me], tiles: (k, i, me, x, z, s) => k === 'fall' && i !== me && !s.p[me].h,
  wok: (k, i, me) => k === 'dish' && i === me, photo: (k, i, me) => k === 'also' && i === me, count: (k, i, me) => k === 'near' && i === me, duck: (k, i, me) => k === 'two' && i === me, cups: (k, i, me) => k === 'well' && i === me,
  train: (k, i, me, x, z, s) => k === 'leave' && s.i[me] < 0,
  pearl: (k, i, me, x, z, s) => k === 'pull' && i !== me && s.q.some(q => q[5] === me) && far(s.p[me], x, z) > 4.3 && far(s.p[me], x, z) < 6, // just out of reach with your pearls
  ride: (k, i, me) => k === 'over' && i === me, night: (k, i, me, x, z, s) => k === 'blow' && Math.abs(x ? s.p[me].x - x : s.p[me].z - z) < 2.2, // over the beast; the wind goes past you
  bell: (k, i, me) => k === 'trip' && Math.abs(i - me) === 1, race: (k, i, me, x, z, s) => k === 'bonk' && i !== me && !s.p[me].h && far(s.p[me], x, z) < 2.6, // right beside you
  wake: (k, i, me, x, z, s) => (k === 'get' || k === 'gold') && boat(s.n, i) !== boat(s.n, me) && far(s.p[me], x, z) < 2.6, // the other boat was just before you
  memory: (k, i, me, x, z, s) => (k === 'pair' || k === 'snatch') && i !== me && s.o[me][0] >= 0 && s.o[me][1] < 0 && far({ x: CARD[s.o[me][0]][0], z: CARD[s.o[me][0]][1] }, x, z) < 1.8, // right beside the card you had open
};
export function createFx(S, g) {
  const Q = FX[g] || FX.steamer, I = Q.play; let loud = 1, was = { w: -1 }, last = -99;
  const note = (step, t = 0, k = 1) => { const f = hz(Q.key + step); for (const [r, vol, len] of I.n) S.tone(f * r, { to: f * r * (I.up || 1), t, len, vol: vol * k * loud, type: I.type || 'sine', in: I.soft || 0.005 }); };
  const F = { ...S, note, whose(mine) { loud = mine ? 1 : 0.42; }, // what happens to somebody else is softer
    pop: (n = 0) => note([0, 2, 4, 7, 9, 12, 14, 16][((n | 0) % 8 + 8) % 8], 0, 0.8), gold() { Q.win.forEach((k, n) => note(k, n * Q.fast, n === Q.win.length - 1 ? 1 : 0.75)); },
    bonk() { const [a, b] = Q.low, [f, to, len, vol] = Q.dust; S.tone(a, { to: b, len: 0.17, vol: 0.36 * loud, type: 'sine' }); S.hiss({ f, to, len, vol: vol * loud }); note(-12, 0.015, 0.45); },
    near() { S.hiss({ f: 700, to: 2300, len: 0.16, vol: 0.09 }); note(7, 0.05, 0.6); note(11, 0.17, 0.75); }, // a breath, and two notes that ask for one more
    hear(k, i, me, x, z, s, t) { const yes = !!CLOSE[g]?.(k, i, me, x, z, s, was); if (!yes || t < last + 12 && t >= last) return false; last = t; loud = 1; F.near(); return true; }, // once, even when three fall together
    after(s) { was.w = s.w; },
  };
  return F;
}
