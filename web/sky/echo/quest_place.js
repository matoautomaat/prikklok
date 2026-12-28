// WOLKENTUIN: where every step of a quest is, for the marker that shows the way (quest_mark.js). Data and one pure question; no number of its own: every place
// comes from the table of the story itself, and a guard stands where the land put him, so a road that moves takes the marker with it.
//   WHERE[quest][step] = { land, x, y, z, guard? }   guard: the id of who stands there (C.guards); in his own land his place counts
//   way: where the road to it ends, when it hangs above your head
//   spotOf(v, C, here) -> { id, step, land, x, y, z, away, up } or null     v: what questAt says     away: the step is in another land, so this is the travel ship
// One more quest or step: one line here. tests/sky/quest_mark.test.mjs is red until every step has a place that its land really has.
import { PLACES as S } from './snow/places.js';
import { PLACES as R } from './rose/places.js';
import { TALE } from './rules/tales.js';

const ASHYOKE = { ...S.yard, guard: 'ashyoke' };
const IN = { ...R.bed, way: { x: 0, y: 0, z: -5.4 } }; // in the hall: the road ends before the front door
export const WHERE = {
  snow: { seek: ASHYOKE, foe: ASHYOKE, cage: { ...S.cage, way: S.yard }, pal: S.stones, meet: S.open, home: S.open, song: S.open },
  rose: { find: { land: 'haunt', x: TALE.thorn.steps[0].points[0][0], y: 0, z: TALE.thorn.steps[0].points[0][1] + 1.5 }, sleep: R.sleep, carry: IN, candles: IN, dream: IN, boss: IN, chair: R.kneel }, // where she really lies, or the chair stands: rose/run.js, spot()
};
export const shipOf = C => { const h = C.harbour, j = C.jetty, s = h?.ship || h || j; return s ? { x: s.x, y: h?.y ?? j?.y ?? 0, z: s.z } : null; };
export function spotOf(v, C, here) {
  const step = v?.steps?.[v.n], q = step && WHERE[v.id]?.[step.id]; if (!q) return null; const more = { id: v.id, step: step.id, land: q.land };
  if (q.land !== here) { const s = shipOf(C); return s && { ...more, ...s, away: true, up: 7, way: C.harbour?.gate && { x: C.harbour.gate.x, y: s.y, z: C.harbour.gate.z } }; /* you go on board through the red gate */ } // over the sails, not between them
  const g = q.guard && (C.guards || []).find(o => o.id === q.guard); return { ...more, x: g?.x ?? q.x, y: g?.y ?? q.y, z: g?.z ?? q.z, away: false, up: g ? 5 : 2.6, way: q.way };
}
// what she says when she shows you the way: English and Chinese, short
export const POINTS = {
  pal: ['My little one is that way. I can feel it!', '我的小伙伴在那边，我感觉得到！'], home: ['The snow is calling me, over there.', '雪在那边呼唤我。'], song: ['Come, over there. I remember the song.', '来，在那边。我想起那首歌了。'],
  ship: ['The ship is that way. It sails to {land}.', '船在那边，它开往{land}。'], any: ['That way!', '往那边走！'],
};
