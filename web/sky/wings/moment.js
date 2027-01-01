// PRINCESS WINGS: the moment you get them. You saved her, everything is quiet, you stand still: they unfold on your back for the first time, with their name and one
// button to wear them. No film, no other lens, the game goes on: walk on and nothing is lost, they lie with your clothes. Once for every pair; who saved her long ago gets it too.
//   const M = createMoment(X)   X: main.js need_ and { quiet(): nothing else goes on }     M.look(dt) now and then     M.on   M.dispose()
import { WING_ID, wingsOf } from './list.js';
import { esc } from '../ui.js';
const CALM = 1.2, AFTER = 9, LONG = 14; // s: so long quiet first · so long after a film, her own words come before it · then the card goes by itself
const CSS = `.wg-card{position:absolute;z-index:40;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translate(-50%,14px);opacity:0;transition:opacity .4s,transform .4s;pointer-events:none;display:flex;align-items:center;gap:14px;max-width:min(430px,calc(100vw - 24px));padding:9px 10px 9px 18px;border-radius:26px;background:linear-gradient(100deg,#123a5cf0,#1d5f8cf0);box-shadow:0 0 0 1.5px #bfe8ff80,0 0 34px #8fdcff66;color:#f4fcff}
.wg-card.is-on{opacity:1;transform:translate(-50%,0);pointer-events:auto}.wg-card b{display:block;font:600 17px/1.25 var(--sans);white-space:nowrap}.wg-card small{display:block;font:500 13px/1.3 var(--sans);opacity:.86;white-space:nowrap}
.sky .wg-card button{min-height:44px;padding:6px 16px;border-radius:22px;font:600 15px/1.2 var(--sans);color:#0e3350;background:#eafaff;white-space:nowrap}.sky .wg-card button.is-later{background:none;color:#e3f6ff;padding:6px 8px;margin-left:-6px}
.sky-book.is-on~.wg-card{opacity:0;pointer-events:none}
.wg-card.is-up{bottom:auto;top:max(14px,env(safe-area-inset-top))}
@media (orientation:portrait){.wg-card,.wg-card.is-up{bottom:auto;top:max(168px,calc(env(safe-area-inset-top) + 150px));gap:8px;padding-left:14px}.wg-card>div{min-width:0}.wg-card small{white-space:normal}.sky .wg-card button{padding:6px 12px;flex:none}.sky .wg-card button.is-later{padding:6px;margin-left:-4px}}`;
const WORDS = { from: n => [`${n[0]} gives you her wings`, `${n[1]}把她的翅膀送给你`], wear: ['Wear them', '戴上'], later: ['Later', '以后'], there: ['They are with your clothes, beside the umbrellas', '在你的衣服里，伞的旁边'] };
export function createMoment(X) {
  const { store, save, w, you, ui, root, p, lang, quiet, parts } = X, of = l => l[lang === 'zh' ? 1 : 0]; let still = 0, wait = 0, on = null, gone = false, sheet = null;
  const racing = () => !!parts.resto?.skyrace?.phase, back = () => { const f = parts.resto?.skyrace?.phase; if (!f || f === 'pick' /* only its card is open: nobody has dressed you yet */) w.people.dress(you, save.look); }; // the ring race has its own card, and lends you wings or takes them off itself
  const fresh = () => wingsOf(store.state).find(id => !save.told('wing.' + id));
  function look(dt) { if (on?.box && !on.done && (save.look.wing === on.id || racing())) return close(false, true); /* put on in your clothes meanwhile: nothing to ask */ if (on?.box) on.box.classList.toggle('is-up', !!parts.snow?.asks); /* a question of two answers has that place */ if (gone || on || racing()) return; if (parts.rose?.conductor?.scene /* ROSE: first the films, then `Quest complete` */ || parts.snow?.film || parts.snow?.asks || parts.snow?.tea?.busy /* you sit at her tea table */) wait = AFTER; else wait = parts.quest?.card ? Math.max(wait, 1) : wait - dt; /* never on top of `Quest complete`; that card waits for this one too (main.js) */ still = quiet() ? still + dt : 0; if (wait > 0 || still < CALM) return; const id = fresh(); if (id) open(id); }
  async function open(id) {
    const q = WING_ID[id], o = on = { id, box: null, t: 0, done: false }; w.people.dress(you, { ...save.look, wing: id }); for (let i = 0; i < 40 && !gone && !you.wings; i++) await new Promise(r => setTimeout(r, 100));
    if (gone || on !== o) return; if (!you.wings || !quiet() || racing()) { on = null; still = 0; back(); return; } // not now: it comes again
    save.tell('wing.' + id); you.wings.first = true; X.audio.play?.('wings_glide'); X.audio.play?.('gem', { vol: .5 }); w.fx.burst?.('frost', you.root.position.x, you.root.position.y + 1.2, you.root.position.z, { n: 34 });
    if (!sheet) { sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); }
    const b = o.box = document.createElement('div'); b.className = 'wg-card'; b.setAttribute('role', 'status'); b.innerHTML = `<div><b>${esc(of(q.name))}</b><small>${esc(of(WORDS.from(q.from)))}</small></div><button type="button" data-do="wear">${esc(of(WORDS.wear))}</button><button type="button" class="is-later" data-do="later">${esc(of(WORDS.later))}</button>`;
    for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) b.addEventListener(k, e => e.stopPropagation(), { passive: true }); b.onclick = e => { e.stopPropagation(); const d = e.target.closest('button')?.dataset.do; if (d) close(d === 'wear'); }; root.append(b); requestAnimationFrame(() => b.classList.add('is-on')); o.clock = setTimeout(() => close(false, true), LONG * 1000);
  }
  function close(wear, quietly = false) {
    const o = on; if (!o || o.done || !o.box) return; o.done = true; clearTimeout(o.clock); const b = o.box; b.classList.remove('is-on'); setTimeout(() => b.remove(), 450); if (you.wings) you.wings.first = false; X.audio.play?.(wear ? 'pick' : 'wings_fold'); if (wear) save.setLook({ wing: o.id }); else if (!quietly) ui.say(of(WORDS.there), { icon: 'person', ms: 3800 });
    setTimeout(() => { on = null; if (!gone) back(); }, wear ? 0 : 900); // folded first, then your umbrella again
  }
  return { look, open, close, get on() { return !!on; }, dispose() { gone = true; clearTimeout(on?.clock); on?.box?.remove(); sheet?.remove(); } };
}
