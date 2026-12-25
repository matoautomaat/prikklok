// The stick and camera stay with input.js. This layer only borrows attack controls while
// fighting. Store edges until the next fixed step, including taps shorter than a frame.
// Five buttons at most: the weapon, dodge beside it, three spells round it. A quick swipe on the right half (it may begin on
// the weapon) or a flick of the walking thumb is a dodge too; the companion helps by itself.
import { heading } from '../camera.js';
import { HELP, HOLD } from './rt_nature.js';
import { CLICK, HALF, SWIPE, downward, meaning, upward } from './hands.js';

export const PAD = { attack: 0, skill0: 2, skill1: 3, skill2: 1, dodge: 5, dodge2: 7, jump: 4, lock: 10, cycle: 11, mate: 12 };
// The companion key: let go in time is help now, kept down for so long is wait (or go on). Seconds.
export const LONG = .35;
const LEAP = 24, AIR = 24, PRESS = 14; // ticks: a second swipe after a dodge, how long one swipe climbs or sinks, how long a leap holds the key
const ORDER = { help: HELP, hold: HOLD };
const keys = { KeyJ: 'attack', ShiftLeft: 'dodge', ShiftRight: 'dodge', Tab: 'cycle', KeyC: 'down', KeyQ: 'lock', KeyE: 'mate',
  Space: 'big', Digit1: 'skill0', Digit2: 'skill1', Digit3: 'skill2' };
const AGAIN = { first: .45, every: .45 }; // seconds, weapon kept pressed
export function createController({ root, input, cam, settings, skills, fight, available, menu, start, roll = () => {}, back, paused, pick = () => null }) {
  const win = root.ownerDocument.defaultView, off = [], pressed = new Map(), pending = [], pad = new Set(), glass = new Map();
  let want = null, tries = 0, sinceDodge = 99, timed = { jump: 0, down: 0 };
  const listen = (on, key, fn, capture = false) => {
    const options = { capture };
    on.addEventListener(key, fn, options);
    off.push(() => on.removeEventListener(key, fn, options));
  };
  const enabled = () => !paused() && fight() && !fight().result;
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const queue = (key, aim, tap, way) => {
    // Limit button spam without letting a backlog of attacks swallow an evade.
    if (pending.length >= 6) {
      if (key !== 'escape' && key !== 'dodge') return;
      const i = pending.findLastIndex(a => a.key !== 'escape' && a.key !== 'dodge');
      if (i < 0 && key !== 'escape') return;
      pending.splice(i, 1);
    }
    pending.push({ key, aim, tap, way });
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
  const foe = () => root.classList.contains('rt-foe'); // the big button is the weapon already
  function press(key, src, e) {
    if (pressed.has(src)) return;
    if (key === 'big') key = fight()?.hero.hover > 0 ? 'jump' : 'attack'; // the space bar is the big button
    if (!enabled()) {
      if (key === 'attack') open(); else if (key === 'dodge' && available()) roll();
      return;
    }
    const skill = skillOf(key), tap = { key, skill, x: e?.clientX, y: e?.clientY, at: e?.timeStamp, aim: undefined, cancel: false, elapsed: 0, mouse: e?.pointerType === 'mouse' };
    if (key.startsWith('skill') && !skill) return;
    pressed.set(src, tap);
    // A blow starts on the way down. Only a spell on the glass waits for the finger, so that it can be aimed.
    if (key !== 'mate' && (!e || !skill)) { tap.sent = true; if (key !== 'down') queue(key, undefined, tap); }
  }
  const evade = way => { queue('dodge', undefined, null, way); };
  // A swipe, from the glass or from the weapon: a dodge; a second one up right after it is a leap; in the air it climbs or sinks.
  function swipe(dx, dy) {
    const l = Math.hypot(dx, dy) || 1, air = fight()?.hero.hover > 0;
    if (air && upward(dx, dy)) timed.jump = AIR;
    else if (air && downward(dx, dy)) timed.down = AIR;
    else if (sinceDodge <= LEAP && upward(dx, dy)) { timed.jump = PRESS; sinceDodge = 99; }
    else evade({ x: dx / l, z: dy / l });
    input.tick(9);
  }
  function release(src, cancelled = false, e = null) {
    const tap = pressed.get(src); if (!tap) return;
    pressed.delete(src);
    const i = pending.findIndex(a => a.tap === tap);
    if (tap.key === 'attack' && tap.x != null) {
      if (!enabled()) return;
      // The OS took the finger. The blow itself was meant: it began when the finger came down.
      if (cancelled) return;
      if (!tap.mouse && meaning(tap.dx || 0, tap.dy || 0, e.timeStamp - tap.at) === 'dodge') { if (i >= 0) pending.splice(i, 1); swipe(tap.dx, tap.dy); }
      else if (tap.cancel) return;
      else if (!tap.again && tap.drag && e.timeStamp - tap.at > SWIPE.ms) queue('attack', bearing(tap)); // dragged slowly: the next one goes that way
      return;
    }
    if (cancelled || tap.cancel || !enabled()) {
      // The same pointer ID can have an earlier completed tap still in the queue.
      if (i >= 0) pending.splice(i, 1);
      return;
    }
    if (tap.key === 'mate') { if (!tap.sent) queue('help'); }
    else if (!tap.sent) queue(tap.key, bearing(tap));
    else if (i >= 0) pending[i].aim = bearing(tap);
  }
  function reset() {
    guide = want = null; pressed.clear(); glass.clear(); pending.length = 0; pad.clear(); timed.jump = timed.down = 0; sinceDodge = 99;
    root.classList.remove('rt-aiming', 'rt-cancel');
  }
  listen(win, 'keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (paused()) {
      if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'KeyK') { stop(e); if (!e.repeat) back(); }
      return;
    }
    if (available() && ['KeyK', 'KeyI'].includes(e.code)) { stop(e); if (!e.repeat) menu(e.code === 'KeyK' ? 'skills' : 'gear'); return; }
    if (!enabled()) {
      const k = keys[e.code], side = foe() && available();
      if (e.code === 'KeyJ' && !e.repeat) open(); else if (side && (k === 'big' || k === 'dodge')) { stop(e); if (!e.repeat) press(k, e.code); }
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
    glass.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp, mouse, young: !mouse, left: !mouse && e.clientX - r.left < r.width * HALF });
  }, true);
  listen(root, 'pointermove', e => {
    const g = glass.get(e.pointerId);
    if (g) {
      // Until it is clear that this is no dodge the camera stays still; then it gets the whole way at once.
      if (g.young && !g.left && enabled()) { if (e.timeStamp - g.at <= SWIPE.ms) e.stopImmediatePropagation(); else g.young = false; }
      return;
    }
    const tap = pressed.get(e.pointerId); if (!tap) return;
    if (tap.key === 'mate') { if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 64) tap.cancel = true; return; } // slid off it: nothing
    if (!tap.skill && tap.key !== 'attack') return;
    tap.dx = e.clientX - tap.x; tap.dy = e.clientY - tap.y;
    const d = Math.hypot(tap.dx, tap.dy);
    tap.drag = d > (tap.skill ? 9 : 16); tap.cancel = d > 128;
  }, true);
  function lift(e, cancelled) {
    const g = glass.get(e.pointerId);
    if (!g) return release(e.pointerId, cancelled, e);
    glass.delete(e.pointerId); if (cancelled) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, ms = e.timeStamp - g.at, d = Math.hypot(dx, dy);
    if (g.open) { if (d < CLICK.near && ms < CLICK.ms && !fight()) open(); return; }
    if (!enabled()) return;
    if (g.mouse) { if (d < CLICK.near && ms < CLICK.ms) evade(null); return; }
    const what = meaning(dx, dy, ms, g.left);
    if (what === 'dodge') swipe(dx, dy);
    else if (what === 'tap') { const id = pick(e.clientX, e.clientY); if (id != null) { want = id; tries = 0; } }
  }
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(win, k, e => lift(e, k !== 'pointerup'), true);
  listen(win, 'blur', reset);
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
  // stick: what the walking thumb asks this step. A swipe has its own direction and puts it there.
  function read(stick = null) {
    poll();
    const out = { assist: settings.assist, held: 0 };
    if (!enabled()) { reset(); return out; }
    sinceDodge++;
    let aiming = null;
    const air = fight().hero.hover > 0;
    for (const [src, t] of pressed) {
      t.elapsed += 1 / 60;
      if (t.key === 'jump' || t.key === 'down') out[air && t.key === 'jump' && src === 'pad-jump' && t.elapsed > .25 ? 'down' : t.key] = true;
      if (t.key === 'mate' && !t.sent && !t.cancel && t.elapsed >= LONG) { t.sent = true; input.tick(14); queue('hold'); }
      if (!t.skill && t.key !== 'attack') continue;
      // Keeping the weapon pressed goes on striking, for whoever taps slowly. Never quicker than calm tapping, and never a queue.
      if (t.key === 'attack' && !t.cancel && t.elapsed >= (t.next ??= AGAIN.first) && !pending.some(a => a.key === 'attack')) { t.next = t.elapsed + AGAIN.every; t.again = true; queue('attack', bearing(t)); }
      t.aim = t.skill || t.elapsed * 1000 > SWIPE.ms ? bearing(t) : undefined; // the weapon: first know that it is no swipe
      if (t.x != null && (t.cancel && (t.skill || t.aim != null) || t.aim != null || !t.sent && t.elapsed > .14)) aiming = t;
      if (t.cancel) continue;
      if (t.aim != null) out.aim = t.aim;
    }
    for (const k of ['jump', 'down']) if (timed[k] > 0) { timed[k]--; out[k] = true; }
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
      const { key, aim, tap, way } = pending[i], skill = skillOf(key);
      // An order to a companion only shares the number of a skill: it goes along with a strike, never with another skill.
      const order = ORDER[key], own = key === 'attack' || skill, asked = out.skill === HELP || out.skill === HOLD;
      const busy = order ? out.skill : skill ? out.attack || out.skill : own && (out.attack || out.skill && !asked);
      if (tap?.cancel && tap.skill || busy || out[key] && key !== 'jump') { i++; continue; }
      pending.splice(i, 1);
      if (order || skill) out.skill = order || skill;
      else out[key] = true;
      if (key === 'dodge') { sinceDodge = 0; if (way && stick) { stick.x = way.x; stick.z = way.z; } }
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
    dispose() { reset(); for (const f of off) f(); },
  };
}
