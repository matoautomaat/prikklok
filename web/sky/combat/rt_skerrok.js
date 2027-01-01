// Skerrok, the oldest animal of Ebbstone Coast: what is only true of it. Its blows stand in rt_threats.js, its strings in rt_kits.js, its body in view_giant_sker.js.
//   maw     a bite straight ahead: step aside · slide: on its belly over the whole shore; the line stands still 0,37 s before it goes
//   flop    it drops its weight: get out · lash: the tail goes all the way round, but never close to its chest: get in. Often the one after the other
//   tide    from the second part on it calls the sea: 3,4 s later a wave runs over the shore, in the last part one more comes back. Dry is who stands on one of
//           the three humps of rock, or jumps or rolls right through the front. Then it is out of breath and its throat is open (shorter when the wave took you)
//   throat  enough blows on the open throat and it chokes: 1,8 s down, and it cannot call the sea for 20 s. A stagger while it calls stops the wave as well
//   ground  4 s outside its shore and it lies down again: no win, no loss (rt_bellhart.js strayed)
// Part of what the service plays again: no clock, no chance of its own.
//   events: tide { time, shape } · surge { shape, back } · ebb { wet } · choke { time }
import { DT, emit, lane } from './rt_space.js';
import { bared } from './rt_flinch.js'; // FLINCH
import { hurt } from './rt_hits.js';

export const ID = 'skerrok';
export const INNER = 3.9; // metres: within this the tail does not come
export const TIDE = { first: 1, again: [0, 24, 18], sign: 3.4, speed: 19, power: 6, dry: .62, far: 23, pause: 1.1, thick: 2.4 }; // seconds after each new part, and after that; metres a second; strength; metres above the shore; metres from the middle to where it begins and ends; seconds between two waves; metres of water a roll goes through
export const BREATH = { dry: 4.4, wet: 2.6 }, CHOKE = .085, DOWN = 1.8, QUIET = 20; // seconds its throat stays open; share of its life; seconds; seconds
export const HUMPS = [[-10.5, 5.5], [11, 4], [-1, -12]], HUMP = { r: 4.3, h: 1.35 }; // seen from the middle of its shore
export const sker = e => e?.boss === ID;
export const calls = e => !!e.tide || sker(e) && due(e); // it stands still: the sea comes now, before anything else
const due = e => e.phase > 1 && e.ebb <= 0 && !(e.choked > 0) && !e.cue && !e.string && !e.habit && !(e.open > 0);
export const wide = (e, q, s) => { if (sker(e) && q.id === 'lash') { s.kind = 'ring'; s.inner = INNER; } };

const drop = (F, s) => { const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); };
export function calm(F, e) { if (e.tide) { drop(F, e.tide.shape); e.tide = null; } e.ebb = TIDE.first; }
function wave(F, e, back) {
  const at = { x: e.home.x, y: e.home.y, z: e.home.z + (back ? TIDE.far : -TIDE.far) }, sign = back ? TIDE.pause : TIDE.sign;
  const s = { source: e, element: 'water', move: 'tide', damage: Math.round(TIDE.power * (1 + .014 * (e.level - 1))), progress: 0, locked: true, at: sign, ...lane(at, back ? Math.PI : 0, TIDE.far * 2, TIDE.far * 2) };
  F.warnings.push(s); return { t: 0, sign, back, shape: s, wet: !!e.tide?.wet, front: 0, gone: false, passed: false };
}
// Once a step, after everything else of it. -> seconds its throat now stands open, or 0
export function tides(F, e) {
  if (!e.hp || F.result) { calm(F, e); return 0; }
  if (e.choked > 0) e.choked = Math.max(0, e.choked - DT);
  let t = e.tide;
  if (!t) {
    if (e.phase < 2 || e.choked > 0) return 0;
    e.ebb = (e.ebb ?? TIDE.first) - DT;
    if (!due(e) || e.stun > 0 || e.bared > 0) return 0;
    e.open = 0; for (const s of e.lies || []) { s.done = true; drop(F, s); } if (e.lies) e.lies = []; /* the whole shore is the sea's now */ t = e.tide = wave(F, e, false); emit(F, 'tide', e, { from: e, time: TIDE.sign, shape: t.shape }); return 0;
  }
  if (e.stun > 0 && !t.gone && !t.back) { calm(F, e); e.ebb = TIDE.again[e.phase - 1]; return 0; }
  t.t += DT; const s = t.shape, p = F.player, along = t.back ? s.z - p.z : p.z - s.z;
  s.progress = Math.min(1, t.t / (t.sign + Math.max(0, along) / TIDE.speed));
  if (t.t + 1e-8 < t.sign) return 0;
  if (!t.gone) { t.gone = true; emit(F, 'surge', e, { from: e, shape: s, back: t.back }); }
  t.front = (t.t - t.sign) * TIDE.speed;
  if (!t.passed && t.front >= along - (p.y < e.home.y + TIDE.dry && F.hero.protection ? TIDE.thick : 0)) { // the front is where you are, or you roll through it: only once
    t.passed = true;
    if (p.y < e.home.y + TIDE.dry) { const n = F.events.length; hurt(F, s); if (F.events.slice(n).some(v => v.type === 'hurt')) t.wet = true; }
    s.started = true;
  }
  if (t.front < s.range) return 0;
  drop(F, s);
  if (e.phase === 3 && !t.back) { e.tide = wave(F, e, true); return 0; }
  e.tide = null; e.ebb = TIDE.again[e.phase - 1]; emit(F, 'ebb', e, { from: e, wet: t.wet });
  return t.wet ? BREATH.wet : BREATH.dry;
}
// A blow of yours reached it. -> true: it chokes
export function onThroat(F, e, amount, secondary) {
  if (secondary || !(e.weak > 0) || e.choked > 0) return false;
  e.gorge = (e.gorge || 0) + amount; if (e.gorge < e.max * CHOKE) return false;
  e.gorge = 0; e.choked = QUIET; bared(e, DOWN); /* FLINCH */ if (e.tide && !e.tide.gone && !e.tide.back) calm(F, e); e.ebb = TIDE.first; emit(F, 'choke', e, { from: e, time: DOWN }); return true;
}
