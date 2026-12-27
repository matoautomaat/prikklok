// THE SMALL ACTS in Chen's Garden: what you do, step by step. No clock you play against, no score, nothing can go wrong: a thumb that slides moves the work on,
// a thumb that rests lets it rest. Some steps go by themselves (auto). No three.js here, so it also runs in node.
//   ACTS[kind] = { steps: [{ n, need | auto, least }], thing }     need: how far you slide for it (1 = about half a phone wide)     least: seconds it takes at the very least
//   S = begin(kind)     push(S, how far)     tick(S, dt) -> names of what happened: '<step>' when it begins, 'mark' at every mark of a step (a slice, a pleat), 'done'
//   S.i, S.q (0..1 in this step), S.u (seconds in it), S.n (marks in it)       word(kind, place, S), heard(word): what friends hear
const auto = (n, s, o) => ({ n, auto: s, ...o }), by = (n, need, least, marks = 0, o) => ({ n, need, least, marks, ...o }), TAP = 0.34;
const fold = i => [by('close', 0.8, 0.6, 0, { of: i }), by('pleat', 2, 1.5, 7, { of: i }), auto('hop', 0.55, { of: i })], cut = i => [by('chop', 2.6, 2.6, 9, { of: i }), auto('gather', 0.6, { of: i })], wash = i => [auto('take', 0.5, { of: i }), by('scrub', 2.4, 2.1, 6, { of: i }), by('rinse', 0.9, 0.9, 0, { of: i }), auto('stack', 0.6, { of: i })];
export const ACTS = {
  fold: { steps: [...fold(0), ...fold(1), ...fold(2), auto('lid', 0.5), auto('steam', 2), auto('open', 0.7)], thing: 'dumplings' },
  cut: { steps: [...cut(0), ...cut(1), auto('bowl', 1)], thing: 'greens' },
  noodles: { steps: [by('drop', 0.6, 0.8), by('stir', 3, 3.2, 8), by('lift', 1.1, 1.3), auto('broth', 0.9), by('top', 1.2, 1.2, 4)], thing: 'noodles' },
  wash: { steps: [...wash(0), ...wash(1), auto('shine', 0.7)], thing: 'plates' },
  tea: { steps: [by('leaves', 0.9, 1, 3), by('pour', 2.4, 2.8), auto('steep', 1.4), auto('flower', 0.6)], thing: 'tea' },
  bubble: { steps: [by('pearls', 0.9, 1, 5), by('milk', 1.1, 1.3), by('tea', 1.4, 1.6), by('ice', 0.7, 0.8, 3), auto('straw', 0.7)], thing: 'bubble' },
  juice: { steps: [by('squeeze', 1.9, 1.8, 6, { of: 0 }), auto('decant', 1, { of: 0 }), by('squeeze', 1.9, 1.8, 6, { of: 1 }), auto('decant', 1, { of: 1 }), by('ice', 0.7, 0.8, 3), auto('straw', 0.7)], thing: 'juice' },
  wok: { steps: [by('oil', 0.8, 0.9), by('heat', 1.4, 1.8), by('toss', 2.6, 2.8, 4), by('fry', 1.8, 2), by('plate', 0.6, 0.8)], thing: 'wok' },
};
export const THINGS = { wok: 'eat', dumplings: 'eat', greens: 'eat', noodles: 'eat', plates: '', tea: 'drink', bubble: 'drink', juice: 'drink' }; // what somebody at a table does with it; plates go to the pass only
export const begin = kind => ({ kind, i: 0, q: 0, u: 0, n: 0, w: 0, t: 0, go: 0, done: false });
export const step = S => ACTS[S.kind].steps[S.i];
export function push(S, d) { if (!S.done && step(S).need && d > 0) S.w = Math.min(S.w + d, 0.9); } // what you slid too fast is kept for a moment, so the hands stay calm
export const tap = S => push(S, TAP);
export function tick(S, dt, out = []) {
  if (S.done) return out; if (!S.t) out.push(step(S).n); S.t += dt; S.u += dt; const s = step(S);
  if (s.auto) S.q += dt / s.auto; else { const d = Math.min(S.w, dt * s.need / s.least, S.w * Math.min(1, dt * 14) + dt * 0.02); S.w -= d; S.q += d / s.need; S.go += ((d > 1e-5 ? 1 : 0) - S.go) * Math.min(1, dt * 8); } if (s.auto) S.go = 1;
  if (S.q > 0.985) S.q = Math.max(S.q, 1); for (let m = S.n + 1; m <= (s.marks || 0) && S.q >= m / s.marks - 1e-6; m++) { S.n = m; out.push('mark'); }
  if (S.q >= 1) { if (S.i + 1 >= ACTS[S.kind].steps.length) { S.q = 1; S.done = true; out.push('done'); } else { S.i++; S.q = S.u = S.n = 0; out.push(step(S).n); } } return out;
}
// a friend: you only hear in which step he is; in between his hands move on at an easy pace and wait for the next word
export function follow(S, h, dt) { if (S.kind !== h.kind || S.i !== h.i) { if (S.kind !== h.kind) Object.assign(S, begin(h.kind)); S.i = h.i; S.q = S.u = S.n = 0; } const s = step(S); S.t += dt; S.u += dt; S.go = 1; S.q = Math.min(s.auto ? 1 : 0.96, S.q + dt / (s.auto || s.least * 1.7)); S.n = Math.floor(S.q * (s.marks || 0) + 1e-6); return S; }
export const word = (kind, place, S) => `act.${kind}.${place}.${S.i}`;
export function heard(w) { // -> { act: kind, place, i } | { carry: thing } | { gave: thing, seat } | { pass: thing } | null. It comes from another page: everything is checked
  const [a, b, c, d] = String(w || '').split('.'); if (a === 'act' && Object.hasOwn(ACTS, b) && /^\d$/.test(c) && /^\d{1,2}$/.test(d) && +d < ACTS[b].steps.length) return { act: b, kind: b, place: +c, i: +d };
  if (!Object.hasOwn(THINGS, b)) return null; if (a === 'carry' && c === undefined) return { carry: b }; if (a === 'pass' && c === undefined) return { pass: b }; if (a === 'gave' && /^[a-z]\d{1,2}$/.test(c) && /^\d$/.test(d)) return { gave: b, seat: `${c}.${d}` }; return null;
}
// where you can do it, metres of the site: where you stand, where you look, how high the top is above the floor (y: the step you stand on), side: 1 or -1 where the second pile is
export const PLACES = {
  fold: [{ x: -21.12, z: -1.24, yaw: Math.PI / 2, top: 0.9, side: -1 }, { x: -21.12, z: -1.80, yaw: Math.PI / 2, top: 0.9, side: 1 }],
  cut: [{ x: -17.82, z: 1.0, yaw: 0, top: 0.9, side: 1 }, { x: -17.08, z: 1.0, yaw: 0, top: 0.9, side: 1 }],
  noodles: [{ x: -23.80, z: -1.80, yaw: -Math.PI / 2, top: 0.92, side: -1 }, { x: -23.80, z: -1.18, yaw: -Math.PI / 2, top: 0.92, side: 1 }],
  wok: [{ x: -23.80, z: -0.263, yaw: -Math.PI / 2, top: 0.9, side: 1 }],
  wash: [{ x: -21.24, z: 1.0, yaw: 0, top: 0.9, side: -1 }, { x: -20.72, z: 1.0, yaw: 0, top: 0.9, side: 1 }],
  tea: [{ x: -14.16, z: -2.82, yaw: -Math.PI / 2, top: 0.92, side: 1 }], bubble: [{ x: -14.16, z: -1.90, yaw: -Math.PI / 2, top: 0.92, side: 1 }], juice: [{ x: -14.16, z: -1.05, yaw: -Math.PI / 2, top: 0.92, side: 1 }],
};
export const POT = [-24.42, -1.488]; // the noodle pot on the third hearth, between its two places
export const SHELF = [[-15.36, 1.154, -1.76], [-15.36, 1.154, -1.98]]; // two free places in the hatch
export const HATCH = { x: -15.35, z: -1.4, r: 1.35 };
// is a waiter on his way to this guest, with food or for the old plate? What he has done already does not count: he keeps that job in mind until he is back at the bar
export const attended = (servers, id) => !!servers?.some(q => q.job?.id === id && !q.job.done || q.list?.some(j => j.id === id && !j.done));
