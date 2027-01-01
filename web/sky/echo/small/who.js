// WOLKENTUIN, small talk: everybody who lives in this land, whoever made them, in one list. Small talk (talk.js) asks it, and who may be carried (echo/carry_folk.js).
//   everybody(parts) -> [{ key, kind: 'folk' | 'body', a: the figure, x, y, z (metres of the world), tall, kid, tags: 'old busy' ..., own: has words of their own, quest: a story needs them here, show, place }]
// It only looks. Ghosts, suits of armour, animals, real players and who rides along in a train are not in it. Two or three times a second is enough.
import { PEOPLE } from '../village_who.js';
const { sin, cos } = Math;
const JOB = { cook: 'cook', serve: 'busy', round: 'busy', fish: 'fisher', eat: '', sit: '' };
export const child = a => a.kindKey === 'visitor2'; // that body is 1.15 m tall: a child (folk.js)
const old = a => a.kind === 'visitor' && a.variant % 4 === 3;
const folk = (key, a, o = {}) => ({ key, kind: 'folk', a, x: a.x, y: a.y, z: a.z, tall: a.height || 1.7, kid: child(a), tags: [old(a) ? 'old' : '', o.tags || ''].filter(Boolean).join(' '), own: false, quest: false, show: false, place: '', ...o, ...(o.tags !== undefined && { tags: [old(a) ? 'old' : '', o.tags].filter(Boolean).join(' ') }) });
const here = a => a && a.on && a.shown > 0.5 && !a.lie;

export function everybody(parts) {
  const out = [], R = parts.resto, add = q => { if (q) out.push(q); };
  // the village of the isles, and the keepers of the temples
  if (parts.village?.folk) for (const Q of parts.village.folk) { const P = Q.P; if (!P.on || P.hidden || Q.gone || P.asleep) continue; const k = Q.plan?.[0] || ''; add({ key: 'village.' + Q.id, kind: 'body', a: P, Q, x: P.x, y: P.y, z: P.z, tall: 1.68 * P.size, kid: Q.kid || PEOPLE[Q.id]?.age === 'kid', tags: [Q.old ? 'old' : '', JOB[k] || ''].filter(Boolean).join(' '), own: false, quest: false, show: false, place: 'village', sits: !!Q.seat }); }
  if (parts.temples?.folk) for (const q of parts.temples.folk) if (q.here) add({ key: 'temple.' + q.id, kind: 'body', a: q.P, Q: q, x: q.P.x, y: q.P.y, z: q.P.z, tall: 1.68 * q.P.size, kid: false, tags: q.P.gait?.old ? 'old' : '', own: true, quest: true, show: false, place: 'temple' });
  // guests, waiters and cooks: metres of the house itself, turned into metres of the world
  if (R?.crowd?.people && R.at) { const { at } = R, c = cos(at.yaw || 0), s = sin(at.yaw || 0); for (const P of R.crowd.people) if (P.on && !P.hidden) add({ key: 'house.' + (P.r.id || P.i), kind: 'body', a: P, P, x: at.x + P.x * c + P.z * s, y: (at.y || 0) + P.y, z: at.z - P.x * s + P.z * c, site: { at, c, s }, tall: (P.at ? 1.28 : 1.68) * (P.size || 1), kid: !!P.r.kid, tags: P.r.staff || P.job ? (/cook|chef/.test(P.r.staff || '') || R.crowd.cooks?.includes(P) ? 'cook busy' : 'busy') : 'guest', own: false, quest: false, show: !!(P.job || P.rival || P.r.staff), place: 'house', sits: !!P.at }); }
  // who walks with you
  const G = parts.guest?.figure; if (G?.P && here(G.P)) add(folk('guest', G.P, { own: true, tags: 'sweet', place: 'guest' }));
  // the princesses in their corners: with a story still to tell they say only that
  for (const o of parts.tales?.all || []) if (o.art) for (const k in o.A) if (here(o.A[k])) add(folk('tale.' + k, o.A[k], { own: true, quest: o.step !== null || !!o.ending, tags: 'sweet', place: 'tale' }));
  if (!R) return out;
  // the castle: the village before the gate, the guards, the knight with the errand, the princess; and the three in the hall of the demon castle
  if (R.A?.villagers) { const A = R.A, V = new Set(A.villagers); for (const a of R.folk?.all || []) if (here(a) && (a.kind === 'visitor' || a.kind === 'knight' || a.kind === 'princess')) add(folk('castle.' + a.slot, a, { tags: a.kind === 'knight' ? 'guard' : a.kind === 'princess' ? 'sweet' : a.move === 'serve' ? 'busy' : '', own: a === A.knight || a.kind === 'princess', quest: !V.has(a), place: 'castle' })); }
  const H = R.keep?.hall; if (H?.people) for (const k in H.people) if (here(H.people[k])) add(folk('hall.' + k, H.people[k], { own: true, quest: true, place: 'hall' }));
  // the fair
  if (R.F?.walkers) { R.F.walkers.forEach((o, i) => here(o.a) && add(folk('fair.' + i, o.a, { o, sits: !!o.sits, place: 'fair' }))); R.F.keepers.forEach(k => here(k.a) && add(folk('stall.' + k.key, k.a, { o: k, tags: 'busy' + (/noodles|buns/.test(k.key) ? ' cook' : ''), show: true, place: 'fair' }))); }
  // the beach, and the crews and villagers of the other lands (each land says who: locals)
  const B = R.sands?.crowd; if (B?.list) B.list.forEach((q, i) => { const a = q.a; if (here(a)) add(folk('beach.' + i, a, { q, tags: q === B.cook ? 'cook busy' : q === B.vendor || q === B.guard || q === B.dj ? 'busy' : '', show: !!(q.play || q.job || q.swim || q.board || q === B.dj || q === B.cook || q === B.guard || q === B.vendor || q.tip < -1 || q.move === 'bwade' || B.dancers?.includes(q)), lies: q.tip < -1, place: 'beach' })); });
  for (const q of R.locals || []) if (here(q.a)) add(folk(q.key, q.a, { q, own: !!q.own, tags: q.tags || '', show: !!q.show, place: q.place || 'land' }));
  return out;
}

// what the balloon of a talk needs (tales/talk.js): where the head is now, also while they walk on
export function speaker(q) {
  if (q.kind === 'folk') return q.a;
  const P = q.a, S = q.site, v = { x: 0, y: 0, z: 0 }, now = () => { if (S) { q.x = S.at.x + P.x * S.c + P.z * S.s; q.y = (S.at.y || 0) + P.y; q.z = S.at.z - P.x * S.s + P.z * S.c; } else { q.x = P.x; q.y = P.y; q.z = P.z; } return q; };
  return { get x() { return now().x; }, get y() { return now().y; }, get z() { return now().z; }, on: true, talk() {}, at() { now(); v.x = q.x; v.y = q.y + q.tall - (q.sits && !S ? 0.35 : 0); v.z = q.z; return v; } };
}
