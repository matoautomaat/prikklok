// WOK WARS: hands on the chef. Keyboard, mouse, gamepad and thumbs all end up
// in one read(). Presses are queued, so a tap shorter than a frame still counts
// and two quick taps stay two taps.
import { icon } from './ui.js';

const FORWARD = ['KeyW', 'ArrowUp'], BACK = ['KeyS', 'ArrowDown'], LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight']; // by place, so ZQSD on azerty too
// no Ctrl: Ctrl+W closes the tab, and nothing can stop that
const KEYS = { Space: 'jump', KeyC: 'slide', KeyE: 'use', KeyF: 'use' };
const EMOTES = { KeyQ: 'dance', KeyR: 'wave' };
const RING = 52, REACH = 1.28, DEAD = 0.14; // joystick: ring in px, where sprinting starts, and the still middle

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
  }
  const take = b => (b.last = b.q.length ? b.q.shift() : b.src.size > 0);

  const held = new Set();
  let shift = false, sprintOn = false, emote = '', lookX = 0, lookY = 0;
  const any = l => l.some(k => held.has(k));

  // ------------------------------------------------------------ on the glass
  const pad = mk('div', 'wk-pad');
  const stick = mk('div', 'wk-stick', '<i class="wk-stick-ring"></i><i class="wk-stick-knob"></i>');
  const pads = mk('div', 'wk-btns');
  const keyB = (k, art, extra = '') => { const b = mk('div', 'wk-tb wk-tb-' + k, `<span class="wk-tb-in">${art}</span>${extra}`); b.dataset.b = k; pads.append(b); return b; };
  const arc = '<svg class="wk-tb-arc" viewBox="0 0 100 100" aria-hidden="true"><circle class="a" cx="50" cy="50" r="46" pathLength="100"/><circle class="b" cx="50" cy="50" r="46" pathLength="100"/></svg>';
  const el = {
    jump: keyB('jump', icon('jump')), slide: keyB('slide', icon('slide'), '<i class="wk-tb-cool"></i>'),
    sprint: keyB('sprint', icon('sprint'), arc), use: keyB('use', icon('empty')), emote: keyB('emote', icon('emote')),
  };
  const knob = stick.lastChild;
  pad.append(stick);
  root.append(pad, pads);

  const ptr = new Map(); // pointer id -> what it does
  let st = null; // the joystick: { id, x0, y0, x, y }
  const touchMode = v => { if (root.classList.contains('is-touch') !== v) root.classList.toggle('is-touch', v); };

  function stickMove(x, y) {
    let dx = x - st.x0, dy = y - st.y0;
    const l = Math.hypot(dx, dy), max = RING * 1.5;
    if (l > max) { st.x0 += dx * (1 - max / l); st.y0 += dy * (1 - max / l); dx *= max / l; dy *= max / l; stick.style.transform = `translate(${st.x0}px,${st.y0}px)`; } // the ring follows a thumb that wanders off
    const m = Math.min(l, max), far = m > RING * REACH;
    st.x = m < RING * DEAD ? 0 : dx / Math.max(RING, m); st.y = m < RING * DEAD ? 0 : dy / Math.max(RING, m); st.far = far;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    stick.classList.toggle('is-far', far);
  }
  function stickEnd() { st = null; stick.classList.remove('is-on', 'is-far'); stick.style.transform = ''; knob.style.transform = ''; }

  let slideAt = -9e9;
  function press(k, id) {
    ptr.set(id, { btn: k });
    el[k].classList.add('is-down');
    if (k === 'sprint') { sprintOn = !sprintOn; el.sprint.classList.toggle('is-on', sprintOn); }
    else if (k === 'emote') emote = 'dance';
    else set(k, 't' + id, true);
    if (k === 'slide' && win.performance.now() - slideAt > 1050) {
      slideAt = win.performance.now();
      const c = el.slide.lastChild; c.classList.remove('is-run'); void c.offsetWidth; c.classList.add('is-run');
    }
    try { win.navigator.vibrate?.(8); } catch { /* not allowed, fine */ }
  }

  function down(e) {
    if (!on) return;
    const touch = e.pointerType !== 'mouse';
    touchMode(touch);
    e.preventDefault();
    const b = e.target.closest?.('[data-b]');
    if (b) { capture(b, e.pointerId); press(b.dataset.b, e.pointerId); return; }
    if (!touch) { if (e.button === 0 || e.button === 2) { ptr.set(e.pointerId, { look: true, x: e.clientX, y: e.clientY, far: 0, mouse: true }); capture(pad, e.pointerId); } return; }
    capture(pad, e.pointerId);
    const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < r.width * 0.46 && !st) {
      st = { id: e.pointerId, x0: x, y0: y, x: 0, y: 0, far: false, l: r.left, t: r.top };
      ptr.set(e.pointerId, { stick: true });
      stick.style.transform = `translate(${x}px,${y}px)`; knob.style.transform = '';
      stick.classList.add('is-on');
    } else ptr.set(e.pointerId, { look: true, x: e.clientX, y: e.clientY, far: 0 });
  }
  function capture(node, id) { try { node.setPointerCapture(id); } catch { /* already gone */ } }
  function look(dx, dy) { const s = S(), k = s.sens ?? 1; lookX += dx * k; lookY += dy * k * (s.invertY ? -1 : 1); }
  function move(e) {
    const p = ptr.get(e.pointerId);
    if (!p) return;
    if (p.stick) stickMove(e.clientX - st.l, e.clientY - st.t);
    else if (p.look && !locked()) { const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.far += Math.abs(dx) + Math.abs(dy); look(dx, dy); }
  }
  function up(e) {
    const p = ptr.get(e.pointerId);
    if (!p) return;
    ptr.delete(e.pointerId);
    if (p.stick) stickEnd();
    if (p.btn) { set1(p.btn, e.pointerId); }
    if (p.mouse && e.type === 'pointerup' && p.far < 5 && on && !locked()) lock();
  }
  function set1(k, id) { if (B[k]) set(k, 't' + id, false); if (![...ptr.values()].some(q => q.btn === k)) el[k].classList.remove('is-down'); }

  // ------------------------------------------------------------ the mouse, locked to the game after a click
  const locked = () => !!doc.pointerLockElement && (doc.pointerLockElement === canvas || doc.pointerLockElement === pad);
  let mine = false; // we let go of the mouse ourselves
  function lock() { try { const q = (canvas?.requestPointerLock ? canvas : pad).requestPointerLock(); q?.catch?.(() => {}); } catch { /* not here */ } }
  function lockChange() { if (locked()) mine = false; else if (on && !mine && doc.pointerLockElement == null) pauseCb(); } // Esc only frees the mouse, the page never sees that key
  function mouseMove(e) { if (on && locked()) look(e.movementX || 0, e.movementY || 0); }

  // ------------------------------------------------------------ keys
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
  function key(e) {
    if (!on || typing(e) || e.defaultPrevented) return;
    const c = e.code, isDown = e.type === 'keydown';
    if (e.metaKey || (e.altKey && !B.use.src.size)) return;
    if (c === 'Escape' || c === 'KeyP') { if (isDown && !e.repeat) { e.preventDefault(); pauseCb(); } return; }
    const known = KEYS[c] || EMOTES[c] || c.startsWith('Shift') || FORWARD.includes(c) || BACK.includes(c) || LEFT.includes(c) || RIGHT.includes(c);
    if (!known) return;
    e.preventDefault(); // no scrolling, no Ctrl+S, no button pressed by the space bar
    if (e.repeat) return;
    if (isDown) touchMode(false);
    if (c.startsWith('Shift')) shift = isDown;
    else if (KEYS[c]) set(KEYS[c], c, isDown);
    else if (EMOTES[c]) { if (isDown) emote = EMOTES[c]; }
    else if (isDown) held.add(c); else held.delete(c);
  }

  // ------------------------------------------------------------ gamepad
  const gp = { x: 0, z: 0, sprint: false, start: false, t: 0 };
  const curve = v => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
  function readPad() {
    gp.x = gp.z = 0; gp.sprint = false;
    let g = null;
    try { for (const c of win.navigator.getGamepads?.() || []) if (c?.connected && c.axes.length >= 2) { g = c; break; } } catch { /* blocked */ }
    if (!g) { if (gp.was) { gp.was = false; for (const k in B) set(k, 'g', false); } return; }
    gp.was = true;
    const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4));
    gp.x = curve(g.axes[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); gp.z = curve(g.axes[1]) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
    gp.sprint = b(7) || b(10);
    set('jump', 'g', b(0)); set('slide', 'g', b(1)); set('use', 'g', b(2) || b(3));
    if (b(4) && !gp.e) emote = 'dance';
    gp.e = b(4);
    const now = win.performance.now(), dt = Math.min(0.05, (now - gp.t) / 1000); gp.t = now;
    const lx = curve(g.axes[2] || 0), ly = curve(g.axes[3] || 0);
    if (lx || ly) look(lx * 760 * dt, ly * 480 * dt);
    if (gp.x || gp.z || b(0)) touchMode(false);
    const start = b(9);
    if (start && !gp.start) pauseCb();
    gp.start = start;
  }

  // ------------------------------------------------------------ what the kitchen says back
  let shown = null, tired = null, stam = -1;
  function hud(e) { api.update(e.detail || {}); }

  const out = { x: 0, z: 0, jump: false, sprint: false, slide: false, use: false, lookX: 0, lookY: 0, emote: '', touch: false };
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
      out.sprint = shift || gp.sprint || sprintOn || !!st?.far;
      out.lookX = lookX; out.lookY = lookY; lookX = lookY = 0;
      out.emote = emote; emote = '';
      out.touch = root.classList.contains('is-touch');
      return out;
    },
    // { power, stamina, tired }: ui.hudUpdate passes it on by itself
    update(s) {
      if ('power' in s && s.power !== shown) {
        shown = s.power;
        el.use.firstChild.innerHTML = icon(shown || 'empty');
        el.use.classList.toggle('has', !!shown);
      }
      if ('stamina' in s) { const v = Math.round(s.stamina * 50) * 2; if (v !== stam) { stam = v; el.sprint.style.setProperty('--st', 100 - v); } }
      if ('tired' in s && !!s.tired !== tired) { tired = !!s.tired; el.sprint.classList.toggle('is-tired', tired); }
    },
    attach() {
      if (on) return;
      on = true; api.reset(); gp.start = gp.e = true;
      pad.classList.add('is-on'); pads.classList.add('is-on');
    },
    detach() {
      if (!on) return;
      on = false; api.reset();
      pad.classList.remove('is-on'); pads.classList.remove('is-on');
      if (locked()) { mine = true; doc.exitPointerLock?.(); }
    },
    reset() {
      held.clear(); shift = false; sprintOn = false; emote = ''; lookX = lookY = 0;
      for (const k in B) { B[k].src.clear(); B[k].q.length = 0; B[k].last = false; }
      ptr.clear(); stickEnd();
      for (const k in el) el[k].classList.remove('is-down', 'is-on');
    },
    onPause(cb) { pauseCb = cb || (() => {}); },
    destroy() { api.detach(); for (const f of off) f(); pad.remove(); pads.remove(); },
  };

  const off = [];
  const listen = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); };
  for (const t of [pad, pads]) {
    listen(t, 'pointerdown', down);
    listen(t, 'pointermove', move);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(t, n, up);
    listen(t, 'contextmenu', e => e.preventDefault());
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) listen(t, n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  listen(win, 'keydown', key); listen(win, 'keyup', key);
  listen(win, 'blur', () => { if (on) api.reset(); });
  listen(doc, 'visibilitychange', () => { if (doc.hidden && on) { api.reset(); pauseCb(); } });
  listen(doc, 'pointerlockchange', lockChange); listen(doc, 'mousemove', mouseMove);
  listen(root, 'wok-hud', hud);
  return api;
}
