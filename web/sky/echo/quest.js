// WOLKENTUIN: the quest on the screen. Two things and no more: a card of three seconds when a big story begins, turns or ends (it takes no finger and no
// camera), and one small line under the map: the title and the step you are at. A tap on the line opens the book at that quest (book_quest.js).
// What the quests are and which step is now: rules/quests.js. Nothing here is kept but "this card was shown" and "I hid this line".
//   createQuest({ ui, t, store, save, me, calm(), hide() }) -> { update(dt), now: the quest in the line or null, card: is one shown, dispose() }
//     far(): what the marker says, the metres and the land when it is another one (quest_mark.js)
//     near(): the small thing to do close by, [the word of texts.js, its values], or null     here: the key of this land     later: the big story waits, the line says the near thing first     seek(id): the player opened its page in the book: then it goes first, with the marker, until the next visit
//     area(): which part of this land (rules/quests.js: here)
//     calm() true: you stand in the world and nobody fights, asks or plays a film     hide() true: indoors, on a ride, in a mini-game
import { SPEAKS } from './tales/clear.js';
import { QUESTS, cardOf, contextOf, lineOf } from './rules/quests.js'; import { questAt } from './quest_ask.js';
import { SIGNS } from './quest_sign.js';

// THE BIG STORY WAITS: until you are this strong the thing close by stands first, and the story small under it (no level: its foes stand close to yours). Not in the land of the story itself: who goes there gets the whole line and the marker.
export const LATER = { snow: { below: 12, steps: ['seek', 'foe'], land: 'peak' } };
export const waits = (v, level, here) => { const q = v && LATER[v.id]; return !!q && level < q.below && q.steps.includes(v.steps[v.n]?.id) && here !== q.land; };
export const alsoSays = title => [`Also: ${title[0]}`, `还有：${title[1]}`];
const SHORT = { 'wish.nest': ['Help out: {n}', '去帮忙：{n}'], 'wish.any': ['Meet someone new close by', '附近有新面孔'] }; // the line is one line
const CSS = `.qu-line{position:absolute;left:calc(var(--l) - 4px);top:calc(var(--t) + var(--mini,0px) + 3px);display:flex;align-items:center;gap:7px;max-width:min(214px,46vw);min-height:44px;padding:3px 11px 4px 6px!important;border:0;border-radius:15px;text-align:left;color:#fff7e2;background:linear-gradient(90deg,rgba(16,38,58,.68),rgba(16,38,58,.5))!important;pointer-events:auto;cursor:pointer;opacity:.9;transition:opacity .4s ease,transform .4s ease;-webkit-tap-highlight-color:transparent}
.qu-line[hidden]{display:none}.qu-line svg{width:22px;height:22px;flex:none;color:#bfeaff}.qu-line span{display:block;min-width:0}.qu-line b{display:block;font:600 11.5px/1.25 var(--sans);color:#d9f1fb;text-shadow:0 1px 2px rgba(8,26,38,.7);letter-spacing:.01em}.qu-line em{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:500 13.5px/1.22 var(--serif);font-style:normal;text-shadow:0 1px 2px rgba(8,26,38,.7)}.qu-line em i{font:600 11.5px/1 var(--sans);color:#eccd84;white-space:nowrap}.qu-line small{display:block;font:700 12px/1.3 var(--sans);color:#ffd873;text-shadow:0 1px 2px rgba(8,26,38,.8)}.qu-line small:empty{display:none}
.qu-line.is-later{max-width:min(284px,46vw)}.qu-line.is-later b{font:600 14px/1.3 var(--serif);color:#fff7e2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.qu-line.is-later em{display:block;font:500 11px/1.35 var(--sans);color:#cfe6f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qu-line.is-new{animation:qu-new 1.6s ease}@keyframes qu-new{0%{transform:translateX(-14px);opacity:0}45%{transform:none;opacity:1;background-color:rgba(120,205,240,.5)}100%{opacity:.9}}
.sky:has(.sky-bag.is-on) .qu-line,.sky:has(.cr-got>*) .qu-line,.sky.is-deep .qu-line{opacity:0;pointer-events:none}
.qu-card{position:absolute;inset:0;z-index:4;display:grid;place-items:start center;padding-top:max(17vh,calc(var(--t) + 44px));pointer-events:none}
.qu-card div{position:relative;display:flex;flex-direction:column;align-items:center;min-width:236px;max-width:min(400px,calc(100vw - 48px));padding:26px 34px 15px;box-sizing:border-box;text-align:center;color:#fff8e6;border-radius:18px;background:radial-gradient(120% 130% at 50% 0,rgba(44,104,140,.93),rgba(16,40,74,.93) 72%);box-shadow:0 0 0 1px rgba(236,205,132,.95),0 0 0 4px rgba(16,40,74,.6),0 0 0 5px rgba(236,205,132,.42),0 14px 40px rgba(8,22,44,.42);opacity:0;animation:qu-in 3.4s cubic-bezier(.2,.8,.25,1) both}
.qu-card svg{position:absolute;top:-25px;width:50px;height:50px;padding:8px;box-sizing:border-box;border-radius:50%;color:#dff6ff;background:#1b4a72;box-shadow:0 0 0 1.5px #eccd84,0 3px 12px rgba(8,22,44,.4)}.qu-card small{font:600 12px/1.3 var(--sans);letter-spacing:.09em;color:#eccd84}.qu-card b{margin-top:3px;font:600 24px/1.25 var(--serif)}.qu-card i{width:112px;height:1px;margin-top:9px;background:linear-gradient(90deg,transparent,#eccd84,transparent)}
@keyframes qu-in{0%{opacity:0;transform:translateY(-14px) scale(.96)}13%{opacity:1;transform:none}84%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-7px)}}@keyframes qu-fade{0%,100%{opacity:0}13%,84%{opacity:1}}
@media (orientation:portrait) and (max-width:620px){.qu-line{max-width:min(236px,61vw);transition:top .3s ease,opacity .25s ease}.qu-line.is-later{max-width:min(284px,calc(100vw - 2 * var(--l)))}.sky:has(.sky-wish.is-on) .qu-line{top:calc(var(--t) + var(--mini,0px) + 21px)}} /* a hint above it can be three lines high */
@media (prefers-reduced-motion:reduce){.qu-card div{animation-name:qu-fade}.qu-line.is-new{animation:none}}
.sky.is-quiet .qu-card,.sky:has(.sky-book.is-on) .qu-card,.sky:has(.on-pop:not([hidden])) .qu-card{visibility:hidden}@media (orientation:portrait){.sky:has(.on-pop:not([hidden])) .qu-line{visibility:hidden}.sky:has(.qu-card) .sky-say{top:calc(max(17vh,var(--t) + 44px) + 146px)}} /* a message that comes while the card is there stands under it */`;
const REST = { begin: 9, free: 5, end: 4 }, SHOWN = 3400, HOLD = 12; // calm seconds before a card comes: first you look round, or hear what she says

export function createQuest(X) {
  const { ui, t, store, save, calm, hide } = X, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), doc = ui.root.ownerDocument, told = k => save.told(k), of = l => esc(t.of(l));
  const css = doc.createElement('style'); css.textContent = CSS; doc.head.append(css);
  const line = doc.createElement('button'); line.type = 'button'; line.className = 'qu-line'; line.dataset.do = 'quest'; line.hidden = true; ui.root.querySelector('.sky-hud').append(line);
  let wait = 0, still = 0, age = 0, from = null, was = '', now = null, later = false, sought = null, card = null, clock = 0, gone = false, away = ''; const marks = new Map(); // of every quest what you did, to know which one you moved last
  const ctx = () => contextOf({ store, save, land: X.here, area: X.area?.() });
  function show(q, l, v) { // the card: only to look at
    card?.remove(); const e = card = ui.layer('qu-card'); e.setAttribute('role', 'status'); e.innerHTML = `<div>${SIGNS[q.sign]}<small>${of(v.moment === 'end' ? ['QUEST COMPLETE', '任务完成'] : v.moment === 'begin' ? ['NEW QUEST', '新任务'] : ['QUEST', '任务'])}</small><b>${of(l)}</b><i></i></div>`;
    X.audio?.play?.(v.moment === 'end' ? 'finish' : 'find'); clearTimeout(clock); clock = setTimeout(() => { e.remove(); if (card === e) { card = null; wait = still = 0; /* and a next one only after a rest */ } }, SHOWN);
  }
  function look() {
    const c = ctx(), l = QUESTS.map(q => [q, questAt(q, c)]).filter(o => o[1]), quiet = calm() && !hide(); if (!quiet) { still = 0; from = null; }
    for (const [q, v] of l) { const m = marks.get(q.id); marks.set(q.id, v.mark); if (m !== undefined && m !== v.mark && v.begun && save.settings.lastquest !== q.id) save.set({ lastquest: q.id }); } const last = save.settings.lastquest, shown = l.filter(([q]) => !save.settings.noquest.includes(q.id)), first = lineOf(shown, c, { sought, last }); for (const [q, v] of first?.[0].modest ? [first, ...l.filter(o => o !== first)] /* the one of this land is told first */ : l) { const k = cardOf(q, v, told); if (!k) continue; if (k.card && q.modest && v.moment === 'begin' && first?.[0] !== q) continue; /* not its turn yet */ if (!k.card) { for (const s of [...k.skip, k.key]) save.tell(s); continue; } if (card || still < REST[v.moment] || ui.root.querySelector('.rt-won.on') /* first what you won */) continue; if (ui.root.querySelector(`.sky-say.is-on, ${SPEAKS}`)) { from ??= age; if (age - from < HOLD) continue; } /* a message, and what somebody is saying, go first; but who talks on and on does not keep it from you */ from = null; for (const s of k.skip) save.tell(s); save.tell(k.key); show(q, k.card, v); }
    const at = lineOf(shown.filter(([q]) => told(`qu.${q.id}.begin`)), c, { sought, last }); /* the one you chose in the book, the one of this land, the one you are in */ now = at?.[1] ?? null; later = now?.id !== sought && waits(now, c.level, X.here); const near = later ? X.near?.() : null, said = near ? SHORT[near[0]] ? t.of(SHORT[near[0]]).replace('{n}', near[1]?.n ?? '') : t(...near) : '', key = now && !hide() && !card ? `${now.id}.${now.n}.${now.hard}.${now.day ? '' : now.steps[now.n].text[0]}${later ? '.later.' + said : ''}` : ''; if (line.hidden !== !key) line.hidden = !key; if (line.classList.contains('is-later') !== !!later) line.classList.toggle('is-later', !!later); /* only when it changes: every write makes the phone put the page together again */
    if (key && key !== was) { was = key; const [q, v] = at, s = v.day || v.steps[v.n]; line.innerHTML = later ? `${SIGNS[q.sign]}<span><b>${said ? esc(said) : of(q.title)}</b><em>${of(said ? alsoSays(q.title) : s.text)}</em><small></small></span>` : `${SIGNS[q.sign]}<span><b>${of(q.title)}</b><em>${of(s.text)}${now.hard ? ` <i>${of([`Level ${now.hard}`, `${now.hard}级`])}</i>` : ''}</em><small></small></span>`; away = ''; line.dataset.v = q.id; line.classList.remove('is-new'); void line.offsetWidth; line.classList.add('is-new'); }
    if (key && !later) { const k = now.day ? t.of(now.day.left) : X.far?.() || ''; if (k !== away) { away = k; line.querySelector('small').textContent = k; } }
  }
  return {
    get now() { return now; }, get later() { return later; }, seek(id) { sought = id; wait = 0; }, get card() { return !!card; },
    update(dt) { still += dt; age += dt; if (gone || (wait -= dt) > 0) return; wait = .5; look(); },
    dispose() { gone = true; clearTimeout(clock); card?.remove(); line.remove(); css.remove(); },
  };
}
