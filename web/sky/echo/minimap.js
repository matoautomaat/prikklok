// WOLKENTUIN: the small round map at the top left, with a bright arrow in the middle: you, and the way you go; the soft beam is where you look.
// North is up; the land moves, you stay.
// The land is the painting of the big map (map.js), made once at a lower size, a few thousandths of a second per picture, and after that only
// moved by the browser (a transform): nothing is drawn again while you walk. It is painted anew only when you find the moon isle.
//
//   const m = createMinimap({ C, me, ui, root, save, store, w, goal, friends, boat, home, night, hide })
//     goal() { x, z } | null     friends() Map of { x, y, z } | null     boat() { x, z } | null     night() 0..1     hide() true: indoors, on a ride, in a film
//     tap: ui.on.map() (main.js opens the big map)     root gets --mini: how much room it takes at the left, 0px when it is away (what else stands there moves aside)
import { createMap } from './map.js';
import { PIN } from './quest_sign.js';
import { BOSS, SHIP, animalsOf, animalIcon, bossesOf, tint } from './map_icons.js';

const DOTS = 5, EDGE = 8; // dots of the painting per metre: as sharp as a phone shows it; on a big land 3, else the painting alone takes 15 MB; how far a mark stays from the rim
const ARROW = '<svg class="sky-mini-arrow" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 25.500 28.500 16 23 6.500 28.500Z" fill="#27c8f5" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M16 6V21.500L9 25.500Z" fill="#9af0ff"/></svg>';
const NEAR = 160; // metres: an animal to tame that is not further stays on the rim, one at a time
export const sizeFor = (W, H) => (Math.min(W, H) >= 600 ? 136 : Math.min(W, H) >= 350 ? 88 : 76); // a PC or a tablet; a phone; a small phone that lies
export const perMetre = size => (size > 120 ? 1.7 : 1.25); // points on the screen for one metre: about 35 m round you
// where a mark comes: over the land, or on the rim when it is further (far: true)
export function spot(x, z, me, size, m, edge = EDGE) { const R = size / 2 - edge, dx = (x - me.x) * m, dz = (z - me.z) * m, l = Math.hypot(dx, dz), k = l > R ? R / l : 1; return { x: size / 2 + dx * k, y: size / 2 + dz * k, far: l > R }; }

export function createMinimap({ C, me, ui, root, save, store, w, goal, quest, friends, boat, night, hide }) {
  const doc = root.ownerDocument, win = doc.defaultView, M = createMap(C), [X0, Z0, W, H] = M.box, hud = root.querySelector('.sky-hud'), e = doc.createElement('button');
  e.type = 'button'; e.className = 'sky-mini'; e.hidden = true; e.dataset.do = 'map'; e.dataset.minimap = ''; e.setAttribute('aria-label', ui.t('tab.map'));
  e.innerHTML = '<span class="sky-mini-in"><i class="sky-mini-dark"></i></span><i class="sky-mini-me"><i class="sky-mini-beam"></i><i class="sky-mini-way">' + ARROW + '</i></i><i class="sky-mini-north">' + (ui.t.lang === 'zh' ? '北' : 'N') + '</i>'; hud.append(e);
  const box = e.firstChild, dark = box.firstChild, mark = e.children[1], beam = mark.firstChild, way = mark.lastChild, pins = new Map();
  let land = null, job = null, want = '', size = 0, m = 1, on = false, tick = 0, lx = 1e9, lz = 1e9, turn = 1e9, look = 1e9, beat = 0, closed = false, thin = false, at = 0;

  // ---- the marks: small and quiet. Each is moved on its own; what is not on the map is not there at all
  function pin(key, cls, html, rim) { let q = pins.get(key); if (!q) { const i = doc.createElement('i'); i.className = 'sky-mini-pin ' + cls; i.innerHTML = html; e.insertBefore(i, mark); pins.set(key, q = { i, x: 0, z: 0, on: null, far: null, rim }); } q.keep = true; return q; }
  // the mark of a quest stands beside the ship or an animal, never on it: a little further round the map
  function aside(s) { for (const o of pins.values()) if (o.edge && o.on && Math.hypot(o.sx - s.x, o.sy - s.y) < 13) { const a = o.sx - size / 2, b = o.sy - size / 2, l = Math.hypot(a, b), k = size > 120 ? 23 : 18; s.x = o.sx + (l > 6 ? -b / l : 0.7) * k; s.y = o.sy + (l > 6 ? a / l : -0.7) * k; return; } }
  function lay() { for (const q of pins.values()) { const s = spot(q.x, q.z, me, size, m, q.edge); if (q.edge) { q.sx = s.x; q.sy = s.y; } else if (q.beside) aside(s); const v = !s.far || q.rim; if (v !== q.on) { q.on = v; q.i.style.display = v ? '' : 'none'; } if (!v) continue; if (s.far !== q.far) { q.far = s.far; q.i.classList.toggle('is-far', s.far); } if (q.turns && s.far) q.i.style.setProperty('--turn', Math.atan2(q.z - me.z, q.x - me.x).toFixed(2) + 'rad'); q.i.style.translate = `${s.x.toFixed(1)}px ${s.y.toFixed(1)}px`; /* not transform: the goal has a rotate of its own, that would swing it off the map */ } }
  const bosses = bossesOf(C);
  function marks() {
    for (const q of pins.values()) q.keep = false; const seen = save.areas, put = (q, o) => { q.x = o.x; q.z = o.z; };
    for (const q of C.temples || []) if (seen.includes(q.area)) { const p = pin('t' + q.id, 'is-temple', ui.icon('home'), false); put(p, q); p.i.classList.toggle('is-lit', !!store.state.temples?.[q.id + '.hard']); }
    const r = C.areas.find(a => a.key === 'resto'); if (r) put(pin('resto', 'is-resto', ui.icon('bowl'), true), DOOR); const b = boat?.(); if (b) { const q = pin('boat', 'is-boat', SHIP, true); q.edge = 12; put(q, b); } // the travel ship: always to be found, on the rim when it is far
    { let best = null, d = NEAR; for (const q of animalsOf(C.key, store.state)) if (!q.mine && (q.area !== 'moon' || seen.includes('moon'))) { const p = pin('a' + q.id, 'is-animal', animalIcon(q.id), false), e = Math.hypot(q.x - me.x, q.z - me.z); if (p.edge == null) { p.edge = 10; p.i.style.setProperty('--c', tint(q.id)); } p.rim = false; put(p, q); if (e < d) { d = e; best = p; } } if (best) best.rim = true; } // whom you can tame, with its own head (map_icons.js); the nearest one shows the way from the rim. Yours are gone
    for (const [id, F] of friends?.() || []) if (F.x != null) { const q = pin('f' + id, 'is-friend', '', true); if (q.tint !== (F.tint || '')) q.i.style.background = q.tint = F.tint || ''; /* crew.js: somebody of your party */ put(q, F); }
    { let best = null, d = 90; for (const q of bosses) { const p = pin('g' + q.id, 'is-boss', BOSS, false), e = Math.hypot(q.x - me.x, q.z - me.z); p.edge = 10; p.rim = false; put(p, q); if (e < d) { d = e; best = p; } } if (best) best.rim = true; } // the giants: the nearest one shows the way from the rim, within ninety metres
    for (const q of C.marks || []) if (q.on()) put(pin('m' + q.id, 'is-queen', q.icon, false), q); // who lives there, once you know it
    const g = goal?.(); if (g && g.x != null) put(pin('goal', 'is-goal', '', true), g), pins.get('goal').beside = true;
    const u = quest?.(); if (u) { const q = pin('quest', 'is-quest', PIN + '<b></b>', true); q.turns = q.beside = true; put(q, u); } // where the quest is: on the rim it points the way
    for (const [k, q] of pins) if (!q.keep) { q.i.remove(); pins.delete(k); }
  }

  // ---- the size of the screen, and there or not
  function fit() { const s = sizeFor(win.innerWidth, win.innerHeight); if (s === size) return; size = s; m = perMetre(s); e.style.setProperty('--mm', s + 'px'); if (land) scale(); lx = 1e9; if (on) room(); }
  const scale = () => { land.style.width = W * m + 'px'; land.style.height = H * m + 'px'; }, room = () => root.style.setProperty('--mini', on ? size + 6 + 'px' : '0px');
  function show(v) { if (v === on) return; on = v; e.hidden = !v; lx = 1e9; turn = look = 1e9; room(); }
  // a friend who walks behind the map keeps his name readable: then the map is thin for a moment
  function under() { const L = friends?.(); if (!L?.size) return false; const V = new w.camera.position.constructor(), a = win.innerWidth, b = win.innerHeight, r = e.getBoundingClientRect(); for (const F of L.values()) { if (F.x == null) continue; V.set(F.x, (F.y ?? me.y) + 2, F.z).project(w.camera); if (V.z > 1) continue; const x = (V.x + 1) / 2 * a, y = (1 - V.y) / 2 * b; if (x > r.left - 40 && x < r.right + 20 && y > r.top - 14 && y < r.bottom + 14) return true; } return false; }
  function paint() { // the first time: a little of it every picture, a tenth of the time however slow they come
    const L = (C.areas || []).map(q => q.key).filter(q => q !== 'moon' || save.areas.includes(q)), k = L.join(); if (k !== want) { want = k; job = M.art(L, C.big ? 3 : DOTS, true); } // round you the land has its colours at once (you see it anyway); only the moon isle stays a secret, and the big map keeps its clouds
    const t = win.performance.now(), most = Math.min(40, Math.max(2.5, (t - at) * 0.1)); at = t; if (!job) return; do { const r = job.next(); if (r.done) { job = null; if (land) { land.remove(); land.width = land.height = 0; } land = r.value; land.className = 'sky-mini-land'; box.insertBefore(land, dark); scale(); lx = 1e9; return; } } while (win.performance.now() - t < most);
  }

  fit(); win.addEventListener('resize', fit);
  const stop = ui.each(dt => {
    // a phone that saves: land and marks move together ten times a second, so they never drift apart; the arrow goes with every picture
    if (closed) return; const saves = !!save.settings.saver && root.classList.contains('is-touch'), now = !saves || (beat -= dt) <= 1e-6; if (saves && now) beat = Math.max(0, beat + 0.1); const quick = (tick -= dt) <= 0 && now;
    if (quick) { tick = 0.25; show(!!land && save.settings.minimap !== false && !hide()); }
    if (save.settings.minimap !== false) paint(); if (!on) return;
    if (quick) { marks(); lay(); dark.style.opacity = (Math.min(1, night?.() || 0) * 0.42).toFixed(2); const n = under(); if (n !== thin) { thin = n; e.classList.toggle('is-thin', n); } }
    if (now && Math.abs(me.x - lx) + Math.abs(me.z - lz) > 0.25 / m) { /* less than a dot of a sharp phone nobody sees, and every step of it makes the phone put the page together again */ lx = me.x; lz = me.z; land.style.transform = `translate3d(${(size / 2 - (lx - X0) * m).toFixed(2)}px,${(size / 2 - (lz - Z0) * m).toFixed(2)}px,0)`; if (!quick) lay(); }
    if (Math.abs(me.yaw - turn) > 0.02) { turn = me.yaw; way.style.transform = `rotate(${(Math.PI - turn).toFixed(3)}rad)`; }
    const E = w.camera?.matrixWorld?.elements; if (E) { const a = Math.atan2(-E[8], E[10]); if (Math.abs(a - look) > 0.02) { look = a; beam.style.transform = `rotate(${a.toFixed(3)}rad)`; } } // where you look
  });
  return { el: e, pins, get on() { return on; }, get size() { return size; }, get land() { return land; }, dispose() { closed = true; stop(); win.removeEventListener('resize', fit); e.remove(); root.style.removeProperty('--mini'); if (land) land.width = land.height = 0; } };
}
const DOOR = { x: -3.6, z: 91.5 }; // the front door of the restaurant (resto_plan.js DOORS.street)
