// WOLKENTUIN: the page of your skills. At the top your bar as it is in a fight: one place for a BASIC, one for a MEDIUM, one for an ULTIMATE skill.
// Tap a place and you see only the skills of that class; tap a skill and your own figure does it, with one big button to put it there. Nothing
// changes before that button. Improving and the tree of six branches are pages behind it. The service decides; this page only asks.
//   createSkills(ctx) -> { html(), around(), after(sheet, root), tap(data), back(), open(focus), leave(), changed(), frame(dt), move(x, y), wide(), dot(), warm() }   ctx: echo/book.js
//   open({ skill: 38 }) | open({ gift: 'hand' }) | open({ branch: 'storm' }) | open({ kind: 'staff' })      Weapons are on the page Equipment (you.js)
import { esc } from '../ui.js';
import { SKILLS } from '../combat/rt_skills.js';
import { skillArt } from '../combat/glyph.js';
import { frameArt, classSign, CLASS_LOOK } from '../combat/class_art.js';
import { SHORT } from './skill_says.js';
import { giftArt, rootArt, needArt } from '../combat/glyph_gifts.js';
import { nextUp } from './level_up.js';
import { reachOf, shownOf } from './rules/mood.js';
import { ITEMS, SPECS, statsOf } from './rules/hero.js';
import { dress, signOf, ownerOf, nameOf as personOf } from './own_spells.js';
import { KINDS, NEEDS, GROUP, PLACES, canShield, holds, fits, keep, playKit } from './rules/spells.js';
import { BRANCHES, GIFTS, TOP, CLASSES, CLASS_NAMES, branchOf, classOf, costOf, earned, freeOf, judge, less, more, rankIn, mineOf, setFor } from './rules/spells.js';
import { waiting } from './rules/hero.js'; import { wordsOf } from './vesper/words.js'; // VESPER
import { WON_BY, RANKS, forceOf, SPELLS, opensAt, ownsSpell, needOf as chargeOf, storeOf, usesOf, ELEMENTS, stepsOf, bygone, isUltimate, elementsOf, topUp, upsOf } from './rules/spells.js';

// Where everything hangs: two rows of four under the root.
export const GRID = {
  dance: [[21, 40, 51, 49, 'hand'], [15, 41, 52, 'wrist', 'swing']], storm: [[1, 39, 8, 60, 'spark'], [38, 48, 58, 37, 'staff']], guard: [[23, 50, 65, 'tough', 'stand'], [29, 59, 'arm', 'thick', 67]],
  shade: [[16, 45, 64, 'eye', 'gap'], [42, 54, 57, 'string', 'calm']], wind: [[19, 9, 28, 56, 'feet'], [20, 47, 33, 66, 'start']], life: [[25, 46, 'skin', 55, 61], [43, 53, 'drink', 'long']],
};
const X = { 4: [13, 38, 63, 88], 5: [8, 29, 50, 71, 92] }, Y = [53, 87], ROOT = [50, 17], HUE = { dance: '#d9822e', storm: '#3f8fd0', guard: '#c39a2c', shade: '#8a66c4', wind: '#2f9f7c', life: '#d0605c' };
const cells = id => GRID[id].flatMap((row, j) => row.map((key, i) => key && { key, x: X[row.length][i], y: Y[j], i, j, step: 42 / (row.length - 1) }).filter(Boolean));
export const topOf = key => (GIFTS[key] ? TOP.gift : SKILLS[key]?.ranks.length || 1); // the ones that only carry you have no ranks
// The best you have of a kind of weapon: what you hold, or else the finest in your bag.
export const bestOf = (h, kind) => (ITEMS[h.gear.weapon]?.family === kind ? h.gear.weapon : h.bag.filter(id => ITEMS[id]?.slot === 'weapon' && ITEMS[id].family === kind).sort((a, b) => ITEMS[b].rarity - ITEMS[a].rarity)[0] || null);
export const kindsOf = h => { const own = new Set(h.bag.map(id => ITEMS[id]).filter(i => i?.slot === 'weapon').map(i => i.family)), held = ITEMS[h.gear.weapon]?.family || 'sword'; return [held, ...KINDS.filter(k => k !== held && own.has(k))]; };
// You, with that kind of weapon in your hands.
export function asKind(h, kind, shield = false) {
  const n = { ...h, gear: { ...h.gear, weapon: bestOf(h, kind) || kind + 0 }, skills: setOf(h, kind).slice() };
  if (shield && !n.gear.offhand) n.gear.offhand = h.bag.filter(id => ITEMS[id]?.slot === 'offhand').sort((a, b) => ITEMS[b].rarity - ITEMS[a].rarity)[0] || 'offhand0';
  return n;
}
export const setOf = (h, kind) => ((ITEMS[h.gear.weapon]?.family || 'sword') === kind ? h.skills : h.kits?.[kind] || h.skills);
// The set with `id` on that place: always different ones, so the two change places when it stood elsewhere. One ultimate at most: a new one replaces it.
export function put(set, place, id) { const out = set.slice(), was = out.indexOf(id); if (was >= 0) out[was] = out[place]; else if (isUltimate(id)) { const old = out.findIndex(isUltimate); if (old >= 0) out[old] = out[place]; } out[place] = id; return out; }
// Which place is for which class. A set of old may hold two of a kind: the first keeps its class, the other one stands in for the class that is missing.
export function rolesOf(set) { const out = []; for (const c of CLASSES) { const i = set.findIndex((id, i) => !out[i] && classOf(id) === c); if (i >= 0) out[i] = c; } const rest = CLASSES.filter(c => !out.includes(c)); for (let i = 0; i < PLACES; i++) out[i] ||= rest.shift(); return out; }
// Basic, medium, ultimate: the page always shows them so, and every change saves them so, for the fight too.
export const inOrder = set => { const R = rolesOf(set); return CLASSES.map(c => set[R.indexOf(c)]); };
export const fill = (set, id) => inOrder(put(set, rolesOf(set).indexOf(classOf(id)), id)); // the set with `id` in the place of its class
// How hard one whole use hits the one you aim at, by the rules, before your weapon, with the force of its class (FORCE). 0: it does something else
export function powerOf(id, rank = 1) { const at = v => (Array.isArray(v) ? v[Math.min(v.length, rank) - 1] : v), s = SPELLS[id], p = at(s.power) || 0, last = at(s.last) || 0, n = s.strokes || s.turns || (last && s.beats ? s.beats - 1 : at(s.beats)) || at(s.copies) || at(s.clouds) || at(s.shots) || (s.blades ? at(s.blades) * s.blows : (s.lives || s.blast) && s.every ? Math.floor(at(s.lasts) / s.every) + (s.blast ? 3 : 0) : 1); return Math.round((id === 40 ? 1 : forceOf(id)) * (s.end && s.each ? p + s.beats * at(s.each) + at(s.end) /* one palm, the storm, the last (61) */ : s.after ? p + s.beats * at(s.after) : s.burns ? at(s.slam) + p * 3 + s.burns * at(s.burn) : p * n + last + (s.blast && s.every && s.rush || 0))); } // one stroke and its aftershocks (58); a slam, three of the beam and what burns on (57); its shells and whom it drives over (59)
export function createSkills(ctx) {
  const { t, zh, icon, audio, say } = ctx, H = ctx.hero, of = q => t.of(q), nl = s => s, stage = () => ctx.stage;
  const nameOf = key => (key === 'root' ? of(SPECS[spec()].name) : GIFTS[key] ? of(GIFTS[key].name) : zh ? SKILLS[key].zh : SKILLS[key].name), kind = k => say('kind.' + k);
  let view = 'home', trail = [], cls = 'basic', branch = null, node = null, look = null, sure = false, busy = false, asked = false, fresh = null, news = '', shining = null, moved = false;
  const go = (to, o = {}) => { trail.push({ view, cls, branch, node }); view = to; if ('node' in o) node = o.node; if ('branch' in o) branch = o.branch; };
  const spec = () => BRANCHES.find(b => b.id === branch)?.spec ?? 0, B = () => BRANCHES.find(b => b.id === branch), can = h => h.v >= 2, held = h => ITEMS[h.gear.weapon]?.family || 'sword';
  const seen = h => { if (!look || !kindsOf(h).includes(look)) look = held(h); return look; }, handsFor = (h, k) => ({ kind: k, shield: canShield(k) && !!h.gear.offhand }), own = id => mineOf(H()).includes(+id), opens = (h, id) => ownsSpell(h, +id);
  const set = (h, k = seen(h)) => setFor(h, setOf(h, k)).slice(0, PLACES), plays = (h, k = seen(h)) => playKit(setOf(h, k), h, handsFor(h, k));
  const rank = (h, key) => (GIFTS[key] ? h.tree?.[key] || 0 : topOf(key) < 2 ? 1 : rankIn(h, key));
  const suits = (key, hands) => (GIFTS[key] ? !(GIFTS[key].kinds && !GIFTS[key].kinds.includes(hands.kind)) && !(GIFTS[key].shield && !hands.shield) : fits(+key, hands));
  const needOf = key => { const g = GIFTS[key]; if (!g) return NEEDS[key] || ''; if (g.shield) return 'shield'; return g.kinds ? (g.kinds.includes('staff') ? 'magic' : g.kinds.includes('bow') ? 'bow' : g.kinds.includes('greatsword') && g.kinds.includes('sword') ? 'melee' : g.kinds.includes('greatsword') ? 'heavy' : 'light') : ''; };
  const kindsFor = key => (GIFTS[key] ? (GIFTS[key].shield ? ['sword'] : GIFTS[key].kinds || KINDS) : needOf(key) ? GROUP[needOf(key)] : KINDS);
  const drawn = { heavy: 'melee', light: 'blade' }, badge = key => { const n = needOf(key); return n ? needArt(drawn[n] || n) : ''; };

  // on: yours. can: you may learn it now. need: something else first. shut: at a later level
  function state(h, key) {
    if (!GIFTS[key]) return opens(h, key) ? 'on' : 'shut';
    return h.tree?.[key] ? 'on' : GIFTS[key].after && !h.tree?.[GIFTS[key].after] ? 'need' : 'can';
  }
  const upable = (h, key) => can(h) && key !== 'root' && state(h, key) !== 'shut' && rank(h, key) < topOf(key) && !judge(h, more(h, key));

  // ------------------------------------------------------------ the pieces
  const art = key => (GIFTS[key] ? giftArt(key) : skillArt(SKILLS[key], H().who));
  const dots = (h, key) => { const n = topOf(key); if (n < 2) return ''; const r = rank(h, key), won = GIFTS[key] || state(h, key) === 'shut' ? 0 : earned(h, key), open = state(h, key) !== 'shut'; return `<span class="sk-dots" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${open && i < won ? 'is-won' : i < r && open ? 'is-got' : ''}${fresh === key && i === r - 1 ? ' is-new' : ''}"></i>`).join('')}</span>`; };
  const points = (h, brief = false) => `<span aria-label="${esc(freeOf(h) === 1 ? say('sk.point') : say('sk.points', { n: freeOf(h) }))}" class="sk-points${freeOf(h) > 0 ? ' is-on' : ''}${shining === 'less' ? ' is-back' : ''}">${brief ? '<i aria-hidden="true">◆</i>' + freeOf(h) : esc(freeOf(h) === 1 ? say('sk.point') : say('sk.points', { n: freeOf(h) }))}</span>`;
  const lookOf = c => CLASS_LOOK[c], word = c => of(CLASS_NAMES[c]), pic = (id, extra = '') => `<i class="sk-pic">${skillArt(SKILLS[id], H().who)}${frameArt(classOf(id))}${extra}</i>`, element = id => `<span class="sk-elm" title="${esc(say('el.' + SKILLS[id].element))}">${skillArt({ id: 0, element: SKILLS[id].element })}</span>`;
  // your bar: basic, medium, ultimate. A place whose class is missing is open: a dashed frame, and small in its corner what stands in for now
  const ofClass = c => BRANCHES.flatMap(b => b.spells).filter(id => classOf(id) === c), has = (h, c) => ofClass(c).some(id => !lockOf(h, id));
  const hole = (h, c, id) => { const word_ = has(h, c) ? say('sk.open.' + c) : say('sk.from', { n: shownOf(h, Math.min(...ofClass(c).map(opensAt))) }), i = CLASSES.indexOf(c); return `<button type="button" class="is-open" data-four="${i}" style="--c:${lookOf(c).color}" aria-pressed="${(view === 'home' || view === 'detail') && cls === c}" aria-label="${esc(word(c) + ': ' + word_ + '. ' + say('sk.odd', { w: nameOf(id) }))}"><i class="sk-pic">${classSign(c)}${frameArt(c)}<u>${skillArt(SKILLS[id], h.who)}</u></i><span><em>${esc(word(c))}</em><b>${esc(word_)}</b></span></button>`; };
  const bar = h => { const all = set(h), now = plays(h), R = rolesOf(now); return `<div class="sk-bar" role="group" aria-label="${esc(say('sk.bar'))}">${CLASSES.map((c, n) => { const i = R.indexOf(c), id = now[i], waits = all[i] !== id && SKILLS[all[i]] ? all[i] : 0; return classOf(id) !== c ? hole(h, c, id) : `<button type="button" data-four="${n}" style="--c:${lookOf(c).color}" aria-pressed="${(view === 'home' || view === 'detail') && cls === c}" aria-label="${esc(word(c) + ': ' + nameOf(id))}${waits ? ', ' + esc(nameOf(waits) + ' ' + say('sk.waits')) : ''}">${pic(id, waits ? `<u>${skillArt(SKILLS[waits], H().who)}</u>` : '')}<span><em>${classSign(c)}${esc(word(c))}</em><b>${esc(nameOf(id))}</b></span></button>`; }).join('')}</div>`; };
  function little(h, id) { // the whole branch, very small: what is yours is full
    const at = Object.fromEntries(cells(id).map(c => [c.key, c])), mark = c => { const s = state(h, c.key), x = 6 + c.i * c.step, y = 5 + c.j * 13, cls = s === 'on' ? (rank(h, c.key) >= topOf(c.key) ? 'on full' : 'on') : s; return GIFTS[c.key] ? `<rect class="${cls}" x="${x - 3}" y="${y - 3}" width="6" height="6" rx="1" transform="rotate(45 ${x} ${y})"/>` : `<circle class="${cls}" cx="${x}" cy="${y}" r="3.600"/>`; };
    const line = Object.values(at).filter(c => c.j === 1).map(c => { const up = GIFTS[c.key]?.after ? at[GIFTS[c.key].after] : Object.values(at).find(q => q.j === 0 && q.i === c.i); return up ? `<path d="M${6 + up.i * up.step} ${5 + up.j * 13}L${6 + c.i * c.step} ${5 + c.j * 13}"/>` : ''; }).join('');
    return `<svg class="sk-little" viewBox="0 0 54 23" aria-hidden="true">${line}${Object.values(at).map(mark).join('')}</svg>`;
  }

  // ------------------------------------------------------------ the first sheet: your bar, and the skills of one class
  const suitsNow = (h, id) => fits(id, handsFor(h, seen(h))), lockOf = (h, id) => (!opens(h, id) ? shutWord(id) : !suitsNow(h, id) ? say('need.' + NEEDS[id]) : '');
  function home(h) {
    const now = plays(h), i = rolesOf(now).indexOf(cls), L = BRANCHES.flatMap(b => b.spells).filter(id => classOf(id) === cls).sort((a, b) => !opens(h, a) - !opens(h, b) || !suitsNow(h, a) - !suitsNow(h, b) || opensAt(a) - opensAt(b)), odd = classOf(now[i]) !== cls, first = L.find(id => !opens(h, id)), mine = seen(h) === held(h), same = mine ? h.sets.findIndex(q => setFor(h, q).slice(0, PLACES).join() === set(h).join()) : -1;
    return `${bar(h)}<div class="sk-class-h" style="--c:${lookOf(cls).color}"><h1>${classSign(cls)}${esc(say('sk.pick.' + cls))}</h1><button type="button" class="sk-tree-b" data-do="tree">${esc(say('sk.tree'))}${points(h, true)}</button></div>
      <div class="sk-list sky-roll">${odd ? `<p class="you-small">${esc(L.some(id => opens(h, id)) ? say('sk.odd', { w: nameOf(now[i]) }) : say('sk.odd1', { w: nameOf(now[i]), n: shownOf(h, opensAt(first)) }))}</p>` : ''}${L.map(id => { const lock = lockOf(h, id), on = now.includes(id), open = opens(h, id); return `<button type="button" class="sk-c${lock ? ' is-shut' : ''}${on ? ' is-set' : ''}" data-choose="${id}" style="--c:${lookOf(cls).color}" aria-label="${esc([nameOf(id), word(cls), lock || SHORT[id][zh ? 1 : 0], on && say('sk.in')].filter(Boolean).join(', '))}">${pic(id)}<span><b>${esc(nameOf(id))}</b><small>${lock && !open && WON_BY[id] ? esc(lock) /* VESPER: the row itself says how you win it */ : esc(SHORT[id][zh ? 1 : 0]).replace(zh ? /..$/ : /\S+$/, '<span class="sk-end">$& ' + element(id) + signOf(id, zh) + '</span>')}</small></span>${on ? `<em class="is-on">${icon('check')}</em>` : lock ? `<em>${open ? needArt(NEEDS[id]) : opensAt(id) > 60 ? '♛' : ownsSpell(h, id) ? '…' : esc(say('sk.lv', { n: shownOf(H(), opensAt(id)) }))}</em>` : ''}</button>`; }).join('')}
      ${mine ? `<div class="sk-row"><p class="you-small">${esc(say('sk.sets'))}</p><div class="sk-sets" role="radiogroup" aria-label="${esc(say('sk.sets'))}">${[0, 1, 2].map(i => `<button type="button" role="radio" data-set="${i}" aria-checked="${same === i}" aria-label="${esc(say('sk.set', { n: i + 1 }))}">${i + 1}</button>`).join('')}</div></div>` : ''}</div>${news ? `<p class="sk-news" role="status">${esc(news)}</p>` : ''}`;
  }
  // ------------------------------------------------------------ one skill: what it does, and one big button
  // who takes the place of a skill that you take out: a bar in a fight always has three
  function instead(h, id) { const now = plays(h), all = setFor(h, setOf(h, seen(h))), can_ = k => !now.includes(k) && opens(h, k) && suitsNow(h, k) && SPELLS[k], L = [all[PLACES], ...BRANCHES.flatMap(b => b.spells).sort((a, b) => opensAt(a) - opensAt(b))].filter(k => k && can_(k)); return L.find(k => classOf(k) === classOf(id)) || L.find(k => !isUltimate(k)) || 0; }
  function detail(h) {
    const id = +node, c = classOf(id), lock = lockOf(h, id), on = plays(h).includes(id), r = Math.max(1, rank(h, node)), top = topOf(node), open = opens(h, id), u = upOf(h, id), store_ = storeOf(id, u), dmg = powerOf(id, r), arm = open && lock && kindsFor(node).find(q => bestOf(h, q)), get = !can(h) && seen(h) !== held(h);
    const main = !open && WON_BY[id] && waiting(h) && ctx.hooks?.prize ? `<button type="button" class="sky-bar is-main" data-do="prize"><span>${esc(lock)}</span></button>` : !open ? `<button type="button" class="sky-bar${WON_BY[id] ? ' is-long' : ''}" disabled><span>${esc(lock)}</span></button>` : lock ? `<button type="button" class="sky-bar" ${arm ? `data-arm="${arm}"` : 'disabled'}><span>${needArt(NEEDS[id])}${esc(lock)}</span></button>` : on ? `<button type="button" class="sky-bar" data-do="out" ${instead(h, id) && !get ? '' : 'disabled'}><span>${esc(say('sk.out'))}</span></button>` : `<button type="button" class="sky-bar is-main" data-do="put" ${get ? 'disabled' : ''}><span>${esc(say('sk.here'))}</span></button>`;
    // CLEAN: one narrow sheet, so the example beside it has the room (the owner: "takes too much of the screen, i cant see the preview"). What it does in one line, three figures, two buttons.
    return `<div class="sk-det" style="--c:${lookOf(c).color}"><div class="sk-dh"><button type="button" class="you-back" data-do="back" aria-label="${esc(t('back'))}">${icon('back')}</button>${pic(id)}<div><h1>${esc(nameOf(node))}</h1><p>${tag(id)}${element(id)}</p></div></div>
      <div class="sk-text sky-roll"><p class="sk-info">${esc(SHORT[id]?.[zh ? 1 : 0] || textOf(id))}</p><div class="sk-figs">${dmg ? `<span><b>${dmg}</b><small>${esc(say('sk.dmg'))}</small></span>` : ''}<span><b>${store_}</b><small>${esc(say('sk.charges'))}</small></span>${top > 1 ? `<span><b>${dots(h, node) || r}</b><small>${esc(say('sk.rank', { n: r }))}</small></span>` : ''}</div>${filmButton(h, id)}${open && ctx.hooks?.practice && ctx.hooks.fight?.()?.practice ? `<button type="button" class="sk-try" data-do="try">${esc(say('sk.try'))}</button>` : ''}</div>
      ${news ? `<p class="sk-news" role="status">${esc(news)}</p>` : ''}<div class="sk-do">${main}${open ? (can(h) ? `<button type="button" class="sky-bar sk-up-b" data-do="raise"><span>${esc(say('up.go'))}${freeOf(h) > 0 ? ` <i>◆${freeOf(h)}</i>` : ''}</span></button>` : `<button type="button" class="sky-bar sk-up-b" disabled><span>${esc(say('sk.wait'))}</span></button>`) : ''}</div></div>`;
  }
  // ------------------------------------------------------------ the tree: six branches
  function roots(h) {
    const up = nextUp(reachOf(h)), spent = costOf(h);
    return `<div class="sk-head"><button type="button" class="you-back" data-do="back" aria-label="${esc(t('back'))}">${icon('back')}</button><h1>${esc(say('sk.tree'))}</h1>${points(h)}</div><div class="sk-in sky-roll">
      <div class="sk-six">${BRANCHES.map(b => `<button type="button" data-branch="${b.id}" style="--c:${HUE[b.id]}" class="${h.spec === b.spec ? 'is-mine' : ''}"><span class="sk-root">${rootArt(b.id)}</span><b>${esc(of(SPECS[b.spec].name))}</b>${little(h, b.id)}</button>`).join('')}</div>
      <div class="sk-foot">${up ? `<p class="you-small sk-next">${esc(say('sk.at', { n: shownOf(h, up.level) }))}${up.spells.map(id => `<button type="button" data-skill="${id}" aria-label="${esc(nameOf(id))}">${skillArt(SKILLS[id], H().who)}</button>`).join('')}</p>` : '<i></i>'}${spent > 0 && can(h) ? `<button type="button" class="sk-all${sure ? ' is-sure' : ''}" data-do="all">${esc(say(sure ? 'sk.sure' : 'sk.all'))}</button>` : ''}</div>${news ? `<p class="sk-news" role="status">${esc(news)}</p>` : ''}</div>`;
  }
  // VESPER: the film of a skill that is yours, to see again. Its player is fetched with the page, so the tap itself can start it
  const prizeWord = wordsOf(zh), filmButton = (h, id) => { if (!WON_BY[id] || !opens(h, id) || !ctx.hooks?.film) return ''; ctx.hooks.film(); return `<button type="button" class="sk-try sk-film" data-do="film">${esc(prizeWord('film'))}</button>`; };
  const textOf = id => (zh ? SKILLS[id].info : SKILLS[id].text).replace(/^(Ultimate\. |Only with a [a-z ]+\. |终极：|需要(盾牌|近战武器)：)/, ''); // the card says that already
  const tag = id => (SPELLS[id] ? `<em class="sk-class is-${classOf(id)}">${classSign(classOf(id))}${esc(of(CLASS_NAMES[classOf(id)]))}</em>` : ''), shutWord = id => (ownsSpell(H(), +id) ? say('sk.wait') : WON_BY[id] ? prizeWord(waiting(H()) ? 'ready' : 'lock') : opensAt(id) > 60 ? say('sk.crown') : say('sk.from', { n: shownOf(H(), opensAt(id)) }));

  // ------------------------------------------------------------ one branch: the tree and the card
  function tree(h) {
    const L = cells(branch), at = Object.fromEntries(L.map(c => [c.key, c])), hands = handsFor(h, seen(h)), first = B().gifts[0], line = (a, b, cls) => `<path class="${cls}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`, root = { x: ROOT[0], y: ROOT[1] };
    const look = (key, extra = '') => (state(h, key) === 'on' ? 'on' : state(h, key) === 'can' ? 'can' : '') + (fresh === key ? ' is-new' : '') + extra;
    const lines = L.map(c => { const g = GIFTS[c.key]; if (g) return line(g.after ? at[g.after] : root, c, look(c.key)); if (c.j === 0) return line(root, c, look(c.key)); const up = L.find(q => q.j === 0 && q.i === c.i && !GIFTS[q.key]); return line(up || root, c, look(c.key)); }).join('');
    const sign = c => { const s = state(h, c.key), off = !suits(c.key, hands), n = nameOf(c.key), r = rank(h, c.key); return `<button type="button" class="sk-node is-${s}${GIFTS[c.key] ? ' is-gift' : ''}${off ? ' is-off' : ''}${upable(h, c.key) ? ' is-up' : ''}${fresh === c.key ? ' is-new' : ''}" data-node="${c.key}" aria-pressed="${String(c.key) === String(node)}" style="left:${c.x}%;top:${c.y}%" aria-label="${esc([n, s === 'shut' ? shutWord(c.key) : say('sk.rank', { n: r }), needOf(c.key) && say('need.' + needOf(c.key))].filter(Boolean).join(', '))}"><i>${art(c.key)}</i>${badge(c.key)}${GIFTS[c.key] || !own(c.key) ? '' : signOf(+c.key, zh)}${s === 'shut' ? `<small>${opensAt(c.key) > 60 ? '♛' : esc(say('sk.at', { n: shownOf(h, opensAt(c.key)) }))}</small>` : dots(h, c.key)}<b>${esc(n)}</b></button>`; };
    return `<div class="sk-tree${L.some(c => c.i === 4) ? ' is-five' : ''}" style="--c:${HUE[branch]}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg><button type="button" class="sk-node is-root${h.spec === spec() ? ' is-mine' : ''}" data-node="root" aria-pressed="${node === 'root'}" style="left:${ROOT[0]}%;top:${ROOT[1]}%" aria-label="${esc(nameOf('root'))}"><i>${rootArt(branch)}</i></button>${L.map(sign).join('')}</div>`;
  }
  // ------------------------------------------------------------ one spell, four things to improve: big rows, the same points
  const upOf = (h, id) => upsOf(h, [id])[id], may = (h, k, tree = more(h, k)) => can(h) && !judge(h, tree), figure_ = n => String(Math.round(n * 10) / 10), whole_ = n => String(Math.ceil(n - 1e-6)) /* blows: nobody strikes 22.1 times */;
  const pips = (n, r, won = 0) => `<span class="sk-dots" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < won ? 'is-won' : i < r ? 'is-got' : ''}"></i>`).join('')}</span>`;
  function rows(h) {
    const id = +node, cdr = statsOf(h).cdr, u = upOf(h, id), r = rank(h, node), top = topOf(node), c = bygone(id + 'c') ? 0 : h.tree?.[id + 'c'] || 0, basic = classOf(id) === 'basic', f = h.tree?.[id + 'f'] || 0, e = h.tree?.[id + 'e'] || 0, has = storeOf(id, u), base = storeOf(id), fast = n => whole_(chargeOf(id, cdr, { need: stepsOf(id)[n] }));
    const row = (k, name, dots, now, next, on, off, less_) => `<div class="sk-up"><div><b>${esc(name)}${dots}</b><p>${esc(now)}${next ? ` <u>→ ${esc(next)}</u>` : ''}</p></div>${less_ ? `<button type="button" class="you-sq" data-down="${k}" aria-label="${esc(name + ': ' + say('sk.less'))}"><span aria-hidden="true">−</span></button>` : ''}${next ? `<button type="button" class="you-sq sk-plus" data-up="${k}" aria-label="${esc(name + ': ' + say('sk.learn'))}" ${on ? '' : 'disabled'}><span aria-hidden="true">+</span></button>` : `<i class="sk-done" aria-hidden="true">${icon('check')}</i>`}</div>`;
    const els = elementsOf(id), out = [
      basic ? '' : row(id + 'c', say('up.c'), pips(base + topUp(id, 'c'), has, base), say(isUltimate(id) ? 'up.c.save' : 'up.c.now', { n: has }), c < topUp(id, 'c') ? String(has + 1) : '', may(h, id + 'c'), 0, c),
      top > 1 ? row(node, say('up.r'), pips(top, r, earned(h, node)), what(node, r), r < top ? what(node, r + 1) : '', may(h, node), 0, h.tree?.[node]) : '',
      row(id + 'f', say('up.f'), pips(stepsOf(id).length - 1, f), say('up.f.now', { n: fast(f) }), f < topUp(id, 'f') ? fast(f + 1) : '', may(h, id + 'f'), 0, f),
      els.length ? `<div class="sk-up"><div><b>${esc(say('up.e'))}</b><p>${esc(say(e ? 'up.e.' + (id === 23 ? 'ward.' : '') + ELEMENTS[e - 1] : els.length > 1 ? 'up.e.none' : 'up.e.one.' + els[0]))}</p></div>${els.map(k => { const n = ELEMENTS.indexOf(k) + 1, on = e === n; return `<button type="button" class="you-sq sk-el is-${k}" data-el="${n}" aria-pressed="${on}" aria-label="${esc(say('up.' + k))}" ${on || may(h, id + 'e', { ...h.tree, [id + 'e']: n }) ? '' : 'disabled'}>${skillArt({ id: 0, element: k })}</button>`; }).join('')}</div>` : ''].join('');
    return `<div class="sk-head"><button type="button" class="you-back" data-do="back" aria-label="${esc(t('back'))}">${icon('back')}</button><h1>${esc(nameOf(node))}</h1><button type="button" class="sk-tree-b" data-do="branch">${esc(say('sk.tree'))}${points(h, true)}</button></div><div class="sk-ups sky-roll">${out}${freeOf(h) < 1 ? `<p class="you-small">${esc(say('sk.short'))}</p>` : ''}${news ? `<p class="sk-news" role="status">${esc(news)}</p>` : ''}</div>`;
  }
  const units = { hp: 0, guard: 0, calm: 0, start: 0 };
  const worth = (add, r) => Object.entries(add).map(([k, v]) => { const n = v * r, a = k in units ? String(Math.round(n * 10) / 10) : String(Math.round(n * 1000) / 10) + '%'; return `${say('stat.' + k)} ${k === 'cdr' ? '' : '+'}${nl(a)}`; }).join(zh ? '，' : ', ');
  const what = (key, r) => (GIFTS[key] ? worth(GIFTS[key].add, r) : of(SKILLS[key].ranks[r - 1]));
  function card(h) {
    const key = node;
    if (key === 'root') { const mine = h.spec === spec(); return `<div class="sk-card"><h1>${esc(nameOf('root'))}</h1><div class="sk-text"><p class="sk-info">${esc(say('sk.root'))}</p><p class="sk-line is-now"><small>${esc(say(mine ? 'sk.now' : 'sk.gives'))}</small><b>${esc(worth(SPECS[spec()].stats, 1))}</b></p></div><div class="sk-do"><button type="button" class="sky-bar ${mine ? '' : 'is-main'}" data-do="lesson" ${mine ? 'disabled' : ''}><span>${esc(say(mine ? 'sk.lesson' : 'sk.choose'))}</span></button></div></div>`; }
    const s = state(h, key), g = GIFTS[key], r = rank(h, key), top = topOf(key), need = needOf(key), left = !g && s === 'on' && r < top && earned(h, key) === r ? RANKS[r] - usesOf(h, +key) : 0, bought = h.tree?.[key];
    const after = g?.after && s === 'need' ? g.after : null;
    const rows = top < 2 ? '' : `${r ? `<p class="sk-line is-now" data-rank="${r}"><small>${esc(r >= top ? say('sk.rank', { n: r }) : say('sk.now'))}</small><b>${esc(what(key, r))}</b></p>` : ''}${r < top ? `<p class="sk-line is-next" data-rank="${r + 1}"><small>${esc(say('sk.rank', { n: r + 1 }))}</small><b>${esc(what(key, r + 1))}</b></p>` : ''}`;
    const main = s === 'shut' && WON_BY[key] && waiting(h) && ctx.hooks?.prize ? `<button type="button" class="sky-bar is-main" data-do="prize"><span>${esc(shutWord(key))}</span></button>` : s === 'shut' ? `<button type="button" class="sky-bar${WON_BY[key] ? ' is-long' : ''}" disabled><span>${esc(shutWord(key))}</span></button>` : after ? `<button type="button" class="sky-bar" data-node="${after}"><span>${esc(say('sk.first', { w: nameOf(after) }))}</span></button>`
      : !g ? (can(h) ? `<button type="button" class="sky-bar is-main" data-do="raise"><span>${esc(say('up.go'))}</span></button>` : `<button type="button" class="sky-bar" disabled><span>${esc(say('sk.wait'))}</span></button>`) : r >= top ? (top < 2 ? '' : `<button type="button" class="sky-bar" disabled><span>${esc(say('sk.full'))}</span></button>`) : !can(h) ? `<button type="button" class="sky-bar" disabled><span>${esc(say('sk.wait'))}</span></button>` : freeOf(h) < 1 ? `<button type="button" class="sky-bar" disabled><span>${esc(say('sk.short'))}</span></button>` : `<button type="button" class="sky-bar is-main" data-do="learn"><span>${esc(say('sk.learn'))}</span></button>`;
    return `<div class="sk-card"><h1>${esc(nameOf(key))}${tag(key)}${dots(h, key)}</h1><div class="sk-text sky-roll">${need || !g ? `<p class="sk-how">${need ? badge(key) : ''}<span>${esc([need && say('need.' + need), !g && say(storeOf(+key, upOf(h, +key)) > 1 ? 'sk.hits3' : 'sk.hits', { n: whole_(chargeOf(+key, statsOf(h).cdr, upOf(h, +key))), m: storeOf(+key, upOf(h, +key)) })].filter(Boolean).join(' · '))}</span></p>` : ''}
      <p class="sk-info">${esc(g ? say('gift.' + key) : textOf(key))}</p>${rows}${left > 0 ? `<p class="you-small">${esc(say(left === 1 ? 'sk.win1' : 'sk.win', { n: left }))}</p>` : ''}${!g && s === 'on' && ctx.hooks?.practice && ctx.hooks.fight?.()?.practice ? `<button type="button" class="sk-try" data-do="try">${esc(say('sk.try'))}</button>` : ''}${news ? `<p class="sk-news" role="status">${esc(news)}</p>` : ''}</div>
      ${`<div class="sk-do">${main}${g && bought && can(h) ? `<button type="button" class="you-sq" data-do="less" aria-label="${esc(say('sk.less'))}"><span aria-hidden="true">−</span></button>` : ''}${!g ? `<button type="button" class="you-sq" data-skill="${key}" aria-label="${esc(say('sk.look'))}">${icon('put')}</button>` : ''}</div>`}</div>`;
  }
  const branchPage = h => `<div class="sk-two"><div class="sk-side"><div class="sk-head"><button type="button" class="you-back" data-do="back" aria-label="${esc(t('back'))}">${icon('back')}</button><h1>${esc(of(SPECS[spec()].name))}</h1>${points(h, true)}</div>${tree(h)}</div>${card(h)}</div>`;

  // ------------------------------------------------------------ the example on the stage
  const without = (h, key) => { const tree = { ...h.tree }; delete tree[key]; return { ...h, tree }; };
  function example(key, { was = 0, sound = true } = {}) {
    const h = H(), k = seen(h), G = stage(); if (!G?.ready) return;
    if (key === 'root') { const id = 'root.' + branch, n = asKind(h, k), other = { ...n, spec: -1 }; G.show(id, { stats: statsOf({ ...n, spec: spec() }), bare: plain(other), rank: 1, sound, chip: worth(SPECS[spec()].stats, 1).replace(/^.*?(\+)/, '+').split(/[,，] ?[^0-9]/)[0] }); return; }
    const own = kindsFor(key), use = own.includes(k) ? k : own.find(q => bestOf(h, q)) || own[0], g = GIFTS[key], y = asKind(h, use, needOf(key) === 'shield'), r = rank(h, key), top = topOf(key), next = Math.min(top, r + 1);
    if (g) { const to = Math.max(1, was ? r : next); G.show(key, { stats: statsOf({ ...y, tree: { ...y.tree, [key]: to } }), bare: statsOf(without(y, key)), rank: to, sound }); return; }
    const at = Math.max(1, r); G.show(key, { stats: statsOf(y), bare: statsOf(y), rank: was ? r : at, next: !was && state(h, key) === 'on' && next > at ? next : 0, was, sound });
  }
  const plain = h => { const s = statsOf({ ...h, spec: 0 }); for (const [k, v] of Object.entries(SPECS[0].stats)) s[k] -= v; return s; }; // you without any lesson
  const stand = () => { const h = H(); ctx.figure({ stats: statsOf(asKind(h, seen(h))), focus: null, hold: true, soon: view === 'home' ? ofClass(cls).filter(id => opens(h, id)) : [] }); };
  // a list with more below fades out at the bottom
  const fade = sheet => { for (const e of sheet?.querySelectorAll?.('.sky-roll') || []) e.classList.toggle('is-more', e.scrollHeight - e.scrollTop - e.clientHeight > 6); }; let tick = 0;

  // ------------------------------------------------------------ doing
  const act = async f => { if (busy) return; busy = true; news = ''; try { await f(); } finally { busy = false; ctx.again(); } };
  const learn = () => act(async () => {
    const h = H(), key = node, was = rank(h, key); if (!upable(h, key) || !await ctx.send({ tree: more(h, key) })) return;
    fresh = key; shining = 'more'; audio.play?.('gem'); setTimeout(() => audio.play?.('check'), 130); stage()?.shine?.(HUE[branch]); example(key, { was: was || 1, sound: false });
  });
  const take = tree => act(async () => { // what hung on it goes along, and the page says so
    const h = H(), gone = Object.keys(h.tree || {}).filter(q => !(q in tree) && String(q) !== String(node) && (GIFTS[q] || SKILLS[q])); if (!await ctx.send({ tree })) return;
    shining = 'less'; audio.play?.('fold'); if (branch && gone.length) news = say('sk.also', { w: gone.map(nameOf).join(zh ? '、' : ', ') }); if (branch) example(node, { sound: false });
  });
  const store = (k, three) => { const h = H(), all = keep(three, setFor(h, setOf(h, k))); return ctx.send(can(h) ? { kit: k, skills: all } : { skills: all }); };
  const improve = (key, tree, up) => act(async () => { const h = H(); if (!can(h) || judge(h, tree) || !await ctx.send({ tree })) return; shining = up ? 'more' : 'less'; audio.play?.(up ? 'gem' : 'fold'); if (up) stage()?.shine?.(HUE[branch]); example(node, { sound: up && key.endsWith('e') }); });
  const place = id => act(async () => { const h = H(), k = seen(h); if (!can(h) && k !== held(h) || plays(h).includes(id) && classOf(id) === rolesOf(plays(h))[plays(h).indexOf(id)] || lockOf(h, id)) return; if (await store(k, fill(plays(h), id))) { audio.play?.('check'); shining = 'put'; news = say('sk.put.ok', { w: nameOf(id) }); } });
  const takeOut = id => act(async () => { const h = H(), k = seen(h), n = instead(h, id), now = plays(h), i = now.indexOf(id); if (!n || i < 0 || !can(h) && k !== held(h)) return; if (await store(k, inOrder(now.map((q, j) => (j === i ? n : q))))) { audio.play?.('fold'); news = say('sk.instead', { w: nameOf(n) }); } });
  function goTo(key) { const b = key && branchOf(key); if (!b) return; branch = b.id; node = GIFTS[key] ? key : String(key); if (SPELLS[key]) cls = classOf(+key); }

  return {
    html() { dress(); const h = H(); return view === 'tree' ? branchPage(h) : view === 'up' && SPELLS[node] && state(h, node) === 'on' ? rows(h) : view === 'roots' ? roots(h) : (view === 'detail' || view === 'up') && SPELLS[node] ? detail(h) : home(h); },
    around: () => `<div class="sk-over"><button type="button" class="sky-round is-plain sk-again" data-do="again" aria-label="${esc(say('sk.again'))}" ${stage()?.playing ? '' : 'hidden'}>${icon('again')}</button></div>`,
    after(sheet, root) { sheet.classList.toggle('is-branch', view === 'tree'); shining = fresh = null; fade(sheet); if (moved) { moved = false; sheet.querySelector('.sk-node[aria-pressed=true]')?.focus({ preventScroll: true }); } if (H().v == null && !asked) { asked = true; ctx.send({ enter: true })?.then?.(ok => { if (ok) ctx.again(); }); } },
    tap(d) {
      const h = H(), was = sure; sure = false; if (d.do !== 'less') news = '';
      if (d.up) { improve(d.up, more(h, d.up), true); return false; }
      if (d.down) { improve(d.down, less(h, d.down), false); return false; }
      if (d.el) { const k = node + 'e', n = +d.el, off = h.tree?.[k] === n; improve(k, off ? less(h, k) : { ...h.tree, [k]: n }, !off); return false; }
      if (d.branch) { go('tree', { branch: d.branch }); const L = cells(branch).map(c => String(c.key)); node = L.find(q => state(h, q) === 'on') || L[0]; audio.play?.('tap'); example(node); return true; }
      if (d.node) { node = d.node; audio.play?.('tap'); example(node); return true; }
      if (d.skill || d.choose) { const id = +(d.skill || d.choose); go('detail'); goTo(id); audio.play?.('tap'); example(node); return true; }
      if (d.four != null) { cls = CLASSES[+d.four]; view = 'home'; trail = []; branch = node = null; audio.play?.('tap'); stand(); return true; }
      if (d.arm) { ctx.go('you', { place: 'weapon', kind: d.arm }); return false; }
      if (d.set != null) { const i = +d.set, k = seen(h); act(async () => { if (await ctx.send({ load: i })) { audio.play?.('check'); } }); return false; }
      switch (d.do) {
        case 'back': this.back(); audio.play?.('tap'); return true;
        case 'again': stage()?.again?.(); return false;
        case 'raise': go('up'); audio.play?.('tap'); return true;
        case 'tree': go('roots', { branch: null }); audio.play?.('tap'); stand(); return true;
        case 'branch': go('tree'); audio.play?.('tap'); return true;
        case 'learn': learn(); return false;
        case 'less': take(less(h, node)); return false;
        case 'all': if (was) { take({}); return false; } sure = true; audio.play?.('tap'); return true;
        case 'put': place(+node); return false;
        case 'out': takeOut(+node); return false;
        case 'film': ctx.hooks.film(+node); return false; // VESPER: in the tap itself
        case 'prize': ctx.hooks.prize(); return false;
        case 'try': audio.play?.('check'); ctx.hooks.practice(); return false;
        case 'lesson': act(async () => { if (await ctx.send({ spec: spec() })) { audio.play?.('check'); stage()?.shine?.(HUE[branch]); } }); return false;
      }
      return false;
    },
    back() { const was = trail.pop(); if (!was) return false; ({ view, cls, branch, node } = was); news = ''; if (view === 'home' || view === 'roots') stand(); else example(node, { sound: false }); return true; },
    open(f) { view = 'home'; trail = []; branch = node = null; sure = false; news = ''; cls = 'basic'; look = f?.kind || null; stage()?.warm?.(); const key = f?.skill || f?.gift; if (GIFTS[key]) { go('roots'); go('tree'); goTo(key); example(node, { sound: false }); } else if (SPELLS[key]) { go('detail'); goTo(key); trail[0].cls = cls; example(node, { sound: false }); } else if (GRID[f?.branch]) { go('roots'); this.tap({ branch: f.branch }); } else { const h = H(), now = plays(h); cls = CLASSES.find(c => !now.some(id => classOf(id) === c) && has(h, c)) || cls; stand(); } },
    leave() { stage()?.stop?.(); view = 'home'; trail = []; branch = node = null; sure = false; news = ''; },
    changed() { if (view === 'home' || view === 'roots') stand(); },
    // the rank that plays at this moment lights up on the card
    frame(dt, sheet, root) {
      if (++tick % 8 === 0) fade(sheet);
      const G = stage(); if (!G) return; const r = G.playing ? G.rankNow ?? 0 : 0; if (r !== this.lit && sheet) { this.lit = r; for (const e of sheet.querySelectorAll('[data-rank]')) e.classList.toggle('is-playing', +e.dataset.rank === r); }
      const b = root?.querySelector?.('.sk-again'), on = !!G.playing; if (b && b.hidden === on) b.hidden = !on; if (b) b.classList.toggle('is-calling', !!G.resting);
    },
    // arrows and the cross of a controller walk over the signs of the tree. false: the book finds the next button itself
    move(x, y) {
      if (view !== 'tree') return false; const L = [{ key: 'root', x: ROOT[0], y: ROOT[1] }, ...cells(branch)], a = L.find(c => String(c.key) === String(node)); if (!a) return false;
      const far = c => { const dx = c.x - a.x, dy = (c.y - a.y) * .8, on = dx * x + dy * y; return on > 6 ? on + Math.abs(dx * y - dy * x) * 2.2 : Infinity; }, b = L.reduce((m, c) => (far(c) < far(m) ? c : m), a); if (b === a) return false; node = String(b.key); moved = true; news = ''; audio.play?.('tap'); example(node); return true;
    },
    wide: () => 'two', view: () => view + cls, dot: () => { const h = H(); return can(h) && freeOf(h) > 0 && BRANCHES.some(b => b.gifts.some(k => upable(h, k)) || b.spells.some(k => upable(h, k) || state(h, k) === 'on' && (may(h, k + 'c') || may(h, k + 'f')))); }, warm() { stage()?.warm?.(); },
    get branch() { return branch; }, get node() { return node; }, get view_() { return view; }, get cls() { return cls; }, get kind() { return look; }, get busy() { return busy; },
  };
}
