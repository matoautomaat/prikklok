// ECHO ISLES: the six temples of the home zones and the people who like to play there. Who they are, when they are there and what they
// say stands in rules/temples.js, the places in places/isles.js (C.temples), the houses come from assets/temples.pack (art/sky/temples.py),
// the people from assets/trainers.pack (art/sky/trainers.py), drawn by village_body.js. Nothing of it is fetched before you come near.
//   createTemples({ w, C, me, p, store, t, ui, audio, feel, play_, duel_ }) -> { near, update(dt, eye, night), dispose() }
//     near: { id, d, x, y, z, icon, label, name, use } or null: what the one button can do here
//     play_({ trainer, x, y, z }) -> the fight, answers { won } or null; duel_() -> { x, z } while a fight is going on
// The easy one and the master always stand at their temple, so somebody lives there; when they do not play now they say why, in one line.
// The rare one is only there at an hour of his own. The lanterns burn from the moment the master has been beaten.
import { createNav, wrap, clamp } from './nav.js';
import { TEMPLE, TEMPLES, TRAINER, trainerAt } from './rules/temples.js';
import { sight } from './wild.js';

const FETCH = 78, FULL = 22, SEE = 95, FOLK = 50, HAND = 2.9, RANKS = ['easy', 'hard', 'rare'], CODE = { meadow: 1, grove: 2, falls: 3, ember: 4, crags: 5, moon: 6 }; // metres
const { sin, cos, atan2, hypot, abs, min, max } = Math;
const OLD = { bounce: 0.8, step: 0.92, arms: 0.6, lift: 0.7, old: 0.7, wide: 0.02 };

// what every trainer is doing now, for the map, the book and the button: { rank, id, is: trainerAt, beaten }
export function whoIs(s, now, area) { return RANKS.map(rank => { const id = `${area}.${rank}`; return { rank, id, is: trainerAt(TRAINER[id], now, { won: s.temples || {}, roads: s.roads || ['meadow'] }), beaten: s.temples?.[id]?.n || 0 }; }); }
export const lit = (s, area) => !!s?.temples?.[`${area}.hard`];
// is this point really on the screen (`sight` is wider on purpose: that one says what has to be drawn)
export function faced(c, x, y, z) { const e = c?.matrixWorld?.elements; if (!e) return true; const dx = x - e[12], dy = y - e[13], dz = z - e[14], f = -(dx * e[8] + dy * e[9] + dz * e[10]), k = f * Math.tan((c.fov || 50) * Math.PI / 360); return f > 0.5 && Math.abs(dx * e[0] + dy * e[1] + dz * e[2]) < k * (c.aspect || 1) && Math.abs(dx * e[4] + dy * e[5] + dz * e[6]) < k; }
// the one line of somebody who does not play now
export function whyNot(t, id, is) {
  const T = TRAINER[id], i = TEMPLES.findIndex(q => q.id === T.area);
  return is.why === 'road' ? t('temple.road', { n: t.of(TEMPLES[i - 1].name) }) : is.why === 'first' ? t('temple.first', { n: t.of(TRAINER[`${T.area}.${T.rank === 'hard' ? 'easy' : 'hard'}`].name) }) : t('temple.rest');
}

export async function createTemples({ w, C, me, store, t, ui, audio = null, feel = null, play_, duel_ = () => null }) {
  if (!C.temples?.length) return null;
  const nav = createNav(C), seen = sight(w), list = C.temples.map(c => ({ c, d: 1e9, hi: null, lo: null, paper: null, on: false, k: lit(store.state, c.id) ? 1 : 0 })), folk = [];
  let G = null, B = null, houses = 0, people = 0, closed = false, near = null, tick = 0, T = 0, tries = 0, busy = false;

  // ---------------------------------------------------------------- the houses: whole when you are near, simple from far, nothing beyond that
  async function build() {
    houses = 1; try { await w.pieces.add('temples', {}, false); if (closed) return; } catch { houses = 0; tries++; return; } // later again, a few times
    for (const o of list) {
      const { c } = o, hi = w.pieces.make('t_' + c.id), lo = w.pieces.make(`t_${c.id}_lo`);
      for (const g of [hi, lo]) { g.position.set(c.x, c.y, c.z); g.rotation.y = c.yaw; g.visible = false; for (const m of g.children) if (m.name === 'glow') { o.paper ||= m.material.clone(); m.material = o.paper; } g.traverse(m => { m.updateMatrix(); m.matrixAutoUpdate = false; }); w.scene.add(g); g.updateMatrixWorld(true); }
      for (const m of lo.children) m.castShadow = false; for (const m of hi.children) m.castShadow &&= m.name !== 'earth' || c.id === 'grove' || c.id === 'ember'; o.hi = hi; o.lo = lo; shine(o);
    } houses = 2;
  }
  const shine = o => { if (o.paper) o.paper.glow = 0.05 + 1.15 * o.k; };

  // ---------------------------------------------------------------- the people
  let worked = 0; const breath = async () => { const t = performance.now(); if (!worked) worked = t; if (t - worked < 5) return; await new Promise(r => setTimeout(r, 12)); worked = performance.now(); }; // at most a few ms of putting together in one picture
  async function invite() {
    people = 1; try {
      const V = await import('./village_body.js'); if (closed) return; G = V.G; const who = C.temples.flatMap(c => RANKS.map((rank, r) => ({ c, r, rank, id: `${c.id}.${rank}`, body: `t${CODE[c.id]}${r + 1}` })));
      const b = await V.createBodies(w.look, who.map(q => ({ id: q.body, with: [], gait: /[13]3|21/.test(q.body) ? OLD : {} })), { pack: 'trainers', breath, ground: (x, z, y) => { const f = nav.floor(x, z, y); return f > -1e8 ? f : y; } }); if (closed) return b.dispose();
      B = b; who.forEach((q, i) => { const s = q.c.stands[q.r], P = B.all[i]; P.x = s.x; P.y = s.y; P.z = s.z; P.yaw = s.yaw; P.on = false; P.hidden = true; P.goals(); P.snap(); folk.push({ ...q, P, s, i, look: 0, lx: 0, ld: 0, wave: 0, met: 0, glad: 0, talk: 0, here: false }); }); w.scene.add(B.group); people = 2;
    } catch (e) { console.warn('sky: trainers', e?.message); people = 0; tries++; }
  }
  const hand = (P, side, x, y, z, grip) => P.hand(side, x, y + P.hip0 + P.g[G.hy], z, grip);
  function eyes(P, x, y, z) { const dx = x - P.x, dz = z - P.z, c = cos(P.yaw), s = sin(P.yaw), a = (dx * c - dz * s) / P.size, b = (y - P.y) / P.size - 1.36 - P.g[G.hy], q = clamp(atan2(a, (dx * s + dz * c) / P.size), -1.15, 1.15); P.g[G.yaw] = q; P.g[G.down] = clamp(-atan2(b, hypot(dx, dz)), -0.45, 0.6); P.g[G.twist] = q * 0.2; }
  function pose(q, dt, site) {
    const { P, s } = q, g = P.g, dx = me.x - P.x, dz = me.z - P.z, d = hypot(dx, dz); P.goals(); P.quick = P.calm = 1; g[G.brow] = 0.5; g[G.lean] = q.rank === 'rare' && P.gait.old ? 0.08 : 0.01; P.toes = 0.3;
    if ((q.look -= dt) < 0) { const r = (sin(T * 91.7 + q.i * 12.9) * 43758.5) % 1, u = abs(r); q.look = 1.8 + u * 3.4; q.lx = u < 0.35 ? 0 : r * 0.8; q.ld = r * 0.1; P.weight = u < 0.35 ? 0 : r > 0 ? 1 : -1; } g[G.yaw] = q.lx; g[G.down] = q.ld;
    let free = true; if (q.rank === 'hard') { hand(P, 'L', -0.02, 0.10, 0.17, 'fold'); hand(P, 'R', -0.035, 0.125, 0.19, 'fold'); } else if (q.rank === 'rare') hand(P, 'L', 0.03, 0.12, 0.16, 'belly'); else if (sin(T * 0.23 + q.i) > 0.2) { hand(P, 'L', 0.21, 0.05, 0.02, 'edge'); }
    const to = site ? atan2(site.x - P.x, site.z - P.z) : d < 7 && !q.away ? atan2(dx, dz) : s.yaw, a = clamp(wrap(to - s.yaw), -1.2, 1.2); P.yaw = wrap(P.yaw + clamp(wrap(s.yaw + a - P.yaw), -1.7 * dt, 1.7 * dt)); // it turns to you, never with its back to the open side
    if (site) eyes(P, site.x, s.y + 0.8, site.z); else if (d < 9) { eyes(P, me.x, me.y + 1.35, me.z); g[G.sx] = 1.3; g[G.sy] = 1.12; }
    if (d < 7.5 && !site) { if (q.met <= 0) { q.met = 40; q.wave = 1.9; } } else q.met -= dt; if (q.wave > 0) { q.wave -= dt; const k = sin((1.9 - q.wave) * 10.5); if (q.wave < 1.65) { hand(P, 'R', 0.27 + 0.055 * k, 0.58 + 0.012 * k, 0.13, 'wave'); P.quick = 1.25; free = false; } }
    if (q.glad > 0) { q.glad -= dt; g[G.joy] = 1; const k = sin(T * 9); if (free) { hand(P, 'R', 0.06, 0.34, 0.24 + 0.03 * k, 'fold'); hand(P, 'L', 0.06, 0.34, 0.24 - 0.03 * k, 'fold'); } } // it claps for you
    if (q.talk > 0) { q.talk -= dt; g[G.tx] = 0.8; g[G.ty] = max(0, 0.45 + 0.4 * sin(T * 13)) * (sin(T * 4.1) > -0.6 ? 1 : 0); }
  }

  // ---------------------------------------------------------------- what the one button does
  async function use(q) {
    const now = store.now(), is = trainerAt(TRAINER[q.id], now, { won: store.state.temples, roads: store.state.roads }), name = t.of(TRAINER[q.id].name);
    if (!is.there) { q.talk = 2.2; ui.say(whyNot(t, q.id, is), { icon: 'home', ms: 3800 }); return; }
    const was = lit(store.state, q.c.id), r = q.c.ring; busy = true; let a = null; try { a = await play_({ trainer: q.id, x: r.x, y: r.y, z: r.z }); } finally { busy = false; } if (closed || !a) return;
    if (a.won) { q.glad = 4; if (!was && lit(store.state, q.c.id)) { feel?.react?.([['wow', 0.7], ['happy', 1.6]]); audio?.play?.('finish'); const n = TEMPLE[q.c.id].next, m = n && TEMPLE[n], here = C.temples.some(c => c.id === n); ui.say(here ? t('temple.lit', { n: t.of(m.name) }) : t('temple.all', { n: name }), { icon: 'star', ms: 5200 }); } }
  }
  function offer() { // two can be within reach: the one you look at
    if (!B || busy) return null; let best = null; for (const q of folk) if (q.here) { const d = hypot(me.x - q.P.x, me.z - q.P.z); if (d > HAND || abs(me.y - q.P.y) > 1.6) continue; const v = d + 1.1 * abs(wrap(atan2(q.P.x - me.x, q.P.z - me.z) - (me.yaw || 0))); if (!best || v < best.v) best = { q, d, v }; } if (!best) return null;
    const { q, d } = best, T_ = TRAINER[q.id], ok = trainerAt(T_, store.now(), { won: store.state.temples, roads: store.state.roads }).there; return { id: q.id + (ok ? '' : '.talk'), d, x: q.P.x, y: q.P.y + 1.2, z: q.P.z, icon: ok ? 'duel' : 'hand', label: t(ok ? 'do.duel' : 'find.talk'), name: t.of(T_.name), use: () => use(q) };
  }

  function update(dt, eye, night = 0) {
    T += dt; let close = 1e9, first = null; for (const o of list) { o.d = hypot(o.c.x - eye.x, o.c.z - eye.z); if (o.d < close) { close = o.d; first = o; } }
    const calm = T > 6 || close < 14; // the start goes first: one temple stands close to where you begin
    if (calm && close < FETCH && !houses && tries < 4) build(); if (calm && close < FOLK && houses === 2 && !people && tries < 4) invite();
    const s = store.state; for (const o of list) if (o.hi) {
      const to = lit(s, o.c.id) ? 1 : 0; if (o.k !== to && (o.d > 60 || !busy && faced(w.camera, o.c.x, o.c.y + 2.2, o.c.z))) { o.k = o.d > 60 ? to : o.k + clamp(to - o.k, -dt, dt * 0.55); shine(o); } // they come up slowly, and only while you look: after a fight you often stand with your back to them
      const v = o.d < 6 || o.d < SEE && seen(o.c.x, o.c.y + 2.6, o.c.z, 4.2); o.near = o.d < FULL + (o.near ? 3 : 0); o.hi.visible = v && o.near; o.lo.visible = v && !o.near;
    }
    if (!B) return; const site = duel_(), now = store.now(), at = first.d < FOLK ? first.c : null; let any = false;
    for (const q of folk) {
      const mine = q.c === at, P = q.P; if (q.rank !== 'rare') q.here = mine; else if (!mine) q.here = false; else if (!busy) { const is = trainerAt(TRAINER[q.id], now, { won: s.temples, roads: s.roads }).there; if (is !== q.here && (hypot(q.s.x - eye.x, q.s.z - eye.z) > 24 || !seen(q.s.x, q.s.y + 1, q.s.z, 1.2))) q.here = is; } // it comes and goes when nobody looks
      P.on = q.here; P.hidden = !q.here; if (!q.here) continue; any = true; q.away = false; pose(q, dt, site && hypot(site.x - P.x, site.z - P.z) < 16 ? site : null);
    }
    B.group.visible = any; if (any) { B.light(night); B.update(dt, eye, seen, true); } if ((tick -= dt) < 0) { tick = 0.1; near = any ? offer() : null; }
  }
  // what your own eyes find here (echo/feel.js): the faces, and the first time the house itself
  function sights(l) { for (const q of folk) if (q.here) l.push({ k: 'trainer.' + q.id, x: q.P.x, y: q.P.y + 1.35, z: q.P.z, like: true, d: 0 }); for (const o of list) if (o.hi && hypot(me.x - o.c.x, me.z - o.c.z) < 9) l.push({ k: 'temple.' + o.c.id, x: o.c.x, y: o.c.y + 3.4, z: o.c.z, wow: true, d: 0 }); }
  function dispose() { closed = true; for (const o of list) { o.hi?.removeFromParent(); o.lo?.removeFromParent(); o.paper?.dispose(); } B?.dispose(); B = null; }
  return { update, sights, dispose, get near() { return near; }, get list() { return list; }, get folk() { return folk; }, get bodies() { return B; }, get ready() { return houses === 2 && people === 2; }, use };
}
