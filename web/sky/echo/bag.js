// WOLKENTUIN: your bag. Three shelves: what you gather, what you use, and what is special (for at home). Tap something and the card
// below says in one line what it is for; it stands large on the left. Making lanterns stays in book_make.js.
//   createBag(ctx) -> { html(), after(sheet), tap(data), open(focus), leave(), back(), cast(), view() }   ctx: echo/book.js
//   open({ shelf, kind, spot }) | open('paper')      cast(): what stands on the left: { key, thing(), art }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { esc } from '../ui.js';
import { FAMILIES } from './rules/species.js';
import { LANTERNS, MATERIALS, needs } from './rules/catch.js';
import { lampArt, stoneArt } from './craft_art.js';
import { stoneShape } from './craft_shapes.js';
import { createMake, mayMake, KINDS } from './book_make.js';
import { thingOf } from './faces.js';

export const SIZE = { swing: 'm', fountain: 'l', lanterntree: 'l', mill: 'l', teatable: 'm', drum: 'm', crystallamp: 's', tent: 'l', pinwheels: 'm', koi: 'l', moonlamp: 's', kite: 's' }, BIG = { s: 0, m: 1, l: 2 };
export const SHELVES = [['stuff', 'bag.stuff'], ['use', 'bag.use'], ['dear', 'bag.dear']], STUFF = [...Object.keys(MATERIALS), 'crystal', ...Object.keys(FAMILIES).map(k => 'f_' + k), 'dust'];

export function createBag(ctx) {
  const { store, t, icon, audio, hooks, say, w, C } = ctx, S = () => store.state, of = q => t.of(q);
  const make = createMake({ w, store, t, icon, audio, haptics: () => ctx.save.settings.haptics, again: ctx.again, light: hooks.light });
  let shelf = 'stuff', stuff = STUFF[0], use = KINDS[0], item = null, spot = null, plan = false;
  const act = (q, args) => store.do(q, args).catch(() => {});

  // ------------------------------------------------------------ what you have of it, how it looks, what it is called
  const count = k => { const b = S().bag; return (k === 'crystal' ? b.crystals : k === 'dust' ? ctx.hero().dust : k.startsWith('f_') ? b.shards?.[k.slice(2)] : b.stones?.[k]) | 0; };
  const name = k => (k === 'crystal' ? up(t('make.crystals')) : k === 'dust' ? say('bag.dust') : k.startsWith('f_') ? say('bag.shards', { f: of(FAMILIES[k.slice(2)].name) }) : of(MATERIALS[k].name)), up = q => q[0].toUpperCase() + q.slice(1);
  const art = k => (k === 'crystal' ? stoneArt('crystal') : k === 'dust' ? icon('spark') : k.startsWith('f_') ? icon('shard') : stoneArt(k)), tint = k => (k.startsWith('f_') ? FAMILIES[k.slice(2)].color : k === 'dust' ? '#b98f3f' : '');
  const goes = k => KINDS.filter(l => { const q = LANTERNS[l]; return [q.of, q.or].some(o => (k === 'crystal' ? o?.crystals : o?.stones?.[k])); }).map(l => of(LANTERNS[l].name).toLowerCase()); // which lanterns it goes into
  const tile = (data, on, n, inner, text, cls = '') => `<button type="button" class="bg-tile ${cls}${on ? ' is-on' : ''}${n ? '' : ' is-none'}" ${data} aria-pressed="${on}" aria-label="${esc(text + (n > 1 || !n ? ', ' + n : ''))}">${inner}${n != null && n !== true ? `<b>${n > 999 ? '999+' : n}</b>` : ''}<span>${esc(text).replace(/(\S{4})(lantaarn|steen|boom|trommel|molentjes|lamp|vijver)/, '$1&shy;$2')}</span></button>`;
  const tabs = () => `<div class="you-tabs" role="tablist">${SHELVES.map(([k, q]) => `<button type="button" role="tab" data-shelf="${k}" aria-selected="${shelf === k}">${esc(say(q))}</button>`).join('')}</div>`;
  const card = (title, lines, buttons = '') => `<div class="you-card bg-card"><h1>${esc(title)}</h1>${lines}${buttons ? `<div class="you-do">${buttons}</div>` : ''}</div>`, line = (q, cls = '') => `<p class="${cls}">${q}</p>`;
  const bar = (data, text, main, off) => `<button type="button" class="sky-bar${main ? ' is-main' : ''}" ${data} ${off ? 'disabled' : ''}><span>${esc(text)}</span></button>`;

  const page = {
    stuff() {
      const n = count(stuff), l = goes(stuff);
      return `<div class="bg-tiles sky-roll">${STUFF.map(k => tile(`data-kind="${k}"`, k === stuff, count(k), `<i class="bg-art" ${tint(k) ? `style="color:${tint(k)}"` : ''}>${art(k)}</i>`, k.startsWith('f_') ? of(FAMILIES[k.slice(2)].name) : name(k))).join('')}</div>
        ${card(name(stuff), line(esc(stuff === 'crystal' ? t('make.crystal.of') : stuff === 'dust' ? say('bag.dust.of') : stuff.startsWith('f_') ? say('bag.shards.of') : t('make.at.' + stuff))) + (l.length && stuff !== 'crystal' ? line(esc(say('bag.for', { w: l.join(', ') })), 'is-soft') : '') + line(esc(say('bag.have', { n })), 'is-soft'))}`;
    },
    use() {
      const b = make.bag, L = hooks.light?.(), n = use === 'food' ? b.dumplings | 0 : b.lanterns[use] | 0;
      const tiles = KINDS.map(k => tile(`data-kind="${k}"`, k === use, b.lanterns[k] | 0, `<i class="bg-art mk-art">${lampArt(k)}</i>`, of(LANTERNS[k].name))).join('') + tile('data-kind="food"', use === 'food', b.dumplings | 0, `<i class="bg-art is-food">${icon('dumpling')}</i>`, up(t('dumplings')));
      let c;
      if (use === 'food') c = card(up(t('dumplings')), line(esc(say(n ? 'bag.food' : 'bag.nofood'))), bar('data-give', say('bag.give'), true, !n || !S().creatures.length));
      else { // light it, or make one: what you can do now is the large button
        const can = mayMake(use, b) > 0, N = needs(use, b).map(q => `<span class="${q.have >= q.need ? 'is-ok' : ''}">${q.bag === 'lanterns' ? lampArt(q.kind) : stoneArt(q.bag === 'crystals' ? 'crystal' : q.kind)}<b>${Math.min(q.have, 999)}</b>/${q.need}</span>`).join('');
        c = card(of(LANTERNS[use].name), `<p role="status">${esc(make.note || (can ? of(LANTERNS[use].note) : make.less(use)))}</p>` + `<p class="bg-of">${N}</p>`, (n && L ? bar('data-lamp="set"', t('light.set'), true) + (L.way() ? bar('data-lamp="lead"', t('light.lead')) : '') : '') + bar(`data-make="${use}"`, say('bag.make'), !(n && L), !can));
      }
      return `<div class="bg-tiles is-few sky-roll">${tiles}</div>${c}`;
    },
    dear() {
      const s = S(), own = s.things, all = [...own, ...Object.keys(SIZE).filter(k => !own.includes(k))]; item = all.includes(item) ? item : all[0];
      if (plan && own.length) return garden(s);
      const has = own.includes(item), at = C.spots?.findIndex(q => s.spots[q.id] === item) ?? -1;
      return `<div class="bg-tiles sky-roll">${all.map(k => tile(`data-thing="${k}"`, k === item, own.includes(k) || 0, thingOf(k), t('t_' + k), 'is-thing').replace('<b>0</b>', '')).join('')}</div>
        ${card(t('t_' + item), line(esc(!has ? t('homeNone') : at >= 0 ? t('spot', { k: at + 1 }) : t('homeText'))), has && C.spots?.length ? bar('data-plan', say('bag.place'), true) : '')}`;
    },
  };
  function garden(s) { // your garden from above: a place, and what stands there
    const c = C.areas.find(a => a.key === 'camp') || C.start, L = C.spots; spot = L.find(q => q.id === spot)?.id || (L.find(q => !s.spots[q.id]) || L[0])?.id;
    return `<div class="you-head"><button type="button" class="you-back" data-do="back" aria-label="${esc(t('back'))}">${icon('back')}</button><h1>${esc(t('tab.home'))}</h1></div><p class="bg-hint">${esc(t('homeText'))}</p><div class="sky-plan" role="radiogroup">${L.map((q, i) => `<button type="button" role="radio" data-spot="${q.id}" aria-checked="${q.id === spot}" aria-label="${esc(t('spot', { k: i + 1 }) + ', ' + t('size.' + q.size))}" style="left:${(50 + (q.x - c.x) * 3).toFixed(1)}%;top:${(50 + (q.z - c.z) * 3.1).toFixed(1)}%;--s:${BIG[q.size]}"><i>${s.spots[q.id] ? thingOf(s.spots[q.id]) : icon('plus')}</i></button>`).join('')}</div>
      <div class="sky-things sky-roll">${s.things.map(k => `<button type="button" data-thing="${k}" aria-pressed="${s.spots[spot] === k}">${thingOf(k)}${esc(t('t_' + k))}</button>`).join('')}</div>`;
  }
  function put(k) { // too big for here: it finds a place where it does fit. Tap it again and it is back in your bag
    const s = S().spots, fits = q => q && BIG[SIZE[k]] <= BIG[q.size]; if (!fits(C.spots.find(q => q.id === spot))) spot = (C.spots.find(q => fits(q) && s[q.id] === k) || C.spots.find(q => fits(q) && !s[q.id]) || C.spots.find(fits) || C.spots[0]).id;
    const off = s[spot] === k; item = k; act('place', { spot, item: off ? null : k }); audio.play?.(off ? 'tap' : 'check');
  }

  // ------------------------------------------------------------ large, on the left
  const paint = w?.look?.toon({ vertexColors: true, kind: 'plain', glow: 0.2, gloss: 4 });
  function stone(k) { const g = new THREE.Group(), m = new THREE.Mesh(stoneShape(k), paint); m.castShadow = true; g.add(m); const b = new THREE.Box3().setFromObject(m), q = b.getSize(new THREE.Vector3()); m.position.y = -b.min.y; return { group: g, h: q.y, r: Math.max(q.x, q.z) / 2, update() {}, dispose() { g.removeFromParent(); } }; }
  function cast() {
    if (shelf === 'stuff') return stuff in MATERIALS ? { key: 's_' + stuff, thing: () => stone(stuff) } : { key: 'a_' + stuff, art: `<i class="bg-large" style="color:${tint(stuff) || 'inherit'}">${art(stuff)}</i>` };
    if (shelf === 'use') return use === 'food' ? { key: 'a_food', art: `<i class="bg-large is-food">${icon('dumpling')}</i>` } : { key: 'l_' + make.kind, thing: () => make.lamp() };
    return { key: 't_' + item, piece: S().things.includes(item), art: S().things.includes(item) ? '' : `<i class="bg-large is-none">${thingOf(item)}</i>` };
  }
  const tap_ = () => audio.play?.('tap');
  return {
    html: () => (plan && shelf === 'dear' && S().things.length ? '' : tabs()) + page[shelf](), after(sheet) { make.after(sheet); }, cast, view: () => shelf + (plan ? '+' : ''), make,
    tap(d) {
      if (d.shelf) { shelf = d.shelf; plan = false; tap_(); return true; }
      if (d.kind) { if (shelf === 'stuff') stuff = d.kind; else { use = d.kind; if (use !== 'food') make.pick(use); } tap_(); return true; }
      if (d.make || d.lamp) return make.tap(d);
      if ('give' in d) { ctx.go('friends'); return false; }
      if ('plan' in d) { plan = true; spot = C.spots.find(q => S().spots[q.id] === item)?.id || C.spots.find(q => !S().spots[q.id] && BIG[SIZE[item]] <= BIG[q.size])?.id || null; tap_(); return true; }
      if (d.spot) { spot = d.spot; item = S().spots[spot] || item; tap_(); return true; }
      if (d.thing) { if (plan) put(d.thing); else { item = d.thing; tap_(); } return true; }
      if (d.do === 'back') { plan = false; tap_(); return true; }
      return false;
    },
    back() { if (!plan) return false; plan = false; return true; },
    open(f) {
      if (typeof f === 'string') f = KINDS.includes(f) ? { shelf: 'use', kind: f } : C.spots?.some(q => q.id === f) ? { shelf: 'dear', spot: f } : { shelf: f };
      const q = f?.shelf || shelf; shelf = page[q] ? q : 'stuff'; plan = !!f?.spot; if (f?.spot) spot = f.spot;
      make.open(f?.kind || (shelf === 'use' && f?.shelf ? null : KINDS.includes(use) ? use : null)); if (use !== 'food' || f?.kind) use = make.kind;
    },
    leave() { make.leave(); plan = false; }, changed() {},
  };
}
