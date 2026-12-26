// WOLKENTUIN: the story book. One page for every hidden princess you found: a drawing and a few lines. A page you did not find is only paper:
// no name, no hint (only the snow quest has one, HINT), no count to fill. Made of plain elements; the drawings are fetched when you look at them.
//   const S = createStory({ ui, t, store, told, audio });   S.open('apple')  S.close()
import { TALES, isDone } from '../rules/tales.js';
import { WORDS } from '../snow/texts.js';
export const HINT = { ice: WORDS.hint_book }; // the one empty page that says where to look: her story has no place of its own on the map
const CSS = `.st-v{position:absolute;inset:0;z-index:7;display:grid;place-items:center;background:rgba(38,32,52,.42);opacity:0;transition:opacity .25s;pointer-events:auto;touch-action:none}.st-v.is-on{opacity:1}
.st-p{position:relative;width:min(400px,calc(100vw - 28px));max-height:calc(100% - 28px);padding:14px 16px 12px;border-radius:14px;background:#fbf4e2;color:#43364a;box-shadow:0 14px 44px rgba(20,14,40,.4),inset 0 0 0 1px #d9c79c,inset 0 0 0 5px #fbf4e2,inset 0 0 0 6px #e6d7b2;transform:translateY(16px) rotate(-.6deg);transition:transform .35s cubic-bezier(.2,.9,.3,1.2);text-align:center;font-family:var(--serif,serif);box-sizing:border-box}
.st-v.is-on .st-p{transform:none}.st-i{display:block;width:100%;aspect-ratio:4/3;border-radius:8px;object-fit:cover;background:#f1e6c9}.st-e{display:grid;place-items:center;width:100%;aspect-ratio:4/3;border-radius:8px;background:repeating-linear-gradient(#f4ead0 0 22px,#ecdfbd 22px 23px)}
.st-p h2{margin:10px 0 0;font:600 20px/1.25 var(--serif,serif)}.st-p small{display:block;margin:1px 0 6px;font:500 13.5px/1.3 var(--serif,serif);color:#9a7f55}.st-p p{margin:0 4px 4px;font:400 15.5px/1.45 var(--serif,serif);min-height:4.3em}
.st-n{display:flex;align-items:center;justify-content:space-between}.st-n button,.st-x{width:44px;height:44px;border:0;border-radius:50%;background:#43364a12;color:inherit;font:600 20px/1 var(--sans,sans-serif);cursor:pointer;-webkit-tap-highlight-color:transparent}.st-n button:disabled{opacity:.25}.st-x{position:absolute;right:10px;top:10px;background:#fbf4e2e0;z-index:1}.st-n span{font:500 13px/1 var(--sans,sans-serif);color:#9a7f55}
@media (max-height:480px){.st-p{width:min(640px,calc(100vw - 120px));display:grid;grid-template-columns:46% 1fr;grid-template-rows:auto auto 1fr auto;column-gap:16px;text-align:left}.st-i,.st-e{grid-row:1/5;height:100%;max-height:min(300px,calc(100vh - 60px))}.st-p h2{margin-top:6px;padding-right:44px}.st-p p{margin:0}}`;
export const pagesOf = (tales, told) => TALES.map(q => ({ id: q.id, got: isDone(tales, q.id, told) }));
export function createStory({ ui, t, store, told, audio, root = null }) {
  let view = null, css = null, i = 0; const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), pages = () => pagesOf(store.state.tales, told);
  function draw() {
    const P = pages(), q = TALES[i], got = P[i].got; view.innerHTML = `<div class="st-p" role="dialog" aria-label="${esc(t('tl.book'))}"><button type="button" class="st-x" data-x aria-label="${esc(t('close'))}">✕</button>${got ? `<img class="st-i" alt="" src="${new URL(`../../assets/tales/${q.id}.webp`, import.meta.url).href}"><h2>${esc(t.of(q.title))}</h2><small>${esc(t.of(q.who))}</small><p>${esc(t.of(q.text))}</p>` : '<div class="st-e"></div><h2>&nbsp;</h2><small>&nbsp;</small><p>' + (HINT[q.id] ? esc(t.of(HINT[q.id])) : '&nbsp;') + '</p>'}
      <div class="st-n"><button type="button" data-d="-1" ${i ? '' : 'disabled'} aria-label="${esc(t('tl.prev'))}">‹</button><span>${i + 1}</span><button type="button" data-d="1" ${i < TALES.length - 1 ? '' : 'disabled'} aria-label="${esc(t('tl.next'))}">›</button></div></div>`;
  }
  const tap = e => { e.stopPropagation(); const b = e.target.closest('button'), d = +b?.dataset.d || 0; if (d) { i = Math.max(0, Math.min(TALES.length - 1, i + d)); audio?.play?.('fold'); draw(); } else if (b || e.target === view) close(); };
  function open(id) { if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.append(css); } view?.remove(); i = Math.max(0, id ? TALES.findIndex(q => q.id === id) : pages().findIndex(q => q.got)); view = root ? root.appendChild(document.createElement('div')) : ui.layer(''); view.classList.add('st-v'); for (const k of ['pointerdown', 'touchstart']) view.addEventListener(k, e => e.stopPropagation()); view.addEventListener('click', tap); draw(); requestAnimationFrame(() => view?.classList.add('is-on')); audio?.play?.('fold'); }
  function close() { const v = view; view = null; if (!v) return; v.classList.remove('is-on'); v.style.pointerEvents = 'none'; setTimeout(() => v.remove(), 260); }
  return { open, close, get on() { return !!view; } };
}
