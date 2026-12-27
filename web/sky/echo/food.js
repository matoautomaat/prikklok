// WOLKENTUIN: what your animals eat, on their page in the book: what you have for this one, its feast once it can grow up, and where the next thing lies.
// Only words and buttons. What food is worth and where it comes from: rules/treasures.js (FOOD). How it eats out there: meal.js.
//   foodPage(c, s, t, { asks, here, C }) -> html     asks: the question about the feast is open     here: the key of this land
//   nextFor(c, s) -> what is still to be found for this animal     markOf(next, C, here) -> { x, z } for the map, or null when it is not in this land
//   foodNews(answer, ui, t)   one line for what you found       namesOf(got, t) -> its words
import { esc } from '../ui.js';
import { icon } from '../icons.js';
import { BY_ID, FAMILIES, MAX_LEVEL } from './rules/species.js';
import { canGrow, nameOf, xpFor } from './rules/grow.js';
import { DISH, FEAST, SNACK_XP, familyAt, firstFamily, nextFood, oldDishes, oldFeasts, oldSnacks } from './rules/treasures.js';
import { TALES } from './rules/tales.js';
import { HERD } from '../places/turtle.js';

const LAND = k => HERD[k]?.name || HERD.isles.name;
const have = (b, k, f) => b?.[k]?.[f] | 0;
export const bowl = (f, big = false) => `<i class="fd-bowl${big ? ' is-feast' : ''}" style="--c:${FAMILIES[f].color};--d:${FAMILIES[f].deep}">${icon(big ? 'grow' : 'dumpling')}</i>`;
export const snacks = (c, b) => (c.level >= MAX_LEVEL ? 0 : Math.min(b.dumplings | 0, Math.max(1, Math.ceil((xpFor(c.level) - c.xp) / SNACK_XP)))); // one tap: to the next level, or as far as they go
export const nextFor = (c, s) => (c && c.level < MAX_LEVEL ? nextFood(c, BY_ID[c.species].family, s, BY_ID[c.species].grows.level, firstFamily(s.creatures, BY_ID)) : null);

export function markOf(n, C, here) {
  if (!n || n.land !== here) return null; const f = (C.finds || []).find(q => q.id === n.id); if (f) return f;
  if (n.by?.temple) return (C.temples || []).find(q => q.id === n.by.temple.split('.')[0]) || null;
  if (n.by?.find) return (C.discover || []).find(q => q.id === n.by.find) || null;
  const a = n.by?.tale && TALES.find(q => q.id === n.by.tale)?.at; return a ? { x: a[0], z: a[1] } : null;
}
// where the next one is, in one sentence
function where(n, f, C, here, t) {
  if (n.hint) return t.of(n.hint); const at = (C.finds || []).find(q => q.id === n.id), area = n.land === here && at && t.has?.('area.' + at.area) ? t('area.' + at.area) : t.of(LAND(n.land));
  if (n.by?.temple) return t.of([`Solve the hardest puzzle of the temple there once more: ${t('area.' + n.by.temple.split('.')[0])}.`, `再解一次${t('area.' + n.by.temple.split('.')[0])}神庙最难的谜题。`]);
  return t.of([`There is one hidden here: ${area}.`, `这里藏着一份：${area}。`]);
}
export function foodPage(c, s, t, { asks = false, here = '', C = {} } = {}) {
  const k = BY_ID[c.species], f = k.family, b = s.bag, m = snacks(c, b), full = c.level >= MAX_LEVEL, ready = canGrow(c), feasts = have(b, 'feasts', f), n = nextFor(c, s), zh = t.lang === 'zh';
  const tile = (data, art, name, count, own, off) => `<button type="button" class="fd-tile${own ? ' is-own' : ''}" ${data} ${off ? 'disabled' : ''} aria-label="${esc(name)}, ${count}">${art}<span>${esc(name)}</span><b>${count}</b>${own ? `<em aria-hidden="true">♥</em>` : ''}</button>`;
  const others = Object.keys(FAMILIES).filter(q => q !== f && have(b, 'dishes', q)), food = full ? '' : `<div class="fd-line">${tile(`data-dish="${f}"`, bowl(f), t.of(DISH[f]), have(b, 'dishes', f), true, !have(b, 'dishes', f))}${tile('data-feed', `<i class="fd-bowl">${icon('dumpling')}</i>`, t.of(['Snack', '小点心']), b.dumplings | 0, false, !m)}${others.map(q => tile(`data-dish="${q}"`, bowl(q), t.of(DISH[q]), have(b, 'dishes', q), false, false)).join('')}</div>`;
  let up = ''; if (!c.stage) {
    const to = k.stages[1].name[zh ? 1 : 0], me = nameOf(c, zh), meal = t.of(FEAST[f]);
    up = !ready ? `<p class="sky-soon">${icon('grow')}${esc(t('growAt', { k: k.grows.level }))}</p>`
      : !feasts ? `<p class="sky-soon">${icon('grow')}${esc(t.of([`Ready to grow up. It needs: ${meal}`, `可以长大了，还需要：${meal}`]))}</p>`
      : asks ? `<div class="fd-ask" role="group"><p>${esc(t.of([`Give the ${meal} to ${me}? It becomes ${to}.`, `把${meal}给${me}吗？它会长成${to}。`]))}</p><div class="sky-two-b"><button type="button" class="sky-bar" data-later><span>${esc(t.of(['Not yet', '先不']))}</span></button><button type="button" class="sky-bar is-main" data-grow><span>${esc(t.of(['Give it', '给它']))}</span></button></div></div>`
      : `<button type="button" class="sky-bar is-main fd-up" data-feast><span>${bowl(f, true)}${esc(t.of([`Grow up: ${meal}`, `长大：${meal}`]))}</span></button>`;
  }
  const hint = !n || n.kind === 'feast' && feasts ? '' : `<p class="fd-hint">${bowl(f, n.kind === 'feast')}<span><b>${esc(t.of((n.kind === 'feast' ? FEAST : DISH)[f]))}</b> ${esc(where(n, f, C, here, t))}</span></p>`;
  return food + up + (asks ? '' : hint);
}
// ------------------------------------------------------------ what you found
export function namesOf(g, t) {
  const l = []; for (const [k, L] of [['feasts', FEAST], ['dishes', DISH]]) for (const f in g?.[k] || {}) if (g[k][f] > 0) l.push(t.of(L[f]) + (g[k][f] > 1 ? ' ×' + g[k][f] : ''));
  if (g?.dumplings > 0) l.push(t.of([`${g.dumplings} snack${g.dumplings > 1 ? 's' : ''}`, `${g.dumplings}份点心`])); return l;
}
// what the star pieces of before became, worked out from the save: for who had an old page open when the service said it, once. null: nothing to tell
export const wasSaved = bag => { if (!bag?.feasts || !Object.values(bag.shards || {}).some(n => n > 0)) return null; const n = oldSnacks(bag.shards); return { feasts: oldFeasts(bag.shards), dishes: oldDishes(bag.shards), ...(n && bag.dumplings < 299 && { dumplings: n }) }; };
export function foodNews(a, ui, t) { // a: the answer of the service
  const all = { dishes: {}, feasts: {}, dumplings: 0 }, add = g => { for (const k of ['dishes', 'feasts']) for (const f in g?.[k] || {}) all[k][f] = (all[k][f] | 0) + g[k][f]; };
  for (const m of a?.meal || []) { add(m); all.dumplings += m.dumplings | 0; } if (a?.got) add(a.got);
  const l = namesOf(all, t); if (!l.length) return false; ui.say(t.of(['For your animals: ', '给伙伴们：']) + l.join(', '), { icon: 'dumpling', ms: 5200 }); return true;
}
export const foundWords = (ids, t) => ids.map(id => { const f = familyAt(id); return f ? t.of((/_feast/.test(id) ? FEAST : DISH)[f]) : null; }).filter(Boolean);
