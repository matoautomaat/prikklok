// ECHO ISLES: the monster book, one tab of the book (book.js). A page full of small round faces with how many there are, met,
// caught and still to find: the young one and the grown one each have a face and a number of their own, the giants come last. Behind
// every face is the page of its kind. A face is only painted when you come to it, and let go when it is far out of the picture. The rules are in dex.js, the paintings in faces.js.
//   createDex({ store, save, t, icon, faces, hooks, audio, C, again }) -> { html(), after(sheet), tap(data, event), shown(), open(id), leave() }
//   again(): draw the sheet once more (a part that came in later)
import { esc } from '../ui.js';
import { SPECIES, BY_ID, FAMILIES, RARITY } from './rules/species.js';
import { nameOf } from './rules/grow.js';
import { AFTER, HABITAT, homeOf } from './rules/habitat.js';
import { homeAt } from './map_icons.js';
import { skillOf, SKILL_NOTE } from './rules/grow.js';
import { PX, faceOf, ghostOf, greyOf } from './faces.js';
import * as rules from './rules/giants.js'; // the store needs it too, so it is there already
import { UNMET, MET, CAUGHT, FILTERS, stateOf, formOf, keyOf, formsOf, countOf, through, noOf, nextOf, livesOf, starList, starsOf, newsOf, giantsOf } from './dex.js';

const LAMP = { [MET]: 'lamp0', [CAUGHT]: 'lamp1' }, SIGN = { all: 'paw', unmet: 'ask', met: 'lamp0', caught: 'lamp1' };

export function createDex({ store, save, t, icon, faces, hooks, audio, C = {}, again = () => {} }) {
  const S = () => store.state, zh = t.lang === 'zh', nap = ms => new Promise(r => setTimeout(r, ms)); let view = 'grid', filter = 'all', kind = null, form = null, part = 'mon', turn = '', top = 0, more = false, opened = false, news = null, fresh = new Set(), glow = new Set(), full = false, line = '', giants = [], finds = null, watch = null, asked = false, alive = 0, roll = null, moved = true;
  const FORMS = formsOf().length, all = () => [...formsOf(), ...giants], G = id => giants.find(g => g.id === id), stateBy = id => G(id)?.state ?? stateOf(S(), id), nameBy = id => t.of(G(id)?.name || BY_ID[id].stages[0].name), dot = f => `<i class="sky-dot-f" style="--c:${FAMILIES[f].color}"></i>`;
  const been = a => (a === 'moon' && !save.areas.includes(a) ? t('hidden') : t.has('area.' + a) ? t('area.' + a) : t('hidden')), chip = (ic, x, now) => `<span class="${now ? 'is-now' : ''}">${icon(ic)}${esc(x)}</span>`;
  function ask() { // a part that comes in a little later: the things to collect
    if (asked) return; asked = true;
    import('./book_finds.js').then(m => { finds = m.createFinds({ store, t, icon, faces, save }); again(); }, () => {});
  }

  // ------------------------------------------------------------ all of them
  const nameAt = (id, stage) => (G(id) ? nameBy(id) : t.of(BY_ID[id].stages[stage].name)), faceAt = (id, stage, state) => (state === CAUGHT ? faceOf({ species: id, stage }) : state === MET ? greyOf(id, '', stage) : ghostOf(id, '', stage));
  function cell(id, stage, no, state, i) {
    const g = G(id), key = g ? id : keyOf(id, stage), f = g?.family || BY_ID[id].family, face = faceAt(id, g ? 1 : stage, state);
    return `<button type="button" data-dex="kind" data-v="${id}" data-s="${stage}" class="dx-c s${state}${fresh.has(key) ? ' is-fresh' : ''}${glow.has(f) && !g ? ' is-glow' : ''}" style="--i:${Math.min(i, 24)}" aria-pressed="${id === kind && (g || stage === form)}" aria-label="${esc(`${t('dex.no', { k: no })}, ${state ? nameAt(id, stage) + ', ' + t(state === CAUGHT ? g ? 'dex.bowed' : 'tag.have' : 'tag.open') : t('unknown')}`)}">${face.replace('data-face=', 'data-later=')}${state ? `<em>${icon(LAMP[state])}</em>` : '<strong>?</strong>'}<b><small>${no}</small>${state ? esc(nameAt(id, stage)) : ''}</b></button>`;
  }
  function grid() {
    const s = S(), n = countOf(s, SPECIES, giants), L = through(s, filter), big = filter === 'all' ? giants : giants.filter(g => g.state === FILTERS.indexOf(filter) - 1);
    return `<div class="dx-bar" role="img" aria-label="${esc(t('dex.seen', { a: n.seen, b: n.all }))}"><i class="c" style="flex-grow:${n.caught}"></i><i class="m" style="flex-grow:${n.met}"></i><i class="u" style="flex-grow:${n.unmet}"></i></div>
      <div class="dx-tabs" role="radiogroup">${FILTERS.map(k => `<button type="button" role="radio" data-dex="filter" data-v="${k}" aria-checked="${filter === k}"><span>${icon(SIGN[k])}<b>${n[k]}</b></span><small>${esc(t('dex.f.' + k))}</small></button>`).join('')}</div>
      <div class="sky-roll dx-roll${full ? ' is-full' : ''}">${line ? `<p class="dx-line">${esc(line)}</p>` : ''}<div class="dx-grid">${L.map((q, i) => cell(q.id, q.stage, noOf(q.id, q.stage, SPECIES, giants.length), formOf(s, q.id, q.stage), i)).join('')}</div>${L.length || big.length ? '' : `<p class="sky-empty">${esc(t('dex.none.' + filter))}</p>`}
      ${big.length ? `<h2 class="dx-h">${esc(t('dex.giants'))}<small>${giants.filter(g => g.state === CAUGHT).length}/${giants.length}</small></h2><div class="dx-grid is-big">${big.map((g, i) => cell(g.id, 0, g.no, g.state, L.length + i)).join('')}</div>` : ''}</div>`;
  }

  // ------------------------------------------------------------ one of them
  // First only what you ask of a book about animals: who it is (it stands large beside the page), whether you have met it, and where it lives, with a button that shows the place on the map. The rest is one tap away.
  function whereOf(id) { // -> { text, sub, show }   show: what the map points at: the animal, or the travel ship when it lives in another land
    const q = homeAt(id); if (!q) return null; const here = q.land === C.key, land = q.land === 'isles' ? t('area.' + q.area) : t.has('area.' + q.land) ? t('area.' + q.land) : ''; return { text: `${t.of(HABITAT[id].name)} · ${land}`, sub: here ? t.of(HABITAT[id].find) : t('dex.ship'), show: here ? id : 'ship' };
  }
  const STATE = [['ask', 'dex.s0'], ['lamp0', 'dex.s1'], ['heart', 'dex.s2']];
  function page() {
    const s = S(), id = kind, g = G(id), k = BY_ID[id], state = stateBy(id), f = g?.family || k.family, L = list(), own = s.creatures.filter(c => c.species === id), on = g ? 0 : form ?? (formOf(s, id, 1) ? 1 : 0), no = g ? g.no : noOf(id, on, SPECIES, giants.length), at = g ? null : whereOf(id);
    const head = `<div class="dx-top"><button type="button" data-dex="back" aria-label="${esc(t('dex.back'))}">${icon('back')}</button><span>${esc(t('dex.no', { k: no }))}</span>${L.length > 1 ? `<button type="button" data-dex="step" data-v="-1" aria-label="${esc(t('dex.prev'))}">${icon('back')}</button><button type="button" data-dex="step" data-v="1" class="is-r" aria-label="${esc(t('dex.next'))}">${icon('back')}</button>` : ''}</div>`;
    const name = state === UNMET ? '? ? ?' : g ? t.of(g.name) : t.of(k.stages[on].name), sign = `<p class="dx-state s${state}">${icon(STATE[state][0])}${esc(g && state === CAUGHT ? t('dex.bowed') : t(STATE[state][1]))}</p>`;
    const where = g ? `<p class="dx-where">${esc(g.hint ? t.of(g.hint) : t('dex.giantHint'))}</p>` : at ? `<div class="dx-where">${icon('map')}<p><b>${esc(at.text)}</b>${esc(at.sub)}</p></div>${state === CAUGHT && at.show === 'ship' ? '' : `<button type="button" class="sky-bar is-main dx-go" data-tab="map" data-show="${at.show}">${esc(t(at.show === 'ship' ? 'dex.goShip' : 'dex.go'))}</button>`}` : `<p class="dx-where">${esc(t('dex.homeLater'))}</p>`;
    const rest = state === UNMET ? '' : g ? g.note ? `<p>${esc(t.of(g.note))}</p>` : '' : details(s, id, k, f, on, own);
    return `${head}<div class="sky-roll dx-page"><h1>${esc(name)}</h1>${sign}${where}${rest ? `<button type="button" class="dx-more" data-dex="more" aria-expanded="${more}">${esc(t('dex.more'))}${icon('back')}</button>${more ? `<div class="dx-rest">${rest}</div>` : ''}` : ''}</div>`;
  }
  function details(s, id, k, f, on, own) { // behind the one tap: what kind it is, when it is out, its two forms, its skill, the study page and your own ones
    const sky = hooks.sky(), l = livesOf(k), out = hooks.wilds().find(q => q.species === id), stars = starList(s.pages?.[id]), n = starsOf(s.pages?.[id]), is = [0, 1].map(i => formOf(s, id, i)), young = t.of(k.stages[0].name), face = i => `<button type="button" data-dex="form" data-v="${i}" aria-pressed="${on === i}" aria-label="${esc(is[i] ? t.of(k.stages[i].name) : t('unknown'))}">${faceAt(id, i, is[i])}<span><small>${noOf(id, i, SPECIES, giants.length)}</small>${is[i] ? esc(t.of(k.stages[i].name)) : '?'}</span></button>`;
    return `<p class="sky-sub">${dot(f)}${esc([t.of(FAMILIES[f].name), t.of(RARITY[k.rarity].name)].join(' · '))}</p><p>${esc(is[on] ? t.of(k.note) : t('dex.grown', { n: young }))}</p>${HABITAT[id] && homeOf(s.homes, id).n > 0 ? `<p>${esc(t.of(s.homes[id].q ? AFTER : HABITAT[id].line))}</p>` : ''}
      <div class="sky-chips">${out ? chip('paw', t('now') + ' · ' + been(out.area), true) : l.areas.map(a => chip('map', been(a))).join('')}${[...new Set(l.times.map(q => (q === 'morning' ? 'noon' : q)))].map(q => chip(q, t('time.' + q), sky.phase === q || q === 'noon' && sky.phase === 'morning')).join('')}${l.weather.map(q => chip(q, t('weather.' + q), sky.weather === q)).join('')}</div>
      <div class="dx-forms">${face(0)}${icon('next')}${face(1)}</div>
      <h2 class="dx-h">${esc(t.of(skillOf(id).name))}</h2><p>${esc(t.of(SKILL_NOTE[skillOf(id).kind]))}</p>
      <h2 class="dx-h">${esc(t('dex.page'))}<small>${n}/${stars.length}</small></h2><ul class="dx-stars">${stars.map(q => `<li class="${q.on ? 'is-on' : ''}">${icon('paw')}${esc(t.of(q.text))}</li>`).join('')}</ul>
      ${own.length ? `<h2 class="dx-h">${esc(t('dex.mine'))}</h2><div class="dx-own">${own.map(c => `<button type="button" data-c="${c.id}" aria-label="${esc(nameOf(c, zh))}">${faceOf(c)}<small>${c.level}</small></button>`).join('')}</div>` : ''}`;
  }
  const list = () => { const s = S(), one = l => l.filter((q, i) => l.findIndex(o => o.id === q.id) === i), L = [...through(s, filter), ...giants.filter(g => filter === 'all' || g.state === FILTERS.indexOf(filter) - 1)]; return one(L.some(q => q.id === kind) ? L : all()); }; // a page is a kind: both its forms are on it
  // Only the faces you can see are painted, those you know first; the others when you come to them. What is far out of the picture
  // gives its canvas back (its painting is kept for a while in faces.js), so a long book costs no more than a short one.
  function wake(e, on) {
    const c = e.querySelector(on ? 'canvas[data-later]' : 'canvas[data-face]'); if (!c) return false; if (on) { c.dataset.face = c.dataset.later; delete c.dataset.later; if (c.width < PX) c.width = c.height = PX; return true; }
    c.dataset.later = c.dataset.face; delete c.dataset.face; if (!c.hidden) { c.hidden = true; c.insertAdjacentHTML('beforebegin', icon('paw')); c.width = c.height = 1; } return false;
  }
  function look() {
    watch?.disconnect(); watch = null; if (!roll) return; const cells = roll.querySelectorAll('.dx-c'); if (!cells.length) { faces.fill(roll); return; } const R = roll;
    const paint = l => { for (const known of [true, false]) for (const e of l) if (e.classList.contains('s0') !== known) faces.fill(e); }, r = R.getBoundingClientRect(); // what is in the picture now at once, or a page that is drawn again would blink
    paint([...cells].filter(e => { const b = e.getBoundingClientRect(); return b.bottom > r.top && b.top < r.bottom && wake(e, true); }));
    watch = new IntersectionObserver(l => { if (R === roll) paint(l.filter(q => wake(q.target, q.isIntersecting)).map(q => q.target)); }, { root: R, rootMargin: '90px 0px' }); for (const e of cells) watch.observe(e);
  }
  async function moment() { // a soft moment for what came in since you last looked: one after another, never more than three sounds
    const my = ++alive; news = newsOf(S(), save.dex); save.setDex?.(news.mark); fresh = new Set(news.fresh.map(q => q.key)); glow = new Set(news.families); full = news.all; line = full ? t('dex.all') : news.families.length ? t('dex.fam', { n: t.of(FAMILIES[news.families[0]].name) }) : ''; if (!fresh.size) return; if (view === 'grid') { kind = news.fresh[0].id; form = news.fresh[0].stage; } // who is new stands on the plate
    for (let i = 0; i < Math.min(3, fresh.size); i++) { await nap(i ? 260 : 380); if (my !== alive) return; audio.play?.('pick'); } if (full || glow.size) { await nap(420); if (my === alive) audio.play?.(full ? 'finish' : 'gem'); }
  }

  return {
    html() {
      giants = giantsOf(rules, S(), FORMS); ask(); if (!news) moment(); const s = S(); kind ||= SPECIES.find(q => stateOf(s, q.id) === MET)?.id || SPECIES.find(q => stateOf(s, q.id) === CAUGHT)?.id || SPECIES[0].id;
      const n = countOf(s, SPECIES, giants), it = turn; turn = ''; if (part === 'finds' && finds) return `${pages()}<div class="dx-in">${finds.html()}</div>`; if (view === 'page') return `<div class="dx-in ${it}">${page()}</div>`;
      return `${finds ? pages() : `<div class="dx-head"><h1>${esc(t('dex'))}</h1><span>${esc(t('dex.seen', { a: n.seen, b: n.all }))}</span></div>`}<div class="dx-in ${it}">${grid()}</div>`;
    },
    after(sheet) { roll = sheet.querySelector('.sky-roll'); if (!roll) return; if (moved) { roll.scrollTop = view === 'grid' ? top : 0; moved = false; } if (opened) { opened = false; const b = roll.querySelector('.dx-more'); if (b) roll.scrollTop = b.offsetTop - roll.offsetTop - 4; } /* what you asked for comes into the picture */ if (view === 'grid' && part === 'mon') { roll.addEventListener('scroll', e => { top = e.target.scrollTop; }, { passive: true }); } look(); },
    tap(d, e) { // -> true: draw again
      const v = d.v; if (d.dex && d.dex !== 'form') moved = true; if (d.dex === 'kind') { kind = v; form = G(v) ? null : +(d.s || 0); view = 'page'; more = false; turn = 'is-turn'; audio.play?.('fold'); } else if (d.dex === 'back') { view = 'grid'; turn = 'is-turn is-l'; audio.play?.('fold'); } else if (d.dex === 'step') { const l = list(); more = false; kind = nextOf(kind, +v, l) || kind; form = filter === 'all' || G(kind) ? null : l.find(q => q.id === kind)?.stage ?? null; /* the one this filter is about */ turn = +v < 0 ? 'is-turn is-l' : 'is-turn'; audio.play?.('fold'); }
      else if (d.dex === 'filter') { filter = v; top = 0; audio.play?.('tap'); } else if (d.dex === 'more') { more = opened = !more; moved = false; audio.play?.('tap'); } else if (d.dex === 'form') { form = +v; audio.play?.('tap'); } else if (d.dex === 'part') { part = v; view = 'grid'; audio.play?.('fold'); } else return !!finds?.tap?.(e); return true;
    },
    shown() { const id = kind; if (!id) return null; const g = G(id), stage = g ? 1 : form ?? (formOf(S(), id, 1) ? 1 : 0), dark = (g ? g.state : formOf(S(), id, stage)) === UNMET; return { id, stage, dark, key: `${id}.${stage}${dark ? '?' : ''}` }; },
    open(id) { view = 'grid'; part = 'mon'; news = null; line = ''; top = 0; moved = true; fresh.clear(); glow.clear(); full = more = false; form = null; if (id && (BY_ID[id] || G(id))) { kind = id; view = 'page'; filter = 'all'; } }, leave() { alive++; watch?.disconnect(); watch = null; },
    get view() { return view; }, get filter() { return filter; }, get kind() { return kind; }, get giants() { return giants; }, get fresh() { return [...fresh]; },
  };
  function pages() { return `<div class="dx-two" role="tablist">${[['mon', 'dex.mon'], ['finds', 'dex.finds']].map(([k, w]) => `<button type="button" role="tab" data-dex="part" data-v="${k}" aria-selected="${part === k}">${esc(t(w))}</button>`).join('')}</div>`; }
}
