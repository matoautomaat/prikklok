// CHEN'S GARDEN: now and then somebody at a table would like something. A round bubble over the head shows the picture of it (no words, nobody talks); you make it, pick it up and bring it, and
// the guest looks up, takes it and is happy: a heart, coins and experience. Only while you are inside, two at most, no clock and nobody angry: after a few minutes the wish quietly goes.
// When somebody asks, for what and what it is worth, the service decides (rules/orders.js); who asks, and how it looks, is decided here. A guest who leaves passes the wish on to somebody else.
//   const O = await createOrders(env)     env: what every part of echo/resto.js gets
//   for the cooking (acts/index.js), P: a guest of crowd.js, plate: { thing, ticket?, log? }
//   O.begun(dish)        you begin to make it  -> Promise of { seed, level, ticket }, or null (nobody home): then it is just for fun. ticket may be a slip that still waits for its number (ticket.js)
//   O.wants(seat)        -> the thing somebody at that seat would like, or null
//   O.offer(P, plate)    -> may it be set down? false: not what this guest asked for: a friendly shake of the head, and you keep the plate
//   O.served({ seat, thing, ticket, log, seed, level })     it stands there -> true when there was a wish: then the heart and the line are done here
//   O.update()   O.open  the wishes, for tests: [{ id, thing, seat, P, mode, age }]   O.inside   O.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { G } from '../crowd_body.js';
import { createActSound } from '../acts/sound.js';
import { MENU } from '../rules/orders.js';
import { dishPicture, SIZE } from './picture.js';
import { createTickets } from './ticket.js';
const { sin, cos, min, max, abs, hypot, atan2 } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const LASTS = 240, OUT = 3, HEART = 3.6; // seconds: a wish, how long outside before it counts as leaving, how long the heart stays

// where a bubble goes: X, Y the place on the screen (0..1, y down), front: it is before you. -> { x, y, edge, turn }  in dots; edge: outside the picture, then the tail (turn, 0 = down) points at it
export function placeOf(X, Y, front, w, h, pad = 40) {
  const x = X * w, y = Y * h, l = pad, r = w - pad, t = max(64, h * 0.17), b = h * (h > w ? 0.60 : 0.52); if (front && x > l - 14 && x < r + 14 && y > 34 && y < h - 40) return { x: clamp(x, l - 10, r + 10), y: clamp(y, 44, h), edge: false, turn: 0 };
  const cx = w / 2, cy = (t + b) / 2; let dx = x - cx, dy = y - cy; if (!front) { dx = -dx; if (abs(dx) < 1) dx = 1; dy = abs(dx) * 0.12; } const k = min(dx ? (dx > 0 ? r - cx : cx - l) / abs(dx) : 1e9, dy ? (dy > 0 ? b - cy : cy - t) / abs(dy) : 1e9); return { x: cx + dx * k, y: cy + dy * k, edge: true, turn: atan2(-dx, dy) };
}
// no bubble over nobody (a guest right before the lens is not drawn, fade.js), and at your own table none over your plate or the bowl button: only what is up in the room
export const hushed = (veil, sits, q, h) => veil < 0.5 || sits && (q.edge || q.y > h * 0.4);
export async function createOrders(env) {
  const { w, at, me, ui, store, plan, t, input } = env, V = new THREE.Vector3(), open = [], served = new WeakSet(), sound = createActSound(() => env.audio), css = document.createElement('link'), sheet = ui.layer('co'); css.rel = 'stylesheet'; css.href = new URL('./orders.css', import.meta.url).href; document.head.append(css);
  const crowd = () => env.part?.('crowd'), acts = () => env.part?.('acts'), ca = cos(at.yaw || 0), sa = sin(at.yaw || 0), site = q => { const x = q.x - at.x, z = q.z - at.z; return [x * ca - z * sa, x * sa + z * ca]; };
  let inside = false, outT = 0, askT = Infinity, asking = false, dead = false, turn = 0, seekT = 0, drawT = 0.5; const waiting = []; // waiting: wishes nobody has yet
  const send = (what, more) => store.do('order', { do: what, ...more }), tickets = createTickets({ send });

  // ------------------------------------------------------------ in and out
  const known = a => { if (Number.isFinite(a?.wait)) askT = a.wait / 1000 + 0.2; };
  function enter() { inside = true; const n = ++turn; askT = Infinity; tickets.calm(() => send('in')).then(a => { if (n === turn && !dead) { known(a); tickets.made = a?.made; } }, () => { if (n === turn) { inside = false; outT = -20; } }); } // no line: again in a while
  function leave() { inside = false; turn++; askT = Infinity; waiting.length = 0; for (const o of open) if (o.mode !== 'heart') go(o); const n = turn, bye = () => (n === turn && !dead ? send('out').catch(() => {}) : null); tickets.calm(bye); }
  async function ask() { asking = true; askT = 30; const n = turn; try { const a = await send('ask'); if (n === turn && !dead) { known(a); if (a.fresh) waiting.push(a.fresh); } } catch { /* the next time */ } asking = false; }

  // ------------------------------------------------------------ who would like it
  const served_ = id => { const c = crowd(), mine = j => j?.id === id && j.kind && !j.done; return !!(c?.jobs?.some(mine) || c?.servers?.some(q => mine(q.job) || q.list?.some(mine))); }; // his own food is still on the way: first that
  const free = P => P.on !== false && P.at && !P.busy && !P.hidden && P.party?.state === 'here' && P.party.stay > 60 && !P.party.bill && plan.inRoom(P.x, P.z) && plan.inRoom(P.x, P.z) !== 'kitchen' && !acts()?.gifts?.has(P.at.id) && !served_(P.at.id) && !open.some(o => o.P?.party === P.party);
  function somebody() { // in the room where you are if there is anybody, and not right in front of your nose
    const [x, z] = site(me), here = plan.inRoom(x, z), l = (crowd()?.people || []).filter(free); if (!l.length) return null; const val = P => (plan.inRoom(P.x, P.z) === here ? 0 : 6) + abs(hypot(P.x - x, P.z - z) - 6) * 0.5 + Math.random() * 5; return l.map(P => [val(P), P]).sort((a, b) => a[0] - b[0])[0][1];
  }
  function give(q) { if (!dishPicture(q.thing)) { send('drop', { id: q.id }).then(known, () => {}); return true; } /* no picture, no wish */ const P = somebody(); if (!P) return false; const o = { id: q.id, thing: q.thing, P, seat: P.at.id, mode: 'ask', age: q.age || 0, t: 0, k: 0 }; build(o); open.push(o); sound.play('pop', 0.5); return true; }
  function build(o) { const e = o.e = document.createElement('div'); e.className = 'co-b'; e.innerHTML = `<div class="co-tail"></div><div class="co-in"></div><div class="co-line"></div>`; const c = document.createElement('canvas'), p = o.thing && dishPicture(o.thing); c.width = c.height = SIZE; if (p) c.getContext('2d').drawImage(p, 0, 0); e.children[1].append(c); e.children[1].insertAdjacentHTML('beforeend', ui.icon('heart')); sheet.append(e); requestAnimationFrame(() => e.classList.add('is-on')); }
  function go(o) { if (o.gone) return; o.gone = true; o.e.classList.remove('is-on', 'has-line'); setTimeout(() => { o.e.remove(); const i = open.indexOf(o); if (i >= 0) open.splice(i, 1); }, 400); }
  const mode = (o, m) => { o.mode = m; o.t = 0; o.e.classList.toggle('is-heart', m === 'heart'); o.e.classList.remove('is-no'); if (m === 'no') { void o.e.offsetWidth; o.e.classList.add('is-no'); } };
  const at_ = seat => open.find(o => !o.gone && o.mode !== 'heart' && o.seat === seat && o.P?.at?.id === seat);

  // ------------------------------------------------------------ a friendly no
  function no(P) { if (!P.soft && P.steps || P.busy) return; const c = crowd(); if (c?.gesture) return void c.gesture(P, 'no'); const g = P.g; P.act = 'no'; P.sn = 0; P.q = 0; P.soft = true; P.steps = [[1.5, (q, k) => { const [x, z] = site(me), dx = x - P.x, dz = z - P.z, s = sin(P.yaw), c_ = cos(P.yaw), y = clamp(atan2(dx * c_ - dz * s, dx * s + dz * c_), -0.9, 0.9), e = sin(min(1, k * 1.25) * Math.PI); g[G.yaw] = y + 0.30 * sin(q * 8.4) * e; g[G.down] = -0.12; g[G.twist] = y * 0.2; g[G.sx] = 1.25; g[G.sy] = 1.1; g[G.brow] = 0.8; }]]; }

  // ------------------------------------------------------------ every picture
  function put(o, w_, h_, dt) {
    const P = o.P, c = w.camera; if (P?.at) { o.x = P.x; o.z = P.z; o.y = P.y + P.seat + 0.80 * P.size + 0.34; } V.set(at.x + o.x * ca + o.z * sa, at.y + o.y, at.z - o.x * sa + o.z * ca).applyMatrix4(c.matrixWorldInverse); const d = V.length(), front = V.z < -0.1; V.applyMatrix4(c.projectionMatrix);
    const far = clamp(5 / max(d, 0.1), 0.74, 1), size = 30 * far, q = placeOf((V.x + 1) / 2, (1 - V.y) / 2, front, w_, h_); if (!q.edge) q.y = max(44, q.y - size * 0.55); const s = q.edge ? 0.78 : far; o.edge ??= q.edge; if (o.edge !== q.edge) { o.edge = q.edge; o.dx = (o.px ?? q.x) - q.x; o.dy = (o.py ?? q.y) - q.y; } const f = Math.exp(-9 * dt); o.dx = (o.dx || 0) * f; o.dy = (o.dy || 0) * f; // to the edge and back it glides
    for (const b of open) { if (b === o) break; if (!b.gone && abs(b.px - q.x) < 50 && abs(b.py - q.y) < 50) q.y = b.py + (q.edge || q.y >= b.py ? 54 : -54); }
    o.px = q.x + o.dx; o.py = q.y + o.dy; const move = `translate3d(${o.px.toFixed(1)}px,${o.py.toFixed(1)}px,0) scale(${s.toFixed(3)})`; if (move !== o.move) o.e.style.transform = o.move = move; const a = o.e.firstChild, turn_ = q.edge ? q.turn : 0; if (turn_ !== o.turn) { o.turn = turn_; a.style.transform = `rotate(${turn_.toFixed(3)}rad)`; } const low = o.py < 100; if (low !== o.low) o.e.classList.toggle('is-low', o.low = low); if (q.edge !== o.rim) o.e.classList.toggle('is-edge', o.rim = q.edge);
    const out = hushed(P.veil, !!env.part?.('play')?.seen, q, h_); if (o.out !== out) { o.out = out; o.e.classList.toggle('is-out', out); }
  }
  let stale = true, wide = 0, high = 0; const sized = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { stale = true; }) : null; sized?.observe(ui.root); // asking how large the page is makes the phone lay it out again, so only when it changed
  const off = ui.each(dt => { if (!open.length) return; if (stale) { stale = !sized; const r = ui.root; wide = r.clientWidth || innerWidth; high = r.clientHeight || innerHeight; } const w_ = wide, h_ = high; w.camera.updateMatrixWorld(); for (const o of open) if (!o.gone) put(o, w_, h_, min(0.1, dt)); }); // after the lens has moved
  let last = performance.now();
  function update() { // by the real clock, as the service counts
    if (dead) return; const now_ = performance.now(), dt = min(5, (now_ - last) / 1000); last = now_; const [x, z] = site(me), y = me.y - at.y, in_ = !!plan.inRoom(x, z, inside ? 0.4 : -0.2) && y > -1 && y < plan.CEIL; outT = in_ ? min(0, outT + dt) : outT + dt; if (in_ && !inside && outT >= 0) enter(); else if (!in_ && inside && outT > OUT) leave(); sound.update(dt);
    if (drawT !== null && (drawT -= dt) < 0) { const k = MENU.find(n => !drawn.has(n)); if (k) { drawn.add(k); dishPicture(k); drawT = 0.6; } else drawT = null; } // one picture at a time, before anybody asks
    if (inside) { askT -= dt; if (askT < 0 && !asking && open.filter(o => o.mode !== 'heart').length + waiting.length < 2) ask(); if (waiting.length && (seekT -= dt) < 0) { seekT = 1; if (give(waiting[0])) waiting.shift(); } }
    const busy = env.part?.('play')?.busy; sheet.classList.toggle('is-hid', !!(busy && busy !== 'sit') || !!ui.at);
    for (const o of [...open]) { if (o.gone) continue; o.age += dt; o.t += dt; if (o.mode === 'heart') { if (o.t > (o.due ? 14 : HEART)) go(o); continue; } if (o.mode === 'no' && o.t > 1) mode(o, 'ask');
      if (o.age > LASTS) { go(o); send('drop', { id: o.id }).catch(() => {}); } else if (o.P.at?.id !== o.seat || o.P.party?.state !== 'here' || acts()?.gifts?.has(o.seat)) { go(o); waiting.push({ id: o.id, thing: o.thing, age: o.age }); } } // off, or a friend brought something: somebody else would like it
    for (const [seat, g] of acts()?.gifts || []) if (!served.has(g)) { served.add(g); if (g.t < 1 && g.name && !mineNow(seat)) { const P = g.P; if (P?.at) { const o = { id: 0, thing: '', P, seat, mode: 'ask', age: 0, t: 0 }; build(o); open.push(o); mode(o, 'heart'); } } } // somebody else brought it: you see that too
  }
  const drawn = new Set(); let mineAt = '', mineT = 0; const mineNow = seat => mineAt === seat && performance.now() - mineT < 3000;
  const O = {
    get open() { return open.filter(o => !o.gone); }, waiting, get inside() { return inside; }, get wait() { return askT; }, set wait(v) { askT = v; }, sheet, update,
    async begun(dish) { return inside ? tickets.begin(dish) : null; },
    wants: seat => at_(seat)?.thing ?? null,
    offer(P, plate) { const o = at_(P?.at?.id); if (!o || o.thing === plate?.thing) return true; mode(o, 'no'); no(P); sound.play('put', 0.5); input?.tick?.(6); return false; },
    served({ seat, thing, ticket, log, seed, level } = {}) {
      const o = at_(seat); mineAt = seat; mineT = performance.now(); const good = o && o.thing === thing; if (!good) { tickets.bring({ ticket, log, seed, level }).then(known, () => {}); return false; }
      mode(o, 'heart'); sound.play('thanks', 1); input?.tick?.(12); const line = s => { o.due = false; if (dead || o.gone) return; o.t = 0; o.e.lastChild.textContent = s; o.e.classList.add('has-line'); }; o.due = true;
      tickets.bring({ id: o.id, ticket, log, seed, level }).then(a => { if (!a) { line(t('order.fun')); send('drop', { id: o.id }).then(known, () => {}); return; } known(a); if (a.got?.coins) line(t(a.got.xp ? 'order.got' : 'order.coins').replace('{c}', a.got.coins).replace('{x}', a.got.xp)); else o.due = false; }, () => { o.due = false; }); return true;
    },
    dispose() { if (dead) return; if (inside) send('out').catch(() => {}); dead = true; turn++; off(); sized?.disconnect(); sheet.remove(); css.remove(); sound.dispose(); open.length = waiting.length = 0; },
  };
  return O;
}
