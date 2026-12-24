// The stick and camera stay with input.js. This layer only borrows attack controls while
// fighting. Store edges until the next fixed step, including taps shorter than a frame.
import { heading } from '../camera.js';
import { HELP, HOLD } from './rt_nature.js';

export const PAD = { attack: 2, dodge: 1, jump: 0, skill0: 4, skill1: 5, skill2: 6, skill3: 7, lock: 10, cycle: 11 };
// The companions help by themselves. Only on a keyboard: E let go in time is help now, kept down for so long is wait (or go on). Seconds.
export const LONG = .35;
const ORDER = { help: HELP, hold: HOLD };
const keys = { KeyJ: 'attack', ShiftLeft: 'dodge', ShiftRight: 'dodge', Tab: 'cycle', KeyC: 'down', KeyQ: 'lock', KeyE: 'mate',
  Digit1: 'skill0', Digit2: 'skill1', Digit3: 'skill2', Digit4: 'skill3' };
const channel = id => [1, 6, 27].includes(id);
export function createController({ root, input, cam, settings, skills, fight, available, menu, start, back, paused }) {
  const win = root.ownerDocument.defaultView, off = [], pressed = new Map(), pending = [], pad = new Set();
  const listen = (on, key, fn, capture = false) => {
    const options = { capture };
    on.addEventListener(key, fn, options);
    off.push(() => on.removeEventListener(key, fn, options));
  };
  const enabled = () => !paused() && fight() && !fight().result;
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const queue = (key, aim, tap) => {
    // Limit button spam without letting a backlog of attacks swallow an evade.
    if (pending.length >= 6) {
      if (key !== 'escape' && key !== 'dodge') return;
      const i = pending.findLastIndex(a => a.key !== 'escape' && a.key !== 'dodge');
      if (i < 0 && key !== 'escape') return;
      pending.splice(i, 1);
    }
    pending.push({ key, aim, tap });
  };
  const direction = {};
  let guide = null;
  function bearing(tap) {
    // A held stick is relative to the visible camera even if another finger turned
    // the view since the last pointermove. Freeze the world angle only at release.
    if (!tap.drag) return undefined;
    heading(cam.now?.yaw ?? cam.yaw, tap.dx, tap.dy, direction);
    return Math.atan2(direction.x, direction.z);
  }
  const skillOf = k => k.startsWith('skill') ? skills()[+k.slice(-1)] : 0;
  function press(key, src, e) {
    if (pressed.has(src)) return;
    if (!enabled()) {
      if (available() && !paused() && key === 'attack') start();
      return;
    }
    const skill = skillOf(key), tap = { key, skill, x: e?.clientX, y: e?.clientY, aim: undefined, cancel: false, elapsed: 0 };
    pressed.set(src, tap);
    if (key !== 'mate' && (!e || (!skill && key !== 'attack') || channel(skill))) { tap.sent = true; if (key !== 'down') queue(key, undefined, tap); }
  }
  function release(src, cancelled = false) {
    const tap = pressed.get(src); if (!tap) return;
    pressed.delete(src);
    const i = pending.findIndex(a => a.tap === tap);
    if (cancelled || tap.cancel || !enabled()) {
      // The same pointer ID can have an earlier completed tap still in the queue.
      if (i >= 0) pending.splice(i, 1);
      return;
    }
    if (tap.key === 'mate') { if (!tap.sent) queue('help'); }
    else if (!tap.sent) queue(tap.key, bearing(tap));
    else if (i >= 0) pending[i].aim = bearing(tap);
  }
  function reset() { guide = null; pressed.clear(); pending.length = 0; pad.clear(); root.classList.remove('rt-aiming', 'rt-cancel'); }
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
    tap.dx = e.clientX - tap.x; tap.dy = e.clientY - tap.y;
    const d = Math.hypot(tap.dx, tap.dy);
    tap.drag = d > 9; tap.cancel = d > 128;
  }, true);
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(win, k, e => release(e.pointerId, k !== 'pointerup'), true);
  listen(win, 'blur', reset);
  const poll = () => {
    let g;
    try { g = Array.from(win.navigator.getGamepads?.() || []).find(p => p?.connected); } catch { /* embedded page without Gamepad permission */ }
    if (!g && !pad.size) return;
    for (const k of Object.keys(PAD)) { // an older saved setting may still hold a button that no longer exists
      const down = g?.buttons[settings.pad[k]]?.pressed;
      if (down && !pad.has(k)) { pad.add(k); press(k, 'pad-' + k); }
      if (!down && pad.delete(k)) release('pad-' + k);
    }
  };
  function read() {
    poll();
    const out = { assist: settings.assist, held: 0 };
    if (!enabled()) { reset(); return out; }
    let aiming = null;
    for (const t of pressed.values()) {
      t.elapsed += 1 / 60;
      if (t.key === 'jump' || t.key === 'down') out[t.key] = true;
      if (t.key === 'mate' && !t.sent && t.elapsed >= LONG) { t.sent = true; queue('hold'); }
      if (!t.skill && t.key !== 'attack') continue;
      t.aim = bearing(t);
      if (t.x != null && (t.cancel || t.aim != null || !t.sent && t.elapsed > .14)) aiming = t;
      if (t.cancel) continue;
      if (channel(t.skill)) out.held = t.skill;
      if (t.aim != null) out.aim = t.aim;
    }
    root.classList.toggle('rt-aiming', !!aiming);
    root.classList.toggle('rt-cancel', !!aiming?.cancel);
    guide = aiming && !aiming.cancel ? aiming.skill : null;
    // A strike and a skill share the hero's one action slot. Give each its own
    // step while allowing jump, dodge and target changes to pass immediately.
    for (let i = 0; i < pending.length;) {
      const { key, aim, tap } = pending[i], skill = skillOf(key);
      // An order to a companion only shares the number of a skill: it goes along with a strike, never with another skill.
      const order = ORDER[key], own = key === 'attack' || skill, asked = out.skill === HELP || out.skill === HOLD;
      const busy = order ? out.skill : skill ? out.attack || out.skill : own && (out.attack || out.skill && !asked);
      if (tap?.cancel || busy || out[key] && key !== 'jump') { i++; continue; }
      pending.splice(i, 1);
      if (order || skill) out.skill = order || skill;
      else out[key] = true;
      if (aim != null) out.aim = aim;
    }
    return out;
  }
  // Target selection, lock and aim assist run after read(). Draw from the
  // resolved direction, including the turn limit on an active channel.
  function preview() {
    const F = fight();
    if (guide == null || !F) return null;
    const a = F.hero.action;
    return F.preview(guide, a?.kind === 'channel' && a.skill === guide ? a.yaw : F.aim);
  }
  // What you tapped while a slow phone still got the fight ready: only the last of it counts, not a row of old blows.
  const latest = () => { if (pending.length > 1) pending.splice(0, pending.length - 1); };
  const api = { read, reset, latest, get preview() { return preview(); }, escape: () => queue('escape'), dispose() { reset(); for (const f of off) f(); } };
  return api;
}
