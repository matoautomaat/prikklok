// WOLKENTUIN: the quest on the screen. Two things and no more: a card of three seconds when a big story begins, turns or ends (it takes no finger and no
// camera), and one small line under the map: the title and the step you are at. A tap on the line opens the book at that quest (book_quest.js), the arrow
// folds it to its sign and back. While it is there the older hint at the top (ui.js: wish) is quiet. Never two lines: with more stories open it is the one of the place where you are, or the one you chose in the book; and a
// story only says that it begins when its line is the one, so nobody gets a row of cards.
// What the quests are and which step is now: rules/quests.js. Nothing here is kept but "this card was shown" and "I hid this line".
//   createQuest({ ui, t, store, save, me, land, area(), calm(), hide() }) -> { update(dt), now: the quest in the line or null, card: is one shown, dispose() }
//     calm() true: you stand in the world and nobody fights, asks or plays a film     hide() true: indoors, on a ride, in a mini-game
import { QUESTS, cardOf, contextOf, lineOf, questAt } from './rules/quests.js';
import { SIGNS } from './quest_sign.js';

const CSS = `.qu-line{position:absolute;left:calc(var(--l) - 4px);top:calc(var(--t) + var(--mini,0px) + 3px);display:flex;align-items:stretch;max-width:min(232px,52vw);min-height:44px;border:0;border-radius:15px;text-align:left;color:#fff7e2;background:linear-gradient(90deg,rgba(16,38,58,.8),rgba(16,38,58,.66));pointer-events:auto;opacity:.9;transition:opacity .4s ease,transform .4s ease;-webkit-tap-highlight-color:transparent}
.qu-line[hidden]{display:none}.qu-line button{appearance:none;display:flex;align-items:center;gap:7px;margin:0;border:0;color:inherit;text-align:left;background:none!important;cursor:pointer;-webkit-tap-highlight-color:transparent}.qu-main{min-width:44px;padding:3px 0 4px 6px!important}.qu-fold{flex:none;justify-content:center;width:36px;padding:0!important}.qu-line .qu-fold svg{width:14px;height:14px;color:#d9f1fb}.qu-line.is-fold span,.qu-line.is-fold .qu-fold{display:none}.qu-line.is-fold .qu-main{justify-content:center;padding:0!important}.qu-line svg{width:22px;height:22px;flex:none;color:#bfeaff}.qu-line span{display:block;min-width:0}.qu-line b{display:block;font:600 11.5px/1.25 var(--sans);color:#d9f1fb;text-shadow:0 1px 2px rgba(8,26,38,.7);letter-spacing:.01em}.qu-line em{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:500 13.5px/1.22 var(--serif);font-style:normal;text-shadow:0 1px 2px rgba(8,26,38,.7)}
.qu-line small{display:block;font:700 12px/1.3 var(--sans);color:#ffd873;text-shadow:0 1px 2px rgba(8,26,38,.8)}.qu-line small:empty{display:none}.qu-line em i{font:600 11.5px/1 var(--sans);color:#eccd84;white-space:nowrap}.qu-line.is-new{animation:qu-new 1.6s ease}@keyframes qu-new{0%{transform:translateX(-14px);opacity:0}45%{transform:none;opacity:1;background-color:rgba(120,205,240,.5)}100%{opacity:.9}}
.sky:has(.sky-bag.is-on) .qu-line,.sky:has(.cr-got>*) .qu-line,.sky:has(.rt-won.on) .qu-line,.sky.is-deep .qu-line{opacity:0;pointer-events:none}
.sky:has(.qu-line:not([hidden])) .sky-wish,.sky:has(.qu-card) .sky-wish{opacity:0!important;visibility:hidden} /* one hint on the screen: while a quest has its line, the older one at the top is quiet */
.qu-card{position:absolute;inset:0;z-index:4;display:grid;place-items:start center;padding-top:max(17vh,calc(var(--t) + 44px));pointer-events:none}
.qu-card div{position:relative;display:flex;flex-direction:column;align-items:center;min-width:236px;max-width:min(400px,calc(100vw - 48px));padding:26px 34px 15px;box-sizing:border-box;text-align:center;color:#fff8e6;border-radius:18px;background:radial-gradient(120% 130% at 50% 0,rgba(44,104,140,.93),rgba(16,40,74,.93) 72%);box-shadow:0 0 0 1px rgba(236,205,132,.95),0 0 0 4px rgba(16,40,74,.6),0 0 0 5px rgba(236,205,132,.42),0 14px 40px rgba(8,22,44,.42);opacity:0;animation:qu-in 3.4s cubic-bezier(.2,.8,.25,1) both}
.qu-card svg{position:absolute;top:-25px;width:50px;height:50px;padding:8px;box-sizing:border-box;border-radius:50%;color:#dff6ff;background:#1b4a72;box-shadow:0 0 0 1.5px #eccd84,0 3px 12px rgba(8,22,44,.4)}.qu-card small{font:600 12px/1.3 var(--sans);letter-spacing:.09em;color:#eccd84}.qu-card b{margin-top:3px;font:600 24px/1.25 var(--serif)}.qu-card i{width:112px;height:1px;margin-top:9px;background:linear-gradient(90deg,transparent,#eccd84,transparent)}
@keyframes qu-in{0%{opacity:0;transform:translateY(-14px) scale(.96)}13%{opacity:1;transform:none}84%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-7px)}}@keyframes qu-fade{0%,100%{opacity:0}13%,84%{opacity:1}}
@media (orientation:portrait) and (max-width:620px){.qu-line{max-width:min(236px,68vw)}} /* every step in full; the older hint above it is quiet here, so the line never has to move for it */
@media (prefers-reduced-motion:reduce){.qu-card div{animation-name:qu-fade}.qu-line.is-new{animation:none}}
.sky.is-quiet .qu-card,.sky:has(.sky-book.is-on) .qu-card,.sky:has(.rt-won.on) .qu-line{visibility:hidden}`;
const REST = { begin: 9, free: 5, end: 4 }, SHOWN = 3400; // calm seconds before a card comes: first you look round, or hear what she says

export function createQuest(X) {
  const { ui, t, store, save, calm, hide } = X, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), doc = ui.root.ownerDocument, told = k => save.told(k), of = l => esc(t.of(l));
  const css = doc.createElement('style'); css.textContent = CSS; doc.head.append(css);
  const line = doc.createElement('div'); line.className = 'qu-line'; line.hidden = true; line.innerHTML = `<button type="button" class="qu-main"></button><button type="button" class="qu-fold" aria-label="${of(['Fold away', '收起来'])}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8 10 13"/></svg></button>`; ui.root.querySelector('.sky-hud').append(line);
  const main = line.firstChild, fold = on => { line.classList.toggle('is-fold', on); if (on) delete main.dataset.do; else main.dataset.do = 'quest'; const s = main.querySelector('em')?.textContent; if (on && s) main.setAttribute('aria-label', s); else main.removeAttribute('aria-label'); };
  line.addEventListener('click', e => { const on = !!save.settings.foldquest, shut = e.target.closest('.qu-fold'); if (on || shut) { e.stopPropagation(); save.set({ foldquest: !on }); fold(!on); X.audio?.play?.('tap'); } });
  let wait = 0, still = 0, was = '', now = null, card = null, clock = 0, gone = false, away = '';
  const ctx = () => contextOf({ store, save, land: X.land, area: X.area?.() });
  function show(q, l, v) { // the card: only to look at
    card?.remove(); const e = card = ui.layer('qu-card'); e.setAttribute('role', 'status'); e.innerHTML = `<div>${SIGNS[q.sign]}<small>${of(v.moment === 'end' ? ['QUEST COMPLETE', '任务完成'] : v.moment === 'begin' ? ['NEW QUEST', '新任务'] : ['QUEST', '任务'])}</small><b>${of(l)}</b><i></i></div>`;
    X.audio?.play?.(v.moment === 'end' ? 'finish' : 'find'); clearTimeout(clock); clock = setTimeout(() => { e.remove(); if (card === e) { card = null; wait = still = 0; /* and a next one only after a rest */ } }, SHOWN);
  }
  function look() {
    const c = ctx(), at = lineOf(c, { hidden: save.settings.noquest, first: save.settings.firstquest }), l = QUESTS.map(q => [q, questAt(q, c)]).filter(o => o[1]), quiet = calm() && !hide(); if (!quiet) still = 0;
    for (const [q, v] of l) { const k = cardOf(q, v, told); if (!k) continue; if (k.card && v.moment === 'begin' && at?.[0] !== q) continue; /* not its turn yet */ if (!k.card) { for (const s of [...k.skip, k.key]) save.tell(s); continue; } if (card || still < REST[v.moment] || ui.root.querySelector('.rt-won.on') /* first what you won */) continue; for (const s of k.skip) save.tell(s); save.tell(k.key); show(q, k.card, v); }
    now = at && told(`qu.${at[0].id}.begin`) ? at[1] : null; const key = now && !hide() && !card ? `${now.id}.${now.n}.${now.hard}` : ''; line.hidden = !key;
    if (key && key !== was) { was = key; const [q, v] = at, s = v.steps[v.n]; main.innerHTML = `${SIGNS[q.sign]}<span><b>${of(q.title)}</b><em>${of(s.text)}${now.hard ? ` <i>${of([`Level ${now.hard}`, `${now.hard}级`])}</i>` : ''}</em><small></small></span>`; away = ''; main.dataset.v = q.id; fold(!!save.settings.foldquest); line.classList.remove('is-new'); void line.offsetWidth; line.classList.add('is-new'); }
    if (key) { const k = X.far?.() || ''; if (k !== away) { away = k; main.querySelector('small').textContent = k; } }
  }
  return {
    get now() { return now; }, get card() { return !!card; },
    update(dt) { still += dt; if (gone || (wait -= dt) > 0) return; wait = .5; look(); },
    dispose() { gone = true; clearTimeout(clock); card?.remove(); line.remove(); css.remove(); },
  };
}
