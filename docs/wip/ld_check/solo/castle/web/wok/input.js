// WOK WARS: hands on the chef. Keyboard, mouse, gamepad and thumbs all end up
// in one read(). Presses are queued, so a tap shorter than a frame still counts
// and two quick taps stay two taps.
import { icon } from './ui.js';

const FORWARD = ['KeyW', 'ArrowUp'], BACK = ['KeyS', 'ArrowDown'], LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight']; // by place, so ZQSD on azerty too
const MOVE = [...FORWARD, ...BACK, ...LEFT, ...RIGHT];
const KEYS = { Space: 'jump', KeyC: 'slide', KeyE: 'use', KeyF: 'use' };
const EMOTES = { KeyQ: 'dance', KeyR: 'wave' };
const RING = 42, FULL = 34, DEAD = 6; // the stick, in px: the ring, where you run at full speed, and the still middle
const SLOP = 12, LOOK = 0.67; // px a finger may wobble before the camera turns, and how far it turns

export function createInput(root, canvas, settings = {}) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const S = () => (typeof settings === 'function' ? settings() : settings) || {};
  const mk = (tag, cls, html) => { const e = doc.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
  let on = false, pauseCb = () => {};

  // ------------------------------------------------------------ a button that forgets nothing
  const button = () => ({ src: new Set(), q: [], last: false });
  const B = { jump: button(), slide: button(), use: button() };
  function set(k, src, down) {
    const b = B[k], was = b.src.size > 0;
    if (down) b.src.add(src); else b.src.delete(src);
    const now = b.src.size > 0;
    if (now !== was && b.q.length < 6) b.q.push(now);
    if (now) used(k);
  }
  const take = b => (b.last = b.q.length ? b.q.shift() : b.src.size > 0);

  const held = new Set(), told = new Set();
  let emote = '', lookX = 0, lookY = 0;
  const any = l => l.some(k => held.has(k));
  // the first time each control is used, for the words next to them
  function used(k) { if (!told.has(k)) { told.add(k); root.dispatchEvent(new CustomEvent('wok-used', { detail: k })); } }

  // ------------------------------------------------------------ on the glass
  const pad = mk('div', 'wk-pad');
  const stick = mk('div', 'wk-stick', '<i class="wk-stick-ring"></i><i class="wk-stick-knob"></i>');
  const pads = mk('div', 'wk-btns');
  const keyB = (k, art, extra = '') => { const b = mk('div', 'wk-tb wk-tb-' + k, `<span class="wk-tb-in">${art}</span>${extra}`); b.dataset.b = k; pads.append(b); return b; };
  const el = { jump: keyB('jump', icon('jump')), slide: keyB('slide', icon('slide'), '<i class="wk-tb-cool"></i>'), use: keyB('use', '') }; // use is only there while you hold an ingredient
  const knob = stick.lastChild;
  pad.append(stick);
  root.append(pad, pads);

  const ptr = new Map(); // pointer id -> what it does
  let st = null; // the joystick: { x0, y0, x, y }
  const touchMode = v => { if (root.classList.contains('is-touch') !== v) root.classList.toggle('is-touch', v); };

  function stickMove(x, y) {
    let dx = x - st.x0, dy = y - st.y0;
    const l = Math.hypot(dx, dy), max = RING * 1.1;
    if (l > max) { const k = 1 - max / l; st.x0 += dx * k; st.y0 += dy * k; dx *= 1 - k; dy *= 1 - k; stick.style.transform = `translate(${st.x0}px,${st.y0}px)`; } // the ring follows a thumb that wanders off
    const m = Math.min(l, max), v = Math.min(1, Math.max(0, m - DEAD) / (FULL - DEAD)); // from nothing to running without a jump in between
    st.x = m ? dx / m * v : 0; st.y = m ? dy / m * v : 0;
    const k = m > FULL ? FULL / m : 1;
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    if (v > 0.3) used('move');
  }
  function stickEnd() { st = null; stick.classList.remove('is-on'); stick.style.transform = ''; knob.style.transform = ''; }

  let slideAt = -9e9;
  function press(k, id) {
    ptr.set(id, { btn: k });
    el[k].classList.add('is-down');
    set(k, 't' + id, true);
    if (k === 'slide' && win.performance.now() - slideAt > 1050) {
      slideAt = win.performance.now();
      const c = el.slide.lastChild; c.classList.remove('is-run'); void c.offsetWidth; c.classList.add('is-run');
    }
    try { win.navigator.vibrate?.(8); } catch { /* not allowed, fine */ }
  }
  function release(id) {
    const p = ptr.get(id);
    if (!p) return;
    ptr.delete(id);
    if (p.stick) stickEnd();
    if (p.btn) { set(p.btn, 't' + id, false); if (![...ptr.values()].some(q => q.btn === p.btn)) el[p.btn].classList.remove('is-down'); }
  }
  let newest = null;
  function lift(but) { for (const [id, p] of [...ptr]) if (!p.mouse && id !== but) release(id); }

  function down(e) {
    if (!on) return;
    const touch = e.pointerType !== 'mouse';
    touchMode(touch);
    e.preventDefault();
    newest = e.pointerId;
    const b = e.target.closest?.('[data-b]');
    if (b) { capture(b, e.pointerId); press(b.dataset.b, e.pointerId); return; }
    capture(pad, e.pointerId);
    const looks = { look: true, x: e.clientX, y: e.clientY, slop: touch ? SLOP : 3, mouse: !touch };
    if (!touch) { ptr.set(e.pointerId, looks); return; }
    const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < r.width * 0.46) {
      if (st) return; // one thumb walks, a second one there does nothing
      st = { x0: x, y0: y, x: 0, y: 0, l: r.left, t: r.top };
      ptr.set(e.pointerId, { stick: true });
      stick.style.transform = `translate(${x}px,${y}px)`; knob.style.transform = '';
      stick.classList.add('is-on');
    } else if (![...ptr.values()].some(p => p.look)) ptr.set(e.pointerId, looks);
  }
  function capture(node, id) { try { node.setPointerCapture(id); } catch { /* already gone */ } }
  function look(dx, dy) { const s = S(), k = (s.sens ?? 1) * LOOK; lookX += dx * k; lookY += dy * k * (s.invertY ? -1 : 1); }
  function move(e) {
    const p = ptr.get(e.pointerId);
    if (!p) return;
    if (p.mouse && !e.buttons) return release(e.pointerId); // let go outside the window
    if (p.stick) return stickMove(e.clientX - st.l, e.clientY - st.t);
    if (!p.look) return;
    let dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (p.slop) { const l = Math.hypot(dx, dy); if (l <= p.slop) return; dx *= 1 - p.slop / l; dy *= 1 - p.slop / l; p.slop = 0; }
    p.x = e.clientX; p.y = e.clientY;
    look(dx, dy);
  }

  // ------------------------------------------------------------ keys
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
  function key(e) {
    const c = e.code;
    if (!on) return;
    if (e.type === 'keyup') { // letting go always counts, whatever else is pressed
      if (c.startsWith('Meta')) { held.clear(); for (const k in KEYS) set(KEYS[k], k, false); } // a Mac keeps the other keys to itself while cmd is down
      held.delete(c);
      if (KEYS[c]) { set(KEYS[c], c, false); if (!typing(e)) e.preventDefault(); }
      return;
    }
    if (typing(e) || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) { e.preventDefault(); pauseCb(); } return; }
    if (!KEYS[c] && !EMOTES[c] && !MOVE.includes(c)) return;
    e.preventDefault(); // no scrolling, no button pressed by the space bar
    if (e.repeat) { if (MOVE.includes(c)) held.add(c); return; } // still down after a pause: go on walking
    touchMode(false);
    if (KEYS[c]) set(KEYS[c], c, true);
    else if (EMOTES[c]) emote = EMOTES[c];
    else { held.add(c); used('move'); }
  }

  // ------------------------------------------------------------ gamepad
  const gp = { x: 0, z: 0, start: false, t: 0 };
  const curve = v => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
  function readPad() {
    gp.x = gp.z = 0;
    let g = null;
    try { for (const c of win.navigator.getGamepads?.() || []) if (c?.connected && c.axes.length >= 2) { g = c; break; } } catch { /* blocked */ }
    if (!g) { if (gp.was) { gp.was = false; for (const k in B) set(k, 'g', false); } return; }
    gp.was = true;
    const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4));
    gp.x = curve(g.axes[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); gp.z = curve(g.axes[1]) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
    set('jump', 'g', b(0)); set('slide', 'g', b(1)); set('use', 'g', b(2) || b(3));
    if (b(4) && !gp.e) emote = 'dance';
    gp.e = b(4);
    const now = win.performance.now(), dt = Math.min(0.05, (now - gp.t) / 1000); gp.t = now;
    const lx = curve(g.axes[2] || 0), ly = curve(g.axes[3] || 0);
    if (lx || ly) look(lx * 760 * dt, ly * 480 * dt);
    if (gp.x || gp.z || b(0)) { touchMode(false); used('move'); }
    const start = b(9);
    if (start && !gp.start) pauseCb();
    gp.start = start;
  }

  // ------------------------------------------------------------ what the race says back
  let shown = null;
  function hud(e) { api.update(e.detail || {}); }

  const out = { x: 0, z: 0, jump: false, slide: false, use: false, lookX: 0, lookY: 0, emote: '', touch: false };
  const api = {
    // Once per simulation step. The same object comes back every time.
    read() {
      if (on) readPad();
      let x = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0) + gp.x, z = (any(BACK) ? 1 : 0) - (any(FORWARD) ? 1 : 0) + gp.z;
      if (st) { x += st.x; z += st.y; }
      const l = Math.hypot(x, z);
      if (l > 1) { x /= l; z /= l; }
      out.x = x; out.z = z;
      out.jump = take(B.jump); out.slide = take(B.slide); out.use = take(B.use);
      out.lookX = lookX; out.lookY = lookY; lookX = lookY = 0;
      out.emote = emote; emote = '';
      out.touch = root.classList.contains('is-touch');
      return out;
    },
    // { power }: ui.hudUpdate passes it on by itself
    update(s) {
      if (!('power' in s) || s.power === shown) return;
      shown = s.power;
      if (shown) el.use.firstChild.innerHTML = icon(shown);
      el.use.classList.toggle('has', !!shown);
    },
    attach() {
      if (on) return;
      on = true; api.reset(); told.clear(); gp.start = gp.e = true;
      pad.classList.add('is-on'); pads.classList.add('is-on');
    },
    detach() {
      if (!on) return;
      on = false; api.reset();
      pad.classList.remove('is-on'); pads.classList.remove('is-on');
    },
    reset() {
      held.clear(); emote = ''; lookX = lookY = 0;
      for (const id of [...ptr.keys()]) release(id);
      stickEnd();
      for (const k in B) { B[k].src.clear(); B[k].q.length = 0; B[k].last = false; el[k].classList.remove('is-down'); }
    },
    onPause(cb) { pauseCb = cb || (() => {}); },
    destroy() { api.detach(); for (const f of off) f(); pad.remove(); pads.remove(); },
  };

  const off = [];
  const listen = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); };
  for (const t of [pad, pads]) {
    listen(t, 'pointerdown', down);
    listen(t, 'pointermove', move);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(t, n, e => release(e.pointerId));
    listen(t, 'contextmenu', e => e.preventDefault());
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) listen(t, n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  listen(win, 'keydown', key); listen(win, 'keyup', key);
  // nothing stays pressed: no fingers left, another app or window, the phone turned round
  listen(win, 'touchstart', e => { if (e.touches.length === 1) lift(newest); }, { passive: true }); // one finger on the glass: whatever else was still down has been lost
  for (const n of ['touchend', 'touchcancel']) listen(win, n, e => { if (!e.touches.length) lift(); }, { passive: true });
  listen(win, 'blur', () => { if (on) api.reset(); });
  listen(doc, 'visibilitychange', () => { if (doc.hidden && on) { api.reset(); pauseCb(); } });
  listen(win.matchMedia('(orientation: portrait)'), 'change', () => lift());
  listen(root, 'wok-hud', hud);
  return api;
}
