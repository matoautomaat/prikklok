// The stick and camera stay with input.js. This layer only borrows attack controls while
// fighting. Store edges until the next fixed step, including taps shorter than a frame.
import { heading } from '../camera.js';

export const PAD = { attack: 2, dodge: 1, capture: 3, jump: 0, skill0: 4, skill1: 5, skill2: 6, skill3: 7, lock: 10, cycle: 11 };
const keys = { KeyJ: 'attack', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyE: 'capture', Tab: 'cycle', KeyC: 'down', KeyQ: 'lock',
  Digit1: 'skill0', Digit2: 'skill1', Digit3: 'skill2', Digit4: 'skill3' };
const channel = id => [1, 6, 27].includes(id);
export function createController({ root, input, cam, settings, skills, fight, available, menu, start, capture, back, paused }) {
  const win = root.ownerDocument.defaultView, off = [], pressed = new Map(), pending = [], pad = new Set();
  const listen = (on, key, fn, capture = false) => {
    const options = { capture };
    on.addEventListener(key, fn, options);
    off.push(() => on.removeEventListener(key, fn, options));
  };
  const enabled = () => !paused() && fight() && !fight().capturing && !fight().result;
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const queue = (key, aim, src) => { if (pending.length < 6) pending.push({ key, aim, src }); };
  const skillOf = k => k.startsWith('skill') ? skills()[+k.slice(-1)] : 0;
  function press(key, src, e) {
    if (pressed.has(src)) return;
    if (!enabled()) {
      if (available() && !paused() && key === 'attack') start();
      return;
    }
    if (key === 'capture') { capture(); return; }
    const skill = skillOf(key), tap = { key, skill, x: e?.clientX, y: e?.clientY, aim: undefined, cancel: false, elapsed: 0 };
    pressed.set(src, tap);
    if (!e || (!skill && key !== 'attack') || channel(skill)) { tap.sent = true; if (key !== 'down') queue(key, undefined, src); }
  }
  function release(src, cancelled = false) {
    const tap = pressed.get(src); if (!tap) return;
    pressed.delete(src);
    if (cancelled || tap.cancel) {
      // The OS may cancel the touch before even the first update. Never consume a
      // cooldown then. Preserve earlier, completed taps sharing this pointer ID.
      const i = pending.findLastIndex(a => a.src === src);
      if (tap.sent && i >= 0) pending.splice(i, 1);
    }
    if (enabled() && !tap.sent && !tap.cancel && !cancelled) queue(tap.key, tap.aim);
  }
  function reset() { api.preview = null; pressed.clear(); pending.length = 0; pad.clear(); root.classList.remove('rt-aiming', 'rt-cancel'); }
  listen(win, 'keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (paused()) {
      if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'KeyK') { stop(e); if (!e.repeat) back(); }
      return;
    }
    if (available() && ['KeyK', 'KeyI'].includes(e.code)) { stop(e); if (!e.repeat) menu(e.code === 'KeyK' ? 'skills' : 'gear'); return; }
    if (!enabled()) { if (available() && e.code === 'KeyJ' && !e.repeat) start(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') { stop(e); if (!e.repeat) back(); return; }
    const k = keys[e.code]; if (!k) return; stop(e); if (!e.repeat) press(k, e.code);
  }, true);
  listen(win, 'keyup', e => release(e.code), true);
  listen(root, 'contextmenu', e => { if (enabled()) e.preventDefault(); });
  listen(root, 'pointerdown', e => {
    const b = e.target.closest('[data-rt-key]'), mouse = e.pointerType === 'mouse' && e.target.closest('.sky-pad');
    if (!enabled() || !(b || mouse) || mouse && e.button !== 0 && e.button !== 2) return;
    if (mouse && e.button === 2) { queue('lock'); return; } // right drag still turns the camera
    stop(e); const el = b || mouse; el.setPointerCapture?.(e.pointerId);
    input.tick(7); press(b?.dataset.rtKey || 'attack', e.pointerId, e);
  }, true);
  listen(root, 'pointermove', e => {
    const tap = pressed.get(e.pointerId); if (!tap || !tap.skill && tap.key !== 'attack') return;
    const dx = e.clientX - tap.x, dy = e.clientY - tap.y, d = Math.hypot(dx, dy), a = {};
    if (d > 9) { heading(cam.yaw, dx, dy, a); tap.aim = Math.atan2(a.x, a.z); }
    else tap.aim = undefined;
    tap.cancel = d > 128;
  }, true);
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(win, k, e => release(e.pointerId, k !== 'pointerup'), true);
  listen(win, 'blur', reset);
  const poll = () => {
    let g;
    try { g = Array.from(win.navigator.getGamepads?.() || []).find(p => p?.connected); } catch { /* embedded page without Gamepad permission */ }
    if (!g && !pad.size) return;
    for (const [k, i] of Object.entries(settings.pad)) {
      const down = g?.buttons[i]?.pressed;
      if (down && !pad.has(k)) { pad.add(k); press(k, 'pad-' + k); }
      if (!down && pad.delete(k)) release('pad-' + k);
    }
  };
  function read() {
    poll();
    const out = { assist: settings.assist, held: 0 };
    let aiming = null;
    for (const t of pressed.values()) {
      t.elapsed += 1 / 60;
      if (t.key === 'jump' || t.key === 'down') out[t.key] = true;
      if (!t.skill && t.key !== 'attack') continue;
      if (t.x != null && (t.cancel || t.aim != null || !t.sent && t.elapsed > .14)) aiming = t;
      if (t.cancel) continue;
      if (channel(t.skill)) out.held = t.skill;
      if (t.aim != null) out.aim = t.aim;
    }
    root.classList.toggle('rt-aiming', !!aiming);
    root.classList.toggle('rt-cancel', !!aiming?.cancel);
    api.preview = aiming && !aiming.cancel ? fight()?.preview(aiming.skill, aiming.aim ?? fight().aim) : null;
    while (pending.length) {
      const { key, aim } = pending[0], skill = skillOf(key);
      if (skill && out.skill || out[key] && key !== 'jump') break;
      pending.shift();
      if (skill) out.skill = skill;
      else out[key] = true;
      if (aim != null) out.aim = aim;
    }
    return out;
  }
  const api = { read, reset, preview: null, escape: () => queue('escape'), dispose() { reset(); for (const f of off) f(); } };
  return api;
}
