// WOLKENTUIN: your bag. Three shelves: what you gather, what you use, and what is special (for at home). Tap something and the card
// below says in one line what it is for; it stands large on the left. Making lanterns and the old garden are out of sight since everybody has
// a house of their own (echo/house.js): what you had lies ready there, and the lanterns you still have can be lit from here.
//   createBag(ctx) -> { html(), after(sheet), tap(data), open(focus), leave(), back(), cast(), view() }   ctx: echo/book.js
//   open({ shelf, kind, spot }) | open('paper')      cast(): what stands on the left: { key, thing(), art }
import { FAMILIES } from './rules/species.js';
import { bowlOf, bowlPaint } from './lights.js';
import { bowl } from './food.js';
import { DISH, FEAST } from './rules/treasures.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { esc } from '../ui.js';
import { LANTERNS, MATERIALS } from './rules/catch.js';
import { lampArt, stoneArt } from './craft_art.js';
import { stoneShape } from './craft_shapes.js';
import { createMake, KINDS } from './book_make.js';
import { thingOf } from './faces.js';

export const SHELVES = [['stuff', 'bag.stuff'], ['use', 'bag.use'], ['dear', 'bag.dear']], STUFF = [...Object.keys(MATERIALS), 'crystal', 'dust', 'coins'];

export function createBag(ctx) {
  const { store, t, icon, audio, hooks, say, w, C } = ctx, S = () => store.state, of = q => t.of(q);
  const make = createMake({ w, store, t, icon, audio, haptics: () => ctx.save.settings.haptics, again: ctx.again, light: hooks.light });
  let shelf = 'stuff', stuff = STUFF[0], use = 'food', item = null;
  const lamps = () => KINDS.filter(k => S().bag.lanterns[k] > 0);

  // ------------------------------------------------------------ what you have of it, how it looks, what it is called
  const count = k => { const b = S().bag; return (k === 'crystal' ? b.crystals : k === 'dust' ? ctx.hero().dust : k === 'coins' ? S().coins : b.stones?.[k]) | 0; };
  const name = k => (k === 'crystal' ? up(t('make.crystals')) : k === 'dust' || k === 'coins' ? say('bag.' + k) : of(MATERIALS[k].name)), up = q => q[0].toUpperCase() + q.slice(1);
  const art = k => (k === 'crystal' ? stoneArt('crystal') : k === 'dust' ? icon('spark') : k === 'coins' ? COIN : stoneArt(k)), tint = k => (k === 'dust' ? '#b98f3f' : '');
  const tile = (data, on, n, inner, text, cls = '') => `<button type="button" class="bg-tile ${cls}${on ? ' is-on' : ''}${n ? '' : ' is-none'}" ${data} aria-pressed="${on}" aria-label="${esc(text + (n > 1 || !n ? ', ' + n : ''))}">${inner}${n != null && n !== true ? `<b>${n > 999 ? '999+' : n}</b>` : ''}<span>${esc(text).replace(/(\S{4})(lantaarn|steen|boom|trommel|molentjes|lamp|vijver)/, '$1&shy;$2')}</span></button>`;
  const tabs = () => `<div class="you-tabs" role="tablist">${SHELVES.map(([k, q]) => `<button type="button" role="tab" data-shelf="${k}" aria-selected="${shelf === k}">${esc(say(q))}</button>`).join('')}</div>`;
  const card = (title, lines, buttons = '') => `<div class="you-card bg-card"><h1>${esc(title)}</h1>${lines}${buttons ? `<div class="you-do">${buttons}</div>` : ''}</div>`, line = (q, cls = '') => `<p class="${cls}">${q}</p>`;
  const bar = (data, text, main, off) => `<button type="button" class="sky-bar${main ? ' is-main' : ''}" ${data} ${off ? 'disabled' : ''}><span>${esc(text)}</span></button>`;

  const page = {
    stuff() {
      const n = count(stuff);
      return `<div class="bg-tiles sky-roll">${STUFF.map(k => tile(`data-kind="${k}"`, k === stuff, count(k), `<i class="bg-art" ${tint(k) ? `style="color:${tint(k)}"` : ''}>${art(k)}</i>`, name(k))).join('')}</div>
        ${card(name(stuff), line(esc(['crystal', 'dust', 'coins'].includes(stuff) ? say(`bag.${stuff}.of`) : t('make.at.' + stuff))) + line(esc(say('bag.have', { n })), 'is-soft'))}`;
    },
    use() {
      const b = S().bag, own = lamps(), L = hooks.light?.(); const eats = foods(); if (use !== 'food' && !own.includes(use) && !eats[use]) use = 'food'; const n = use === 'food' ? b.dumplings | 0 : eats[use]?.n ?? b.lanterns[use];
      const tiles = tile('data-kind="food"', use === 'food', b.dumplings | 0, `<i class="bg-art is-food">${icon('dumpling')}</i>`, of(['Snacks', '小点心'])) + Object.entries(eats).map(([k, o]) => tile(`data-kind="${k}"`, k === use, o.n, bowl(o.f, o.big), of(o.big ? [`${FAMILIES[o.f].name[0]} feast`, `${FAMILIES[o.f].name[1]}系大餐`] : o.name))).join('') + own.map(k => tile(`data-kind="${k}"`, k === use, b.lanterns[k], `<i class="bg-art mk-art">${lampArt(k)}</i>`, of(LANTERNS[k].name))).join('');
      return `<div class="bg-tiles is-few sky-roll">${tiles}</div>${eats[use] ? card(of(eats[use].name), line(esc(of(eats[use].big ? ['Give it once to a friend that is ready to grow up. It is never used for anything else.', '伙伴可以长大时给它吃一次，不会用在别处。'] : [`Every friend likes it. For the ${FAMILIES[eats[use].f].name[0]} family it is the favourite.`, `每个伙伴都喜欢，${FAMILIES[eats[use].f].name[1]}系的最爱。`]))), bar('data-give', say('bag.give'), true, !S().creatures.length)) : use === 'food' ? card(of(['Snacks', '小点心']), line(esc(say(n ? 'bag.food' : 'bag.nofood'))), bar('data-give', say('bag.give'), true, !n || !S().creatures.length))
        : card(of(LANTERNS[use].name), line(esc(of(LANTERNS[use].note))), L ? bar('data-lamp="set"', t('light.set'), true) + (L.way() ? bar('data-lamp="lead"', t('light.lead')) : '') : '')}`;
    },
    dear() {
      const own = S().things; item = own.includes(item) ? item : own[0]; if (!item) return card(say('bag.dear'), line(esc(say('bag.nodear'))));
      return `<div class="bg-tiles sky-roll">${own.map(k => tile(`data-thing="${k}"`, k === item, 1, thingOf(k), t('t_' + k), 'is-thing')).join('')}</div>${card(t('t_' + item), line(esc(say('bag.ready'))))}`;
    },
  };

  // ------------------------------------------------------------ large, on the left
  const paint = w?.look?.toon({ vertexColors: true, kind: 'plain', glow: 0.2, gloss: 4 });
  function stone(k) { const g = new THREE.Group(), m = new THREE.Mesh(stoneShape(k), paint); m.castShadow = true; g.add(m); const b = new THREE.Box3().setFromObject(m), q = b.getSize(new THREE.Vector3()); m.position.y = -b.min.y; return { group: g, h: q.y, r: Math.max(q.x, q.z) / 2, update() {}, dispose() { g.removeFromParent(); } }; }
  // FOOD: the dishes and the feasts you have, by a name of their own: 'd:tide', 'g:tide'
  function foods() { const o = {}, b = S().bag; for (const [k, L, m] of [['d', DISH, b.dishes], ['g', FEAST, b.feasts]]) for (const f in L) if (m?.[f] > 0) o[k + ':' + f] = { f, big: k === 'g', n: m[f], name: L[f] }; return o; }
  function meal(o) { const g = new THREE.Group(), p = bowlPaint(w), m = new THREE.Mesh(bowlOf(o.f, o.big), p); m.castShadow = true; g.add(m); return { group: g, h: o.big ? 0.4 : 0.28, r: o.big ? 0.47 : 0.21, update() {}, dispose() { g.removeFromParent(); } }; }
  function cast() {
    if (shelf === 'stuff') return stuff in MATERIALS ? { key: 's_' + stuff, thing: () => stone(stuff) } : { key: 'a_' + stuff, art: `<i class="bg-large" style="color:${tint(stuff) || 'inherit'}">${art(stuff)}</i>` };
    if (shelf === 'use') return foods()[use] ? { key: 'f_' + use, thing: () => meal(foods()[use]) } : use === 'food' ? { key: 'a_food', art: `<i class="bg-large is-food">${icon('dumpling')}</i>` } : { key: 'l_' + make.kind, thing: () => make.lamp() };
    return item ? { key: 't_' + item, piece: true, art: '' } : { key: 'a_none', art: `<i class="bg-large is-none">${icon('home')}</i>` };
  }
  const tap_ = () => audio.play?.('tap');
  return {
    html: () => tabs() + page[shelf](), after(sheet) { make.after(sheet); }, cast, view: () => shelf, make,
    tap(d) {
      if (d.shelf) { shelf = d.shelf; tap_(); return true; }
      if (d.kind) { if (shelf === 'stuff') stuff = d.kind; else { use = d.kind; if (use !== 'food' && !foods()[use]) make.pick(use); } tap_(); return true; }
      if (d.lamp) return make.tap(d);
      if ('give' in d) { ctx.go('friends'); return false; }
      if (d.thing) { item = d.thing; tap_(); return true; }
      return false;
    },
    back: () => false,
    open(f) {
      if (typeof f === 'string') f = KINDS.includes(f) ? { shelf: 'use', kind: f } : { shelf: f };
      const q = f?.shelf || shelf; shelf = page[q] ? q : 'stuff'; if (lamps().includes(f?.kind)) use = f.kind; make.open(use === 'food' || foods()[use] ? null : use);
    },
    leave() { make.leave(); }, changed() {},
  };
}
const COIN = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#e9b949" stroke="#a8742a" stroke-width="3"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff0bd" stroke-width="2"/><rect x="18.500" y="18.500" width="11" height="11" rx="1.500" fill="#fbf3dc" stroke="#a8742a" stroke-width="2.500"/></svg>'; // a round coin with a square hole
