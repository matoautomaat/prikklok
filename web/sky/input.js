// CLOUD GARDEN: the hands. Thumbs, keys, mouse and gamepad all end up in one
// read(). Presses are queued, so a tap shorter than a picture still counts and
// two quick taps stay two taps. The buttons show what they do right now.
import { icon } from './icons.js';

const FORWARD = ['KeyW', 'ArrowUp'], BACK = ['KeyS', 'ArrowDown'], LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight']; // by place on the keyboard, so ZQSD too
const MOVE = [...FORWARD, ...BACK, ...LEFT, ...RIGHT];
const KEYS = { Space: 'jump', KeyC: 'act', ShiftLeft: 'act', ShiftRight: 'act', KeyE: 'act' };
export const RING = 44, FULL = 34, DEAD = 6; // the stick, px: how far the ring lets you go, where you run at full speed, the still middle
const SLOP = 7; // px a finger may wobble before the camera turns

// from the thumb to a direction: nothing in the middle, and no jump from still to running
export function stickOf(dx, dy, o) { const m = Math.hypot(dx, dy), v = Math.min(1, Math.max(0, Math.min(m, RING) - DEAD) / (FULL - DEAD)); o.x = m ? dx / m * v : 0; o.z = m ? dy / m * v : 0; return o; }

export function createInput(root, settings = () => ({})) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const mk = (tag, cls, html) => { const e = doc.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
  let surface = null, on = false, pauseCb = () => {}, backCb = () => {}, touchCb = () => {}, touch = win.matchMedia?.('(pointer: coarse)').matches || false;

  // ------------------------------------------------------------ a button that forgets nothing
  const button = () => ({ src: new Set(), q: [], last: false }), B = { jump: button(), act: button() };
  function set(k, src, down) { const b = B[k], was = b.src.size > 0; if (down) b.src.add(src); else b.src.delete(src); const now = b.src.size > 0; if (now !== was && b.q.length < 6) b.q.push(now); }
  let toss = null, tossing = 0; // the lantern (echo/throw.js): { can, aiming, down(), up(), off(), flick(dx, dy), kind(n) }. tossing: who holds it, 1 a finger or the mouse, 2 a key, 3 a gamepad
  function tossed(who, down, cancelled = false) { if (down) { if (tossing || !toss?.can) return false; tossing = who; toss.down(); return true; } if (tossing !== who) return false; tossing = 0; el.throw.classList.remove('is-down'); cancelled ? toss?.off() : toss?.up(); return true; }
  const pull = b => (b.last = b.q.length ? b.q.shift() : b.src.size > 0);
  const held = new Set(), any = l => l.some(k => held.has(k)); let lookX = 0, lookY = 0, zoom = 0;

  // ------------------------------------------------------------ on the glass
  const pad = mk('div', 'sky-pad'), stick = mk('div', 'sky-stick', '<i></i>'), pads = mk('div', 'sky-btns');
  const el = {}, art = {}; for (const k of ['act', 'jump']) { const b = el[k] = mk('div', 'sky-tb sky-tb-' + k, `<span>${icon(k === 'jump' ? 'jump' : 'slide')}</span>`); b.dataset.b = k; art[k] = k === 'jump' ? 'jump' : 'slide'; pads.append(b); }
  el.throw = mk('div', 'sky-tb sky-tb-throw'); el.throw.dataset.b = 'throw'; pads.append(el.throw); // only there when an animal is near
  const knob = stick.firstChild; pad.append(stick); root.append(pad, pads);
  const ptr = new Map(), dir = { x: 0, z: 0 }; let st = null, newest = null; // ptr: what each finger is doing; st: where the stick is
  const mode = v => {
    // Keep the jump button under the thumb while another input is in use.
    if (touch === v || (!v && [...ptr.values()].some(p => !p.mouse))) return;
    touch = v; touchCb(v); root.classList.toggle('is-touch', v);
  };
  root.classList.toggle('is-touch', touch);

  function stickMove(x, y) {
    let dx = x - st.x, dy = y - st.y; const l = Math.hypot(dx, dy);
    if (l > RING) { const k = 1 - RING / l; st.x += dx * k; st.y += dy * k; dx *= RING / l; dy *= RING / l; stick.style.transform = `translate(${st.x}px,${st.y}px)`; } // the ring follows a thumb that wanders off
    stickOf(dx, dy, dir); knob.style.transform = `translate(${dx * 0.8}px,${dy * 0.8}px)`;
  }
  function stickEnd() { st = null; dir.x = dir.z = 0; stick.classList.remove('is-on'); knob.style.transform = ''; }
  const tick = ms => { if (settings().haptics !== false) try { win.navigator.vibrate?.(ms); } catch { /* not allowed, fine */ } };
  function press(k, id) { ptr.set(id, { btn: k }); el[k].classList.add('is-down'); set(k, 't' + id, true); tick(7); }
  function release(id, cancelled = false) {
    const p = ptr.get(id); if (!p) return; ptr.delete(id); if (p.stick) stickEnd(); if (p.toss) tossed(1, false, cancelled || p.done);
    if (p.btn) {
      const b = B[p.btn];
      // The OS may take a gesture before the next simulation step. Drop only
      // this pending down edge, preserving any earlier completed taps.
      if (cancelled && b.src.size === 1 && b.q.at(-1) === true) {
        b.q.pop(); b.src.delete('t' + id);
      } else set(p.btn, 't' + id, false);
      if (![...ptr.values()].some(q => q.btn === p.btn)) el[p.btn].classList.remove('is-down');
    }
  }
  const lift = but => { for (const [id, p] of [...ptr]) if (!p.mouse && id !== but) release(id, true); };
  const hold = (node, id) => { try { node.setPointerCapture(id); } catch { /* already gone */ } };

  function down(e) {
    if (!on || surface === 'modal' || surface === 'buttons') return; const finger = e.pointerType !== 'mouse'; mode(finger); e.preventDefault(); newest = e.pointerId;
    const b = e.target.closest?.('[data-b]'); const lamp = b?.dataset.b === 'throw' || !b && !finger && e.button === 2;
    if (lamp && tossed(1, true)) { hold(b || pad, e.pointerId); el.throw.classList.add('is-down'); ptr.set(e.pointerId, { toss: true, mouse: !finger, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); tick(7); return; }
    if (b?.dataset.b === 'throw') return;
    if (b) { hold(b, e.pointerId); press(b.dataset.b, e.pointerId); return; }
    hold(pad, e.pointerId); const look = { look: true, x: e.clientX, y: e.clientY, slop: finger ? SLOP : 2, mouse: !finger };
    if (!finger) { ptr.set(e.pointerId, look); return; }
    const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (surface !== 'look' && x < r.width * 0.46) {
      if (st) return; // one thumb walks, a second one there does nothing
      st = { x, y, l: r.left, t: r.top }; ptr.set(e.pointerId, { stick: true }); stick.style.transform = `translate(${x}px,${y}px)`; knob.style.transform = ''; stick.classList.add('is-on');
    } else if (![...ptr.values()].some(p => p.look)) ptr.set(e.pointerId, look);
  }
  // A film has the screen and the buttons are away, but the thumb is already where it wants to walk: once they are back it counts, without letting go first
  let early = null; const other = e => !pad.contains(e.target) && !pads.contains(e.target);
  function adopt() {
    const e = early, r = root.getBoundingClientRect(), x = e.x0 - r.left, y = e.y0 - r.top; early = null; newest = e.id; mode(true);
    if (surface === 'look' || x >= r.width * 0.46) { if (![...ptr.values()].some(p => p.look)) ptr.set(e.id, { look: true, x: e.x, y: e.y, slop: SLOP }); return; }
    if (st) return; st = { x, y, l: r.left, t: r.top }; ptr.set(e.id, { stick: true }); stick.style.transform = `translate(${x}px,${y}px)`; stick.classList.add('is-on'); stickMove(e.x - r.left, e.y - r.top);
  }
  const look = (dx, dy) => { const k = settings().sens ?? 1; lookX += dx * k; lookY += dy * k; };
  function move(e) {
    const p = ptr.get(e.pointerId); if (!p) return; if (p.mouse && !e.buttons) return release(e.pointerId, !!p.toss); // let go outside the window
    if (p.toss) { const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (p.done) return; if (toss?.aiming) look(dx, dy); else if (!p.mouse && toss?.flick(e.clientX - p.x0, e.clientY - p.y0)) p.done = true; return; } // hold and move: aim. A quick flick: another kind
    if (p.stick) return stickMove(e.clientX - st.l, e.clientY - st.t); if (!p.look) return;
    let dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (p.slop) { const l = Math.hypot(dx, dy); if (l <= p.slop) return; dx *= 1 - p.slop / l; dy *= 1 - p.slop / l; p.slop = 0; }
    p.x = e.clientX; p.y = e.clientY; look(dx, dy);
  }

  // ------------------------------------------------------------ keys
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
  function key(e) {
    const c = e.code; if (!on || surface === 'modal') return;
    if (e.type === 'keyup') { // letting go always counts, whatever else is pressed
      if (c.startsWith('Meta')) { held.clear(); for (const k in KEYS) set(KEYS[k], k, false); } // a Mac keeps the other keys to itself while cmd is down
      held.delete(c); if (c === 'KeyF') tossed(2, false); if (KEYS[c]) set(KEYS[c], c, false); return;
    }
    if (typing(e) || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (tossing && c === 'Escape') { e.preventDefault(); const who = tossing; tossed(who, false, true); return; } // not after all
    if (c === 'KeyF' && toss?.can) { e.preventDefault(); if (!e.repeat) { mode(false); tossed(2, true); } return; }
    if (/^Digit[1-4]$/.test(c) && toss?.can) { if (!e.repeat) toss.kind(+c[5] - 1); return; }
    if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) { e.preventDefault(); pauseCb(); } return; }
    if (c === 'KeyR') { if (!e.repeat) { e.preventDefault(); backCb(); } return; }
    if (!KEYS[c] && !MOVE.includes(c)) return; e.preventDefault(); // no scrolling, no button pressed by the space bar
    if (e.repeat) { if (MOVE.includes(c)) held.add(c); return; } // still down after a pause: go on walking
    mode(false); if (KEYS[c]) set(KEYS[c], c, true); else held.add(c);
  }

  // ------------------------------------------------------------ gamepad
  const gp = { x: 0, z: 0, start: false, was: false, t: 0 }, curve = v => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
  function readPad() {
    gp.x = gp.z = 0; let g = null; try { for (const c of win.navigator.getGamepads?.() || []) if (c?.connected && c.axes.length >= 2) { g = c; break; } } catch { /* blocked */ }
    if (!g) { if (gp.was) { gp.was = false; tossed(3, false, true); for (const k in B) set(k, 'g', false); } return; } gp.was = true;
    const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4));
    gp.x = curve(g.axes[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); gp.z = curve(g.axes[1]) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0); const field = root.classList.contains('rt-live'); set('jump', 'g', !field && b(0)); set('act', 'g', !field && (b(1) || b(2) || b(7))); if (b(6) !== !!gp.lamp) { gp.lamp = b(6); tossed(3, gp.lamp && !field); }
    const now = win.performance.now(), dt = Math.min(0.05, (now - gp.t) / 1000); gp.t = now; const lx = curve(g.axes[2] || 0), ly = curve(g.axes[3] || 0); if (lx || ly) look(lx * 520 * dt, ly * 330 * dt);
    if (gp.x || gp.z || b(0)) mode(false); const start = b(9); if (start && !gp.start) pauseCb(); gp.start = start;
  }

  const out = { x: 0, z: 0, jump: false, act: false, lookX: 0, lookY: 0 };
  const api = {
    // once per step of the rules; the same object comes back every time
    read() {
      if (on && surface !== 'modal') readPad(); if (early && on && surface !== 'modal' && surface !== 'buttons' && !root.classList.contains('is-quiet')) adopt();
      const x = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0) + gp.x + dir.x, z = (any(BACK) ? 1 : 0) - (any(FORWARD) ? 1 : 0) + gp.z + dir.z, l = Math.max(1, Math.hypot(x, z));
      out.x = x / l; out.z = z / l; out.jump = pull(B.jump); out.act = pull(B.act); return out;
    },
    // how far the view was turned since the last time, px
    look(o) { o.lookX = lookX; o.lookY = lookY; o.zoom = zoom; lookX = lookY = zoom = 0; return o; }, // zoom: clicks of the wheel, + is further away
    // what the buttons do now: names of pictures (icons.js); dim: it would do nothing
    show(jump, act, dim = false) {
      if (art.jump !== jump) { art.jump = jump; el.jump.firstChild.innerHTML = icon(jump); } if (art.act !== act) { art.act = act; el.act.firstChild.innerHTML = icon(act); }
      if (art.dim !== dim) { art.dim = dim; el.act.classList.toggle('is-dim', dim); }
    },
    toss(o) { if (!o && tossing) { tossing = 0; el.throw.classList.remove('is-down'); } toss = o; }, // the lantern puts itself here
    where: k => el[k], get touch() { return touch; }, get running() { return on; }, tick,
    attach() { if (on) return; on = true; api.reset(); gp.start = true; root.classList.add('is-playing'); },
    detach() { if (!on) return; on = false; api.reset(); root.classList.remove('is-playing'); },
    // A modal clears every held input. On a seated ride either thumb can
    // look around, unless the ride explicitly uses the left stick for steering.
    surface(value = null) { if (surface !== value) { surface = value; early = null; api.reset(); } },
    reset() { if (tossing) tossed(tossing, false, true); gp.x = gp.z = 0; held.clear(); lookX = lookY = zoom = 0; for (const id of [...ptr.keys()]) release(id); stickEnd(); for (const k in B) { B[k].src.clear(); B[k].q.length = 0; B[k].last = false; el[k].classList.remove('is-down'); } },
    onPause(f) { pauseCb = f; }, onBack(f) { backCb = f; }, onTouch(f) { touchCb = f; },
    destroy() { api.detach(); for (const f of off) f(); pad.remove(); pads.remove(); },
  };

  const off = [], listen = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); };
  for (const t of [pad, pads]) {
    listen(t, 'pointerdown', down); listen(t, 'pointermove', move);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(t, n, e => release(e.pointerId, n === 'pointercancel'));
    listen(t, 'contextmenu', e => e.preventDefault());
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) listen(t, n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  // the wheel of the mouse, or two fingers on a trackpad: nearer and further. Only on the picture itself: a book or a list scrolls as always
  for (const t of [pad, pads]) listen(t, 'wheel', e => { if (!on || surface === 'modal') return; e.preventDefault(); const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 6 : 1); zoom += Math.max(-1.5, Math.min(1.5, px / 100)) || 0; }, { passive: false });
  listen(root, 'pointerdown', e => {
    if (e.pointerType !== 'mouse' && other(e) && root.classList.contains('is-quiet') &&
        !e.target.closest?.('button, input, select, textarea, a, [role=button], [role=dialog]'))
      early = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
  });
  listen(root, 'pointermove', e => { if (early?.id === e.pointerId) { early.x = e.clientX; early.y = e.clientY; } else if (ptr.has(e.pointerId) && other(e)) move(e); });
  for (const n of ['pointerup', 'pointercancel']) listen(root, n, e => { if (early?.id === e.pointerId) early = null; else if (other(e)) release(e.pointerId, n === 'pointercancel'); });
  listen(win, 'pointermove', e => { if (tossing === 2 && e.pointerType === 'mouse' && !ptr.has(e.pointerId) && toss?.aiming) look(e.movementX || 0, e.movementY || 0); }); // F held: the mouse aims without a button
  listen(win, 'keydown', key); listen(win, 'keyup', key);
  // nothing stays pressed: no fingers left, another app or window, the phone turned round
  listen(win, 'touchstart', e => { if (e.touches.length === 1) lift(newest); }, { passive: true }); // one finger on the glass: whatever else was still down has been lost
  for (const n of ['touchend', 'touchcancel']) listen(win, n, e => { if (!e.touches.length) { early = null; lift(); } }, { passive: true });
  listen(win, 'blur', () => { early = null; if (on) api.reset(); });
  listen(doc, 'visibilitychange', () => { if (doc.hidden && on) { api.reset(); pauseCb(); } });
  if (win.matchMedia) listen(win.matchMedia('(orientation: portrait)'), 'change', () => { early = null; lift(); lookX = lookY = 0; });
  return api;
}
