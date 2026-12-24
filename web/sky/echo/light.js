// WOLKENTUIN: what a lantern is for. It is a light, twice: you put it down and it stays there, wherever you like (six at most, and
// you can always pick it up again); or you let it go and it floats before you, to the nearest home of a visitor who needs a hand.
// Nobody is ever caught with it, and nobody needs it to make a friend.
// What the bag and the places are: rules/catch.js (setLamp, takeLamp, leadLamp), the same on the phone and on the server.
//   createLight({ w, C, me, p, fx, audio, ui, t, store, land, home, night, quiet }) -> { near, way(), set(kind), lead(kind), fly, update(dt), dispose() }
//     home(): { x, y, z, name } of the nearest home whose visitor is not your friend yet, or null; night(): echo/night.js, its light falls on the ground
//     near: a lantern of yours to pick up, as { id, kind: 'lamp', d, x, y, z, icon, label, name, use }; way(): what home() says, or null
// On the screen: one stroke for the poles, one for each kind of lantern that is near, one for all glow.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { LANTERNS, LAMPS } from './rules/catch.js';
import { floorAt } from '../sim.js';
import { clear } from '../camera.js';
import { createDots } from './craft.js';
import { lanternShape, lanternLight, poleShape, HOOK } from './craft_shapes.js';

const { sin, cos, hypot, min, max, PI, abs } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, KINDS = Object.keys(LANTERNS);
export const SEE = 70, AHEAD = 4.6, THERE = 5, MOST = 12; // m: seen from; how far the light goes before you; so near is there
const LONG = 0.462; // from the ring of a lantern to its foot

// a good place in front of you: flat enough, nothing between, not on top of another one. null: not here
export function spotOf(C, p, yaw, others = []) {
  for (const r of [1.25, 0.95, 1.6]) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
    const x = p.x + sin(yaw + a) * r, z = p.z + cos(yaw + a) * r, y = floorAt(C, x, z, p.y + 0.35); if (!(abs(y - p.y) < 0.6)) continue;
    if ([[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].some(([u, v]) => !(abs(floorAt(C, x + u, z + v, y + 0.3) - y) < 0.3))) continue; // not on an edge
    if (others.some(o => hypot(o.at[0] - x, o.at[2] - z) < 0.8 && abs(o.at[1] - y) < 2)) continue;
    const s = clear.skip; clear.skip = false; const free = clear(C, p.x, p.y + 0.9, p.z, x, y + 0.9, z) > 0.98; clear.skip = s; if (free) return [x, y, z];
  }
  return null;
}
// where the light wants to be: a few metres before you on the way, and never past the home
export function aheadOf(me, to, far = AHEAD) { const dx = to.x - me.x, dz = to.z - me.z, d = hypot(dx, dz) || 1, k = min(far, max(0, d - 0.9)) / d; return { x: me.x + dx * k, z: me.z + dz * k, d }; }

export function createLight({ w, C, me, p, fx, audio, ui, t, store, land = 'isles', home = () => null, night = () => null, quiet = () => false }) {
  const group = new THREE.Group(), look = w.look, own = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(), F = new THREE.Vector3(), D = createDots({ w, n: 70, name: 'lantern light' }); group.name = 'lanterns'; group.add(D.points); w.scene.add(group); own.push(D);
  const paint = look.toon({ vertexColors: true, kind: 'plain', glow: 0.5, gloss: 4 }), wood = look.toon({ vertexColors: true, kind: 'plain', glow: 0.05 }), COL = Object.fromEntries(KINDS.map(k => [k, new THREE.Color(lanternLight[k])])), tone = k => { const c = COL[k]; return [c.r, c.g * 0.9, c.b * 0.8]; };
  const crowd = {}, crew = (k, shape, mat) => { const m = crowd[k] = new THREE.InstancedMesh(shape, mat, MOST); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.name = 'lantern ' + k; group.add(m); own.push(m); };
  crew('pole', poleShape(), wood); for (const k of KINDS) crew(k, lanternShape(k), paint);
  let T = 0, near = null, seen = null, list = [], fly = null, closed = false, shone = '';

  // ------------------------------------------------------------ those that stand somewhere
  function read() { // what the store says: new ones come up, those that are gone sink away
    const L = store.state.lamps || []; if (L === seen) return; const first = !seen; seen = L;
    for (const o of list) if (!o.bye && !L.some(l => l.id === o.id && l.kind === o.kind && l.at[0] === o.x && l.at[2] === o.z)) o.bye = 1;
    for (const l of L) if (l.land === land && !list.some(o => !o.bye && o.id === l.id)) { const [x, y, z] = l.at, f = floorAt(C, x, z, y + 0.6), i = Number(l.id.slice(1)) || 1; list.push({ id: l.id, kind: l.kind, x, y: abs(f - y) < 1.2 ? f : y, z, yaw: Math.atan2(me.x - x, me.z - z) + (first ? i * 2.4 : 0.5), i, k: first ? 1 : 0, bye: 0 }); } // the ground may have been built anew since
    shine();
  }
  function shine() { // on the grass and the walls round it (echo/night.js). By day it only glows a little itself
    const L = list.filter(o => !o.bye), key = L.map(o => o.id + o.kind + o.x + o.z).join(); if (key === shone) return; const N = night(); if (!N?.extra) return; shone = key;
    N.extra(L.map(o => ({ x: o.x, y: o.y + 1.1, z: o.z, r: LANTERNS[o.kind].wide, power: 0.95, color: tone(o.kind), lit: true })));
  }
  const have = kind => (store.state.bag?.lanterns?.[kind] | 0) > 0;
  function set(kind) {
    if (!have(kind)) return false;
    const g = p.ground, still = g && !(p.dead > 0) && !(g.cx != null && hypot(g.cx - (g.px ?? g.cx), (g.cz ?? 0) - (g.pz ?? g.cz ?? 0)) > 1e-4), at = still && !quiet() ? spotOf(C, p, p.yaw, (store.state.lamps || []).filter(l => l.land === land)) : null;
    if (!at) { ui.say?.(t('light.no'), { icon: 'lantern' }); return false; }
    const full = (store.state.lamps || []).length >= LAMPS;
    store.do('light', { lantern: kind, use: 'set', land, at }).catch(() => ui.say?.(t('say.later'))); audio.play?.('note', { n: 5, on: 'bl', vol: 0.6 }); fx?.burst?.('sparks', at[0], at[1] + 1, at[2], { n: 6, scale: 0.6 });
    if (full) ui.say?.(t('light.back'), { icon: 'lantern' }); return true;
  }
  function take(o) {
    if (o.bye) return; const at = [o.x, o.y, o.z]; store.do('light', { take: o.id }).catch(e => ui.say?.(t(e?.code === 'full' ? 'make.full' : 'say.later'))); audio.play?.('pick'); fx?.burst?.('sparks', at[0], at[1] + 1, at[2], { n: 5, scale: 0.6 });
  }

  // ------------------------------------------------------------ the one that shows the way
  const way = () => (closed ? null : home() || null);
  function lead(kind) {
    const h = way(); if (!h || !have(kind)) return false; const far = LANTERNS[kind].lead ?? 1e9, a = aheadOf(me, h, 1.2);
    store.do('light', { lantern: kind, use: 'lead' }).catch(() => { if (fly?.kind === kind) fly.end ||= 0.001; });
    fly = { kind, x: a.x, y: me.y + 1.1, z: a.z, vx: 0, vz: 0, k: 0, end: 0, there: 0, best: a.d, left: far, to: h, tail: [] };
    audio.play?.('note', { n: 7, on: 'bl', vol: 0.55 }); audio.play?.('note', { n: 11, on: 'bl', vol: 0.35 }); ui.say?.(t('light.fly', { n: h.name || '' }), { icon: 'lantern' }); return true;
  }
  function float(dt, night_) {
    const f = fly; if (!f) return null; f.k = min(1, f.k + dt * 1.4);
    if (!f.end) {
      const h = way(); if (!h) f.end = 0.001; // he has come along, or the house is gone: it goes up
      else { if (h.id !== f.to.id) { f.best = hypot(h.x - me.x, h.z - me.z); f.there = 0; } f.to = h; const a = aheadOf(me, h); if (a.d < f.best) { f.left -= f.best - a.d; f.best = a.d; } if (a.d < THERE) f.there += dt; if (f.left <= 0 || f.there > 2.6) f.end = 0.001;
        const dx = a.x - f.x, dz = a.z - f.z, d = hypot(dx, dz) || 1, v = min(d * 3.2, 14); f.vx += (dx / d * v - f.vx) * min(1, dt * 5); f.vz += (dz / d * v - f.vz) * min(1, dt * 5); f.x += f.vx * dt; f.z += f.vz * dt;
        const g = floorAt(C, f.x, f.z, me.y + 2.2), y = (g > me.y - 3 ? max(g, me.y - 1) : me.y) + 1.5 + 0.12 * sin(T * 1.9); f.y += (y - f.y) * min(1, dt * 3); }
    } else { f.end += dt; f.y += dt * (0.5 + f.end * 1.6); f.x += dt * sin(T) * 0.2; if (f.end > 2.4) { fly = null; return null; } } // up into the sky, smaller and smaller
    if (!f.tail.length || hypot(f.x - f.tail[0][0], f.y - f.tail[0][1], f.z - f.tail[0][2]) > 0.28) { f.tail.unshift([f.x, f.y, f.z, T]); if (f.tail.length > 9) f.tail.pop(); }
    const s = back(f.k) * (1 - ease((f.end - 0.7) / 1.7)), c = COL[f.kind]; D.dot(f.x, f.y + 0.2, f.z, c, (0.5 + 0.35 * night_) * s, 2.1 + 0.15 * sin(T * 2.3)); f.tail.forEach(([x, y, z, at], i) => D.dot(x, y + 0.12 - (T - at) * 0.1, z, c, max(0, 0.42 - i * 0.045) * clamp(1.8 - (T - at)) * s, 0.42 - i * 0.025));
    return max(0.001, s * (0.98 - 0.2 * night_)); // by day a little larger, or you lose it in all that colour
  }

  const lay = (k, n, x, y, z, yaw, tip, s) => { if (n[k] >= MOST) return; crowd[k].setMatrixAt(n[k]++, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(tip, yaw, 0)), S.setScalar(max(0.001, s)))); };
  function update(dt) {
    T += dt; near = null; D.start(); read(); if (!shone && list.length) shine(); const night_ = look.U.night?.value || 0, n = { pole: 0 }; for (const k of KINDS) n[k] = 0; const cam = w.camera, free = !quiet() && !(p?.dead > 0); cam.getWorldDirection(F);
    for (let i = list.length; i--;) { const o = list[i]; if (o.bye) { o.bye += dt; if (o.bye > 1.4) { list.splice(i, 1); continue; } } else o.k = min(1, o.k + dt * 2);
      const dx = o.x - me.x, dz = o.z - me.z, d = hypot(dx, dz); if (d > SEE) continue; const s = (o.bye ? 1 - ease((o.bye - 1) / 0.35) : back(o.k)) * clamp((SEE - d) / 8); if (s <= 0) continue;
      const tip = 0.05 * sin(T * 1.25 + o.i * 2) + 0.02 * sin(T * 2.9 + o.i), hx = o.x + sin(o.yaw) * HOOK[1] * s, hz = o.z + cos(o.yaw) * HOOK[1] * s, hy = o.y + HOOK[0] * s, drop = LONG * s; // it hangs from its hook and swings a little
      if (d < 4 || (o.x - cam.position.x) * F.x + (o.y - cam.position.y) * F.y + (o.z - cam.position.z) * F.z > 0) { lay('pole', n, o.x, o.y, o.z, o.yaw, 0, s); lay(o.kind, n, hx - sin(o.yaw) * sin(tip) * drop, hy - cos(tip) * drop, hz - cos(o.yaw) * sin(tip) * drop, o.yaw, tip, s); }
      D.dot(hx, hy - 0.2 * s, hz, COL[o.kind], (0.16 + 0.5 * night_ + 0.03 * sin(T * 2.1 + o.i)) * s, 1.5 + 1.3 * night_ + LANTERNS[o.kind].wide * 0.06);
      if (free && !o.bye && o.k > 0.8 && d < 1.7 && abs(o.y - me.y) < 1.4 && p?.ground && (!near || d < near.d)) near = { id: o.id, kind: 'lamp', d, x: o.x, y: o.y + 1, z: o.z, icon: 'lantern', label: t('light.take'), name: t.of(LANTERNS[o.kind].name), use: () => take(o) };
    }
    const s = float(dt, night_); if (s) lay(fly.kind, n, fly.x, fly.y, fly.z, T * 0.5, 0.06 * sin(T * 1.7), s);
    for (const k in crowd) { const m = crowd[k]; m.count = n[k]; m.visible = n[k] > 0; if (n[k]) m.instanceMatrix.needsUpdate = true; } D.end();
  }
  return { get near() { return near; }, get list() { return list; }, get fly() { return fly; }, way, set, lead, update, dispose() { if (closed) return; closed = true; w.scene.remove(group); try { night()?.extra?.([]); } catch { /* it is gone already */ } for (const o of own) o.dispose?.(); } };
}
