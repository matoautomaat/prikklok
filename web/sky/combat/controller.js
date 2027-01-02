// The stick and camera stay with input.js. This layer only borrows attack controls while
// fighting. Store edges until the next fixed step, including taps shorter than a frame.
// Five buttons at most: the weapon, dodge beside it, three spells round it. Dodging is only that button (or its key): no swipe
// and no drag ever dodges. Your animals never fight: nothing here is for them.
import { heading } from '../camera.js';
import { AIM, CLICK, HALF, meaning } from './hands.js';
import { GATHER } from './rt_chain.js';

export const PAD = { attack: 0, skill0: 2, skill1: 3, skill2: 1, dodge: 5, dodge2: 7, jump: 4, lock: 10, cycle: 11 };
// The dodge button kept pressed after its dodge: a high leap. In the air it climbs, or sinks when you are high already.
const HOLD = .36, PRESS = 14, HIGH = 2.2; // seconds; ticks a leap holds the key; metres
const keys = { KeyJ: 'attack', ShiftLeft: 'dodge', ShiftRight: 'dodge', Tab: 'cycle', KeyC: 'down', KeyQ: 'lock',
  Space: 'big', Digit1: 'skill0', Digit2: 'skill1', Digit3: 'skill2' };
const KEPT = .2; // seconds: longer than this the weapon is kept pressed and not tapped (rt_chain.js: you gather one great blow)
export function createController({ root, input, cam, settings, skills, fight, available, menu, start, roll = () => {}, back, paused, pick = () => null }) {
  const win = root.ownerDocument.defaultView, off = [], pressed = new Map(), pending = [], pad = new Set(), glass = new Map();
  let want = null, tries = 0, leap = 0, loose = null; // loose: where the blow goes that you gathered and now let go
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
  const skillOf = k => k.startsWith('skill') ? skills()[+k.slice(-1)] || 0 : 0;
  // The first blow in the open. start() gives an answer at once and puts this press on the recording itself.
  const open = () => { if (available() && !paused()) start(); };
  const early = new Map(); // a thumb or key that lay on the weapon before the fight began. The beginning wipes the hands (reset); read() takes these over, or whoever holds strikes once and then stands still
  const foe = () => root.classList.contains('rt-foe'); // the big button is the weapon already
  function press(key, src, e) {
    if (pressed.has(src)) return;
    if (key === 'big') key = fight()?.hero.hover > 0 ? 'jump' : 'attack'; // the space bar is the big button
    if (!enabled()) {
      if (key === 'attack') { early.set(src, { x: e?.clientX, y: e?.clientY, at: e?.timeStamp, mouse: e?.pointerType === 'mouse' }); open(); } else if (key === 'dodge' && available()) roll();
      return;
    }
    const skill = skillOf(key), tap = { key, skill, x: e?.clientX, y: e?.clientY, at: e?.timeStamp, aim: undefined, cancel: false, elapsed: 0, mouse: e?.pointerType === 'mouse' };
    if (key.startsWith('skill') && !skill) return;
    if (key === 'dodge') tap.deaf = fight().hero.dodgeCd > 0; // during the pause: only the small sign (rt_hero.js), also when it is kept pressed
    pressed.set(src, tap);
    // A blow starts on the way down. Only a spell on the glass waits for the finger, so that it can be aimed.
    if (!e || !skill) { tap.sent = true; if (key !== 'down') queue(key, undefined, tap); }
  }
  function release(src, cancelled = false, e = null) {
    early.delete(src); const tap = pressed.get(src); if (!tap) return;
    pressed.delete(src);
    const i = pending.findIndex(a => a.tap === tap);
    if (tap.key === 'attack' && tap.x != null) {
      if (!enabled()) return;
      // The OS took the finger. The blow itself was meant: it began when the finger came down.
      if (cancelled) return;
      if (tap.cancel) return;
      if (tap.drag && e.timeStamp - tap.at > AIM) { if ((fight().hero.gather || 0) >= GATHER.least) loose = bearing(tap); else queue('attack', bearing(tap)); } // dragged slowly: the next one, or what you gathered, goes that way
      return;
    }
    if (cancelled || tap.cancel || !enabled()) {
      // The same pointer ID can have an earlier completed tap still in the queue.
      if (i >= 0) pending.splice(i, 1);
      return;
    }
    if (!tap.sent) queue(tap.key, bearing(tap));
    else if (i >= 0) pending[i].aim = bearing(tap);
  }
  function reset() {
    guide = want = loose = null; pressed.clear(); glass.clear(); pending.length = 0; pad.clear(); leap = 0;
    root.classList.remove('rt-aiming', 'rt-cancel');
  }
  listen(win, 'keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (e.code !== 'Escape' && e.target?.closest?.('input,textarea,.ch')) return; // you type (the chat, a name): an i, k or j there is a letter
    if (paused()) {
      if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'KeyK') { stop(e); if (!e.repeat) back(); }
      return;
    }
    if (available() && ['KeyK', 'KeyI'].includes(e.code)) { stop(e); if (!e.repeat) menu(e.code === 'KeyK' ? 'skills' : 'gear'); return; }
    if (!enabled()) {
      const k = keys[e.code], side = foe() && available();
      if (e.code === 'KeyJ' && !e.repeat) press('attack', e.code); else if (side && (k === 'big' || k === 'dodge')) { stop(e); if (!e.repeat) press(k, e.code); }
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') { stop(e); if (!e.repeat) back(); return; }
    const k = keys[e.code]; if (!k) return; hand(false); stop(e); if (!e.repeat) press(k, e.code);
  }, true);
  listen(win, 'keyup', e => release(e.code), true);
  listen(root, 'contextmenu', e => { if (enabled()) e.preventDefault(); });
  const width = () => root.getBoundingClientRect?.() || { left: 0, width: root.clientWidth || 0 };
  listen(root, 'pointerdown', e => {
    const b = e.target.closest('[data-rt-key]'), mouse = e.pointerType === 'mouse', field = e.target.closest('.sky-pad');
    if (paused()) return;
    hand(false);
    if (!enabled()) {
      if (b && !fight()) { stop(e); input.tick(7); press(b.dataset.rtKey, e.pointerId, e); }
      else if (field && mouse && e.button === 0 && !fight()) glass.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp, open: true });
      return;
    }
    if (b || field && mouse && e.button === 0) {
      stop(e); (b || field).setPointerCapture?.(e.pointerId);
      const key = b?.dataset.rtKey || 'attack';
      input.tick(7); press(key, e.pointerId, e); return;
    }
    if (!field || mouse && e.button !== 2) return;
    const r = width(); // input.js walks and looks with this finger; here it is only watched
    glass.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp, mouse, left: !mouse && e.clientX - r.left < r.width * HALF });
  }, true);
  listen(root, 'pointermove', e => {
    if (glass.has(e.pointerId)) return; // that is the camera's or the stick's (input.js)
    const tap = pressed.get(e.pointerId); if (!tap) return;
    if (!tap.skill && tap.key !== 'attack') return;
    tap.dx = e.clientX - tap.x; tap.dy = e.clientY - tap.y;
    const d = Math.hypot(tap.dx, tap.dy);
    tap.drag = d > (tap.skill ? 9 : 16); tap.cancel = d > 128 && !tap.kept; /* a gathered blow cannot be taken back, only aimed: letting go is what strikes */
  }, true);
  function lift(e, cancelled) {
    const g = glass.get(e.pointerId);
    if (!g) return release(e.pointerId, cancelled, e);
    glass.delete(e.pointerId); if (cancelled) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, ms = e.timeStamp - g.at, d = Math.hypot(dx, dy);
    if (g.open) { if (d < CLICK.near && ms < CLICK.ms && !fight()) open(); return; }
    if (!enabled() || g.mouse) return;
    if (meaning(dx, dy, ms, g.left) === 'tap') { const id = pick(e.clientX, e.clientY); if (id != null) { want = id; tries = 0; } }
  }
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(win, k, e => lift(e, k !== 'pointerup'), true);
  listen(win, 'blur', () => { early.clear(); reset(); });
  // Which hands play now: the corner of a button shows the key of the controller or of the keyboard.
  const hand = on => root.classList.toggle('is-pad', on);
  const device = () => {
    try { return Array.from(win.navigator.getGamepads?.() || []).find(p => p?.connected); } catch { return null; /* embedded page without Gamepad permission */ }
  };
  const poll = () => {
    const g = device();
    if (!g && !pad.size) return;
    for (const k of Object.keys(PAD)) { // an older saved setting may still hold a button that no longer exists
      const down = g?.buttons[settings.pad[k]]?.pressed;
      if (down && !pad.has(k)) { hand(true); pad.add(k); press(k === 'dodge2' ? 'dodge' : k, 'pad-' + k); }
      if (!down && pad.delete(k)) release('pad-' + k);
    }
  };
  // Not in a fight: X strikes when an animal is near (input.js leaves that button alone then).
  let struck = false;
  function idle() {
    const g = device(), hit = !!((g?.buttons[2]?.pressed && root.classList.contains('rt-near')) || g?.buttons[0]?.pressed && foe()), out = !!g?.buttons[1]?.pressed && foe();
    if (hit && !struck) { hand(true); open(); } if (out && !struck) { hand(true); if (available()) roll(); } struck = hit || out;
  }
  function read() {
    poll();
    const out = { assist: settings.assist, held: 0 };
    if (!enabled()) { reset(); return out; }
    for (const [src, q] of early) if (!pressed.has(src)) pressed.set(src, { ...q, key: 'attack', skill: 0, aim: undefined, cancel: false, elapsed: 0, sent: true });
    early.clear();
    let aiming = null; if (loose != null) { out.aim = loose; loose = null; }
    const air = fight().hero.hover > 0;
    for (const [src, t] of pressed) {
      t.elapsed += 1 / 60;
      if (t.key === 'jump' || t.key === 'down') out[air && t.key === 'jump' && src === 'pad-jump' && t.elapsed > .25 ? 'down' : t.key] = true;
      if (t.key === 'dodge' && t.elapsed > HOLD && (air || !t.deaf)) {
        if (air) out[t.way ??= fight().hero.height > HIGH ? 'down' : 'jump'] = true; else if (!t.done) leap = PRESS;
        t.done = true;
      }
      if (!t.skill && t.key !== 'attack') continue;
      // The weapon kept pressed: you gather, and when you let go the great blow comes. Keep holding and it comes by itself, again and again: who taps slowly can just hold.
      if (t.key === 'attack' && !t.cancel && t.elapsed >= KEPT && !pending.some(a => a.key === 'attack')) out.press = t.kept = true;
      t.aim = t.skill || t.elapsed * 1000 > AIM ? bearing(t) : undefined; // the weapon: a tap that slips is no aiming
      if (t.x != null && (t.cancel && (t.skill || t.aim != null) || t.aim != null || !t.sent && t.elapsed > .14)) aiming = t;
      if (t.cancel) continue;
      if (t.aim != null) out.aim = t.aim;
    }
    if (leap > 0) { leap--; out.jump = true; }
    // A tap on another animal: go on to the next until it is that one.
    if (want != null) {
      const F = fight();
      if (F.target?.id === want || ++tries > F.enemies.length || !F.enemies.some(q => q.id === want && q.hp > 0)) want = null;
      else out.cycle = true;
    }
    root.classList.toggle('rt-aiming', !!aiming);
    root.classList.toggle('rt-cancel', !!aiming?.cancel);
    guide = aiming && !aiming.cancel ? aiming.skill : null;
    // A strike and a skill share the hero's one action slot. Give each its own
    // step while allowing jump, dodge and target changes to pass immediately.
    for (let i = 0; i < pending.length;) {
      const { key, aim, tap } = pending[i], skill = skillOf(key);
      const busy = (key === 'attack' || skill) && (out.attack || out.skill);
      if (tap?.cancel && tap.skill || busy || out[key] && key !== 'jump') { i++; continue; }
      pending.splice(i, 1);
      if (skill) out.skill = skill;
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
  return {
    read, reset, idle, latest, choose(id) { if (id != null) { want = id; tries = 0; } }, // CAMERA: a flick of the view
    get preview() { return preview(); },
    get holding() { for (const t of pressed.values()) if (!t.cancel) return true; return false; }, // a finger that lies still on a button is a hand on the game too
    escape: () => queue('escape'),
    strike: () => queue('attack'), // the press that began the fight is its first blow
    dispose() { early.clear(); reset(); for (const f of off) f(); },
  };
}
