// VESPER's hall: a name over a head never stands behind the small map or the quest line, and never on another name. It glides to the nearest free side.
//   aside(x, y, w, h, boxes, was, W, H) -> { x, y, side }     the name is w wide and h high, x its middle, y its foot; boxes: { left, top, right, bottom }, what is there already; W, H: the screen; was: the side it stood on, kept while another is not clearly nearer
//   boxOf(o, w, h): the place it then takes, for the names after it
export const ROOM = 6, KEEP = 24, TOP = 50, LOW = 60; // points between two of them; so much nearer before it changes sides; free above and below
const WAYS = { right: [1, 0], left: [-1, 0], under: [0, 1], over: [0, -1] };
export const boxOf = (o, w, h) => ({ left: o.x - w / 2, right: o.x + w / 2, top: o.y - h, bottom: o.y });
export function aside(x, y, w, h, boxes, was = '', W = Infinity, H = Infinity) {
  const hit = (x, y) => boxes.find(b => x - w / 2 < b.right + ROOM && x + w / 2 > b.left - ROOM && y - h < b.bottom + ROOM && y > b.top - ROOM); if (!hit(x, y)) return { x, y, side: '' };
  let best = null, least = Infinity;
  for (const side in WAYS) { const [a, c] = WAYS[side]; let X = x, Y = y, b; for (let i = 0; i < 9 && (b = hit(X, Y)); i++) { // past one it may stand behind the next
      if (a) X = a > 0 ? b.right + ROOM + w / 2 : b.left - ROOM - w / 2; else Y = c > 0 ? b.bottom + ROOM + h : b.top - ROOM; }
    if (b || X - w / 2 < ROOM || X + w / 2 > W - ROOM || Y - h < TOP || Y > H - LOW) continue; const far = Math.abs(X - x) + Math.abs(Y - y) - (side === was ? KEEP : 0); if (far < least) { least = far; best = { x: X, y: Y, side }; } }
  return best || { x, y, side: '' }; // nowhere free: better on its head than off the screen
}
