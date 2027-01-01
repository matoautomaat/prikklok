// The first time the book opens its pages still have to come. Until then an empty page stands there at once, with a cross that works.
//   const wait = bookWait(ui, t)   wait.gone: closed by the player   wait.away()
const CSS = `.bk-wait{position:absolute;inset:0;z-index:8;pointer-events:auto;background:linear-gradient(rgba(196,222,232,.94),rgba(240,240,226,.94));animation:bk-wait .16s ease-out}
.bk-wait .sky-paper{pointer-events:auto;align-items:center;justify-content:center}.bk-wait .sky-shut{pointer-events:auto}
.bk-wait .sky-paws i{animation:bk-step 1.4s ease-in-out infinite;animation-delay:calc(var(--i)*.14s)}
@keyframes bk-wait{from{opacity:.3}}@keyframes bk-step{0%,70%,100%{opacity:.14}25%{opacity:.9}}
@media (prefers-reduced-motion:reduce){.bk-wait,.bk-wait .sky-paws i{animation:none}.bk-wait .sky-paws i{opacity:.5}}`;
export function bookWait(ui, t) {
  const root = ui.root, doc = root.ownerDocument, e = doc.createElement('div'); e.className = 'bk-wait'; e.setAttribute('role', 'status'); e.setAttribute('aria-label', t('book'));
  e.innerHTML = `<style>${CSS}</style><div class="sky-sheet"><section class="sky-paper"><p class="sky-paws" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i style="--i:${i}">${ui.icon('paw')}</i>`).join('')}</p></section></div><button type="button" class="sky-round is-plain sky-shut">${ui.icon('close')}</button>`;
  const api = { gone: false, away() { e.remove(); }, shut() { api.gone = true; e.remove(); } }, x = e.querySelector('button'); x.setAttribute('aria-label', t('close')); x.onclick = api.shut;
  root.insertBefore(e, root.querySelector(':scope > .sky-cloud')); return api;
}
