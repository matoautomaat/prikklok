// ECHO ISLES: the gentle guide. It answers two questions, and nothing else: what
// would be nice to do now (one small wish, never a list), and which way that is.
// Pure rules without a screen, so the tests can ask it everything.
import { BY_ID, RARITY } from './rules/species.js';
import { canGrow, nameOf } from './rules/grow.js';

export const FIRST = ['bambas', 'vonkel', 'porsela']; // who waits for you at the camp
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 + ((a.y ?? 0) - (b.y ?? 0)) ** 2 * 2; // up and down counts more: it takes longer
export function nearest(list, p, ok = () => true) { let best = null, m = 1e18; for (const o of list) { if (!ok(o)) continue; const d = d2(o, p); if (d < m) { m = d; best = o; } } return best; }

// s: the state of the store; o: { at, now, C, wilds (who is out there, with x y z), areas (keys you have been to), told(key), goal (an area you chose on the map), home ({ id, x, z, name }: the nearest home to help, habitat.js), area(a) its name, zh }
// -> { key, text: [key of texts.js, values], icon, x, y, z, soft } or null. key says when it is another wish.
export function wishOf(s, o) {
  const { at, C } = o, n = s.creatures.length, there = f => !(s.back[f.id] > o.now);
  const to = (key, text, icon, p, more) => ({ key, text, icon, x: p.x, y: p.y, z: p.z, ...more }), known = id => !!(s.book[id] || s.pages?.[id]), have = id => s.creatures.some(c => c.species === id);
  if (!n) return { key: 'choose', text: ['wish.choose'], icon: 'paw', ...(o.first || C.start) };
  if (o.goal) { const a = (C.areas || []).find(q => q.key === o.goal); if (a) return to('goal.' + a.key, ['wish.area', { n: o.area(a) }], 'map', a); }
  const nest = o.home && !have(o.home.id) ? () => to('nest.' + o.home.id, ['wish.nest', { n: o.home.name }], 'paw', { ...o.home, y: o.home.y ?? at.y }) : null; // somebody's home where you can help: that is how a friend comes along
  if (nest && n < 3) return nest();
  // the first friends: go and meet who lives here. Nobody is caught out there, so who you know already is no wish: then on to the next thing
  if (n < 3) { const w = nearest(o.wilds, at, q => easy(q) && !known(q.species) && !have(q.species)); if (w) return to('friend.' + w.id, ['wish.any'], 'friend', w); }
  // somebody rare shows himself: that is always the nicest thing to do
  const rare = nearest(o.wilds, at, q => !easy(q) && !have(q.species)); if (rare && !o.told('rare.' + rare.id)) return to('rare.' + rare.id, ['wish.rare', { n: nameOf(rare, o.zh) }], 'friend', rare);
  const g = s.creatures.find(c => canGrow(c) && s.bag?.feasts?.[BY_ID[c.species].family] > 0); if (g) return { key: 'grow.' + g.id, text: ['wish.grow', { n: nameOf(g, o.zh) }], icon: 'grow', book: g.id };
  if (nest) return nest();
  if (n >= 3 && !Object.keys(s.keepers).length) { const q = nearest(C.stones || [], at); if (q) return to('stone', ['wish.stone'], 'ask', q); }
  // the restaurant is new: who already has friends is told once, and goes there when he likes
  const inn = !o.areas.includes('resto') && (C.areas || []).find(q => q.key === 'resto'); if (inn && !o.told('resto')) return to('area.resto', ['wish.resto'], 'map', inn);
  // a part of the isles where you have never been, the nearest first; the hidden one is not told
  const a = nearest(C.areas || [], at, q => !o.areas.includes(q.key) && q.key !== 'moon'); if (a) return to('area.' + a.key, ['wish.area', { n: o.area(a) }], 'map', a);
  const w = nearest(o.wilds, at, q => !have(q.species)); if (w) return to('friend.' + w.id, known(w.species) ? ['wish.friend', { n: nameOf(w, o.zh) }] : ['wish.any'], 'friend', w);
  const f = nearest(C.finds || [], at, q => there(q) && q.kind !== 'dumpling'); return f ? to('find.' + f.id, ['wish.find'], f.kind === 'chest' ? 'chest' : f.kind === 'crystal' ? 'crystal' : 'dumpling', f, { soft: true }) : null;
}
// In a land with a living part of its own (C.live), one line at a time: the place you chose on the map first, then what the land itself tells (own), then, where the land says so
// (C.wishes, from WISHES), the wish that every land has (q, from wishOf). Nothing while the land keeps you busy, and nothing in your own house.
// Only a big quest that is under way right here stays before the place you chose (holds): once you have found her, up to her song. Looking for her is no reason yet.
export const holds = spot => !!spot && !spot.away && spot.step !== 'seek' && spot.step !== 'find' /* the rose */;
// The lands with this wish, and how its light finds the way. Only for the page: the files of the lands themselves are also the ground on which the service plays every fight again.
export const WISHES = {
  skerry: { ground: true }, bellwater: { ground: true }, // two great lands: over the ground as it is, wherever you are (quest_road.js)
};
export const wishIn = (C, own, q, busy, held) => !held && !busy && !C.house && q?.key.startsWith('goal.') ? q : own || (!q || busy || C.house || q.key === 'choose' ? null : q.key.startsWith('goal.') || C.wishes ? q : null);
const easy = w => { const r = BY_ID[w.species].rarity; return r === 'common' || r === 'uncommon'; };
export const rarityOf = id => RARITY[BY_ID[id].rarity];

// ------------------------------------------------------------ which way
// The roads between the areas as one net. next(from, to, o) fills o with the point to
// walk to now: the goal itself when it is near, else the next bend of the road.
export function createWay(C) {
  const P = [], E = [], link = (a, b) => { const l = Math.sqrt(d2(P[a], P[b])); E[a].push([b, l]); E[b].push([a, l]); };
  const node = (x, y, z) => { for (let i = 0; i < P.length; i++) if (Math.hypot(P[i].x - x, P[i].z - z) < 2.5 && Math.abs(P[i].y - y) < 3) return i; P.push({ x, y, z }); E.push([]); return P.length - 1; };
  for (const tr of [...C.trails || [], ...C.wishes?.roads || []]) { let last = -1; for (let i = 0; i < tr.pts.length; i++) { const [x, y, z] = tr.pts[i]; if (i) { const [a, b, c] = tr.pts[i - 1], m = Math.max(1, Math.round(Math.hypot(x - a, z - c) / 9)); for (let j = 1; j < m; j++) { const k = node(a + (x - a) * j / m, b + (y - b) * j / m, c + (z - c) * j / m); if (k !== last) link(last, k); last = k; } } const k = node(x, y, z); if (last >= 0 && k !== last) link(last, k); last = k; } }
  // roads that end near another road are joined, so there is a way from everywhere to everywhere
  for (let i = 0; i < P.length; i++) if (E[i].length < 2) for (let j = 0; j < P.length; j++) if (j !== i && !E[i].some(e => e[0] === j) && Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z) < 9 && Math.abs(P[i].y - P[j].y) < 4) link(i, j);
  const dist = new Float64Array(P.length); let goal = -1, gx = 1e9, gz = 1e9;
  const close = (p, more = null) => { let b = -1, m = 1e18; for (let i = 0; i < P.length; i++) { const d = Math.sqrt(d2(P[i], p)) + (more ? more[i] : 0); if (d < m) { m = d; b = i; } } return b; };
  function reach(to) { // how far every bend is from the goal; only worked out again when the goal moved
    if (Math.hypot(to.x - gx, to.z - gz) < 4) return; gx = to.x; gz = to.z; goal = close(to); dist.fill(1e9); if (goal < 0) return; dist[goal] = 0; const q = [goal];
    while (q.length) { const a = q.shift(); for (const [b, l] of E[a]) if (dist[a] + l < dist[b] - 1e-6) { dist[b] = dist[a] + l; q.push(b); } }
  }
  return {
    get points() { return P; },
    next(from, to, o) {
      const straight = Math.hypot(to.x - from.x, to.z - from.z); o.x = to.x; o.y = to.y ?? from.y; o.z = to.z; o.far = straight; if (straight < 16 && Math.abs((to.y ?? from.y) - from.y) < 5 || !P.length) return o;
      reach(to); if (goal < 0) return o; let k = close(from, null); // the bend nearest to you, and from there the one that brings you nearer
      if (Math.hypot(P[goal].x - from.x, P[goal].z - from.z) < 7 && Math.abs(P[goal].y - from.y) < 4) return o; // the end of the road: now straight on
      if (k === goal && straight < Math.hypot(P[goal].x - to.x, P[goal].z - to.z)) return o; // past the end of the road and nearer than it: not back to it, however long the last piece is
      for (let n = 0; n < 2; n++) { if (Math.hypot(P[k].x - from.x, P[k].z - from.z) > 6 && n) break; let b = k; for (const [i] of E[k]) if (dist[i] < dist[b]) b = i; if (b === k) break; k = b; }
      if (dist[k] >= 1e9) return o; o.far = dist[k] + Math.hypot(P[k].x - from.x, P[k].z - from.z); o.x = P[k].x; o.y = P[k].y; o.z = P[k].z; return o;
    },
  };
}
