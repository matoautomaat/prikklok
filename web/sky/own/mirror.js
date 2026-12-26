// ECHO ISLES, your own hero: the mirror. It stands in the book, on the page about you, and is also what the mirror at the wharf opens. You see yourself on the left, large, while you choose;
// nothing is kept until you press Keep, and Back puts you as you were. One step back at a time, or straight to the last one you kept.
//   const M = createMirror({ t, icon, esc, save, show, turn, light, audio, again })
//   M.row()     the two buttons on the page about you: one of the drawn figures, or your own        M.html()  the mirror itself, while M.on
//   M.tap(d)    a button was pressed (its data-…) -> true: draw the page again                     M.leave() the page or the book closes: what was not kept is gone
//   show(record | null)  puts it on, not yet kept     turn(angle)  which side you see     light('day' | 'lantern')
import { badge } from './badge.js';
import { PARTS, KEYS, WORDS, HAIR, SKIN, TONE, IRIS, STARTS, cleanOwn, sameOwn } from './record.js';

const T = { figure: ['Figure', '人物'], own: ['My own hero', '我的英雄'], change: ['Change', '修改'], start: ['Start', '开始'], undo: ['Undo', '撤销'], last: ['Last kept', '上次保存'], back: ['Back', '返回'], keep: ['Keep', '保存'], front: ['Front', '正面'], side: ['Side', '侧面'], behind: ['Behind', '背面'], day: ['Daylight', '日光'], lantern: ['Lantern', '灯笼'], look: ['Look', '样子'], face: ['Face', '脸'], hint: ['Your clothes stay as they are.', '衣服不会改变。'] };
export const PAGES = [['start', []], ['hair', ['hair', 'tone']], ['skin', ['skin', 'dots', 'scar']], ['eye', ['eye', 'iris', 'brow']], ['nose', ['nose', 'jaw']], ['mouth', ['mouth', 'beard']], ['build', ['build']]];
const COLOUR = { skin: SKIN, tone: TONE, iris: IRIS }, SIDES = { front: 0.0, side: 1.45, behind: Math.PI }, MOST = 40;

export function createMirror({ t, icon, esc, save, show, turn, light, audio, again }) {
  const zh = t.lang === 'zh' ? 1 : 0, w = k => (Array.isArray(k) ? k : T[k])[zh], of = (k, i) => (k === 'hair' ? HAIR[i].slice(1) : WORDS[k]?.[i]); let on = false, page = 'start', now = null, steps = [], side = 'front', lit = 'day';
  const worn = () => !!save.look.own && save.look.who !== 'masker', put = o => { now = o; show(o); };
  function open() { on = true; steps = []; page = 'start'; side = 'front'; lit = 'day'; put(cleanOwn(save.look.own) || cleanOwn(save.kept) || { ...STARTS[0] }); if (save.look.own || save.kept) page = 'hair'; turn(SIDES.front, page !== 'build'); }
  function change(o) { if (sameOwn(o, now)) return false; steps.push(now); if (steps.length > MOST) steps.shift(); put(o); return true; }
  function leave(kept) { if (!on) return; on = false; if (lit !== 'day') light('day'); lit = 'day'; if (!kept) show(save.look.own || null); now = null; steps = []; }
  function row() {
    const own = worn(); return `<div class="oh-row"><div class="sky-two sky-seg" role="radiogroup"><button type="button" role="radio" data-own="off" aria-checked="${!own}">${esc(w('figure'))}</button><button type="button" role="radio" data-own="on" aria-checked="${own}">${esc(w('own'))}</button></div>${own || save.kept ? `<button type="button" class="oh-pen" data-own="open">${esc(w('change'))}</button>` : ''}</div>`;
  }
  const chip = (k, i) => { const c = COLOUR[k], [name] = [c ? `${w(PARTS[k][1])} ${i + 1}` : w(of(k, i))]; return c ? `<button type="button" role="radio" class="sky-dot" data-part="${k}" data-v="${i}" aria-checked="${now[k] === i}" aria-label="${esc(name)}" style="--a:${c[i]};--b:${c[i]}"><i></i></button>` : `<button type="button" role="radio" class="oh-chip" data-part="${k}" data-v="${i}" aria-checked="${now[k] === i}">${esc(name)}</button>`; };
  const part = k => `<h2>${esc(w(PARTS[k][1]))}</h2><div class="${COLOUR[k] ? 'sky-dots' : 'oh-chips'}" role="radiogroup" aria-label="${esc(w(PARTS[k][1]))}">${Array.from({ length: PARTS[k][0] }, (_, i) => chip(k, i)).join('')}</div>`;
  const starts = () => `<h2>${esc(w('hint'))}</h2><div class="oh-starts" role="radiogroup">${STARTS.map((s, i) => `<button type="button" role="radio" data-begin="${i}" aria-checked="${sameOwn(s, now)}" aria-label="${esc(w(HAIR[s.hair].slice(1)))}">${badge(s)}<span>${esc(w(HAIR[s.hair].slice(1)))}</span></button>`).join('')}</div>`;
  function html() {
    const last = cleanOwn(save.kept), views = Object.keys(SIDES).map(k => `<button type="button" data-side="${k}" aria-pressed="${side === k}">${esc(w(k))}</button>`).join('');
    return `<div class="oh"><div class="oh-views">${views}<button type="button" data-lit aria-pressed="${lit === 'lantern'}">${esc(w(lit === 'day' ? 'lantern' : 'day'))}</button></div>
      <div class="oh-tabs" role="tablist">${PAGES.map(([k]) => `<button type="button" role="tab" data-mirror="${k}" aria-selected="${page === k}">${esc(k === 'start' ? w('start') : w(PARTS[k][1]))}</button>`).join('')}</div>
      <div class="sky-roll oh-page">${page === 'start' ? starts() : PAGES.find(p => p[0] === page)[1].map(part).join('')}</div>
      <div class="oh-end"><button type="button" data-own="undo" ${steps.length ? '' : 'disabled'}>${esc(w('undo'))}</button><button type="button" data-own="last" ${last && !sameOwn(last, now) ? '' : 'disabled'}>${esc(w('last'))}</button><button type="button" data-own="back">${esc(w('back'))}</button><button type="button" class="is-main" data-own="keep">${esc(w('keep'))}</button></div></div>`;
  }
  function tap(d) {
    if (d.own) {
      if (d.own === 'off') { if (!save.look.own) return false; save.setLook({ own: null }); show(null); }
      else if (d.own === 'on') { if (worn()) return false; if (save.look.who === 'masker') save.setLook({ who: 'lan' }); /* he never takes off his mask */ if (save.kept) { save.setLook({ own: save.kept }); show(save.kept); } else open(); }
      else if (d.own === 'open') { if (save.look.who === 'masker') save.setLook({ who: 'lan' }); open(); }
      else if (!on) return false;
      else if (d.own === 'undo') { if (!steps.length) return false; put(steps.pop()); }
      else if (d.own === 'last') { const l = cleanOwn(save.kept); if (!l || !change(l)) return false; }
      else if (d.own === 'back') leave();
      else if (d.own === 'keep') { const o = now; save.keep(o); leave(true); show(o); audio?.('check'); return true; }
      audio?.('tap'); return true;
    }
    if (!on) return false;
    if (d.mirror) { page = PAGES.some(p => p[0] === d.mirror) ? d.mirror : page; turn(SIDES[side], page !== 'build'); }
    else if (d.side) { side = d.side in SIDES ? d.side : 'front'; turn(SIDES[side], page !== 'build'); }
    else if ('lit' in d) { lit = lit === 'day' ? 'lantern' : 'day'; light(lit); }
    else if (d.begin) change({ ...STARTS[+d.begin] || STARTS[0] });
    else if (d.part && KEYS.includes(d.part)) change(cleanOwn({ ...now, [d.part]: +d.v }));
    else return false; audio?.('tap'); return true;
  }
  return { row, html, tap, open() { if (!on) open(); again?.(); }, leave, get on() { return on; }, get close() { return on && page !== 'build'; }, get now() { return now; } };
}
