// A controller in the menus: the cross or the left stick goes from button to button, A presses, B or Start closes.
// In the field View opens your things, or puts on what lies on the card after a win. It looks by itself, a few times a
// second and only while a controller is connected; nothing here touches a fight (controller.js) or walking (input.js).
export const EVERY = 50, REPEAT = [9, 3]; // ms between two looks; looks before a held direction repeats, and between repeats
const A = 0, B = 1, LEFT = 4, RIGHT = 5, VIEW = 8, START = 9, WAYS = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] };
const PAGES = ['.st-pause:not([hidden])', '.sky-view.is-on:not(.sky-load)'], PRESS = 'button:not(:disabled),select:not(:disabled),a[href],summary,input:not(:disabled)';

// Which of these places comes next in a direction. from, spots: { x, y } middles. -> its number, or -1
export function next(from, spots, [dx, dy]) {
  let best = -1, low = Infinity;
  spots.forEach((s, i) => {
    const x = s.x - from.x, y = s.y - from.y, along = x * dx + y * dy, aside = Math.abs(x * dy) + Math.abs(y * dx);
    if (along < 4) return; const cost = along + aside * 2.2; if (cost < low) { low = cost; best = i; }
  });
  return best;
}
// What the hand asks, from the raw controller: a direction once, then again while it is held; a button when it is let go,
// so that A does not also jump and B does not also slide the moment the page is gone.
export function createHand() {
  let way = '', n = 0; const down = new Set(), old = new Set(); // old: pressed before this page was there, so letting go says nothing
  const read = g => {
    const on = i => !!(g?.buttons[i]?.pressed), ax = g?.axes[0] || 0, ay = g?.axes[1] || 0, out = { way: null, up: [] };
    const k = Object.keys(WAYS).find(i => on(+i)) || (Math.max(Math.abs(ax), Math.abs(ay)) < .55 ? '' : Math.abs(ax) > Math.abs(ay) ? ax > 0 ? '15' : '14' : ay > 0 ? '13' : '12');
    if (k !== way) { way = k; n = 0; if (k) out.way = WAYS[k]; } else if (k && ++n >= REPEAT[0] && (n - REPEAT[0]) % REPEAT[1] === 0) out.way = WAYS[k];
    for (const i of [A, B, LEFT, RIGHT, VIEW, START]) if (on(i)) down.add(i); else { const mine = !old.delete(i); if (down.delete(i) && mine) out.up.push(i); }
    return out;
  };
  read.fresh = () => { for (const i of down) old.add(i); };
  return read;
}
// open(): your things. free(): in the field, nothing open and no fight.
export function createPadMenu({ root, open, free }) {
  const win = root.ownerDocument.defaultView, read = createHand(); let timer = 0, page = null, at = null;
  const pad = () => { try { return Array.from(win.navigator.getGamepads?.() || []).find(p => p?.connected); } catch { return null; } };
  const middle = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const list = () => [...page.querySelectorAll(PRESS)].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden');
  function to(e) { at?.classList.remove('is-aimed'); at = e || null; if (!at) return; at.classList.add('is-aimed'); at.focus?.({ preventScroll: true }); at.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
  const same = (e, l) => e?.dataset?.rt && l.find(q => q.dataset.rt === e.dataset.rt) || null; // the page was drawn again after a press
  function look() {
    const g = pad(); if (!g) return; const q = read(g), was = page;
    page = PAGES.map(s => root.querySelector(s)).find(e => e?.offsetWidth) || null;
    if (page !== was) { to(null); read.fresh(); if (page) return; } // the Start that opened a page does not close it again
    if (!page) { if (q.up.includes(VIEW) && free()) { root.classList.add('is-pad'); const b = root.querySelector('.rt-won.on .rt-won-wear:not(:disabled)'); b ? b.click() : open(); } return; }
    for (const [i, by] of [[LEFT, -1], [RIGHT, 1]]) if (q.up.includes(i)) page.dispatchEvent(new win.CustomEvent('sky-step', { detail: by })); // BAG: the signs of the book
    if (q.up.includes(B) && !page.dispatchEvent(new win.CustomEvent('sky-back', { cancelable: true }))) return; // BAG: one step back first
    if (q.up.includes(B) || q.up.includes(START)) { (page.querySelector('.rt-close,[data-do=close]') || page.querySelector('[data-do=back],[data-do=exit],[data-p=back]'))?.click(); return; }
    const l = list(); if (!l.length) return;
    if (at && !at.isConnected) { const e = root.ownerDocument.activeElement; to(same(at, l) || (page.contains(e) && e !== page ? e : null)); } // BAG: the book keeps the place itself
    if (q.way) { root.classList.add('is-pad'); if (!at) to(l.find(e => e.matches('.active,.is-main')) || l.find(e => e.closest('.sky-paper')) || l[0]); else { const i = next(middle(at), l.map(middle), q.way); if (i >= 0) to(l[i]); else page.querySelector('main,.sky-roll')?.scrollBy?.({ top: q.way[1] * 120 }); } }
    if (q.up.includes(A) && at) { const e = at; if (e.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new win.Event('change', { bubbles: true })); } else e.click(); }
  }
  const start = () => { if (!timer) timer = win.setInterval(look, EVERY); }, stop = () => { if (!pad()) { win.clearInterval(timer); timer = 0; to(null); } };
  win.addEventListener('gamepadconnected', start); win.addEventListener('gamepaddisconnected', stop); if (pad()) start();
  return { look, dispose() { win.clearInterval(timer); win.removeEventListener('gamepadconnected', start); win.removeEventListener('gamepaddisconnected', stop); to(null); } };
}
