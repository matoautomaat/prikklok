// A second finger may press a button too. A browser only makes a "click" of the first finger on the glass: whoever walks with the left thumb
// and taps Ride, the book, Pause, the shield or "Aandoen" on the card with the right one got nothing. The whole walking screen has one (main.js), the fight
// has its own (combat/interface.js): a press belongs to the innermost of them. The buttons of a fight (data-rt-key) listen to the finger itself and are left alone.
// It lands on what the finger touched, not on the button round it: a story page closes on its dark edge and not on its words.
// The click we make is a real one (detail 1): a button that listens to the finger as well takes a click without detail for a keyboard, and would do it twice.
export const FAR = 14, TWICE = 600; // px a finger may slip on a button; ms in which a late click of the browser itself no longer counts
export const TAPS = 'button:not([data-rt-key]), [role="button"]:not([data-rt-key]), a[href], summary, [data-do], [data-tap]'; // data-tap: no button, and still something to tap
const boxes = new Set();

// soon: when the click comes. The walking screen gives setTimeout: like the browser's own it must come after every pointerup, or a recipe you held (book_make.js) is made once more.
export function secondFinger(box, now = () => performance.now(), soon = f => f()) {
  const down = new Map(), glass = new Set(); let last = null; boxes.add(box);
  const on = (k, f) => box.addEventListener?.(k, f, true), at = e => { for (const o of boxes) if (o !== box && box.contains?.(o) && o.contains?.(e.target)) return null; return e.target?.closest?.(TAPS); };
  const near = (e, q) => Math.hypot(e.clientX - q.x, e.clientY - q.y) <= FAR, press = (b, t, x, y) => { const V = b.ownerDocument?.defaultView; if (V?.MouseEvent) t.dispatchEvent(new V.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: V, detail: 1, clientX: x, clientY: y })); else t.click?.(); };
  const begin = e => {
    if (last && (near(e, last) || at(e) === last.b)) last = null; // a new tap on the same place or the same button, however wide: its click is meant
    if (e.pointerType !== 'touch') return; if (e.isPrimary) { glass.clear(); down.clear(); } glass.add(e.pointerId); if (glass.size > 1) for (const q of down.values()) q.two = true;
    const b = at(e); if (b) down.set(e.pointerId, { b, t: e.target, x: e.clientX, y: e.clientY, two: !e.isPrimary }); // two: the browser makes no click of this one
  };
  const move = e => { const q = down.get(e.pointerId); if (q && !near(e, q)) down.delete(e.pointerId); };
  const end = e => { const q = down.get(e.pointerId); down.delete(e.pointerId); glass.delete(e.pointerId); if (!q?.two || q.b.disabled || !q.b.isConnected || !near(e, q)) return; last = { b: q.b, x: q.x, y: q.y, at: now() }; soon(() => { const t = q.t?.isConnected && q.b.contains?.(q.t) ? q.t : q.b.dataset?.tap === undefined ? q.b : null; /* the words under it are gone, another page lies there now: that was no tap on the dark edge */ if (t && !q.b.disabled && q.b.isConnected) press(q.b, t, q.x, q.y); }); };
  const drop = e => { down.delete(e.pointerId); glass.delete(e.pointerId); };
  const click = e => { if (e.isTrusted && last && now() - last.at < TWICE && (at(e) === last.b || near(e, last))) { last = null; e.preventDefault(); e.stopImmediatePropagation(); } }; // this browser did make one, perhaps on what now lies there: once is enough
  const all = { pointerdown: begin, pointermove: move, pointerup: end, pointercancel: drop, click };
  for (const k in all) on(k, all[k]);
  return () => { boxes.delete(box); for (const k in all) box.removeEventListener?.(k, all[k], true); };
}
