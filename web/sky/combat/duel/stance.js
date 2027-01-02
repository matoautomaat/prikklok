// YOU IN THE DUEL: the same blows as everywhere (view_chain.js, view_stance.js, view_manner.js), done with the whole body. Every blow is a deep lunge with a shape of its own:
// the back leg stretched far behind you, the front knee bent, the hips low and turning first; it stands still for a moment after the contact and then flows into the next one.
// Between two blows you stay low. Only the picture (view_pose.js); the rules know nothing of it. Every number here may be tuned freely.
const { min, max, exp, abs } = Math, clamp = x => min(1, max(0, x)), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// In leg lengths and radians. front: how far the front foot goes; back: how far the other one stays behind; drop: how low the hips come; on: how far the body goes with it;
// lean, turn, bank: more of the chest; lead: which foot is in front (1 the left one); heel: how far the back heel comes up; side: the feet across
export const LUNGE = {
  1:      { front: .50, back: .62, drop: .36, on: .20, lean: .12, turn: .30, bank: -.10, lead: -1, heel: .7, side: .04 },  // across: out of the hips, the right foot in
  2:      { front: .44, back: .60, drop: .33, on: .13, lean: -.02, turn: -.34, bank: .16, lead: 1, heel: .6, side: .12 },  // back again, rising: the left foot passes
  thrust: { front: .66, back: .70, drop: .45, on: .34, lean: .20, turn: .22, bank: -.06, lead: -1, heel: .9, side: .0 },   // the longest line there is
  3:      { front: .46, back: .66, drop: .56, on: .22, lean: .22, turn: .16, bank: -.05, lead: 1, heel: 1.15, side: .05 }, // from above: down on one knee, nearly
  sweep:  { front: .48, back: .56, drop: .42, on: .10, lean: .06, turn: .34, bank: -.14, lead: -1, heel: .5, side: .16 },
  cross:  { front: .54, back: .60, drop: .42, on: .26, lean: .18, turn: 0, bank: 0, lead: 1, heel: .8, side: .08 },
  upper:  { front: .44, back: .50, drop: .30, on: .20, lean: -.10, turn: .20, bank: .05, lead: -1, heel: .8, side: .04 },
  held:   { front: .60, back: .72, drop: .56, on: .30, lean: .24, turn: .30, bank: -.10, lead: 1, heel: 1.1, side: .08 },
  rush:   { front: .66, back: .74, drop: .46, on: .36, lean: .24, turn: .24, bank: -.08, lead: -1, heel: 1, side: 0 },
  fall:   { front: .42, back: .60, drop: .58, on: .14, lean: .22, turn: .10, bank: 0, lead: 1, heel: 1.15, side: .08 },
  step:   { front: .62, back: .74, drop: .46, on: .34, lean: .16, turn: .40, bank: -.14, lead: -1, heel: .9, side: .05 },
};
const ANSWER = { front: .78, back: .86, drop: .56, on: .42, lean: .30, turn: .34, bank: -.12, lead: -1, heel: 1.1, side: 0 }; // after a perfect dodge: one long line, past it
const READY = { front: .20, back: .30, drop: .15, on: .02, lean: .05, turn: 0, bank: 0, lead: -1, heel: .25, side: .10 };
// The heaviest blow throws you: on your heels over the water, down on one hand, sliding, and up again. [second, pose]; hand: when the left hand is on the floor (from, until), rt_duel_table.js TOSS has the seconds
const TOSSED = [[0, { front: .46, back: -.34, drop: .22, on: -.16, lean: -.62, turn: .26, bank: .12, lead: 1, heel: .1, side: .14 }], [.17, { front: .78, back: .62, drop: .70, on: .02, lean: .74, turn: .42, bank: .26, lead: 1, heel: 1.0, side: .20 }], [.78, { front: .44, back: .52, drop: .46, on: .06, lean: .40, turn: .20, bank: .10, lead: 1, heel: .8, side: .14 }]], HAND = [.15, .80], UP = 1.12;
const KEYS = ['front', 'back', 'drop', 'on', 'lean', 'turn', 'bank', 'heel', 'side'];
export const HOLD = { at: 1.9, from: .26, to: .66 }; // where in the follow-through it stands, and during which part of the time after the contact
// the clock of a blow (1 the contact, 3.6 the end): quickly through, still for a moment, and on
export const held = p => { if (p <= 1) return p; const u = (p - 1) / 2.6, a = HOLD.at - 1; return u < HOLD.from ? 1 + a * (1 - (1 - u / HOLD.from) ** 2) : u < HOLD.to ? HOLD.at + .05 * (u - HOLD.from) / (HOLD.to - HOLD.from) : HOLD.at + .05 + (1.65) * soft((u - HOLD.to) / (1 - HOLD.to)); };
// After its last blow you come up out of the lunge, let the blade sink, and when it has nodded to you, you salute: the blade upright before your face, and down to the side.
// [second, blade, pitch, arm round, arm up, reach, turn, lean, bank, shift, drop, step]
const SALUTE = [[1.3], [2.6, -.55, -.95, -.42, -1.12, .50, -.05, .03, 0, 0, .012, 0], [6.0, -.55, -.95, -.42, -1.12, .50, -.05, .04, 0, 0, .012, 0], [6.7, .05, 1.42, .30, -.16, .12, .02, .02, 0, 0, .006, 0], [7.7, .05, 1.42, .30, -.16, .12, .02, .14, 0, 0, .006, 0], [8.2, -.85, -.55, -.80, -.72, .74, -.10, .07, 0, 0, .01, 0], [9.4, -.55, -1.0, -.42, -1.15, .50, 0, .02, 0, 0, .008, 0]];
export function salute(row, t) { const S = SALUTE; if (t <= S[0][0]) return; let j = 1; while (j < S.length - 1 && S[j][0] < t) j++; const b = S[j], a = S[j - 1], u = soft((t - a[0]) / (b[0] - a[0])); for (let i = 1; i < 12; i++) { const from = a.length > 1 ? a[i] : row[i]; row[i] = from + (b[i] - from) * u; } }
export function createStance() {
  const S = Object.fromEntries(KEYS.map(k => [k, 0])); let lead = -1, w = 0, toss = 9; const feet = { l: 0, r: 0, xl: 0, xr: 0, hl: 0, hr: 0 };
  return { feet, hand: 0, get on() { return w; }, get tossed() { return toss < UP; }, reset() { w = 0; toss = 9; lead = -1; this.hand = 0; for (const k of KEYS) S[k] = 0; for (const k in feet) feet[k] = 0; feet.y = undefined; /* how high a standing foot is: not known yet */ },
    // row: the numbers of view_pose.js, a: your blow, clock: where it is, still: 1 when you stand, leg: how long a leg is
    step(row, F, a, clock, dt, still, leg) {
      const H = F?.hero; if (H?.hurled?.low && toss >= UP) toss = 0; else if (toss < 9) toss += dt; if (a || H?.dodge || !(H?.hp > 0)) toss = 9; const fly = toss < UP ? TOSSED.findLast(q => toss >= q[0])[1] : null; this.hand = fly ? soft((toss - HAND[0]) / .1) * (1 - soft((toss - HAND[1]) / .22)) : 0;
      const swing = a?.kind === 'swing', go = F && !F.result && (!a || swing); w += ((go ? 1 : 0) - w) * (1 - exp(-dt * 16)); if (w < .003) { feet.l = feet.r = feet.xl = feet.xr = feet.hl = feet.hr = 0; return 0; }
      const L = swing ? a.answer ? ANSWER : LUNGE[a.form] || LUNGE[a.combo] || LUNGE[1] : fly || READY, k = !swing ? 1 : clock < 1 ? soft((clock - .25) / .7) : 1 - .55 * soft((clock - 2.2) / 1.4), gather = swing && clock < 1 ? soft(clock / .35) * (1 - soft((clock - .45) / .5)) : 0;
      const u = 1 - exp(-dt * (swing ? clock < 1 ? 46 : 26 : fly ? toss < .1 ? 40 : 19 : 11)); for (const n of KEYS) { const to = READY[n] + (L[n] - READY[n]) * k; S[n] += (to - S[n]) * u; } lead += (L.lead * 1 - lead) * u;
      S.drop += gather * .02; const q = w * leg, turn = S.turn * (swing ? clock < 1 ? -.9 * gather + k * .55 : .55 + .45 * soft((clock - 1) / .7) : 1);
      row[10] = max(row[10], .6 * row[10] + S.drop * q * still); row[11] += S.on * q * still; row[7] += S.lean * w; row[6] += turn * w; row[8] += S.bank * w;
      const f = S.front * q, b = -S.back * q, m = (lead + 1) / 2; feet.l = b + (f - b) * m; feet.r = f + (b - f) * m; feet.hl = S.heel * (1 - m) * w; feet.hr = S.heel * m * w; feet.xl = S.side * q; feet.xr = -S.side * q; return w;
    } };
}
