// THE SMALL ACTS of Chen's Garden: fold dumplings, cut vegetables, cook noodles, wash plates, make tea, bubble tea and juice, and bring what you made to a guest or put it in the hatch.
// No clock, no score, no orders, nothing can fail: you slide a thumb (or tap), your own two hands do it, you stop whenever you like. The rest of the restaurant goes on around you.
//   const A = await createActs(env)     env: what every part of echo/resto.js gets
//   A.near  what you can do here: { id, d, x, z, icon, label, name, use }     A.busy '' or the word for friends     A.word  what you carry, or what you just did with it, for friends
//   A.update(dt, night)   A.pose(at, X)  A.hands(r)  A.view  A.stop()   A.carry(at, X)  the arms while you walk with something     A.mate(F, V, dt)  a friend who does the same (friends.js)
//   A.state, A.has, A.shelf, A.gifts   for tests      A.dispose()
// What happens, step by step, is rules.js; what it looks like paint.js and shapes.js; how it is drawn pile.js; the arms body.js; the sounds sound.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { ACTS, THINGS, PLACES, POT, SHELF, HATCH, begin, step, push, tap, tick, follow, word, heard } from './rules.js';
import { paint, idle, thing, WIDE, LENS, HINT } from './paint.js';
import { shape } from './shapes.js';
import { createHeap, createPaint } from './pile.js';
import { newBody, bendOf, hook } from './body.js';
import { createActSound } from './sound.js';
import { doingOf } from '../mates_say.js';
const { PI, sin, cos, atan2, hypot, min, max, abs } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), wrap = a => atan2(sin(a), cos(a));
const ICON = { fold: 'dumpling', cut: 'knife', noodles: 'bowl', wash: 'plate', tea: 'cup', bubble: 'glass', juice: 'glass' }, HOLD = { y: 0.955, z: 0.30 }, KEEP = 45; // KEEP: seconds a dish without a guest stays on a table
const SOUND = { close: 'close', hop: 'hop', lid: 'lid', gather: 'sweep', bowl: 'china', drop: 'leaf', lift: 'splash', broth: 'china', take: 'china', stack: 'china', shine: 'clean', flower: 'leaf', straw: 'pop', decant: 'put', open: 'lid', milk: 'put', tea: 'put' }, MARK = { pleat: 'pleat', chop: 'chop', leaves: 'leaf', pearls: 'drip', ice: 'ice', top: 'put', scrub: 'squeak', squeeze: 'press', stir: 'plop' }, LOOP = { stir: ['bubble', 1], drop: ['bubble', 0.6], lift: ['bubble', 0.6], steam: ['steam', 1], scrub: ['scrub', 1], rinse: ['water', 1], pour: ['pour', 1], milk: ['pour', 0.8], tea: ['pour', 0.8], decant: ['pour', 0.6], broth: ['pour', 0.6] };

export async function createActs(env) {
  const { w, look, at, plan, me, p, cam: held, input, ui, fx, you, t } = env, F0 = plan.FLOOR, group = new THREE.Group(), light = createPaint(), low = look.tier === 'low'; group.name = 'resto_acts'; group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw || 0; w.scene.add(group);
  const still = createHeap(group, light.solid, { room: 14000, name: 'acts still' }), live = createHeap(group, light.solid, { room: 9000, name: 'acts live' }), stillW = createHeap(group, light.soft, { room: 1500, soft: true, order: 3, name: 'acts still soft' }), liveW = createHeap(group, light.soft, { room: 3000, soft: true, order: 4, name: 'acts live soft' }), S_ = createActSound(() => env.audio);
  const F = newBody(), M = {}, mates = new Map(), shelf = [], gifts = new Map(), told = new Set(); let act = null, near = null, seekT = 0, time = 0, stale = true, has = '', has_ = 0, said = '', saidT = 0, dead = false, guestT = 0, hintA = 0, hintT = 0, takeT = 0, night_ = 0;
  const say = (k, icon, one) => { if (one && told.has(k)) return; told.add(k); ui?.say?.(t(k), { icon, ms: 2600 }); }, buzz = n => input?.tick?.(n), crowd = () => env.part?.('crowd') || env.crowd;
  const world = (x, y, z, o = {}) => { const c = cos(at.yaw || 0), s = sin(at.yaw || 0); o.x = at.x + x * c + z * s; o.y = at.y + y; o.z = at.z - x * s + z * c; return o; }, site = q => { const x = q.x - at.x, z = q.z - at.z, c = cos(at.yaw || 0), s = sin(at.yaw || 0); return [x * c - z * s, x * s + z * c]; }, O = {};
  const local = (P, x, z) => { const dx = x - P.x, dz = z - P.z, c = cos(P.yaw), s = sin(P.yaw); return [dx * c - dz * s, dx * s + dz * c]; }, out = (P, x, z) => { const c = cos(P.yaw), s = sin(P.yaw); return [P.x + x * c + z * s, P.z - x * s + z * c]; };
  const around = (P, body, mem, dt, L = live, W = liveW) => { L.base(P.x, F0 + P.top, P.z, P.yaw); W.base(P.x, F0 + P.top, P.z, P.yaw); body.top = P.top; return { L, W, F: body, side: P.side, pot: local(P, ...POT), sink: local(P, -21.0, 1.51), t: time, M: mem, dt, low }; };
  const burst = (k, x, y, z, o) => { world(x, y, z, O); fx?.burst?.(k, O.x, O.y, O.z, o); };

  // ------------------------------------------------------------ a thumb anywhere on the picture: how far it slides, and a tap
  const H = { down: null, x: 0, y: 0, far: 0, t: 0, held: true }, size = () => 0.52 * min(innerWidth, innerHeight), finger = e => {
    if (!act || act.out || e.target?.closest?.('button')) return; if (e.type === 'pointerdown') { if (H.down !== null) return; H.down = e.pointerId; H.x = e.clientX; H.y = e.clientY; H.far = 0; H.t = time; } else if (e.pointerId !== H.down) return;
    else if (e.type === 'pointermove') { const d = hypot(e.clientX - H.x, e.clientY - H.y); H.far += d; H.x = e.clientX; H.y = e.clientY; push(act.S, d / size()); if (d > 1) act.idle = 0; } else { if (e.type === 'pointerup' && H.far < 10 && time - H.t < 0.5) { tap(act.S); act.idle = 0; } H.down = null; } }, EV = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'], listen = on => { H.down = null; for (const k of EV) window[on ? 'addEventListener' : 'removeEventListener'](k, finger, { capture: true, passive: true }); };

  // ------------------------------------------------------------ beginning and stopping
  const taken = (k, i) => { const P = PLACES[k][i]; for (const o of mates.values()) if (time - o.seen < 1 && (o.h?.kind === k && o.h.place === i || hypot(o.x - P.x, o.z - P.z) < 0.42)) return true; return false; };
  const QUIT = { id: 'act.out', d: 0, x: 0, z: 0, icon: 'back', label: '', use: () => { if (act) act.out = true; return true; } };
  function start(kind, i) {
    if (has) rest_(has); has = ''; const P = PLACES[kind][i]; act = { kind, i, P, S: begin(kind), k: 0, out: false, idle: 0, yaw: held?.yaw, pitch: held?.pitch }; for (const k in M) delete M[k]; F.k = 0; H.held = true; if (p) p.vx = p.vz = 0; ui?.root?.classList.add('is-acts'); QUIT.label = t('act.stop'); listen(true); near = null; stale = true; if (held) held.hands = 0.6; say('act.' + kind + '.how', ICON[kind], true); return true;
  }
  function done(made = false) {
    const a = act; if (!a) return; act = null; listen(false); ui?.root?.classList.remove('is-acts'); stale = true; seekT = 0; const X = env.X; if (X) { X.anim = null; X.bend = null; X.face = undefined; } if (held && a.yaw !== undefined) { held.yaw = a.yaw; held.pitch = a.pitch; } F.k = 0; dot.visible = false; if (made) { has = ACTS[a.kind].thing; has_ = 0; say(THINGS[has] ? 'act.carry' : 'act.carry.plates', 'heart', true); }
  }
  function rest_(name) { if (shelf.length >= SHELF.length) shelf.shift(); shelf.push({ name, t: 0, at: [0, 1].find(i => !shelf.some(q => q.at === i)) ?? 0, away: false }); stale = true; }
  const tell = (w_, s = 3) => { said = w_; saidT = s; };
  const TABLE = { dumplings: 'dumplings', noodles: 'noodles', greens: 'rolls' }; // what the servers know: one of them comes for it and takes it to somebody with an empty plate
  function putDown() { if (!has) return false; rest_(has); const c = crowd(), k = TABLE[has]; if (k && c?.serve) { const l = (c.people || []).filter(P => P.on && P.at && P.party && !P.busy && !gifts.has(P.at.id)).sort((a, b) => (c.dishes.get(a.at.id)?.[1] || 0) - (c.dishes.get(b.at.id)?.[1] || 0)), to = l[0]?.at.id; if (to) { shelf.at(-1).to = to; c.serve(to, k); } } tell('pass.' + has); S_.play('china', 1); buzz(8); if (has === 'plates') say('act.plates.done', 'heart'); has = ''; if (env.X) env.X.bend = null; near = null; seekT = 0; return true; }
  // a guest: takes it with a nod, eats or drinks, and thanks you
  const free = P => P?.at && !P.busy && !gifts.has(P.at.id) && !(crowd()?.servers || []).some(q => q.job?.id === P.at.id);
  function set(id, name, mine) { const c = crowd(), s = c?.chair?.(id); if (!s) return false; const g = { id, name, s, t: 0, left: 1, ok: false, P: null }; gifts.set(id, g); g.ok = !!c.give?.(id, name, THINGS[name], () => { g.left = min(g.left, 0.98); if (!mine || dead) return; const e = g.P?.mouth ? [g.P.x, g.P.y + 1.35, g.P.z] : [s.x, F0 + 1.35, s.z]; burst('glow', ...e, { scale: 0.5 }); burst('stars', e[0], e[1] + 0.2, e[2], { n: 6 }); S_.play('thanks', 1); say('act.thanks', 'heart'); }); g.P = c.people?.find(P => P.at?.id === id) || null; return true; }
  function give(P) { if (!has || !free(P)) return false; const id = P.at.id, name = has; if (!set(id, name, true)) return false; has = ''; if (env.X) env.X.bend = null; tell(`gave.${name}.${id}`); S_.play(THINGS[name] === 'drink' ? 'glass' : 'china', 1); buzz(12); near = null; seekT = 0.4; return true; }
  function seek(dt) {
    if ((seekT -= dt) > 0) return; seekT = 0.15; near = null; if (!p || !me || p.ground === null || hypot(p.vx || 0, p.vz || 0) > 7) return; const [x, z] = site(me), y = me.y - at.y; if (abs(y - F0) > 1.2) return;
    if (has) { let best = null, bd = 1.75; if (THINGS[has]) for (const P of crowd()?.people || []) { if (P.on === false || !P.at) continue; const d = hypot(P.x - x, P.z - z); if (d < bd && free(P)) { bd = d; best = P; } } if (best) { const P = best; near = { id: 'act.give', d: 0.2, ...world(P.x, F0, P.z), icon: 'heart', label: t('act.give'), name: t('act.thing.' + has), use: () => give(P) }; return; }
      const d = hypot(x - HATCH.x, z - HATCH.z); if (d < HATCH.r) { near = { id: 'act.pass', d: 0.25, ...world(HATCH.x, F0, HATCH.z), icon: 'bell', label: t('act.pass'), name: t('act.thing.' + has), use: putDown }; return; } }
    for (const k in PLACES) PLACES[k].forEach((P, i) => { const [a, b] = out(P, 0, -0.18), d = hypot(x - a, z - b); if (d < (PLACES[k].length > 1 ? 0.95 : 0.62) && (!near || d < near.d) && !taken(k, i)) near = { id: 'act.' + k, kind: k, i, d: max(0.1, d), ...world(...[out(P, 0, 0.4)].map(q => [q[0], F0, q[1]])[0]), icon: ICON[k], label: t('act.' + k), use: () => start(k, i) }; });
  }

  // ------------------------------------------------------------ the lens: beside you, close to your hands; it glides there and back
  const LM = new THREE.Matrix4(), LQ = new THREE.Quaternion(), LA = new THREE.Vector3(), LB = new THREE.Vector3(), follow_ = held?.follow; let bent = false;
  if (follow_) held.follow = function (...a) {
    const c = w.camera; if (bent) { c.fov = bent; bent = false; c.updateProjectionMatrix(); } const r = follow_.apply(this, a); if (!act || !(F.k > 0)) return r; const V = LENS[act.kind], P = act.P, m = V.turn && P.side < 0 ? -1 : 1, go = V.aside?.(act.S.i) || 0, s = act.aside = (act.aside ?? go) + (go - (act.aside ?? go)) * 0.06, [ax, az] = out(P, (V.from[0] + s) * m, V.from[2]), [bx, bz] = out(P, (V.to[0] + s) * m, V.to[2]);
    world(ax, F0 + V.from[1], az, LA); world(bx, F0 + V.to[1], bz, LB); const d = LA.distanceTo(LB), t = max(V.high / 2, V.wide / 2 / c.aspect) / d; LQ.setFromRotationMatrix(LM.lookAt(LA, LB, c.up)); c.position.lerp(LA, F.k); c.quaternion.slerp(LQ, F.k); bent = c.fov; c.fov = mix(c.fov, Math.atan(t) * 360 / PI, F.k); c.updateProjectionMatrix(); c.updateMatrixWorld(); return r; // its own opening is given back before the next picture
  };
  // a soft dot that shows how a thumb goes, only while you do nothing
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 20), new THREE.MeshBasicMaterial({ color: '#fffbe9', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); dot.material.userData.whole = true; dot.renderOrder = 8; dot.visible = dot.frustumCulled = false; dot.name = 'acts hint'; group.add(dot);
  function hint(dt) { const h = act && !act.out && HINT[step(act.S).n]; const on = h && act.idle > 1.3 && act.k > 0.95 && !act.S.done; hintA += ((on ? 1 : 0) - hintA) * min(1, dt * 7); dot.visible = !!h && hintA > 0.03; if (!dot.visible) { hintT = 0; return; } hintT += dt; const u = (hintT * 0.62) % 1, a = h[5] ? 1 : sin(clamp(u * 1.15) * PI) ** 0.5, x = h[5] ? h[0] + cos(u * PI * 2) * h[3] : h[0] - h[3] + 2 * h[3] * ease(clamp(u * 1.15)), z = h[5] ? h[2] + sin(u * PI * 2) * h[4] : h[2] + h[4] - 2 * h[4] * ease(clamp(u * 1.15)), at_ = act.kind === 'noodles' && h[5] || step(act.S).n === 'drop' ? local(act.P, ...POT)[0] * 0.78 : 0, [sx, sz] = out(act.P, x + at_, z); dot.position.set(sx, F0 + act.P.top + h[1], sz); dot.quaternion.copy(w.camera.quaternion); dot.material.opacity = 0.75 * hintA * a; }

  // ------------------------------------------------------------ every picture
  function play(dt) {
    const a = act, S = a.S; if (p && hypot(p.x - at.x - a.P.x, p.z - at.z - a.P.z) > 6) return done(); a.k = clamp(a.k + (a.out ? -dt : dt) / 0.5); F.k = ease(a.k); if (a.out && a.k <= 0) return done(a.made); a.idle += dt; if (!step(S).need) a.idle = 0;
    if (!a.out && a.k > 0.55) for (const e of tick(S, dt)) { if (e === 'mark') { const n = step(S).n; S_.play(MARK[n] || 'put', n === 'stir' ? 0.4 : 0.9, S.n); buzz(n === 'chop' ? 8 : 5); } else if (e === 'done') { a.made = true; a.end = 0; S_.play('done', 1); buzz(16); const [x, z] = out(a.P, 0, 0.42); burst('glow', x, F0 + a.P.top + 0.12, z, { scale: 0.3 }); } else if (SOUND[e]) S_.play(SOUND[e], 0.9); }
    if (a.made && !a.out && (a.end += dt) > 0.9) a.out = true; const l = LOOP[step(S).n]; if (l && !S.done && (!step(S).need || S.go > 0.05)) S_.loop(l[0], l[1] * (step(S).need ? min(1, S.go * 1.2) : 1)); if (a.kind === 'noodles') S_.loop('bubble', 0.35);
    paint(a.kind, S, around(a.P, F, M, dt));
  }
  const busyAt = k => act?.kind === k || [...mates.values()].some(o => o.h?.kind === k);
  function settled(dt) { // the hatch and the tables
    for (const q of [...shelf]) { q.t += dt; const c = crowd(); if (!q.away && q.name !== 'plates') { const w_ = (c?.servers || []).find(P => (q.to ? P.job?.id === q.to : q.t > 2.5 && P.busy) && hypot(P.x + 13.95, P.z + 1.05) < (q.to ? 1.3 : 0.8)), l = q.to ? w_?.load || q.came && !w_ : w_; if (w_) q.came = true; if (l || q.t > 40) q.away = true; } if (q.t > (q.name === 'plates' ? 14 : 60) || q.away) { q.gone = (q.gone || 0) + dt; if (q.gone > 0.4) { shelf.splice(shelf.indexOf(q), 1); stale = true; } } }
    for (const [id, g] of gifts) { g.t += dt; const c = crowd(); if (g.ok) { const d = c?.dishes?.get(id), here = g.P?.at?.id === id; if (THINGS[g.name] === 'eat') { if (!here && g.t > 4 || !d || d[0] !== 'mine.' + g.name) gifts.delete(id); else g.left = clamp(1 - (1 - d[1]) * 2.2, 0, 1); } else { if (!here) { c?.back?.(g.P); gifts.delete(id); } else if (g.P.act === 'drink') g.left = max(0.12, g.left - dt * 0.045); } } else if (g.t > KEEP) gifts.delete(id); if (g.t > 150) { if (g.ok && THINGS[g.name] === 'drink') c?.back?.(g.P); gifts.delete(id); } }
  }
  function gift(g) { const c = crowd(), s = g.s, y = F0 * 0 + s.y + plan.TABLE_H; let q = c?.plate?.(g.id) || [s.x + sin(s.yaw) * 0.45, y, s.z + cos(s.yaw) * 0.45]; let up = false; if (THINGS[g.name] === 'drink') { const h = g.ok && c?.held?.(g.P); if (h?.[0]) { q = h[0]; up = h[2]; if (g.name === 'tea') { live.base(h[1][0], h[1][1], h[1][2], 0); live.put(shape('saucer'), 0, 0.001, 0); } } else q = [q[0] - cos(s.yaw) * 0.2, q[1], q[2] + sin(s.yaw) * 0.2]; } live.base(q[0], q[1], q[2], s.yaw); liveW.base(q[0], q[1], q[2], s.yaw); thing(g.name, live, liveW, 0, 0.002, 0, 0, g.left, time, clamp(1 - g.t / 40), !up); }
  let known = 0; // the first time every place has its things still to be made: one place a picture, before anything is shown
  function lay() { // what does not move: written only when something changed
    const K = Object.keys(PLACES); if (known < K.length) { const k = K[known++], P = PLACES[k][0]; still.start(); stillW.start(); idle(k, still, stillW, around(P, { l: [], r: [] }, {}, 0, still, stillW)); still.mesh.visible = stillW.mesh.visible = false; return; }
    still.start(); stillW.start(); for (const k in PLACES) if (!busyAt(k)) { const P = PLACES[k][0]; still.part(); idle(k, still, stillW, around(P, { l: [], r: [] }, {}, 0, still, stillW)); } still.end(); stillW.end(); stale = false;
  }
  function carrying(x, y, z, yaw, name) { const c = cos(yaw), s = sin(yaw), bob = 0.006 * sin(time * 7) * min(1, hypot(p?.vx || 0, p?.vz || 0) / 2); live.base(x + s * HOLD.z, y + HOLD.y + bob, z + c * HOLD.z, yaw); liveW.base(x + s * HOLD.z, y + HOLD.y + bob, z + c * HOLD.z, yaw); thing(name, live, liveW, 0, 0, 0, 0, 1, time, 1); }
  const arms = (B, name) => { const r = max(0.055, WIDE[name] ?? 0.08); B.lean = 0; B.nod = 0.05; B.curl = 0.7; B.l[0] = r + 0.012; B.r[0] = -r - 0.012; B.l[1] = B.r[1] = HOLD.y + (THINGS[name] === 'drink' ? 0.045 : 0.012); B.l[2] = B.r[2] = HOLD.z - 0.085; }, C = newBody(); C.bend = bendOf(C); const bend = bendOf(F); let bones = null, keys = '';
  function update(dt, night = 0) {
    if (dead) return; time += dt; light.light(night_ = night); if (saidT > 0 && (saidT -= dt) <= 0) said = ''; if (has) has_ = min(1, has_ + dt / 0.35);
    live.start(); liveW.start(); live.eye(w.camera); liveW.eye(w.camera); stillW.eye(w.camera); { const c = crowd(); if (c) c.yours = !!act; } if (act) play(dt); else seek(dt); hint(dt); settled(dt);
    const [x, z] = me ? site(me) : [99, 99], here = hypot(x + 18, z + 1.5) < 14; if (has && you?.root) { const X = env.X, q = site(you.root.position); carrying(q[0], you.root.position.y - at.y, q[1], (X?.yaw ?? me.yaw) - (at.yaw || 0), has); if (env.X?.anim === 'sit' || env.part?.('play')?.busy || hypot(x + 14, z) > 42) { rest_(has); has = ''; if (env.X) env.X.bend = null; } }
    for (const [id, o] of mates) { if (time - o.seen > 0.6) { mates.delete(id); stale = true; continue; } if (o.h?.kind) { follow(o.S, o.h, dt); if (hypot(o.x - o.P.x, o.z - o.P.z) < 1.2) paint(o.h.kind, o.S, around(o.P, o.B, o.M, dt)); } else if (o.h?.carry) carrying(o.x, o.y, o.z, o.yaw, o.h.carry); }
    for (const q of shelf) { const [a, y, b] = SHELF[q.at]; live.base(a, y, b, PI / 2); liveW.base(a, y, b, PI / 2); thing(q.name, live, liveW, 0, 0, 0, 0, 1, time, clamp(1 - q.t / 40)); } for (const g of gifts.values()) gift(g);
    if (here && !busyAt('noodles')) { const P = PLACES.noodles[0], q = local(P, ...POT); liveW.base(P.x, F0 + P.top, P.z, P.yaw); for (let i = 0; i < (low ? 5 : 8); i++) { const u = (time * 0.24 + i / 8) % 1; liveW.disc(q[0] + 0.12 * sin(i * 2.4), 0.17 + u * 0.45, q[1] + 0.12 * cos(i * 2.4), 0.07 + 0.13 * u, '#FFFDF8', 0.16 * sin(u * PI), 0, 'eye'); } }
    live.end(); liveW.end(); const k_ = Object.keys(PLACES).filter(busyAt).join(); if (k_ !== keys) { keys = k_; stale = true; } still.mesh.visible = stillW.mesh.visible = here; if (here && stale) lay(); S_.update(dt);
  }
  function pose(o, x) { const a = act; if (!a) return false; const k = F.k; world(a.P.x, F0, a.P.z, O); o.x = mix(o.x, O.x, k); o.y = mix(o.y, O.y, k); o.z = mix(o.z, O.z, k); o.yaw = wrap(o.yaw + wrap(a.P.yaw + (at.yaw || 0) - o.yaw) * k); o.vx = o.vy = o.vz = 0; o.moving = false; x.x = o.x; x.y = o.y; x.z = o.z; x.yaw = o.yaw; x.anim = null; x.face = F.face; x.bend = bend; hook(you); return true; }
  function carry(o, x) { if (act || !has || !x) return; arms(C, has); C.k = ease(has_); x.bend = C.bend; hook(you); }
  function mate(f, V) { // what a friend does comes as one word; his hands, his work and what he carries are drawn here
    const h = f.P?.track ? heard(doingOf(f.P).what) : null; let o = mates.get(f.P.id); if (!h || h.gave || h.pass) { if (h && o && o.last !== doingOf(f.P).since) { o.last = doingOf(f.P).since; if (h.gave) { if (!gifts.has(h.seat)) set(h.seat, h.gave, false); } else rest_(h.pass); } if (o) { o.h = null; o.seen = time; } if (V.bend && V.bend === o?.bend) V.bend = null; return; }
    if (!o) { const B = newBody(); o = { S: begin('fold'), M: {}, B, bend: bendOf(B), last: 0 }; mates.set(f.P.id, o); stale = true; } const q = site(V); o.x = q[0]; o.z = q[1]; o.y = V.y - at.y; o.yaw = V.yaw - (at.yaw || 0); o.seen = time; if (h.kind && (o.h?.kind !== h.kind || o.h?.place !== h.place)) { for (const k in o.M) delete o.M[k]; o.B.k = 0; } o.h = h; if (h.kind) o.P = PLACES[h.kind][h.place] || PLACES[h.kind][0]; else arms(o.B, h.carry);
    o.B.k = min(1, o.B.k + 0.06); V.anim = null; V.bend = o.bend; V.look = undefined; if (h.kind) V.face = o.B.face; hook(f.c);
  }
  return {
    group, update, pose, carry, mate, get near() { return act ? (act.out ? null : QUIT) : near; }, get busy() { return act ? word(act.kind, act.i, act.S) : ''; }, get word() { return said || (has ? 'carry.' + has : ''); }, get view() { return act ? { dist: 1.2 } : null; }, get state() { return act; }, get has() { return has; }, set has(v) { has = v; has_ = 0; }, shelf, gifts, mates, heaps: [still, live, stillW, liveW], start,
    hands(r) { const j = !!r.jump; if (j && !H.held && act && !act.out) { tap(act.S); act.idle = 0; } H.held = j; }, stop() { if (act) done(); },
    dispose() { if (dead) return; if (act) done(); dead = true; if (env.X?.bend === C.bend) env.X.bend = null; if (follow_) held.follow = follow_; if (bent) { w.camera.fov = bent; w.camera.updateProjectionMatrix(); } for (const g of gifts.values()) if (g.ok && THINGS[g.name] === 'drink') crowd()?.back?.(g.P); for (const h of [still, live, stillW, liveW]) h.dispose(); dot.geometry.dispose(); dot.material.dispose(); light.dispose(); S_.dispose(); group.removeFromParent(); mates.clear(); gifts.clear(); },
  };
}
