// WOLKENTUIN: the door of the game. One refused file out of five hundred must never leave somebody before an empty screen (403 or 503 of the server, a line
// that falls away): the same loading picture stands there at once, the file is asked for again after a short wait, and after a few times there is one button.
//   start(o)                     the same as start() of main.js, which it fetches; it needs nothing else, so it stands when nothing else came
//   script(() => import('./x.js'), { tries, live })   an import() that asks again when the file did not come. A fault inside the file is thrown at once
//   rest(n, after)               the wait before the next time: 1, 2, 4, 8 s, or what the server asks for (retry-after), never more than half a minute
//   refused(status)              worth asking again: 403, 408, 425, 429 and everything from 500 on. A file that is not there (404) is not
export const MOST = 30, TRIES = 4;
export const refused = s => [403, 408, 425, 429].includes(s) || s >= 500;
export const pause = (n, after = 0) => Math.min(MOST, Math.max(2 ** (n - 1), +after || 0)) * 1000 * (1 + .15 * Math.random()); // a little apart: twenty files do not come back at the same moment
export const rest = (n, after) => new Promise(ok => setTimeout(ok, pause(n, after)));
export const lost = e => /failed to fetch|importing a module|error loading|load failed|network/i.test(e?.message || ''); // Chrome, Safari, Firefox: the file did not come
export async function script(get, { tries = TRIES, live = () => true, wait = rest } = {}) { for (let n = 1; ; n++) try { return await get(); } catch (e) { if (!lost(e) || n >= tries || !live()) throw e; await wait(n); if (!live()) throw e; } }

const here = f => new URL(f, import.meta.url).href;
const PAW = '<svg viewBox="0 0 32 32" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M16 15.500c-4 0-7 3.600-7 7 0 2.400 1.700 3.500 3.700 3.500 1.300 0 2-.7 3.300-.7s2 .7 3.300.7c2 0 3.700-1.100 3.700-3.500 0-3.400-3-7-7-7Z"/><path d="M7 12.200a2 2.700 0 1 0 .01 0M12.600 6.400a2 2.900 0 1 0 .01 0M19.400 6.400a2 2.900 0 1 0 .01 0M25 12.200a2 2.700 0 1 0 .01 0"/></svg>';
function curtain(root, zh) { // the loading picture of ui.js, with its own colours for when sky.css is the file that did not come
  const e = root.ownerDocument.createElement('div'); e.className = 'sky sky-door'; e.style.cssText = 'position:fixed;inset:0;z-index:1';
  e.innerHTML = `<div class="sky-view sky-load is-on" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;visibility:visible;opacity:1;transition:none;text-align:center;color:#33504f;background:linear-gradient(#cfe3ea,#f7f0df 62%,#fbf6e8)"><div><p class="sky-paws" aria-hidden="true" style="display:flex;gap:15px;justify-content:center">${`<i>${PAW}</i>`.repeat(7)}</p><p data-line role="status"></p><p class="sky-retry" hidden><button type="button" class="sky-link" data-do="retry" style="min-height:44px;padding:0 20px;pointer-events:auto">${zh ? '再试一次' : 'Try again'}</button></p></div></div>`; root.append(e);
  const line = e.querySelector('[data-line]'), box = e.querySelector('.sky-retry'); e.querySelector('.sky-paws i').classList.add('is-on');
  return { e, busy() { line.textContent = zh ? '云正在散开' : 'The clouds are opening'; box.hidden = true; }, ask: () => new Promise(ok => { line.textContent = zh ? '加载有点慢' : 'Loading takes a while'; box.hidden = false; box.firstChild.onclick = ok; }) };
}
// sky.css is asked for by the page or by the staff app, and brings others along (@import). When it, or one of those, did not come it is asked for again here.
// Without sky.css itself nothing can be seen: then the button. A smaller one that keeps staying away does not hold up the game
async function styles(doc, live) {
  /* one that was refused is there, but empty; of one whose line fell away the rules cannot even be read */ const rules = s => { try { return [...s?.cssRules || []]; } catch { return []; } }, mine = () => [...doc.styleSheets].map(s => (/\/sky\/sky\.css/.test(s.href || '') ? rules(s) : [])).filter(l => l.length), whole = () => mine().some(l => l.every(r => !('styleSheet' in r) || rules(r.styleSheet).length)); for (let i = 0; i < 30 && !whole(); i++) await new Promise(ok => setTimeout(ok, 100));
  if (!whole()) await script(() => new Promise((ok, no) => { const l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = here('./sky.css'); l.onload = l.onerror = () => { if (whole()) return ok(); if (!l.sheet) l.remove(); no(new Error('failed to fetch sky.css')); }; doc.head.append(l); }), { live }).catch(e => { if (!mine().length) throw e; });
}
export async function start(o) {
  const { root } = o, doc = root.ownerDocument, d = curtain(root, /^zh/.test(o.lang || '')), live = () => d.e.isConnected; let asked = false; d.busy();
  for (;;) try {
    const [m] = await Promise.all([script(() => import('./main.js'), { live }), styles(doc, live)]); if (!live()) throw new Error('sky: closed'); // back to the app meanwhile
    const game = m.start(o); d.e.remove(); return game; // from here on it has its own loading picture, and its own way to get up again (again.js)
  } catch (e) {
    if (!live()) { d.e.remove(); throw e; } if (!lost(e)) { d.e.remove(); throw e; } console.warn('sky: the door', e.message);
    // Some browsers remember that a script did not come, then only a fresh page helps. Only after a tap, and only when the server answers again
    if (asked && await fetch(here('./main.js'), { method: 'HEAD', cache: 'no-store' }).then(r => r.ok, () => false)) { doc.defaultView.location.reload(); return new Promise(() => {}); }
    await d.ask(); asked = true; d.busy();
  }
}
