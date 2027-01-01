// ECHO ISLES, the party on the screen: one small card (an invitation, or "catch up?"), and one quiet line under the line of the quest: a dot, a name, a land for every friend.
//   createFace({ ui, root, word }) -> { card(o | null), line(rows), place(), el, dispose() }     o: { key, title, sub, yes, no, answer(true | false) }     rows: [{ color, name, text, off }]
const CSS = `.cr-line{position:absolute;left:calc(var(--l) - 1px);top:0;display:block;max-width:min(200px,52vw);padding:3px 10px 3px 8px!important;border-radius:12px;text-align:left;color:#fff7e2;background:linear-gradient(90deg,rgba(16,38,58,.56),rgba(16,38,58,.3))!important;pointer-events:auto;cursor:pointer;opacity:.9;-webkit-tap-highlight-color:transparent}.cr-line[hidden]{display:none}.cr-line::after{content:"";position:absolute;inset:-3px -8px -10px}
.cr-line span{display:flex;align-items:center;gap:6px;min-height:19px;white-space:nowrap}.cr-line i,.cr-dot{flex:none;width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1.5px #fffaea}.cr-line b{font:600 12.5px/1.25 var(--sans);overflow:hidden;text-overflow:ellipsis}.cr-line small{font:500 11.5px/1.25 var(--sans);color:#cfe6f0;overflow:hidden;text-overflow:ellipsis}.cr-line .is-off{opacity:.6}
.cr-layer{position:absolute;inset:0;pointer-events:none;z-index:4}.cr-card{position:absolute;left:50%;top:0;transform:translateX(-50%);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px 12px;box-sizing:border-box;width:max-content;max-width:min(330px,calc(100vw - 28px));padding:11px 14px 12px;border-radius:18px;text-align:center;color:#fff8e6;background:rgba(18,46,66,.94);box-shadow:0 0 0 1px rgba(236,205,132,.8),0 8px 26px rgba(8,22,44,.35);pointer-events:auto;animation:cr-in .35s ease}@keyframes cr-in{0%{opacity:0;transform:translate(-50%,-8px)}}
.cr-card b{flex:1 1 100%;font:600 16.5px/1.25 var(--serif)}.cr-card p{flex:1 1 100%;margin:0 0 4px;font:500 13px/1.3 var(--sans);color:#cfe6f0;text-wrap:balance}.sky .cr-card button{min-height:44px;min-width:96px;padding:0 16px;border-radius:22px;font:600 15px/1 var(--sans);color:var(--ivory);background:rgba(255,255,255,.14)}.sky .cr-card .cr-yes{background:var(--jade2)}.cr-card button:active{transform:scale(.96)}
.sky:not([data-view=play]) .cr-layer,.is-quiet .cr-layer,.rt-live .cr-layer,.is-ride .cr-layer,.is-chat .cr-card,.is-quiet .cr-line,.rt-live .cr-line,.is-ride .cr-line,.is-song .cr-line,.sky.is-deep .cr-line{display:none}.sky:has(.sky-bag.is-on) .cr-line,.sky:has(.cr-got>*) .cr-line{opacity:0;pointer-events:none}@media (orientation:portrait){.sky:has(.on-pop:not([hidden])) .cr-line,.sky:has(.on-pop:not([hidden])) .cr-card{visibility:hidden}}
@media (orientation:landscape) and (max-height:389px){.cr-line{display:flex;gap:10px;max-width:min(214px,46vw)}.cr-line small{display:none}}
.on-row .cr-dot{margin:0 9px 0 6px;width:12px;height:12px}.sky .on-go.cr-in{background:rgba(255,243,210,.2)}.sky .on-go.cr-in[disabled]{opacity:.65}.sky .cr-row .on-go{max-width:124px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sky .cr-leave{display:block;min-height:40px;margin:0 0 4px 5px;padding:0 4px;color:#cfe6f0;font:500 13.5px/1 var(--sans);text-decoration:underline;text-underline-offset:3px}
@media (prefers-reduced-motion:reduce){.cr-card{animation:none}}`;
export function createFace({ ui, root, open }) {
  const doc = root.ownerDocument, win = doc.defaultView, css = doc.createElement('style'); css.textContent = CSS; doc.head.append(css);
  const mk = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const line = mk('button', 'cr-line'); line.hidden = true; line.onclick = () => open(); (root.querySelector('.sky-hud') || root).append(line); const layer = ui.layer('cr-layer'); let card = null, shown = '', was = '', top = -1, high = -1;
  const rect = q => { const e = root.querySelector(q), r = e?.getBoundingClientRect(); return r?.width ? r : null; }, size = () => root.getBoundingClientRect();
  function place() { // under the line of the quest; the card under both on a phone that stands up, in the middle at the top on one that lies
    if (line.hidden && !card) return; const o = size(), quest = rect('.qu-line:not([hidden])') || rect('.sky-mini:not([hidden])'), y = Math.round((quest ? quest.bottom : o.top + 52) - o.top + 4); if (!line.hidden && y !== top) { top = y; line.style.top = y + 'px'; }
    if (!card) return; const up = win.innerHeight > win.innerWidth, under = Math.max(0, ...['.cr-line:not([hidden])', '.qu-line:not([hidden])', '.sky-mini:not([hidden])', '.sky-wish.is-on', '.sky-near.is-on'].map(q => (rect(q)?.bottom ?? 0) - o.top)), c = up ? Math.round(under + 10) : 54; if (c !== high) { high = c; card.style.top = c + 'px'; }
    if (!up) { const l = Math.max(0, (rect('.qu-line:not([hidden])') || rect('.sky-mini:not([hidden])') || { right: 0 }).right - o.left), r = (rect('.on-btn') || { left: o.right }).left - o.left, x = Math.round((l + r) / 2), b = Math.min(330, r - l - 20); if (card.X !== x || card.B !== b) { card.X = x; card.B = b; card.style.left = x + 'px'; card.style.maxWidth = b + 'px'; } }
    else if (card.X) { card.X = card.B = 0; card.style.left = card.style.maxWidth = ''; }
  }
  return {
    mk, place, get el() { return card; }, get bar() { return line; },
    card(o) {
      const k = o?.key || ''; if (k === shown) return; shown = k; card?.remove(); card = null; high = -1; if (!o) return; card = mk('div', 'cr-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', o.title); const yes = mk('button', 'cr-yes', o.yes), no = mk('button', 'cr-no', o.no); let done = false;
      const say = v => { if (done) return; done = true; o.answer(v); }; yes.onclick = () => say(true); no.onclick = () => say(false); card.append(mk('b', '', o.title), mk('p', '', o.sub), no, yes); layer.append(card); place();
    },
    line(rows) {
      const k = JSON.stringify(rows); if (k === was) return; was = k; line.hidden = !rows.length; top = -1; line.replaceChildren(...rows.map(r => { const e = mk('span', r.off ? 'is-off' : ''), i = mk('i'); i.style.background = r.color; e.append(i, mk('b', '', r.name), mk('small', '', r.text)); return e; })); line.setAttribute('aria-label', rows.map(r => `${r.name}, ${r.text}`).join('; ')); place();
    },
    dispose() { card?.remove(); line.remove(); layer.remove(); css.remove(); },
  };
}
