// VESPER: the lens of the one great moment in his hall. The shell breaks: close, Vesper from the waist up. Then one calm shot: Orin and Kael step out of the light
// to the left and right of him, half figures (an upright phone is narrow: there it goes calmly from the one to the other). Then back behind you.
// A step or a finger drawn over the picture ends it at once: it never holds you. Everything here is numbers; the camera itself does the gliding (camera.js: glide, orbit).
//   const L = createLens({ cam, me, q, root })     L.begin(yaw) -> the side the lens stands on     L.view  for main.js, or null     L.update(t, how high his face is, tall, only)     L.off(sec)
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
// while the lens is close only Skip and the words are there (.vh-l, .tl-layer); the finger still finds the world, so that a drag gives the player's view back
const HUD = ['.sky-btns', '.sky-hud', '.sky-hint', '.sky-stick', '.sky-turn', '.sky-cap', '.sky-layer:not(.vh-l):not(.tl-layer)', '.rt', '.rt-moods', '.rt-scene', '.pl', '.on-btn', '.da-btn'], sel = k => HUD.map(s => `.sky.${k} ${s}`).join(',');
export const CSS = `${sel('is-lens')}{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:opacity .25s,visibility 0s .25s!important}${sel('was-lens')}{transition:opacity .8s ease .2s,visibility 0s!important}`;
// Your animals are away in light, as in a fight, while the three are the picture: the close shots, the wide one after them and the card. They are back as soon as you walk on, or after a while.
export const REST = 20, STEP = 2.5; // s, m
export function createRoom({ me, pets, riding = () => false, fights = () => false }) {
  let sent = null, rest = 0, x = 0, z = 0;
  return { get on() { return !!sent; }, update(dt, show, here = true) { // show: they are looked at now
    if (show) { rest = REST; x = me.x; z = me.z; } else rest = here && hypot(me.x - x, me.z - z) < STEP ? rest - dt : 0;
    if (riding()) return; if (rest > 0 && !fights()) { const p = pets(); if (!p) return; if (!sent) p.calm(true); sent = p; p.aside(); } // every time: one that is only just there goes too
    else if (sent) { const p = sent; sent = null; if (!fights()) p.calm(false); } // a fight sends them away itself, and gives them back
  }, off() { if (sent && !fights()) sent.calm(false); sent = null; rest = 0; } };
}
let sheet = null;
export function createLens({ cam, me, q, root }) {
  const view = { dist: 3, orbit: { x: 0, y: 0, z: 0, yaw: 0, pitch: .05, dist: 3, fov: 40, up: 0, look: 0, side: 0 }, ease: 9 }, o = {}; let on = false, bare = 0, yaw = 0, x0 = 0, z0 = 0, shot = 0, drag = null;
  const down = e => { drag = [e.pointerId, e.clientX, e.clientY]; }, move = e => { if (on && drag && e.pointerId === drag[0] && hypot(e.clientX - drag[1], e.clientY - drag[2]) > 40) L.off(.7); }, up = () => { drag = null; };
  const listen = k => { for (const [n, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]) root?.[k ? 'addEventListener' : 'removeEventListener']?.(n, f, true); };
  const hud = k => { const c = root?.classList; if (!c) return; if (!sheet && typeof document !== 'undefined') { sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); } clearTimeout(bare); c.toggle('is-lens', k); c.toggle('was-lens', !k); if (!k) bare = setTimeout(() => c.remove('was-lens'), 1100); }; // they come back softly
  const L = {
    get view() { return on ? view : null; }, get on() { return on; }, get yaw() { return yaw; },
    begin(to) { if (!cam?.glide) return yaw = to; yaw = sideOf(to, hypot(me.x - q.x, me.z - q.z), q.yaw); x0 = me.x; z0 = me.z; shot = 0; drag = null; on = true; hud(true); listen(true); return yaw; },
    update(t, face, tall, only = 0) {
      if (!on) return; if (t > .5 && hypot(me.x - x0, me.z - z0) > 2.2) return L.off(.7); if (t >= BACK) return L.off(GLIDE); const n = t < FACE ? 1 : 2; if (n !== shot) { cam.glide(n === 1 ? .55 : 1); shot = n; }
      shotAt(t, tall, face, o, only); const s = sin(yaw), c = cos(yaw), b = view.orbit; b.x = q.x + s * o.ahead + c * o.aside; b.z = q.z + c * o.ahead - s * o.aside; b.y = q.y + o.y; b.yaw = wrap(yaw + PI); b.pitch = o.pitch; b.dist = o.dist; b.fov = o.fov;
    },
    off(sec = .8) { if (!on) return; on = false; hud(false); listen(false); cam.glide(sec); },
  }; return L;
}
