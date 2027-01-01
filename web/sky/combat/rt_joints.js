// The five giants of the dark mountain: the weak place each of them has, and the one rule that is its own.
//   nian        its horns: a run that ends against the rock leaves it hanging there, and then its neck is bare
//   krakel      three bends in its body: a blow along the ground always leaves the curve of one bend dry, and that bend stays open
//   diepbek     its lamp: water never closes the last way out
//   donderwiek  the storm in its chest: bare after it has come down, and while it gets its breath
//   holle       the clasp of its cloak holds the shield together: an ordinary cut does little to that shield, a blow on the bare clasp breaks half of it off
// Who stays right in front of it sees every kind of string too: now and then a giant springs back before the next one (event spring).
// The place is bare (e.weak, seconds) after a whole string that did not touch you, while it is dazed, and by its own rule.
// Everything here is part of what the service plays again: no clock, no chance of its own.
//   events: weak { to, place, time } · weakhit { to, place, amount, first } · shut { to, place } · stuck { to, time } · clasp { to, left }
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { DT, contains, dist, emit, spot, turn, trace, yawTo } from './rt_space.js';
import { UNBOWED } from './rt_unbowed.js'; // no boss is ever held
import { PARTS, bells, hart, hush as quiet, onNeck, stomped } from './rt_bellhart.js'; // BELLHART
import { WILDS, wild } from './rt_wilds.js'; // WILDS
import { hurt } from './rt_hits.js'; // THE EMPRESS
import { onThroat, sker, tides } from './rt_skerrok.js'; // SKERROK
import { great, perils } from './rt_peril.js'; // PERIL
import { shown } from './rt_autumn.js'; // AUTUMN
import { mount } from './rt_mountain.js'; // MOUNTAIN
import { ID as DUELLIST, PARTS as ACTS } from './rt_duel_table.js'; // DUEL
import { home } from './rt_waters.js'; // WATERS

export const PLACE = { nian: 'horns', krakel: 'bend', diepbek: 'lure', donderwiek: 'chest', holle: 'clasp', bellhart: 'neck', skerrok: 'throat', ...Object.fromEntries(Object.entries(WILDS).map(([id, W]) => [id, W.place])) };
export const BARE = { damage: 1.5, stagger: 1.6 }; // what a blow on the bare place is worth
export const STUCK = [140, 140, 160], BEND = 66, LANDED = 126; // ticks: in the rock in each part, a bend after a heavy blow, after a great landing
export const BACK = { near: 4.2, chance: .45, time: .5 }; // metres, how often, seconds
export const MIGHT = { holle: .68, bellhart: 1, skerrok: .92, ...Object.fromEntries(Object.entries(WILDS).map(([id, W]) => [id, W.might])) }; // the last one has more blows of its own: each a little lighter
export const ROOM = 2.4, STEP = 5; // metres between you and the middle of a giant; how fast you step out, m/s
export const RUSH = 16; // metres
export const CLASP = .5, VEIL = .55, DRY = 1.4, CURVE = 1.05; // share of a whole shield; what an ordinary cut does to it; metres of dry floor; how wide the dry curve is, radians
const BENDS = [2.1, -2.1, 0]; // where the bends lie, from the way it looks
export const giant = e => PLACE[e.boss];
export const partsOf = e => hart(e) ? PARTS : e.boss === DUELLIST ? ACTS : wild(e)?.parts || [.7, .35]; // the share of its life at which the second and the third part begin
export const hush = (F, e) => (wild(e) ? wild(e).hush(F, e) : quiet(F, e));

function bare(F, e, time) {
  if (!(time > (e.weak || 0))) return;
  const shut = !(e.weak > 0); e.weak = time;
  if (shut) { e.struck = false; emit(F, 'weak', e, { place: PLACE[e.boss], time }); }
}
// Once a step, after everything else of this giant.
export function joints(F, e) {
  if (!giant(e)) return;
  perils(F, e); // PERIL
  if (hart(e)) bells(F, e); // BELLHART
  wild(e)?.step(F, e, bare, hurt); // WILDS
  if (mount(e)) { shown(e); mount(e).step?.(e, DT, F); } // MOUNTAIN
  if (sker(e)) { shown(e); home(F, e); /* WATERS */ const time = tides(F, e); if (time) { e.open = Math.max(e.open, time); e.rest = Math.max(e.rest, time); bare(F, e, time); } } // SKERROK: the wave is over, it is out of breath
  if (!e.hp) { e.weak = e.stuck = 0; return; }
  if (e.part !== e.phase) { if (e.part && e.weak > 0) { e.weak = 0; emit(F, 'shut', e, { place: PLACE[e.boss] }); } e.part = e.phase; } // another part: it closes itself
  if (e.stuck > 0) e.stuck = Math.max(0, e.stuck - DT);
  if (e.weak > 0 && (e.weak -= DT) < 1e-8) { e.weak = 0; e.struck = false; emit(F, 'shut', e, { place: PLACE[e.boss] }); }
  if (e.bared > 0) bare(F, e, e.bared); // FLINCH
  // The opening is over and you are still under its nose: sometimes it makes room first, so that its run, its dive or its storm comes.
  if (e.gap > 0 && !(e.open > 0) && !e.cue && !e.string && !e.stun && !e.stationary && dist(e, F.player) < BACK.near && F.rand() < BACK.chance) {
    e.leap = BACK.time; e.back = room(e, F.player); e.sprang = true; e.rest = Math.max(e.rest, BACK.time); emit(F, 'spring', e, { from: e });
  }
  e.gap = e.open; aside(F, e);
}
// Nobody stands inside a giant: you step out, it does not move for you. Rolling and leaping through stays free.
function aside(F, e) {
  const p = F.player, h = F.hero, d = dist(e, p);
  if (e.under || d >= ROOM || !h.hp || h.dodge || h.flight || h.hidden || h.hover || !p.ground || Math.abs(p.y - e.y) > 2) return;
  const q = trace(F, p, d < .05 ? e.yaw : yawTo(e, p), Math.min(ROOM - d, STEP * DT));
  if (e.boss === 'ashyoke' && e.cue?.set && e.cue.marks.some(s => !s.done && s.tagged !== -1 && !contains(s, p) && contains(s, q))) return; // his body never pushes you into what is about to land
  p.x = q.x; p.z = q.z; p.y = q.y;
}
// Away from you, and as near to the middle of its lair as that goes.
function room(e, p) {
  const way = yawTo(p, e); let best = way, least = Infinity;
  for (const k of [0, .6, -.6, 1.2, -1.2]) { const d = dist(spot(e, way + k, 6), e.home); if (d < least - .01) { least = d; best = way + k; } }
  return best;
}
// How far a run goes that ends in the rock: until there is rock.
export const reachOf = (e, id, range) => e.boss === 'nian' && id === 'horns' ? RUSH : range;
// A blow is over. whole: the last of its string. seconds: how long it now stands open anyway.
export function ended(F, e, q, whole) {
  if (!giant(e) || e.hp <= 0) return;
  if (hart(e) && q.id === 'stomp') stomped(F, e, q); // BELLHART
  if (wild(e)?.ended(F, e, q, whole, bare)) return; // WILDS
  if (e.boss === 'krakel' && !q.light && ['tail', 'wave', 'slam'].includes(q.move)) { e.open = whole ? Math.max(e.open, BEND * DT) : e.open; bare(F, e, BEND * DT); }
  if (e.boss === 'donderwiek' && !q.light && q.move === 'dive' && whole) { e.open = Math.max(e.open, LANDED * DT); bare(F, e, e.open); return; } // it came down out of the sky: also when it touched you
  if (whole && (e.soft || great(q.id))) bare(F, e, e.open); // PERIL: a great blow always leaves it open
}
// Its run ended before it had come as far as it wanted. -> seconds it hangs there, or 0
export function rammed(F, e, q, s) {
  if (wild(e)?.rammed) return wild(e).rammed(F, e, q, s, bare); // WILDS
  if (e.boss !== 'nian' || !['horns', 'dash'].includes(q.id) || !(s.short > .2)) return 0;
  const time = STUCK[e.phase - 1] * DT; e.stuck = UNBOWED.shake;
  if (e.string) e.beat = e.string.steps.length - 1; // the rest of the string does not come any more
  emit(F, 'stuck', e, { time }); bare(F, e, time);
  return time;
}
// How much more a blow is worth now. Not for burning and other small ticks.
export const worth = (e, secondary) => !giant(e) ? 1 : e.weak > 0 && !secondary ? BARE.damage : e.boss === 'holle' && e.shield > 0 ? VEIL : 1;
export const daze = (e, secondary) => e.weak > 0 && !secondary && giant(e) ? BARE.stagger : 1;
// Called for every blow that reaches it, before the shield takes its part.
export function touched(F, e, amount, secondary) {
  if (hart(e) && onNeck(F, e, amount, secondary)) bare(F, e, e.knee); // BELLHART
  if (sker(e) && onThroat(F, e, amount, secondary)) bare(F, e, e.bared); // SKERROK
  if (!(e.weak > 0) || secondary || !giant(e)) return;
  const first = !e.struck; e.struck = true;
  if (first && e.boss === 'holle' && e.shield > 0) { e.shield = Math.max(0, e.shield - Math.ceil(e.max * .08 * CLASP)); emit(F, 'clasp', e, { left: e.shield }); }
  emit(F, 'weakhit', e, { place: PLACE[e.boss], amount, first });
}
// Krakel: a blow along the ground leaves the curve of one bend dry. The next heavy one another bend.
export function curve(e, q) {
  if (e.boss !== 'krakel' || q.light || !['wave', 'slam'].includes(q.move)) return null;
  e.bend = ((e.bend ?? -1) + 1) % 3;
  return { yaw: turn(e.yaw + BENDS[e.bend]), angle: CURVE };
}
// Diepbek: is there still a dry way out of this water for somebody who stands at p? Dry floor beyond the edge, without a jump.
export function dry(F, p, at, range) {
  for (let i = 0; i < 12; i++) {
    const yaw = i * Math.PI / 6, q = trace(F, p, yaw, 2 * range + DRY);
    if (dist(q, at) < range + DRY) continue;
    if (!F.fields.some(f => f.move === 'pool' && dist(q, f) < f.range)) return true;
  }
  return false;
}
// Where it lays its water: on you, or else so far back towards itself that you keep a way out; null: nowhere.
export function pour(F, e, at, range) {
  const p = F.player, way = Math.atan2(e.x - p.x, e.z - p.z);
  for (const back of [0, range * .6, range + .3]) { const q = back ? spot(p, way, back) : at; if (dry(F, p, q, range)) return q; }
  return null;
}
