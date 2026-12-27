// WOLKENTUIN: the page of the quests in the book: every big story you know, its steps, the done ones ticked, the present one with its hint. A step that is still
// to come is only a line of dots: you find out by yourself. You come here from the line under the map or from the page of the map.
//   createQuests(ctx) -> a page of book.js: { html(), after, tap(data), open(id), leave, changed }     hasQuests(store, save) -> is there something to read
import { QUESTS, contextOf, lineOf, questAt } from './rules/quests.js';
import { SIGNS } from './quest_sign.js';
import { esc } from '../ui.js';
const CSS = `.qb{display:block}.qb-h{display:flex;align-items:center;gap:10px}.qb-h svg{width:38px;height:38px;padding:7px;box-sizing:border-box;border-radius:50%;flex:none;color:#e6f8ff;background:#1b4a72;box-shadow:0 0 0 1.5px #c7a35a}.qb-h h1{margin:0}.qb ol{list-style:none;margin:10px 0 6px;padding:0}.qb li{display:grid;grid-template-columns:26px 1fr;gap:2px 8px;padding:6px 0;color:#7d8b86;font:500 16px/1.3 var(--serif)}.qb li i{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #c9bd9d;font:700 12px/1 var(--sans);color:#fff}
.qb li.is-done i{background:var(--jade);box-shadow:none}.qb li.is-now{color:var(--ink);font-weight:600}.qb li.is-now i{box-shadow:inset 0 0 0 2px #c7a35a;background:#fff3cf}.qb li small{grid-column:2;font:400 14.5px/1.4 var(--serif);color:#5d6f6c}.qb-end{margin:4px 0;font:500 15px/1.4 var(--serif);color:var(--jade)}.qb-first{appearance:none;min-height:44px;margin:0 0 8px;padding:8px 16px;border:1px solid #c7a35a;border-radius:14px;background:#fff3cf;color:var(--ink);font:500 15px/1.2 var(--serif);cursor:pointer}`;
const known = (store, save, at = {}) => { const c = contextOf({ store, save, ...at }); return QUESTS.map(q => [q, questAt(q, c)]).filter(([q, v]) => v && (v.all || save.told(`qu.${q.id}.begin`))); };
export const hasQuests = (store, save) => known(store, save).length > 0;
export function createQuests(ctx) {
  const { store, save, t, audio } = ctx, of = l => esc(t.of(l)); let first = null;
  if (!document.getElementById('qb-css')) { const e = document.createElement('style'); e.id = 'qb-css'; e.textContent = CSS; document.head.append(e); }
  const here = () => ({ land: ctx.hooks?.land, area: ctx.hooks?.area?.() }), line = () => lineOf(contextOf({ store, save, ...here() }), { hidden: save.settings.noquest, first: save.settings.firstquest })?.[0].id; let now = '';
  const one = ([q, v]) => { const shown = !save.settings.noquest.includes(q.id); return `<section class="qb" data-q="${q.id}"><div class="qb-h">${SIGNS[q.sign]}<h1>${of(q.title)}</h1></div><ol>${v.steps.map(s => `<li class="${s.done ? 'is-done' : s.now ? 'is-now' : ''}"><i>${s.done ? '✓' : ''}</i><span>${s.done || s.now ? of(s.text) : '· · ·'}</span>${s.sub ? `<small>${of(s.sub)}</small>` : ''}</li>`).join('')}</ol>
    ${v.all ? `<p class="qb-end">${of(q.cards.end)}</p>` : `<label class="sky-line"><span>${of(['Show under the map', '在地图下面显示'])}</span><input type="checkbox" role="switch" data-quest="${q.id}" ${shown ? 'checked' : ''}><i class="sky-switch"></i></label>${shown && now !== q.id ? `<button type="button" class="qb-first" data-first="${q.id}">${of(['Show this one now', '现在显示这个'])}</button>` : ''}`}${q.id === 'hidden' && v.steps.some(s => s.done) ? `<button type="button" class="qb-first" data-story>${of(['Read your story book', '看看故事书'])}</button>` : ''}</section>`; };
  return {
    html() { now = line(); const l = known(store, save, here()).sort((a, b) => (b[0].id === first) - (a[0].id === first) || a[1].all - b[1].all) /* what is over comes last */; return `<div class="sky-roll">${l.map(one).join('') || `<p class="sky-empty">${of(['No quest yet.', '还没有任务。'])}</p>`}</div>`; },
    after(sheet) { for (const e of sheet.querySelectorAll('[data-quest]')) e.onchange = () => { const id = e.dataset.quest, l = save.settings.noquest.filter(k => k !== id); save.set({ noquest: e.checked ? l : [...l, id] }); ctx.again(); audio.play?.('tap'); }; for (const e of sheet.querySelectorAll('[data-first]')) e.onclick = () => { save.set({ firstquest: e.dataset.first }); ctx.again(); audio.play?.('tap'); }; },
    tap: () => false, open(id) { first = id; }, leave() {}, changed() { ctx.figure({ stats: null }); },
  };
}
