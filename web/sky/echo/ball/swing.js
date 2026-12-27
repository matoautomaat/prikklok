// BALL GAMES: one swing for all of them. A short swipe on the right two thirds of the glass is a stroke: sideways where it goes, the speed of the finger how
// hard, up a lob or topspin, down a short ball or a smash. A plain tap is a good safe stroke straight on. Mouse: the same with the button down.
// Keys: space strikes, the arrows held with it say where, shift: hard. The top half is rules only and runs in a test.
//
//   const S = createSwing({ root })      root: the element of the game (`.sky`)
//   S.on({ from: 0.34 })                 from: where the left thumb ends (0..1 of the width). Until S.off() the touches there are strokes and do not turn the lens
//   S.on({ quick: true })               a stroke counts when the finger comes DOWN (down: true), without waiting for what it does next; what follows is said as after: true (a swipe: where to; tap: it was let go). A new finger takes over from one that still lies there
//   S.read()  -> null | { dir -1..1, power 0..1, lift -1..1, at, tap }      one stroke, once. at: the moment of it on the clock of performance.now()
//   S.on({ spot })  spot(x, y) names what lies there: 'smash' makes it a stroke with smash: true      S.since  when the finger (or key) of now came down      S.patient = true  a long press counts as a tap too (the bar of a serve)
//   S.held    a finger is down and may strike any moment: draw the arm back      S.add(o)  a stroke from somewhere else (a gamepad button: S.tap())
//   S.hint(true)  a small hand shows a swipe until the first stroke      S.dispose()
//
//   judge(ms, wide) -> { k: 'perfect' | 'good' | 'early' | 'late' | 'miss', pull, clean }     ms: your moment minus that of the ball, wide: windowOf(...)
//     pull -1..1: how far a bad moment takes the ball off its way (early: across the body, late: along the line)     clean 1..0: how much of the power is left
const { abs, hypot, max, min, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v));

// ============================================================ the rules
export const TIME = { perfect: 70, good: 160, edge: 280 }; // ms round the moment of the ball
export const windowOf = ({ balls = 99, behind = 0 } = {}) => 1 + (balls < 5 ? 0.35 : 0) + min(0.3, max(0, behind) * 0.08); // honest help: the first five balls, and who is behind
export function judge(ms, wide = 1) {
  const e = abs(ms) / wide; if (e <= TIME.perfect) return { k: 'perfect', pull: 0, clean: 1 }; if (e <= TIME.good) return { k: 'good', pull: sign(ms) * 0.12 * (e - TIME.perfect) / (TIME.good - TIME.perfect), clean: 0.88 };
  if (e > TIME.edge) return { k: 'miss', pull: 0, clean: 0 }; const f = (e - TIME.good) / (TIME.edge - TIME.good); return { k: ms < 0 ? 'early' : 'late', pull: sign(ms) * (0.3 + 0.45 * f), clean: 0.7 - 0.25 * f };
}

// one finger. down, move and up say a stroke as soon as it is clear, so on the way and not when you let go
export const FEEL = { slop: 9, go: 22, sure: 58, wait: 34, slow: 240, fast: 1900, look: 90, tap: 320 }; // px, px, px, ms, px/s, px/s, ms, ms
export const TAP = { dir: 0, power: 0.45, lift: 0 };
export const powerOf = v => clamp((v - 350) / (FEEL.fast - 350)) ** 0.8;
export function strokeOf(dx, dy, speed, at) { const l = hypot(dx, dy) || 1, soft = v => { const a = abs(v); return a < 0.14 ? 0 : sign(v) * min(1, (a - 0.14) / 0.72); }; return { dir: soft(dx / l), lift: soft(-dy / l), power: max(0.12, powerOf(speed)), at, tap: false }; }
export function createFinger(scale = 1) { // scale: a big screen wants a longer way
  let P = [], t0 = 0, x0 = 0, y0 = 0, far = 0, done = true, began = 0, top = 0; const S = () => FEEL.go * scale;
  function clear(last) { // what the finger did in the last tenth of a second
    const e = P.at(-1); let i = P.length - 1; while (i > 0 && e.t - P[i - 1].t <= FEEL.look) i--; const a = P[i], dx = e.x - a.x, dy = e.y - a.y, l = hypot(dx, dy), v = l / max(8, e.t - a.t) * 1000 / scale;
    if (l < S() * 0.45) { began = 0; top = 0; } else if (!began) began = e.t; const b = P[max(0, P.length - 3)]; top = max(top, v, hypot(e.x - b.x, e.y - b.y) / max(12, e.t - b.t) * 1000 / scale);
    if (last ? l < S() * 0.7 && hypot(e.x - x0, e.y - y0) < S() : l < S() || v < FEEL.slow || l < FEEL.sure * scale && e.t - began < FEEL.wait) return null;
    if (last && l < S() * 0.7) return strokeOf(e.x - x0, e.y - y0, 300, e.t); return strokeOf(dx, dy, top, e.t);
  }
  return {
    get on() { return !done; },
    down(x, y, t) { P = [{ x, y, t }]; t0 = t; x0 = x; y0 = y; far = began = top = 0; done = false; },
    move(x, y, t) { if (done) return null; const l = P.at(-1); if (t < l.t) return null; if (t === l.t) { l.x = x; l.y = y; } else P.push({ x, y, t }); if (P.length > 40) P.shift(); far = max(far, hypot(x - x0, y - y0)); if (far < FEEL.slop * scale) return null; const s = clear(false); if (s) done = true; return s; },
    up(x, y, t) { if (done) return null; const s = this.move(x, y, t); if (s) return s; done = true; if (far < FEEL.slop * 1.4 * scale) return t - t0 <= FEEL.tap ? { ...TAP, at: t0, tap: true } : null; return clear(true); }, // a tap counts from when the finger came down
    drop() { done = true; },
  };
}
export const keyStroke = (held, at) => { const h = k => held.has(k), x = (h('ArrowRight') ? 1 : 0) - (h('ArrowLeft') ? 1 : 0), y = (h('ArrowUp') ? 1 : 0) - (h('ArrowDown') ? 1 : 0), hard = h('ShiftLeft') || h('ShiftRight'); return { dir: x * (y ? 0.75 : 0.9), lift: y * (x ? 0.75 : 0.9), power: hard ? 1 : x || y ? 0.6 : TAP.power, at, tap: !x && !y && !hard }; };

// ============================================================ on the glass
const CSS = `.is-still .sky-stick,.is-still .sky-pad .sky-hint,.is-still .sky-hint{display:none!important}.is-swing .sky-wish,.is-swing .sky-tb-jump,.is-swing .sky-tb-act{display:none!important}.sw-s{position:absolute;left:0;top:0;width:78px;height:9px;margin:-4.5px 0 0 -70px;border-radius:9px;background:linear-gradient(90deg,transparent,rgba(255,240,196,.95));transform-origin:70px 50%;pointer-events:none;opacity:0}
.sw-s.is-tap{width:46px;height:46px;margin:-23px 0 0 -23px;transform-origin:50% 50%;border-radius:50%;background:none;box-shadow:inset 0 0 0 3px rgba(255,240,196,.9)}
.sw-h{position:absolute;right:21%;bottom:27%;width:40px;height:40px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,250,232,.95) 34%,rgba(255,250,232,.25) 38% 60%,transparent 62%);animation:sw-h 1.9s ease-in-out infinite}
@keyframes sw-h{0%,22%{transform:translate(34px,16px) scale(1.15);opacity:0}32%{transform:translate(34px,16px) scale(.9);opacity:1}58%{transform:translate(-62px,-22px) scale(.9);opacity:1}72%,100%{transform:translate(-78px,-28px);opacity:0}}`;
const AIM = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], HARD = ['ShiftLeft', 'ShiftRight'];
export function createSwing({ root }) {
  const doc = root.ownerDocument, win = doc.defaultView, off = [], Q = [], held = new Set(); let area = null, id = null, kind = '', since = 0, F = createFinger(), hand = null;
  if (!doc.getElementById('sw-css')) { const e = doc.createElement('style'); e.id = 'sw-css'; e.textContent = CSS; doc.head.append(e); }
  const streak = doc.createElement('div'); streak.className = 'sw-s';
  const listen = (n, f, t = root) => { t.addEventListener(n, f, { capture: true, passive: false }); off.push(() => t.removeEventListener(n, f, { capture: true })); };
  const eat = e => { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };
  function say(s, x, y) { if (kind === 'smash' && x != null) s.smash = true; if (x == null) since = s.at; if (Q.length > 2) Q.shift(); Q.push(s); if (hand) { hand.remove(); hand = null; } if (x == null) return; const r = root.getBoundingClientRect(), a = Math.atan2(-s.lift, s.dir); streak.classList.toggle('is-tap', s.tap); const T = `translate(${x - r.left}px,${y - r.top}px)` + (s.tap ? '' : ` rotate(${a}rad)`); streak.animate?.(s.tap ? [{ opacity: 0.9, transform: T + ' scale(.5)' }, { opacity: 0, transform: T + ' scale(1.25)' }] : [{ opacity: 0.95, transform: T + ' scaleX(.5)' }, { opacity: 0.7, transform: T + ' scaleX(1.2)', offset: 0.4 }, { opacity: 0, transform: T + ' translateX(26px) scaleX(.7)' }], { duration: 260, easing: 'ease-out' }); }
  const time = e => { const now = win.performance.now(), t = e.timeStamp; return t > 0 && t <= now + 5 && now - t < 400 ? t : now; }; // some phones give the time of day here
  listen('pointerdown', e => {
    if (!area || e.button > 0) return; const r = root.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, b = e.target.closest?.('button,a,input,textarea,select,[role=button],[role=dialog],.sky-act'); if (b || x < area.from) return;
    eat(e); if (id !== null && !area.quick) return; id = e.pointerId; kind = area.spot?.(e.clientX, e.clientY) || ''; since = time(e); try { root.setPointerCapture(id); } catch { /* gone already */ } F = createFinger(clamp(min(r.width, r.height) / 390, 0.85, 1.5)); F.down(e.clientX, e.clientY, time(e)); if (area.quick) say({ ...TAP, at: time(e), tap: true, down: true }, e.clientX, e.clientY);
  });
  listen('pointermove', e => { if (id !== e.pointerId) return; eat(e); if (e.pointerType === 'mouse' && !e.buttons) { id = null; F.drop(); return; } let l = e.getCoalescedEvents?.() || []; if (!l.length) l = [e]; for (const q of l) { const s = F.move(q.clientX, q.clientY, time(q)); if (s) { say(area?.quick ? { ...s, after: true } : s, q.clientX, q.clientY); break; } } });
  listen('pointerup', e => { if (id !== e.pointerId) return; eat(e); id = null; const open = F.on, s = F.up(e.clientX, e.clientY, time(e)); if (area?.quick) { if (open) say(s && !s.tap ? { ...s, after: true } : { ...TAP, at: time(e), tap: true, after: true }); } else { const q = s || (S.patient && open ? { ...TAP, at: since, tap: true } : null); if (q) say(q, e.clientX, e.clientY); } });
  listen('pointercancel', e => { if (id !== e.pointerId) return; eat(e); id = null; F.drop(); });
  listen('touchmove', e => { if (id !== null && e.cancelable) e.preventDefault(); });
  listen('keydown', e => { if (!area || e.metaKey || e.ctrlKey || e.altKey || e.target?.closest?.('input,textarea,select')) return; const c = e.code; if (c === 'Space') { eat(e); if (!e.repeat) say(keyStroke(held, time(e))); } else if (c === 'KeyX' && area.spot) { eat(e); if (!e.repeat) say({ ...keyStroke(held, time(e)), smash: true }); } else if (AIM.includes(c) || HARD.includes(c)) { eat(e); held.add(c); } }, win);
  listen('keyup', e => { if (AIM.includes(e.code) || HARD.includes(e.code)) { held.delete(e.code); if (area) eat(e); } }, win);
  listen('blur', () => { held.clear(); id = null; F.drop(); }, win);
  const S = {
    on(a = {}) { area = { from: a.from ?? 0.34, quick: !!a.quick, spot: a.spot }; S.patient = false; Q.length = 0; root.classList.add('is-swing'); root.classList.toggle('is-still', area.from <= 0); /* the whole glass is the bat: no walking stick */ root.append(streak); },
    off() { area = null; Q.length = 0; id = null; F.drop(); held.clear(); root.classList.remove('is-swing', 'is-still'); streak.remove(); S.hint(false); },
    read() { return Q.shift() || null; }, clear() { Q.length = 0; }, get active() { return !!area; }, get held() { return id !== null && F.on; }, get since() { return since; }, get spot() { return id !== null ? kind || 'glass' : ''; }, patient: false,
    add: s => { if (area) say(s); }, tap() { S.add({ ...TAP, at: win.performance.now(), tap: true }); },
    hint(v) { if (v && !hand && area) { hand = doc.createElement('div'); hand.className = 'sw-h'; root.append(hand); } else if (!v && hand) { hand.remove(); hand = null; } },
    dispose() { S.off(); for (const f of off) f(); },
  };
  return S;
}
