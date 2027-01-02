// WOLKENTUIN: a speech balloon never lies over the small map and the quest line under it. Pure, no page needed.
//   clearOf(x, y, half, tall, line, W, sy) -> { x, y, tail }     x: middle, y: underside of the balloon; line: { right, bottom } of the quest line or null; sy: where the head is
//   It goes below the line when it still hangs over the head there, else to the right of it, else below all the same. tail: how far its point must stand from the middle
export function clearOf(x, y, half, tall, line, W, sy) {
  if (!line || x - half >= line.right || y - tall >= line.bottom) return { x, y, tail: 0 };
  const under = line.bottom + 6 + tall, side = line.right + 6 + half; if (under > sy + 6 && side + half <= W - 8) return { x: side, y, tail: Math.max(18 - half, x - side) };
  return { x, y: under, tail: 0 };
}

// Everybody who speaks with a balloon over the head but has no talk.js: the captain, the drill master, the castle, the fair, the haunted house. Never over the
// quest line, the small map, the card of a quest, the name of a land or a message.
//   const hang = balloonRoom()     hang(e, x, y, sy, W)   puts the balloon e there: x, y and sy as in clearOf
export const SPEAKS = '.sky-cap.on, .cs-b.is-on, .fr-b.is-on, .ht-b.is-on, .tl-b.is-on'; // somebody is speaking now: the card of a quest waits, its drop makes way
export function under(x, y, half, tall, boxes, H) { for (const b of boxes) if (x + half > b.left - 4 && x - half < b.right + 4 && y > b.top - 4 && y - tall < b.bottom + 4) y = Math.min(H - 20, b.bottom + 12 + tall); return y; }
export function balloonRoom(doc = globalThis.document, now = () => performance.now()) {
  let line = null, boxes = [], next = -1; const at = q => [...(doc?.querySelectorAll?.(q) || [])].map(o => o.getBoundingClientRect?.()).filter(r => r?.width);
  return (e, x, y, sy, W) => {
    if (now() > next) { next = now() + 250; line = at('.qu-line:not([hidden])')[0] || at('.sky-mini:not([hidden])')[0] || null; boxes = at('.qu-card > div, .sky-wish.is-on, .sky-near.is-on, .sky-say.is-on, .cr-card, .cr-line:not([hidden])').filter(b => b.bottom < (globalThis.innerHeight || 800) * .6).sort((a, b) => a.top - b.top); } // a message low on the screen stays where it is
    const half = e.offsetWidth / 2, tall = e.offsetHeight, H = globalThis.innerHeight || 800, o = clearOf(x, y, half, tall, line, W, sy), to = under(o.x, o.y, half, tall, boxes, H);
    e.style.transform = `translate(${o.x.toFixed(1)}px,${to.toFixed(1)}px) translate(-50%,-100%)`; e.style.setProperty?.('--tail', o.tail.toFixed(0) + 'px');
  };
}
