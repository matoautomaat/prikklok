// WOLKENTUIN: the small round map at the right, under the book, with your own face in the middle. North is up; the land moves, you stay.
// The land is the painting of the big map (map.js), made once at a lower size, a few thousandths of a second per picture, and after that only
// moved by the browser (a transform): nothing is drawn again while you walk. It is painted anew only when you find the moon isle.
//
//   const m = createMinimap({ C, me, ui, root, save, store, w, you, goal, friends, boat, home, night, hide })
//     goal() { x, z } | null     friends() Map of { x, y, z } | null     boat() { x, z } | null     night() 0..1     hide() true: indoors, on a ride, in a film
//     tap: ui.on.map() (main.js opens the big map)     root gets --mini: how much room it takes under the book, 0px when it is away (the chat button stands there)
import { createMap } from './map.js';
import { badgeUrl } from '../own/badge.js'; // your own hero
import { keyOf } from '../own/record.js';

const DOTS = 2.5, EDGE = 7, FACES = ['lan', 'bo', 'xin', 'asami', 'masker']; // dots of the painting per metre; how far a mark stays from the rim; the order in people/minimap.webp
const BOAT = '<svg class="sky-i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21h22c-1.500 4-4 6-7 6h-8c-3 0-5.500-2-7-6ZM16 21V5c5 2 8 6 8.500 11H16"/></svg>';
export const sizeFor = (W, H) => (Math.min(W, H) >= 600 ? 150 : Math.min(W, H) >= 350 ? 92 : 76); // a PC or a tablet; a phone; a small phone that lies
export const perMetre = size => (size > 120 ? 1.7 : 1.25); // points on the screen for one metre: about 45 m round you
// where a mark comes: over the land, or on the rim when it is further (far: true)
export function spot(x, z, me, size, m, edge = EDGE) { const R = size / 2 - edge, dx = (x - me.x) * m, dz = (z - me.z) * m, l = Math.hypot(dx, dz), k = l > R ? R / l : 1; return { x: size / 2 + dx * k, y: size / 2 + dz * k, far: l > R }; }

export function createMinimap({ C, me, ui, root, save, store, w, you, goal, friends, boat, night, hide }) {
  const doc = root.ownerDocument, win = doc.defaultView, M = createMap(C), [X0, Z0, W, H] = M.box, hud = root.querySelector('.sky-hud'), e = doc.createElement('button');
  e.type = 'button'; e.className = 'sky-mini'; e.hidden = true; e.dataset.do = 'map'; e.dataset.minimap = ''; e.setAttribute('aria-label', ui.t('tab.map'));
  e.innerHTML = '<span class="sky-mini-in"><i class="sky-mini-dark"></i></span><i class="sky-mini-me"><i class="sky-mini-way"></i><i class="sky-mini-face"></i></i>'; hud.append(e);
  const box = e.firstChild, dark = box.firstChild, mark = e.lastChild, way = mark.firstChild, face = mark.lastChild, pins = new Map();
  let land = null, job = null, want = '', size = 0, m = 1, on = false, tick = 0, lx = 1e9, lz = 1e9, turn = 1e9, who = '', closed = false, thin = false, at = 0;

  // ---- the marks: small and quiet. Each is moved on its own; what is not on the map is not there at all
  function pin(key, cls, html, rim) { let q = pins.get(key); if (!q) { const i = doc.createElement('i'); i.className = 'sky-mini-pin ' + cls; i.innerHTML = html; e.insertBefore(i, mark); pins.set(key, q = { i, x: 0, z: 0, on: null, far: null, rim }); } q.keep = true; return q; }
  function lay() { for (const q of pins.values()) { const s = spot(q.x, q.z, me, size, m), v = !s.far || q.rim; if (v !== q.on) { q.on = v; q.i.style.display = v ? '' : 'none'; } if (!v) continue; if (s.far !== q.far) { q.far = s.far; q.i.classList.toggle('is-far', s.far); } q.i.style.transform = `translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,0)`; } }
  function marks() {
    for (const q of pins.values()) q.keep = false; const seen = save.areas, put = (q, o) => { q.x = o.x; q.z = o.z; };
    for (const q of C.temples || []) if (seen.includes(q.area)) { const p = pin('t' + q.id, 'is-temple', ui.icon('home'), false); put(p, q); p.i.classList.toggle('is-lit', !!store.state.temples?.[q.id + '.hard']); }
    const r = C.areas.find(a => a.key === 'resto'); if (r) put(pin('resto', 'is-resto', ui.icon('bowl'), true), DOOR); const b = boat?.(); if (b) put(pin('boat', 'is-boat', BOAT, true), b); // the travel ship: always to be found, on the rim when it is far
    for (const [id, F] of friends?.() || []) if (F.x != null) put(pin('f' + id, 'is-friend', '', true), F);
    const g = goal?.(); if (g && g.x != null) put(pin('goal', 'is-goal', '', true), g);
    for (const [k, q] of pins) if (!q.keep) { q.i.remove(); pins.delete(k); }
  }

  // ---- the size of the screen, and there or not
  function fit() { const s = sizeFor(win.innerWidth, win.innerHeight); if (s === size) return; size = s; m = perMetre(s); e.style.setProperty('--mm', s + 'px'); if (land) scale(); lx = 1e9; if (on) room(); }
  const scale = () => { land.style.width = W * m + 'px'; land.style.height = H * m + 'px'; }, room = () => root.style.setProperty('--mini', on ? size + 6 + 'px' : '0px');
  function show(v) { if (v === on) return; on = v; e.hidden = !v; lx = 1e9; turn = 1e9; room(); }
  // a friend who walks behind the map keeps his name readable: then the map is thin for a moment
  function under() { const L = friends?.(); if (!L?.size) return false; const V = new w.camera.position.constructor(), a = win.innerWidth, b = win.innerHeight, r = e.getBoundingClientRect(); for (const F of L.values()) { if (F.x == null) continue; V.set(F.x, (F.y ?? me.y) + 2, F.z).project(w.camera); if (V.z > 1) continue; const x = (V.x + 1) / 2 * a, y = (1 - V.y) / 2 * b; if (x > r.left - 40 && x < r.right + 20 && y > r.top - 14 && y < r.bottom + 14) return true; } return false; }
  function paint() { // the first time: a little of it every picture, a tenth of the time however slow they come
    const L = (C.areas || []).map(q => q.key).filter(q => q !== 'moon' || save.areas.includes(q)), k = L.join(); if (k !== want) { want = k; job = M.art(L, DOTS); } // round you the land has its colours at once (you see it anyway); only the moon isle stays a secret, and the big map keeps its clouds
    const t = win.performance.now(), most = Math.min(40, Math.max(2.5, (t - at) * 0.1)); at = t; if (!job) return; do { const r = job.next(); if (r.done) { job = null; if (land) { land.remove(); land.width = land.height = 0; } land = r.value; land.className = 'sky-mini-land'; box.insertBefore(land, dark); scale(); lx = 1e9; return; } } while (win.performance.now() - t < most);
  }

  fit(); win.addEventListener('resize', fit);
  const stop = ui.each(dt => {
    if (closed) return; const quick = (tick -= dt) <= 0;
    if (quick) { tick = 0.25; show(!!land && save.settings.minimap !== false && !hide()); }
    if (save.settings.minimap !== false) paint(); if (!on) return;
    if (quick) { marks(); lay(); dark.style.opacity = (Math.min(1, night?.() || 0) * 0.42).toFixed(2); const o = save.look.who !== 'masker' && save.look.own, v = o ? keyOf(o) : you.who || save.look.who; if (v !== who) { who = v; face.style.backgroundImage = o ? badgeUrl(o) : ''; face.style.backgroundSize = o ? '100% 100%' : ''; face.style.backgroundPositionX = o ? '0' : Math.max(0, FACES.indexOf(v)) / (FACES.length - 1) * 100 + '%'; } const n = under(); if (n !== thin) { thin = n; e.classList.toggle('is-thin', n); } }
    if (Math.abs(me.x - lx) + Math.abs(me.z - lz) > 0.06) { lx = me.x; lz = me.z; land.style.transform = `translate3d(${(size / 2 - (lx - X0) * m).toFixed(2)}px,${(size / 2 - (lz - Z0) * m).toFixed(2)}px,0)`; if (!quick) lay(); }
    if (Math.abs(me.yaw - turn) > 0.02) { turn = me.yaw; way.style.transform = `rotate(${(Math.PI - turn).toFixed(3)}rad)`; }
  });
  return { el: e, pins, get on() { return on; }, get size() { return size; }, get land() { return land; }, dispose() { closed = true; stop(); win.removeEventListener('resize', fit); e.remove(); root.style.removeProperty('--mini'); if (land) land.width = land.height = 0; } };
}
const DOOR = { x: -3.6, z: 91.5 }; // the front door of the restaurant (resto_plan.js DOORS.street)
