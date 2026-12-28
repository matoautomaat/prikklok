// The rhythm of a giant (the owner, 26-12-2026: "there should also be a moment of rest where he's just standing there, or he comes closer to you").
//   walk      it comes at you on foot, at its own pace, with its eyes on you
//   pattern   one to four blows that belong together (rt_kits.js GIANTS), one after the other in an order you can learn; every act has its own row
//   rest      it stands there and breathes: one and a half to three seconds in which you can strike. What ended big (a run into the rock, a great blow) rests longest
// Whoever keeps far away is followed, and gets one clear answer to that: the pattern that reaches so far (tag C), never one shot after another.
// A roar: at the start, when a new act begins and with its great blow it stands still and calls. Only an event; how it sounds: giant_voice.js.
// Part of what the service plays again: no clock, no chance of its own but F.rand.   events: roar { why: 'start' | 'act' | 'great', phase }
import { DT, emit } from './rt_space.js';

export const LATE = 1.3, KEPT_OFF = 1.6, SKIP = .2; // seconds it walks on for a pattern that does not reach you yet · seconds you keep away before it answers · how often it leaves one out, from act 2 on
export const STAND = { start: 1.7, act: 2 }; // seconds it stands and calls
export const REST = [1.5, 3];
// It rests more, so it has more life: at your own level a fight lasts about two minutes and more. Not in Lantern Deep: that has its own measure.
export const LIFE = { nian: 1.28, krakel: 1.25, diepbek: 1.27, donderwiek: 1.34, holle: 1.25, plough: 1.5, empress: 1.08, ashyoke: 1.22, uninvited: 1.25, croaker: 1.36, bellhart: 1.25, skerrok: 1.24 };

// The next pattern of its row, or null: it has to come closer first. It only counts once it has begun (began).
export function next(F, e, d, strings) {
  if (e.turned !== e.phase) { e.turned = e.phase; e.turn = 0; e.late = 0; }
  const n = strings.length, fits = s => d >= s.from && d <= s.to; let k = (e.turn || 0) % n;
  if (F.read.off > KEPT_OFF && e.last?.tag !== 'C') { const i = strings.findIndex(s => s.tag === 'C' && fits(s)); if (i >= 0) { e.aside = true; return strings[i]; } } // its answer; the row waits
  e.aside = false;
  if (!fits(strings[k])) {
    e.late = (e.late || 0) + DT; if (e.late < LATE) return null;
    let i = 1; while (i < n && !fits(strings[(k + i) % n])) i++; if (i === n) return null; k = (k + i) % n;
  }
  e.turn = k; return strings[k];
}
export function began(F, e) { e.late = 0; if (e.aside) { e.aside = false; return; } e.turn = (e.turn || 0) + 1; if (e.phase > 1 && F.rand() < SKIP) e.turn++; }
// The great blow is the end of a row, never the whole act: first two patterns, then it.
export const BETWEEN = 2;
export const tooSoon = e => !!LIFE[e.boss] && (e.since || 0) < BETWEEN;
// After a pattern: first its rest, then it walks.
export const pause = (F, e, s, [a, b]) => s.open * DT + (a + F.rand() * (b - a)) * DT;
export function roar(F, e, why) { emit(F, 'roar', e, { from: e, why, phase: e.phase }); if (STAND[why]) e.still = STAND[why]; }
// Once a step, before it thinks. -> true: it stands and calls, and does nothing else
export function calling(F, e) {
  if (!e.roared) { e.roared = true; if (F.t < 1 && e.phase === 1) { roar(F, e, 'start'); e.rest = Math.max(e.rest, STAND.start + .5); } }
  if (!(e.still > 0)) return false; e.still = Math.max(0, e.still - DT); return true;
}
