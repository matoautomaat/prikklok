// WOLKENTUIN: where every step of a quest is, for the marker that shows the way (quest_mark.js). Data and one pure question; no number of its own: every place
// comes from the table of the story itself, and a guard stands where the land put him, so a road that moves takes the marker with it.
//   WHERE[quest][step] = { land, x, y, z, guard? }   guard: the id of who stands there (C.guards); in his own land his place counts
//   way: where the road to it ends, when it hangs above your head
//   road: no road over the ground goes there, this is the route of the land itself (quest_way.js)     ground: how high it is there the land says
//   short: a gate that makes the way short as soon as it is open (barred from above, once lifted it stays open): by then says its name in the line, and before that the road round
//   stages: the same step goes on at another place, by how far that story is     in: what in the land knows the place, when no table does
//   spotOf(v, C, here, me) -> { id, step, land, x, y, z, away, up } or null     v: what questAt says     away: the step is in another land, so this is the travel ship
// One more quest or step: one line here. tests/sky/quest_mark.test.mjs is red until every step has a place that its land really has.
import { PLACES as S } from './snow/places.js';
import { PLACES as R } from './rose/places.js';
import { TALE, TALES } from './rules/tales.js';
import { along, lineBack, routeOf } from './quest_way.js';
import { SLOPES } from '../places/bellwater_land.js';
import { floorAt } from '../sim.js';

const ASHYOKE = { ...S.yard, guard: 'ashyoke' };
const IN = { ...R.bed, way: { x: 0, y: 0, z: -5.4 } }; // in the hall: the road ends before the front door
// The princesses stand where their own table says. Only their middle: what is the matter there you see for yourself. One of them moves on to the top of the Bell Spire.
const her = q => { const place = at => ({ land: q.land, x: at[0], y: 0, z: at[1], ground: true }), o = place(q.at); q.steps.forEach((s, i) => { if (s.at) (o.stages ??= {})[i] = place(s.at); }); return o; };
const HER = Object.fromEntries(TALES.filter(q => q.steps.length && q.id !== 'ice' && q.id !== 'thorn').map(q => [q.id, her(q)]));
HER.apple.short = { gate: 'bw_gate_orchard', road: 'orchard', below: me => me.y < 4 || Math.abs(me.x - SLOPES.orchard[0][0]) < 4 && me.y < SLOPES.orchard[1][2] - .5 /* on its stairs */, open: ['Orchard gate', '果园小门'], shut: ['by Terrace Village', '经过梯田村'] };
HER.carpet.stages[2] = { land: 'bellwater', in: C => C.spire?.princess, road: 'spire' };
const foe = (land, guard, road) => ({ land, guard, road });
export const WHERE = {
  hidden: { ...HER, braid: foe('castle', 'cs_dragon', 'roof') },
  lights: { nian: foe('peak', 'nian') /* by the lake since his move: over the ground */, krakel: foe('peak', 'krakel', 'down'), diepbek: foe('peak', 'diepbek', 'down'), donderwiek: foe('peak', 'donderwiek', 'up'), holle: foe('peak', 'holle', 'door') },
  embers: { gate: { land: 'castle', in: C => C.demon?.way?.[0]?.s }, knell: foe('castle', 'knell', 'lava'), ozmarel: foe('castle', 'ozmarel', 'lava'), vhorrak: foe('castle', 'vhorrak', 'lava'), vesper: foe('castle', 'vesper', 'lava'), choose: foe('castle', 'vesper', 'lava') },
  snow: { seek: ASHYOKE, foe: ASHYOKE, cage: { ...S.cage, way: S.yard }, pal: S.stones, meet: S.open, home: S.open, song: S.open },
  rose: { find: { land: 'haunt', x: TALE.thorn.steps[0].points[0][0], y: 0, z: TALE.thorn.steps[0].points[0][1] + 1.5 }, sleep: R.sleep, carry: IN, candles: IN, dream: IN, boss: IN, chair: R.kneel }, // where she really lies, or the chair stands: rose/run.js, spot()
};
export const shipOf = C => { const h = C.harbour, j = C.jetty, s = h?.ship || h || j; return s ? { x: s.x, y: h?.y ?? j?.y ?? 0, z: s.z } : null; };
let kept = { C: null, key: '', L: [] }, home = { C: null, L: [], aside: [], on: null }; // the route that was asked for last: it does not change while you walk
const route = (C, key, name, o) => { if (kept.C !== C || kept.key !== key) kept = { C, key, L: routeOf(C, name, o) }; return kept.L; };
// out on the lava of the demon castle no road over the ground leads home: then the same stones back to its gate, never straight over the lava
function back(C, to, me) { const D = C.demon; if (!D) return null; if (home.C !== C) { const main = new Set([...D.way.flatMap(q => q.s), ...D.wheel.arms]); /* the turning bridge belongs to the main way: two ways on one stone sent you round in circles */ home = { C, L: routeOf(C, 'lavaBack'), aside: D.side.map(s => ({ on: new Set(s.way.flatMap(q => q.s).filter(q => !main.has(q))), L: lineBack(s) })), on: null }; } if (me.ground) home.on = me.ground.demon ? me.ground : null; /* in the air, and on a hop of the lava: where you stood last. The turtle beside the lake is no stone of it */ if (!home.on || !(me.x < D.gate.x - 2.5) || to.x < D.gate.x - 2.5) return null; const s = home.aside.find(o => o.on.has(home.on)); return s && along(s.L, me) || along(home.L, me, 4.5, null); /* far out on a low rock: as everywhere, straight to the ship */ }
export function spotOf(v, C, here, me = C.start) { const o = spot(v, C, here, me), b = o && back(C, o, me); if (b) o.way = b; return o; }
function spot(v, C, here, me) { // me: where you are, for the next piece of a route
  const step = v?.steps?.[v.n], own = step && WHERE[v.id]?.[step.id], q = own?.stages?.[step.stage] || own; if (!q) return null; const more = { id: v.id, step: step.id, land: q.land };
  if (q.land !== here) { const s = shipOf(C); return s && { ...more, ...s, away: true, up: 7, way: C.harbour?.gate && { x: C.harbour.gate.x, y: s.y, z: C.harbour.gate.z } }; /* you go on board through the red gate */ } // over the sails, not between them
  const g = q.guard ? (C.guards || []).find(o => o.id === q.guard) : q.in?.(C), o = { ...more, x: g?.x ?? q.x, y: g?.y ?? q.y, z: g?.z ?? q.z, away: false, up: q.guard && g ? 5 : 2.6, way: q.way }; if (!Number.isFinite(o.x)) return null;
  if (q.ground) { const y = floorAt(C, o.x, o.z, 60); if (y > -90) o.y = y; } if (q.road) o.way = along(route(C, `${v.id}.${step.id}.${step.stage ?? ''}`, q.road, o), me || {}) || undefined;
  const s = q.short; if (s?.below(me) && Math.hypot(o.x - me.x, o.z - me.z) > 40) { const open = C.discover?.find(d => d.id === s.gate)?.door?.gone; o.by = open ? s.open : s.shut; o.long = !open; if (open) o.way = along(route(C, s.road, s.road), me) || undefined; }
  return o;
}
// what she says when she shows you the way: English and Chinese, short
export const POINTS = {
  pal: ['My little one is that way. I can feel it!', '我的小伙伴在那边，我感觉得到！'], home: ['The snow is calling me, over there.', '雪在那边呼唤我。'], song: ['Come, over there. I remember the song.', '来，在那边。我想起那首歌了。'],
  ship: ['The ship is that way. It sails to {land}.', '船在那边，它开往{land}。'], any: ['That way!', '往那边走！'],
};
