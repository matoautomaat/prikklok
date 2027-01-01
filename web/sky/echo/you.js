// WOLKENTUIN: the page Equipment. Nothing about skills here: those have a page of their own (skills.js). Two sides. Gear: places round your figure, one paper beside it: what you have for a place, trying it
// on at once, comparing, putting it on. Clothes: how you look. Trying on is only on this phone; the service decides what you wear.
//   createYou(ctx) -> { html(), around(), after(sheet), tap(data), open(focus), leave(), changed(), frame(dt), dot() }   ctx: echo/book.js
//   open({ place, item, kind }) | open('sword3') | open('wear')      around(): the two rows of places beside the figure
import { esc, ring } from '../ui.js';
import { PEOPLE, UMBRELLA_COLOURS } from '../people.js';
import { PERSON, found } from './rules/treasures.js';
import { MEET, CHEST, bustOf, shapeOf } from './finds_hints.js';
import { ROW, wingRow, wingName, wingHow, wingTap, tryOn, showWings } from '../wings/page.js'; // PRINCESS WINGS
import { trophyNote, wearList, peopleList } from './book_finds.js';
import { WEAR, WEAR_ID, FREE, LEFT_OUT } from './rules/wear.js';
import { ITEMS, SLOTS, RARITY, statsOf, titleOf, changeHero, nextXP, goalFor, goalOf, improveCost, makeCost, plusOf, statsOfItem, fullFrom } from './rules/hero.js';
import { STEPS, TRICKS } from './rules/forge.js';
import { reachOf, shownOf } from './rules/mood.js'; // LEVELS
import { recentFinds } from '../combat/recent.js'; // FINDS
import { GIANT } from './rules/giants.js';
import { HANDS, KINDS, canShield } from './rules/spells.js';
import { SKILLS, REACTIONS } from '../combat/rt_skills.js';
import { bestOf } from './best.js'; // BEST: the green arrows round you
import { skillArt } from '../combat/glyph.js';
import { kindSign } from './kind_art.js';
import { itemArt, paintItems, warmItems } from './item_art.js';
import { createMirror } from '../own/mirror.js'; // your own hero
import { personCard, dress } from './own_spells.js'; // whose spells are whose

export const LEFT = ['weapon', 'offhand', 'gloves', 'necklace', 'ring', 'ring2'], RIGHT = ['helmet', 'chest', 'cloak', 'boots', 'artifact'];
const STATS = ['hp', 'attack', 'defence', 'elemental', 'crit', 'critDamage', 'attackSpeed', 'speed', 'cdr', 'resist', 'leech', 'staggerResist', 'cut'], kindOf = k => (k === 'ring2' ? 'ring' : k), EMPTY = { ring2: 'ring0', weapon: 'sword0' };
const FOCUS = { weapon: 'weapon', offhand: 'offhand' };
// a small drawing: which hand does what. One hand on the weapon and a shield on the other arm, or both hands on it
const fist = (x, on) => `<g transform="translate(${x} 0)" class="${on ? 'is-on' : ''}"><path d="M3 9.500V7a1.500 1.500 0 0 1 3 0V6a1.500 1.500 0 0 1 3 0v1a1.500 1.500 0 0 1 3 0v1.200a1.500 1.500 0 0 1 3 0V13c0 3.300-2 5-5.500 5S3 16.500 3 13Z"/><path d="M6 7v3M9 7v3M12 8v2.500"/></g>`;
export const handsArt = (two, shield) => `<svg class="you-hands" viewBox="0 0 40 24" aria-hidden="true">${two ? `<path class="st" d="M1 21 39 3"/>${fist(2, 1)}${fist(20, 1)}` : `<path class="st" d="M10 22V2"/>${fist(1, 1)}${`<path class="sh ${shield ? 'is-on' : ''}" d="M30 3.500c2.600 1.600 5 2.200 7.500 2.200 0 7-2 11.500-7.500 14.800-5.500-3.300-7.500-7.800-7.500-14.800 2.500 0 4.900-.6 7.500-2.200Z"/>`}`}</svg>`;

// What wearing this would make of you, by the same rules as the service. Something you took apart: as if you had it.
export function wearing(h, id, place) {
  const n = structuredClone(h), i = ITEMS[id]; n.kits ||= {}; n.tree ||= {}; if (!n.bag.includes(id)) n.bag.push(id);
  changeHero(n, { equip: id, slot: place && kindOf(place) === i.slot ? place : i.slot }); return n;
}
// The numbers that change most, at most three. [stat, new value, difference]
export function changes(before, after, most = 3) {
  return STATS.map(k => [k, after[k], after[k] - before[k]]).filter(q => Math.abs(q[2]) > 4e-4).sort((a, b) => weight(b) - weight(a)).slice(0, most);
}
const weight = ([k, , d]) => Math.abs(d) / (k === 'hp' ? 100 : k === 'critDamage' ? 1.5 : 1);
// One number for how good a thing is, by what it adds. Only for the order and the small arrows
// What a point is worth beside a point of defence: attack counts in every blow, life back in every hit, an element only in spells. So a higher level is always worth more, and what you improved counts too
const WORTH = { hp: 0.01, critDamage: 2 / 3, attack: 2.5, leech: 10, resist: 1.6, crit: 1.5, elemental: 1.5, cdr: 2 };
export const scoreOf = (h, id) => Object.entries(statsOfItem(h, id)).reduce((n, [k, v]) => n + (STATS.includes(k) ? v * (WORTH[k] ?? 1) : 0), 0);
// Is this one better than that one? The same kind: by what it adds. A bow beside a sword cannot be measured like that: there by how rare it is
export const better = (h, a, b) => (ITEMS[a].family === ITEMS[b].family ? scoreOf(h, a) - scoreOf(h, b) : ITEMS[a].rarity - ITEMS[b].rarity);
// the best first; what was taken apart at the end
export function listFor(h, place) {
  const kind = kindOf(place), S = {}, n = id => (S[id] ??= scoreOf(h, id)), all = [...new Set([...h.bag, ...h.found])].filter(id => ITEMS[id]?.slot === kind), at = id => h.bag.indexOf(id);
  return all.sort((a, b) => h.bag.includes(b) - h.bag.includes(a) || (kind === 'weapon' && ITEMS[b].rarity - ITEMS[a].rarity) || (Math.abs(n(b) - n(a)) > 1e-6 ? n(b) - n(a) : 0) || ITEMS[b].rarity - ITEMS[a].rarity || at(b) - at(a));
}

export function createYou(ctx) {
  const { store, save, t, zh, icon, audio, hooks, say } = ctx, S = () => store.state, H = ctx.hero, of = q => t.of(q), nl = s => s;
  const num = (k, n) => (k === 'hp' ? String(Math.round(n)) : nl(String(Math.round(n * 1000) / 10)) + '%'), kind = f => say('kind.' + f);
  let side = 'gear', place = null, item = null, more = false, sure = false, busy = false, ask = '', shut = '', back = 0, glow = '', ups = null /* BEST: the places with something better in the bag */, keepSeen = false, making = false, turned = 0, only = '';
  const can = h => h.v >= 2, makes = (h, k) => (can(h) ? Object.keys(ITEMS).filter(id => ITEMS[id].slot === kindOf(k) && !h.found.includes(id) && !h.bag.includes(id) && goalFor(h, id)).sort((a, b) => ITEMS[a].rarity - ITEMS[b].rarity) : []); // what you never had and can work towards
  if (!save.seen) save.see?.(H().found); // who played before this page was there does not get a red dot on everything he has
  const fresh = id => !!save.seen && !save.seen.includes(id), worn = (h, id) => Object.keys(h.gear).find(k => h.gear[k] === id), both = h => HANDS[ITEMS[h.gear.weapon]?.family] === 2;
  const lastSword = h => (h.bag.includes(save.sword) && ITEMS[save.sword]?.family === 'sword' ? save.sword : h.bag.filter(id => ITEMS[id].family === 'sword').sort((a, b) => ITEMS[b].rarity - ITEMS[a].rarity)[0] || 'sword0');
  const rests = h => place === 'offhand' && both(h), shown = h => (place && item && (h.gear[place] !== item || rests(h)) ? tried(h, item) : h); // as you stand there now, with what you try on
  const tried = (h, id) => wearing(ITEMS[id].slot === 'offhand' && !canShield(ITEMS[h.gear.weapon]?.family) ? wearing(h, lastSword(h)) : h, id, place); // a shield brings the sword that goes with it

  // ------------------------------------------------------------ the places round you
  const tile = (id, cls, data, extra = '', label = '') => { const i = ITEMS[id]; return `<button type="button" class="you-tile r${i.rarity} ${cls}" ${data} aria-label="${esc(label || of(i.name) + ', ' + of(RARITY[i.rarity]))}">${itemArt(id)}${extra}</button>`; };
  function spot(k) {
    const h = shown(H()), id = h.gear[k], on = place === k, rest = k === 'offhand' && both(h), isNew = H().bag.some(q => ITEMS[q]?.slot === kindOf(k) && fresh(q)), up = !!ups?.has(k), dot = (isNew && !on ? '<u class="you-dot"></u>' : '') + (up ? '<i class="you-arrow up">▲</i>' : ''), name = of(SLOTS[k]) + (up ? ` (${say('you.arrow')})` : '');
    if (!id) return `<button type="button" class="you-tile is-empty${on ? ' is-on' : ''}${rest ? ' is-rest' : ''}" data-place="${k}" aria-pressed="${on}" aria-label="${esc(name + ', ' + say(rest ? 'you.closed' : 'you.empty'))}">${itemArt(EMPTY[k] || k + 0)}${dot}</button>`;
    return tile(id, (on ? 'is-on' : '') + (rest ? ' is-rest' : '') + ([].concat(glow).includes(k) ? ' is-glow' : ''), `data-place="${k}" aria-pressed="${on}"`, (rest ? `<small>${esc(say('you.rest'))}</small>` : '') + dot, `${name}: ${of(ITEMS[id].name)}${rest ? ', ' + say('you.rest') : ''}`);
  }
  const best = () => bestOf(H(), better), around = () => (ups = new Set(best().map(q => q.slot)), side !== 'gear' ? '' : `<div class="you-col is-left" role="group" aria-label="${esc(say('you.places'))}">${LEFT.map(spot).join('')}</div><div class="you-col is-right" role="group">${RIGHT.map(spot).join('')}</div>`);

  // ------------------------------------------------------------ the paper
  const line = (k, v, d) => `<p class="you-line"><span>${esc(say('stat.' + k))}</span><b>${esc(v)}</b>${d == null ? '' : `<em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${esc(num(k, Math.abs(d)))}</em>`}</p>`;
  const tabs = () => `<div class="you-tabs" role="tablist">${[['gear', 'you.gear'], ['wear', 'you.wear']].map(([k, w]) => `<button type="button" role="tab" data-side="${k}" aria-selected="${side === k}">${esc(say(w))}</button>`).join('')}</div>`;
  // the one thing you work towards, as a thin line that fills up. Tap it and you stand before it
  function aim(h) { const g = goalOf(h); if (!g) return ''; const full = g.kind !== 'win' && g.have >= g.need; return `<button type="button" class="you-goal${full ? ' is-full' : ''}" data-goal="${g.id}" style="--k:${g.kind === 'win' ? 0 : g.have / g.need}">${itemArt(g.id)}<span><b>${esc(say('you.goal'))} · ${esc(of(ITEMS[g.id].name))}</b><small>${esc(g.kind === 'win' ? say('you.beat', { w: of(GIANT[g.boss].name) }) : `${g.have} / ${g.need} ${say('bag.dust').toLowerCase()}`)}</small></span></button>`; }
  // what the last fights gave, newest first. Tap it and it is on
  const lately = h => { const l = [...new Set(recentFinds(save.who).map(q => q.id))].filter(id => h.found.includes(id) || h.bag.includes(id)); return l.length ? `<h2>${esc(say('you.lately'))}</h2><div class="you-late">${l.map(id => tile(id, h.bag.includes(id) ? '' : 'is-gone', `data-find="${id}"`)).join('')}</div>` : ''; };
  function start() {
    const h = H(), s = statsOf(h), w = ITEMS[h.gear.weapon], q = !both(h) && ITEMS[h.gear.offhand], hand = (i, k) => `<button type="button" class="you-hand" data-place="${k}">${itemArt(i.id)}<span>${esc(of(i.name))}</span></button>`, quest = ctx.bosses?.() ? { 0: 'quest.0', 1: 'quest.1', 3: 'quest.3' }[h.quest] : null;
    return `${tabs()}<div class="you-in sky-roll"><div class="you-name"><div><h1>${esc(t('who.' + save.look.who))}</h1><p>${esc(of(titleOf(h)))}</p></div>${ring(shownOf(h), h.level >= 60 ? 1 : h.xp / (h.next || nextXP(h.level) || 1), 'var(--jade)', t('level', { k: shownOf(h) }))}</div>
      <p class="you-small you-hint">${esc(say('you.hint'))}</p>${['hp', 'attack', 'defence'].map(k => line(k, num(k, s[k]))).join('')}
      ${aim(h)}<h2>${esc(say('you.hands'))}${handsArt(both(h), q)}<small>${esc(say(both(h) ? 'you.two' : 'you.one'))}</small></h2><div class="you-in-hands">${hand(w, 'weapon')}${q ? hand(q, 'offhand') : ''}</div>
      ${lately(h)}${h.sovereign ? `<label class="sky-line"><span>${esc(say('you.storm'))}</span><input type="checkbox" role="switch" data-form ${h.form ? 'checked' : ''}><i class="sky-switch"></i></label>` : ''}
      ${quest ? `<p class="you-small">${esc(say(quest))}</p>` : ''}${h.discoveries?.length ? `<p class="you-small">${esc(say('you.reactions'))} ${h.discoveries.length}/${Object.keys(REACTIONS).length} · ${esc(h.discoveries.filter(k => REACTIONS[k]).map(k => of(REACTIONS[k])).join(' · '))}</p>` : ''}</div>`;
  }
  // the signs above your weapons: every kind you have (or can make) with how many. Tap one: only those. Tap it again: all of them
  function signs(L) { const n = Object.fromEntries(KINDS.map(k => [k, L.filter(id => ITEMS[id].family === k).length])), K = KINDS.filter(k => n[k]); return K.length < 2 ? '' : `<div class="you-kinds${K.length > 7 ? ' is-many' : ''}" role="group" aria-label="${esc(say('you.kinds'))}">${K.map(k => `<button type="button" data-kind="${k}" aria-pressed="${only === k}" aria-label="${esc(kind(k))}, ${n[k]}" title="${esc(kind(k))}">${kindSign(k)}<small>${n[k]}</small></button>`).join('')}</div>`; }
  const arrow = (h, id) => { const w = h.gear[place]; if (!w || w === id || worn(h, id) || !h.bag.includes(id)) return ''; const d = better(h, id, w); return Math.abs(d) < 1e-6 ? '' : `<i class="you-arrow ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'}</i>`; };
  function pick() {
    const h = H(), W = makes(h, place); if (!W.length && !(item && ITEMS[item] && !h.found.includes(item))) making = false; const all = making ? W : listFor(h, place), row = place === 'weapon' ? signs(all) : ''; if (only && !(row && all.some(id => ITEMS[id].family === only))) only = ''; const L = only ? all.filter(id => ITEMS[id].family === only).sort((a, b) => h.bag.includes(b) - h.bag.includes(a) || better(h, b, a)) : all, on_ = L.indexOf(h.gear[place]), own = L.filter(id => h.bag.includes(id)).length; if (on_ > 0) L.unshift(...L.splice(on_, 1)); /* what you wear stands in front, then the best */ if (!L.includes(item)) item = L.includes(h.gear[place]) ? h.gear[place] : L[0] || null;
    return `<div class="you-head"><button type="button" class="you-back" data-do="back" aria-label="${esc(t('back'))}">${icon('back')}</button><h1>${esc(of(SLOTS[place]))}</h1>${W.length || making ? `<button type="button" class="you-turn" data-do="turn">${esc(say(making ? 'you.toOwn' : 'you.toMake'))}</button>` : `<small>${esc(say('you.count', { n: own }))}</small>`}</div>
      ${row}${L.length ? `<div class="you-two"><div class="you-tiles sky-roll">${L.map(id => { const has = h.bag.includes(id), on = worn(h, id); return tile(id, (id === item ? 'is-on' : '') + (has ? '' : ' is-gone'), `data-item="${id}" aria-pressed="${id === item}"`, `${on ? `<i class="you-ok">${icon('check')}</i>` : ''}${h.favorites.includes(id) ? '<i class="you-fav">★</i>' : ''}${has && plusOf(h, id) ? `<i class="you-plus">+${plusOf(h, id)}</i>` : ''}${has && fresh(id) ? '<u class="you-dot"></u>' : ''}${arrow(h, id)}`, [of(ITEMS[id].name), of(RARITY[ITEMS[id].rarity]), on && say('you.worn'), !has && !making && say('you.gone'), has && fresh(id) && say('you.new')].filter(Boolean).join(', ')); }).join('')}</div>${card(h)}</div>` : `<p class="sky-empty">${esc(say(making ? 'you.nomake' : 'you.none'))}</p>`}`;
  }
  const back_ = () => (LEFT_OUT[save.look.who]?.includes('back') ? null : WEAR_ID[save.look.back] || null); // what you chose for your back yourself goes before a cloak (combat/view_worn.js)
  function card(h) {
    const i = ITEMS[item], has = h.bag.includes(item), close = i.slot === 'offhand' && both(h), on = h.gear[place] === item && !close, n = on ? h : tried(h, item), a = statsOf(n), b = statsOf(h), C = on ? [] : changes(b, a), hands = i.slot === 'weapon' ? (HANDS[i.family] === 2 ? (h.gear.offhand ? 'you.twoShield' : 'you.two') : 'you.oneShield') : i.slot === 'offhand' ? 'you.oneShield' : '', fav = h.favorites.includes(item);
    const plus = has ? plusOf(h, item) : 0, cost = has || h.found.includes(item) ? 0 : makeCost(h, item), boss = !has && !h.found.includes(item) && !cost ? goalFor(h, item)?.boss : null, target = goalFor(h, item), mine = h.goal === item;
    const may = has && !fav && !worn(h, item) && item !== 'sword0' && i.rarity !== 7, main = boss ? `<button type="button" class="sky-bar" disabled><span>${esc(say('you.beat', { w: of(GIANT[boss].name) }))}</span></button>` : cost ? `<button type="button" class="sky-bar is-main" data-do="make" ${h.dust < cost ? 'disabled' : ''}><span>${esc(h.dust < cost ? say('you.short', { n: h.dust, m: cost }) : say('you.make', { n: cost }))}</span></button>` : !has ? `<button type="button" class="sky-bar is-main" data-do="restore" ${h.dust < i.rarity + 1 ? 'disabled' : ''}><span>${esc(say('you.back', { n: i.rarity + 1 }))}</span></button>` : on ? `<button type="button" class="sky-bar" data-do="off" ${item === 'sword0' ? 'disabled' : ''}><span>${esc(say(item === 'sword0' ? 'you.worn' : 'you.off'))}</span></button>` : `<button type="button" class="sky-bar is-main" data-do="wear"><span>${esc(say(close ? 'you.sword' : 'you.wearIt'))}</span></button>`;
    const aimed = target || mine ? `<button type="button" class="you-sq${mine ? ' is-aim' : ''}" data-do="goal" aria-pressed="${mine}" aria-label="${esc(say(mine ? 'you.goalIs' : 'you.goalSet'))}">${icon('flag')}</button>` : '';
    if (more && has) return work(h, i, plus, may, aimed);
    return `<div class="you-card"><div class="you-top"><h1>${esc(of(i.name))}${plus ? ` +${plus}` : ''}<small class="g${i.rarity}">${esc(of(RARITY[i.rarity]))}</small></h1></div>
      ${hands ? `<p class="you-how">${handsArt(hands !== 'you.oneShield', true)}<span>${esc(say(hands))}</span></p>` : ''}<p class="you-info${i.perk || i.rarity === 7 ? ' is-own' : ''}">${esc(i.slot === 'cloak' ? (back_() ? say('you.folded', { w: of(back_().name) }) : say('you.cloak')) : of(i.info))}${i.rarity > 2 && fullFrom(n) > h.level ? `<br><b>${esc(say('you.eased', { n: shownOf(h, fullFrom(n)) }))}</b>` : ''}</p>
      <div class="you-diff">${C.length ? C.map(([k, v, d]) => line(k, num(k, v), d)).join('') : Object.entries(statsOfItem(h, item)).slice(0, 3).map(([k, v]) => `<p class="you-line"><span>${esc(say('stat.' + k))}</span><b>${v > 0 ? '+' : '−'}${esc(num(k, Math.abs(v)))}</b></p>`).join('')}</div>
      <div class="you-do">${main}${!has ? aimed : ''}${has ? `<button type="button" class="you-sq${fav ? ' is-fav' : ''}" data-do="star" aria-pressed="${fav}" aria-label="${esc(say('you.star'))}">${icon('star')}</button>` : ''}${may || has && can(h) ? `<button type="button" class="you-sq" data-do="more" aria-expanded="${more}" aria-label="${esc(say('you.more'))}">${icon('more')}</button>` : ''}</div></div>`;
  }
  // the other side of the card: what dust does for this one thing, and the way to take it apart
  function work(h, i, plus, may, aimed) {
    const cost = can(h) ? improveCost(h, item) : null, now = statsOfItem(h, item), then = cost ? statsOfItem(h, item, plus + 1) : now, grow = Object.keys(then).filter(k => then[k] !== now[k]).slice(0, 3), q = TRICKS[i.slot], trick = q && q.id !== 'opening' ? q : null; // the fifth one asks for a friend who fights, and friends do not fight
    return `<div class="you-card is-work"><div class="you-top"><h1>${esc(of(i.name))}${plus ? ` +${plus}` : ''}</h1><span class="you-steps" role="img" aria-label="${esc(say('you.steps', { n: plus }))}">${Array.from({ length: STEPS }, (_, k) => `<i class="${k < plus ? 'is-on' : ''}"></i>`).join('')}</span></div>
      <div class="you-diff">${(grow.length ? grow : Object.keys(now).slice(0, 3)).map(k => `<p class="you-line"><span>${esc(say('stat.' + k))}</span><b>${esc(num(k, now[k]))}</b>${grow.length ? `<em class="up">▲ ${esc(num(k, then[k]))}</em>` : ''}</p>`).join('')}</div>
      ${trick ? `<p class="you-info you-trick${plus ? ' is-on' : ''}"><b>${esc(of(trick.name))}</b> · ${esc(say(plus ? 'you.awake' : 'you.wakes'))}<br>${esc(of(trick.text))}</p>` : ''}${may ? `<button type="button" class="you-break${sure ? ' is-sure' : ''}" data-do="break">${esc(sure ? say('you.sure') : say('you.break', { n: i.rarity + 1 }))}</button>` : ''}
      <div class="you-do">${cost ? `<button type="button" class="sky-bar is-main" data-do="improve" ${h.dust < cost ? 'disabled' : ''}><span>${esc(h.dust < cost ? say('you.short', { n: h.dust, m: cost }) : say('you.better', { n: cost }))}</span></button>` : `<button type="button" class="sky-bar" disabled><span>${esc(say(can(h) ? 'you.best' : 'sk.wait'))}</span></button>`}${aimed}<button type="button" class="you-sq" data-do="more" aria-expanded="true" aria-label="${esc(t('back'))}">${icon('back')}</button></div></div>`;
  }

  // ------------------------------------------------------------ your clothes: a row for the head, the face, the back, the umbrella and the colour. One tap and it is on, again and it is off
  const heardOf = k => !PERSON[k].secret || peopleList(S()).some(q => q.id === k && (q.got || q.told)), mayBe = k => !PERSON[k] || found(S()).owned.people.includes(k); // the last secret: not a word before the first giant has bowed. Somebody you have not found yet is a dark shape
  const has = id => found(S()).owned.wear.includes(id), wears = q => (q.slot === 'cloth' ? save.look.palette === q.n : q.slot === 'umbrella' ? save.look.umbrella === q.n && !save.look.wing : save.look[q.slot] === q.id);
  const where = id => { const q = wearList(S()).find(o => o.id === id); return !q ? t('wear.later') : q.trophy ? trophyNote(t, q) : q.cats ? t('find.at', { n: q.cats }) : q.who ? t('find.of', { name: of(PERSON[q.who].name) }) : CHEST[q.chest] ? of(CHEST[q.chest]) : t('find.in', { area: t('area.' + q.area) }); };
  function wardrobe() {
    const l = save.look, dots = (L, k, cls) => L.slice(0, FREE).map(([a, b], i) => `<button type="button" role="radio" class="sky-dot ${cls}" data-look="${k}" data-v="${i}" aria-checked="${l[k] === i && !(k === 'umbrella' && l.wing)}" aria-label="${esc(t(k === 'palette' ? 'colour' : 'umbrella'))} ${i + 1}" style="--a:${a};--b:${b}"><i></i></button>`).join('');
    return [['head', 'wear.head'], ['face', 'wear.face'], ['back', 'wear.back'], ['umbrella', 'umbrella', () => dots(UMBRELLA_COLOURS, 'umbrella', 'is-silk')], ['cloth', 'colour', () => dots(PEOPLE[l.who].colors, 'palette', '')]].filter(([slot]) => !LEFT_OUT[l.who]?.includes(slot)).map(([slot, name, free]) => {
      const W = WEAR.filter(q => q.slot === slot), on = W.find(wears), no = W.find(q => q.id === ask && !has(q.id)), fly = slot === 'umbrella', how = fly && wingHow(ask, S(), of), worn_ = on ? of(on.name) : fly ? wingName(l, of) : '';
      return `<div class="sky-pick"><h2>${esc(fly ? of(ROW) : t(name))}${worn_ ? `<small>${esc(worn_)}</small>` : ''}</h2><div class="sky-dots">${free ? free() : ''}${W.map(q => { const i = WEAR.indexOf(q); return has(q.id) ? `<button type="button" class="sky-wear" data-wear="${q.id}" aria-pressed="${q === on}" aria-label="${esc(of(q.name))}"><i style="background-position:${i % 6 * 20}% ${(i / 6 | 0) / 3 * 100}%"></i></button>` : `<button type="button" class="sky-wear is-shut" data-wear="${q.id}" aria-expanded="${q === no}" aria-label="?">${shapeOf(q.id)}</button>`; }).join('')}${fly ? wingRow(l, S(), ask, of, esc) : ''}</div>${no || how ? `<p class="sky-hid">${esc(how || where(no.id))}</p>` : ''}</div>`;
    }).join('');
  }
  const people = () => `<div class="sky-two" role="radiogroup">${Object.keys(PEOPLE).filter(k => !PERSON[k] || (PERSON[k].live && heardOf(k))).map(k => mayBe(k) ? `<button type="button" role="radio" data-look="who" data-v="${k}" class="${ctx.coming?.() === k ? 'is-coming' : ''}" aria-checked="${save.look.who === k}">${esc(t('who.' + k))}</button>` : `<button type="button" class="is-shut" data-shut="${k}" aria-expanded="${shut === k}" aria-label="?">${PERSON[k].secret ? '<b>???</b>' : bustOf(k)}</button>`).join('')}</div>${shut && !mayBe(shut) && MEET[shut] ? `<p class="sky-hid">${esc(of(MEET[shut]))}</p>` : ''}`;
  const person = () => { dress(); const h = H(); return personCard(save.look, { zh: ctx.zh, level: reachOf(h), shown: n => shownOf(h, n), sovereign: h.sovereign || h.open, art: id => skillArt(SKILLS[id], h.who), name: id => (ctx.zh ? SKILLS[id].zh : SKILLS[id].name) }); };
  function putOn(id) { const q = WEAR_ID[id]; if (!has(id)) { ask = ask === id ? '' : id; return; } ask = ''; const on = wears(q), k = q.slot === 'cloth' ? 'palette' : q.slot; hooks.look({ ...(k === 'umbrella' ? { wing: '' } : {}), [k]: q.n ? (on ? 0 : q.n) : on ? '' : q.id }); near(on ? null : q.slot); } // it turns so that you see what you put on
  // Your own hero: the mirror stands here, with the clothes. Nothing is kept until you say so
  const mirror = createMirror({ t, icon, esc, save, audio: k => audio.play?.(k), show: own => hooks.look({}, { ...save.look, own }), turn(to, close) { back = 0; ctx.figure({ focus: close ? 'mirror' : null, hold: false, face: 'open' }); ctx.stage.face?.(to); }, light: k => ctx.stage.light?.(k), again() {} });
  const unmirror = () => { if (!mirror.on) return false; mirror.leave(); ctx.stage.face?.(null); return true; };
  const near = slot => { ctx.figure({ focus: { head: 'head', face: 'head', back: 'back', umbrella: 'umbrella', wings: 'wings' }[slot] || null, hold: false }); back = slot ? 4 : 0; }; // and comes closer for a moment; an umbrella opens

  // ------------------------------------------------------------ doing
  const stand = () => { const h = shown(H()); if (side === 'gear') ctx.figure({ stats: statsOf(h), focus: FOCUS[place] || null, hold: !!FOCUS[place] }); else if (!mirror.on) ctx.figure({ stats: statsOf(H()), focus: null, hold: false }); };
  const seen = () => { if (place && save.seen && keepSeen) { const h = H(), l = h.bag.filter(id => ITEMS[id]?.slot === kindOf(place) && fresh(id)); if (l.length) save.see(l); } keepSeen = false; };
  function choose(k) { const h = H(); seen(); place = k; making = false; item = k ? h.gear[k] || listFor(h, k)[0] || null : null; only = ''; /* the figure and the card always show the same thing */ more = sure = false; keepSeen = !!k; }
  async function act(what) {
    if (busy) return false; const h = H(), i = ITEMS[item]; busy = true;
    try {
      if (what === 'wear') {
        if (i.family === 'sword') save.keepSword(item); else if (ITEMS[h.gear.weapon].family === 'sword' && i.slot === 'weapon') save.keepSword(h.gear.weapon);
        if (i.slot === 'offhand' && both(h) && !await ctx.send({ equip: lastSword(h) })) return true;
        if (h.gear[place] === item || await ctx.send({ equip: item, ...(place === 'ring2' && { slot: 'ring2' }) })) { audio.play?.('check'); glow = place; }
      } else if (what === 'off') { if (await ctx.send({ remove: place })) { audio.play?.('fold'); item = null; } }
      else if (what === 'star') await ctx.send({ favorite: item });
      else if (what === 'improve') { if (await ctx.send({ improve: item, step: plusOf(h, item) + 1 })) { audio.play?.('gem'); glow = place; } }
      else if (what === 'make') { if (await ctx.send({ make: item })) { audio.play?.('gem'); making = false; glow = place; } }
      else if (what === 'goal') { if (await ctx.send({ goal: h.goal === item ? null : item })) audio.play?.('check'); }
      else if (what === 'restore') { if (await ctx.send({ restore: item })) audio.play?.('gem'); }
      else if (what === 'break') { if (await ctx.send({ salvage: item, confirm: true })) { audio.play?.('gem'); item = null; } more = sure = false; }
    } finally { busy = false; }
    return true;
  }
  return {
    html: () => (side === 'wear' ? mirror.on ? mirror.html() : `${tabs()}<div class="sky-roll">${mirror.row()}${people()}${person()}${wardrobe()}</div>` : place ? pick() : start()), around,
    after(sheet, root) { sheet.classList.toggle('is-pick', side === 'gear' && !!place); paintItems(root || sheet); glow = ''; },
    tap(d) {
      if (side === 'wear' && mirror.tap(d)) { if (!mirror.on) { ctx.stage.face?.(null); stand(); } if (d.mirror || d.own) turned++; return true; }
      if (d.side) { choose(null); side = d.side; ask = shut = ''; back = 0; audio.play?.('tap'); stand(); return true; }
      if (d.place) { side = 'gear'; choose(place === d.place ? null : d.place); audio.play?.('tap'); stand(); return true; }
      if (d.kind) { only = only === d.kind ? '' : d.kind; more = sure = false; if (only && ITEMS[item]?.family !== only) { const h = H(), L = making ? makes(h, place) : listFor(h, place); item = L.includes(h.gear[place]) && ITEMS[h.gear[place]].family === only ? h.gear[place] : L.filter(id => ITEMS[id].family === only).sort((a, b) => h.bag.includes(b) - h.bag.includes(a) || better(h, b, a))[0] || item; } audio.play?.('tap'); stand(); return true; }
      if (d.item) { item = d.item; more = sure = false; audio.play?.('tap'); if (!FOCUS[place]) glow = place; stand(); return true; }
      if (d.goal || d.find) { this.open({ item: d.goal || d.find }); audio.play?.('tap'); return true; }
      if (d.do === 'turn') { making = !making; item = making ? makes(H(), place)[0] || null : null; more = sure = false; audio.play?.('tap'); if (!making) item = H().gear[place] || null; stand(); return true; }
      if ('form' in d) { ctx.send({ form: !H().form }).then(() => ctx.again()); return false; }
      if (d.do === 'back') { choose(null); audio.play?.('tap'); stand(); return true; }
      if (d.do === 'more') { more = !more; sure = false; audio.play?.('tap'); return true; }
      if (d.do === 'break' && !sure && ITEMS[item].rarity >= 2) { sure = true; audio.play?.('tap'); return true; }
      if (d.do) { act(d.do).then(ok => { if (ok) { stand(); ctx.again(); } }); return false; }
      if (d.shut) { shut = shut === d.shut ? '' : d.shut; audio.play?.('tap'); return true; }
      if (d.wear) { putOn(d.wear); tryOn(ctx.w, ask); audio.play?.('tap'); return true; }
      if (d.wing) { const r = wingTap(d.wing, save.look, S(), ask); if (!r) return false; ask = r.ask; tryOn(ctx.w, ask); if (r.look) hooks.look(r.look); near(r.near); audio.play?.('tap'); return true; }
      if (d.look) { tryOn(ctx.w, ask = ''); hooks.look({ ...(d.look === 'umbrella' ? { wing: '' } : {}), [d.look]: d.look === 'who' ? d.v : +d.v }); if (d.look === 'who') { ctx.come(d.v); if (save.look.who === d.v) audio.speak?.pick(d.v); } near(d.look === 'umbrella' ? 'umbrella' : null); audio.play?.('tap'); return true; }
      return false;
    },
    // Esc or B: first from the tiles to the start, then the book closes
    back() { if (unmirror()) { stand(); return true; } if (side === 'gear' && place) { choose(null); stand(); return true; } return false; },
    open(f) { choose(null); more = sure = false; ask = shut = ''; tryOn(ctx.w, ''); showWings(ctx.w, true); let id = f?.item || (ITEMS[f] ? f : null); const far = id && !H().bag.includes(id) && !H().found.includes(id); if (far && !(can(H()) && goalFor(H(), id))) id = null; if (f === 'wear' || f === 'mirror') side = 'wear'; else if (id && ITEMS[id]) { side = 'gear'; choose(f.place || (worn(H(), id)) || ITEMS[id].slot); item = id; making = far; more = !far && H().bag.includes(id) && H().goal === id; } else if (f?.place || SLOTS[f]) { side = 'gear'; choose(f.place || f); if (f.kind) this.tap({ kind: f.kind }); } stand(); if (f === 'mirror') mirror.open(); },
    wide: () => (side === 'gear' && place ? 'two' : ''), view: () => String(turned) + only, leave() { unmirror(); tryOn(ctx.w, ask = ''); showWings(ctx.w, false); seen(); place = item = null; more = sure = false; back = 0; }, changed() { stand(); },
    frame(dt) { if (back > 0 && (back -= dt) <= 0) ctx.figure({ focus: null, hold: false }); }, dot: () => H().bag.some(id => ITEMS[id] && fresh(id)), warm: () => warmItems(H().found),
    get side() { return side; }, get place() { return place; }, get item() { return item; }, get only() { return only; },
  };
}
