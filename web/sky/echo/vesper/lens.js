// VESPER: the lens of the one great moment in his hall. The shell breaks: close, Vesper from the waist up. Then one calm shot: Orin and Kael step out of the light
// to the left and right of him, half figures (an upright phone is narrow: there it goes calmly from the one to the other). Then back behind you.
// A step or a finger drawn over the picture ends it at once: it never holds you. Everything here is numbers; the camera itself does the gliding (camera.js: glide, orbit).
//   const L = createLens({ cam, me, q, root, pets })     L.begin(yaw) -> the side the lens stands on     L.view  for main.js, or null     L.update(t, how high his face is, tall, only)     L.off(sec)
const { sin, cos, tan, min, max, hypot, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), ease = k => k * k * (3 - 2 * k), part = (t, a, b) => ease(max(0, min(1, (t - a) / (b - a))));
export const FACE = 3.05, BACK = 5.95, GLIDE = 1.3, SIDE = 1.05, SIDE_TALL = .8, AHEAD = .55; // s: until when the first shot, the second one, and how long the way back takes; m: where the two stand in the picture
// Where the lens looks from. You stand close by after a fight: then it goes further aside, or you would stand before it. never behind him (his throne): of the two sides the one that is nearer to how his hall looks.
export function sideOf(to, far, hall) { const off = far < 2.4 ? 1.15 : far < 5 ? .8 : .4, a = wrap(to + off), b = wrap(to - off); return Math.abs(wrap(a - hall)) <= Math.abs(wrap(b - hall)) ? a : b; }
// One picture: x, z of where it looks at (his place is 0, 0; ahead is towards the lens), how high, how far off, how wide.
export function shotAt(t, tall, face, o = {}, only = 0) { // only: one of the two walks with you already, so there is one to look at (-1 left, 1 right)
  if (t < FACE) { const k = t / FACE; o.ahead = 0; o.aside = 0; o.y = face - (tall ? .3 : .2); o.fov = tall ? 42 : 34; o.dist = (tall ? 2.35 : 1.95) - .22 * k; o.pitch = .05; return o; }
  o.ahead = AHEAD; o.aside = tall ? SIDE_TALL * (only || 2 * part(t, 4.25, 5.1) - 1) : only * .45; o.y = tall ? 1.3 : 1.22; o.fov = tall ? 42 : 36; o.dist = tall ? 2.2 : 2.75; o.pitch = .05; return o;
}
// as many metres to the left and right as this picture shows at the place it looks at
export const wideAt = (o, aspect) => o.dist * tan(o.fov * PI / 360) * aspect;
export function createLens({ cam, me, q, root, pets = () => null }) {
  const view = { dist: 3, orbit: { x: 0, y: 0, z: 0, yaw: 0, pitch: .05, dist: 3, fov: 40, up: 0, look: 0, side: 0 }, ease: 9 }, o = {}; let on = false, yaw = 0, x0 = 0, z0 = 0, shot = 0, drag = null, sent = null;
  const down = e => { drag = [e.pointerId, e.clientX, e.clientY]; }, move = e => { if (on && drag && e.pointerId === drag[0] && hypot(e.clientX - drag[1], e.clientY - drag[2]) > 40) L.off(.7); }, up = () => { drag = null; };
  const listen = k => { for (const [n, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]) root?.[k ? 'addEventListener' : 'removeEventListener']?.(n, f, true); };
  const L = {
    get view() { return on ? view : null; }, get on() { return on; }, get yaw() { return yaw; },
    begin(to) { if (!cam?.glide) return yaw = to; yaw = sideOf(to, hypot(me.x - q.x, me.z - q.z), q.yaw); x0 = me.x; z0 = me.z; shot = 0; drag = null; on = true; listen(true); sent = pets(); sent?.calm(true); sent?.aside(); /* as in a fight: they would walk through the picture */ return yaw; },
    update(t, face, tall, only = 0) {
      if (!on) return; if (t > .5 && hypot(me.x - x0, me.z - z0) > 2.2) return L.off(.7); if (t >= BACK) return L.off(GLIDE); const n = t < FACE ? 1 : 2; if (n !== shot) { cam.glide(n === 1 ? .55 : 1); shot = n; }
      shotAt(t, tall, face, o, only); const s = sin(yaw), c = cos(yaw), b = view.orbit; b.x = q.x + s * o.ahead + c * o.aside; b.z = q.z + c * o.ahead - s * o.aside; b.y = q.y + o.y; b.yaw = wrap(yaw + PI); b.pitch = o.pitch; b.dist = o.dist; b.fov = o.fov;
    },
    off(sec = .8) { if (!on) return; on = false; listen(false); sent?.calm(false); sent = null; cam.glide(sec); },
  }; return L;
}
