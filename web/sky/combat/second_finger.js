// A second finger may press a button too. A browser only makes a "click" of the first finger on the glass: whoever walks with the left thumb
// and taps Pause, the shield or "Aandoen" on the card with the right one got nothing. The buttons of a fight (data-rt-key) listen to the
// finger itself and are left alone.
export const FAR = 14, TWICE = 600; // px a finger may slip on a button; ms in which a late click of the browser itself no longer counts

export function secondFinger(box, now = () => performance.now()) {
  const down = new Map(); let last = null;
  const on = (k, f) => box.addEventListener?.(k, f, true), at = e => e.target?.closest?.('button:not([data-rt-key])');
  const begin = e => { const b = e.pointerType === 'touch' && !e.isPrimary && at(e); if (b) down.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); };
  const move = e => { const q = down.get(e.pointerId); if (q && Math.hypot(e.clientX - q.x, e.clientY - q.y) > FAR) down.delete(e.pointerId); };
  const end = e => { const q = down.get(e.pointerId); down.delete(e.pointerId); if (!q || q.b.disabled || !q.b.isConnected || Math.hypot(e.clientX - q.x, e.clientY - q.y) > FAR) return; last = { b: q.b, at: now() }; q.b.click(); };
  const drop = e => down.delete(e.pointerId);
  const click = e => { if (e.isTrusted && last && at(e) === last.b && now() - last.at < TWICE) { last = null; e.preventDefault(); e.stopImmediatePropagation(); } }; // this browser did make one: once is enough
  const all = { pointerdown: begin, pointermove: move, pointerup: end, pointercancel: drop, click };
  for (const k in all) on(k, all[k]);
  return () => { for (const k in all) box.removeEventListener?.(k, all[k], true); };
}
