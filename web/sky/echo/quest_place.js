// WOLKENTUIN: where every step of a quest is, for the marker that shows the way (quest_mark.js). Data and one pure question; no number of its own: every place
// comes from the table of the story itself, and a guard stands where the land put him, so a road that moves takes the marker with it.
//   WHERE[quest][step] = { land, x, y, z, guard? }   guard: the id of who stands there (C.guards); in his own land his place counts
//   way: where the road to it ends, when it hangs above your head
//   spotOf(v, C, here) -> { id, step, land, x, y, z, away, up } or null     v: what questAt says     away: the step is in another land, so this is the travel ship
// One more quest or step: one line here. tests/sky/quest_mark.test.mjs is red until every step has a place that its land really has.
import { PLACES as S } from './snow/places.js';

const ASHYOKE = { ...S.yard, guard: 'ashyoke' };
export const WHERE = {
  snow: { seek: ASHYOKE, foe: ASHYOKE, cage: { ...S.cage, way: S.yard }, pal: S.hide, home: S.open, song: S.open },
};
export const shipOf = C => { const h = C.harbour, j = C.jetty, s = h?.ship || h || j; return s ? { x: s.x, y: h?.y ?? j?.y ?? 0, z: s.z } : null; };
export function spotOf(v, C, here) {
  const step = v?.steps?.[v.n], q = step && WHERE[v.id]?.[step.id]; if (!q) return null; const more = { id: v.id, step: step.id, land: q.land };
  if (q.land !== here) { const s = shipOf(C); return s && { ...more, ...s, away: true, up: 7, way: C.harbour?.gate && { x: C.harbour.gate.x, y: s.y, z: C.harbour.gate.z } }; /* you go on board through the red gate */ } // over the sails, not between them
  const g = q.guard && (C.guards || []).find(o => o.id === q.guard); return { ...more, x: g?.x ?? q.x, y: g?.y ?? q.y, z: g?.z ?? q.z, away: false, up: g ? 5 : 2.6, way: q.way };
}
// the roads for the little light that flies ahead (guide.js): what the land made for it, and where it made little or nothing the roads that are drawn on its ground
export const roadsOf = (C, floor) => { const l = C.trails || []; return { trails: l.length > 2 ? l : [...l, ...(C.paths || []).map(q => ({ pts: q.pts.map(([x, z]) => { const y = floor(C, x, z, 60); return [x, y > -90 ? y : 0, z]; }) }))] }; };
// what she says when she shows you the way: English and Chinese, short
export const POINTS = {
  pal: ['My little one is that way. I can feel it!', '我的小伙伴在那边，我感觉得到！'], home: ['The snow is calling me, over there.', '雪在那边呼唤我。'], song: ['Come, over there. I remember the song.', '来，在那边。我想起那首歌了。'],
  ship: ['The ship is that way. It sails to {land}.', '船在那边，它开往{land}。'], any: ['That way!', '往那边走！'],
};
