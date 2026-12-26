// ECHO ISLES: the monster book as rules, without a screen: who you have not met, who you met and who lives with you (CAUGHT, an old name), how many there are, what is
// new since you last looked, where to look for somebody you do not know yet, and whose name stands at the top of the
// picture. The book counts FORMS: the young one and the grown one are each one, and the giants come behind them. Everything
// is counted from species.js and giants.js: a new animal there is a new page (and two more in the count) by itself.
import { SPECIES, BY_ID, FAMILIES } from './rules/species.js';
import { STARS, hasStar, starsOf } from './rules/catch.js';

export const UNMET = 0, MET = 1, CAUGHT = 2, FILTERS = ['all', 'unmet', 'met', 'caught'];

// caught: it has been a friend of yours. met: you stood before it, sang to it or fought it. (book, pages, trust and spar are the save)
export const stateOf = (s, id) => (s?.book?.[id] || hasStar(s?.pages?.[id], 'caught') || s?.creatures?.some(c => c.species === id) ? CAUGHT : s?.pages?.[id] || s?.trust?.[id] || s?.spar?.[id] ? MET : UNMET);
export const grownOf = (s, id) => !!((s?.book?.[id] | 0) & 2 || s?.creatures?.some(c => c.species === id && c.stage));
// a form: { id, stage, key }. key: 'id' for the young one, 'id.1' for the grown one. A giant is one form of its own.
export const keyOf = (id, stage) => (stage ? id + '.1' : id);
export const formsOf = (list = SPECIES) => list.flatMap(q => q.stages.map((_, stage) => ({ id: q.id, stage, key: keyOf(q.id, stage), family: q.family })));
// the grown one is met when an old wild one stood before you (page star 'big'); who has or had it, has it. The young one is what its kind is
export const formOf = (s, id, stage) => (!stage ? stateOf(s, id) : grownOf(s, id) ? CAUGHT : hasStar(s?.pages?.[id], 'big') ? MET : UNMET);
export function countOf(s, list = SPECIES, giants = []) { // unmet + met + caught = all; `seen` is how many you have met in all
  const n = { all: 0, unmet: 0, met: 0, caught: 0, seen: 0 }, add = k => { n.all++; n[k === CAUGHT ? 'caught' : k === MET ? 'met' : 'unmet']++; if (k) n.seen++; }; for (const q of formsOf(list)) add(formOf(s, q.id, q.stage)); for (const g of giants) add(g.state); return n;
}
export const through = (s, filter, list = SPECIES) => { const l = formsOf(list); return filter === 'all' || !FILTERS.includes(filter) ? l : l.filter(q => formOf(s, q.id, q.stage) === FILTERS.indexOf(filter) - 1); };
const pad = (n, all) => String(n).padStart(all > 99 ? 3 : 2, '0');
export function noOf(id, stage = 0, list = SPECIES, giants = 0) { // giants: how many come behind them, or for a giant itself
  const l = formsOf(list), i = l.findIndex(q => q.id === id && q.stage === stage); return pad(i + 1, l.length + giants);
}
export const nextOf = (id, d, list) => { const i = list.findIndex(q => q.id === id); return i < 0 || list.length < 2 ? null : list[(i + d + list.length) % list.length].id; };

// one family is strong against the next; dusk stands outside the circle
export const againstOf = family => ({ strong: FAMILIES[family]?.beats || null, weak: Object.keys(FAMILIES).find(k => FAMILIES[k].beats === family) || null });
const best = (o, n, over) => Object.entries(o || {}).filter(q => q[1] > over).sort((a, b) => b[1] - a[1]).slice(0, n).map(q => q[0]);
export const livesOf = k => ({ areas: best(k.homes, 2, 0.35), times: best(k.times, 2, 1.1), weather: best(k.weather, 2, 1.1) });
export function hintOf(k) { // one hint for who has not been met: the best place, and the best moment if there is one
  const sure = k.sure?.[0], l = livesOf(k); return { area: sure?.area || l.areas[0] || Object.keys(k.homes || {})[0] || null, time: sure?.phase || (sure?.weather ? null : l.times[0]) || null, weather: sure?.weather || (sure?.phase || l.times[0] ? null : l.weather[0]) || null }; // both only for who needs both
}
export const starList = page => STARS.map(([key, text]) => ({ key, text, on: hasStar(page, key) }));
export { starsOf };

// ---- a soft moment for what is new. The mark is what this phone has shown already; an old save starts with everything shown,
// and so does a mark from before the forms were counted (no `forms`): for that one only what is new of a kind counts, once.
export function markOf(s, list = SPECIES) {
  const kinds = {}; for (const q of formsOf(list)) { const k = formOf(s, q.id, q.stage); if (k) kinds[q.key] = k; }
  const families = Object.keys(FAMILIES).filter(f => whole(s, list.filter(q => q.family === f))); return { kinds, families, all: whole(s, list) ? formsOf(list).length : 0, forms: true };
}
const whole = (s, l) => l.length > 0 && formsOf(l).every(q => formOf(s, q.id, q.stage) === CAUGHT);
export function newsOf(s, mark, list = SPECIES) { // -> { fresh: [{ id, stage, key, state }], families: [], all: false }
  const now = markOf(s, list); if (!mark?.kinds) return { fresh: [], families: [], all: false, mark: now };
  const old = !mark.forms; return { fresh: formsOf(list).filter(q => (now.kinds[q.key] || 0) > (mark.kinds[q.key] || 0) && !(old && q.stage)).map(q => ({ id: q.id, stage: q.stage, key: q.key, state: now.kinds[q.key] })), families: old ? [] : now.families.filter(f => !(mark.families || []).includes(f)), all: !old && now.all > (mark.all || 0), mark: now };
}

// ---- the giants, as soon as their rules are there (rules/giants.js): the last pages of the book, numbered after the others (from: how many forms there are).
// g: that file; s: the save, giants: { id: { n: times it bowed, seen, lost } }. A field that is missing does no harm.
export function giantsOf(g, s, from = 0) {
  const L = [...(Array.isArray(g?.GIANTS) ? g.GIANTS : []), ...(Array.isArray(g?.WILD_GIANTS) ? g.WILD_GIANTS : [])], /* and those who live out in a land */ G = s?.giants || {}, of = q => { const o = G[q.id]; return o?.n > 0 || o?.bowed ? CAUGHT : o ? MET : UNMET; };
  const live = L.filter(q => q?.id && q.live !== false); return live.map((q, i) => ({ id: q.id, giant: true, key: q.id, no: pad(from + i + 1, from + live.length), family: q.family || 'dusk', name: q.name || [q.id, q.id], note: q.note || null, hint: q.hint || null, level: q.level || null, state: of(q) }));
}

// ---------------------------------------------------------------- the name at the top
export const TAG = { far: 12, keep: 13.5, stay: 1.2, after: 2, better: 0.72 }; // metres; how long one stays at least and after you left; how much nearer another must be
// L: who is around: [{ id, d (metres), side (0 in the middle of the picture .. 1 at its edge), seen (in the picture and not behind a wall) }]
// m: what it remembers { id, at, last }; now in seconds; first: who stands so near that the button is his. -> the one to show, or null
export function chooseTag(L, m, now, first = null) {
  const cost = q => q.d * (1 + q.side * 0.9) * (q.id === first ? 0.35 : 1), ok = L.filter(q => q.seen && q.d <= (q.id === m.id ? TAG.keep : TAG.far)); let top = null; for (const q of ok) if (!top || cost(q) < cost(top)) top = q;
  const cur = ok.find(q => q.id === m.id); if (cur) { m.last = now; if (top === cur || now - m.at < TAG.stay || cost(top) > cost(cur) * TAG.better) return cur; m.id = top.id; m.at = now; return top; }
  if (m.id != null) { const gone = L.find(q => q.id === m.id); if (now - m.last < (top ? 0.5 : TAG.after)) return gone || { id: m.id, d: 99, away: true }; m.id = null; }
  if (top) { m.id = top.id; m.at = m.last = now; } return top;
}
// which looks are worth telling the book about: the first one ever, and later only for a star of meeting that is still missing
export const worthScan = (page, stars) => stars.some(k => !hasStar(page, k));
export { BY_ID };
